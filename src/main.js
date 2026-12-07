import { initTrackingDashboard } from './trackingDashboard.js'
import { initFeaturePreview } from './featurePreview.js'

const header = document.querySelector('.site-header')
const nav = document.querySelector('#primary-nav')
const toggle = document.querySelector('.nav-toggle')
const year = document.querySelector('#year')
const form = document.querySelector('#consult-form')
const formStatus = document.querySelector('#form-status')
const featureItems = [...document.querySelectorAll('.feature-item')]
const featurePreview = document.querySelector('#feature-preview')
const trackDash = document.querySelector('#track-dash')

let disposeDash = null
if (trackDash) {
  const startDash = () => {
    disposeDash?.()
    disposeDash = initTrackingDashboard(trackDash)
  }
  if ('IntersectionObserver' in window) {
    const dashIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            startDash()
            dashIo.disconnect()
          }
        })
      },
      { rootMargin: '120px' },
    )
    dashIo.observe(trackDash)
  } else {
    startDash()
  }
}

if (year) year.textContent = String(new Date().getFullYear())

const onScroll = () => {
  header?.classList.toggle('is-scrolled', window.scrollY > 8)
}

onScroll()
window.addEventListener('scroll', onScroll, { passive: true })

toggle?.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') === 'true'
  toggle.setAttribute('aria-expanded', String(!open))
  toggle.setAttribute('aria-label', open ? 'Open menu' : 'Close menu')
  nav?.classList.toggle('is-open', !open)
})

nav?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    nav.classList.remove('is-open')
    toggle?.setAttribute('aria-expanded', 'false')
    toggle?.setAttribute('aria-label', 'Open menu')
  })
})

/* Duplicate logos for seamless marquee */
document.querySelectorAll('[data-marquee] .logo-set').forEach((set) => {
  const clone = set.cloneNode(true)
  clone.setAttribute('aria-hidden', 'true')
  set.parentElement?.appendChild(clone)
})

/* Feature preview — animated live map */
const featureStates = [
  { speed: '54 km/h', fuel: '68%', status: 'Online', alerts: '0 open' },
  { speed: 'Replay', fuel: 'Trip 42 km', status: 'History', alerts: '3 stops' },
  { speed: '0 km/h', fuel: '71%', status: 'Idle', alerts: 'Exited Zone A' },
  { speed: 'ETA 12m', fuel: 'On route', status: 'En route', alerts: '2 stops' },
  { speed: 'Locked', fuel: '64%', status: 'Secure', alerts: 'Immobilize' },
  { speed: '812 km', fuel: 'Weekly', status: 'Report', alerts: 'Ready' },
]

const featurePreviewApi = featurePreview ? initFeaturePreview(featurePreview) : null

featureItems.forEach((item) => {
  item.addEventListener('click', () => {
    featureItems.forEach((el) => el.classList.remove('is-active'))
    item.classList.add('is-active')
    const index = Number(item.dataset.feature || 0)
    featurePreviewApi?.setMode(index, featureStates[index] ?? featureStates[0])
  })
})

/* Consultation form → WhatsApp handoff */
form?.addEventListener('submit', (event) => {
  event.preventDefault()
  const data = new FormData(form)
  const interests = data.getAll('interest').join(', ') || 'General inquiry'
  const lines = [
    'Vision Track consultation request',
    `Name: ${data.get('name') || ''}`,
    `Company: ${data.get('company') || '-'}`,
    `Phone: ${data.get('phone') || ''}`,
    `Email: ${data.get('email') || '-'}`,
    `Fleet: ${data.get('fleet') || '-'}`,
    `Interest: ${interests}`,
    `Message: ${data.get('message') || '-'}`,
  ]
  const text = encodeURIComponent(lines.join('\n'))
  window.open(`https://wa.me/94772426078?text=${text}`, '_blank', 'noopener,noreferrer')

  if (formStatus) {
    formStatus.hidden = false
    formStatus.textContent = 'Opening WhatsApp with your details…'
  }
  form.reset()
})

/* Scroll reveal */
const revealEls = document.querySelectorAll('.reveal')
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          io.unobserve(entry.target)
        }
      })
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
  )
  revealEls.forEach((el) => io.observe(el))
} else {
  revealEls.forEach((el) => el.classList.add('is-visible'))
}

/* Hero stats count-up */
const heroStats = document.querySelector('.hero-stats')
const easeOutCubic = (t) => 1 - (1 - t) ** 3

const animateCount = (el, duration = 1600) => {
  const target = Number(el.dataset.count)
  const suffix = el.dataset.suffix || ''
  if (!Number.isFinite(target)) return

  el.classList.add('is-counting')
  const start = performance.now()
  const tick = (now) => {
    const t = Math.min(1, (now - start) / duration)
    const value = Math.round(easeOutCubic(t) * target)
    el.textContent = `${value}${suffix}`
    if (t < 1) requestAnimationFrame(tick)
    else el.classList.add('is-counted')
  }
  requestAnimationFrame(tick)
}

const animateTextPop = (el) => {
  const full = el.dataset.countText || el.textContent
  el.textContent = ''
  el.classList.add('is-counting')
  ;[...full].forEach((ch, i) => {
    window.setTimeout(() => {
      el.textContent = full.slice(0, i + 1)
      if (i === full.length - 1) el.classList.add('is-counted')
    }, 90 * i)
  })
}

const runHeroStats = () => {
  if (!heroStats || heroStats.dataset.animated === '1') return
  heroStats.dataset.animated = '1'
  heroStats.querySelectorAll('strong[data-count]').forEach((el, i) => {
    window.setTimeout(() => animateCount(el, 1400 + i * 120), i * 120)
  })
  heroStats.querySelectorAll('strong[data-count-text]').forEach((el, i) => {
    window.setTimeout(() => animateTextPop(el), 360 + i * 80)
  })
}

if (heroStats) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  if (reduce.matches) {
    heroStats.querySelectorAll('strong[data-count]').forEach((el) => {
      el.textContent = `${el.dataset.count}${el.dataset.suffix || ''}`
    })
  } else if ('IntersectionObserver' in window) {
    const statsIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            runHeroStats()
            statsIo.disconnect()
          }
        })
      },
      { threshold: 0.35 },
    )
    statsIo.observe(heroStats)
  } else {
    runHeroStats()
  }
}

/* Client voices slider */
const voiceSlider = document.querySelector('[data-voice-slider]')
if (voiceSlider) {
  const track = voiceSlider.querySelector('[data-voice-track]')
  const slides = [...voiceSlider.querySelectorAll('[data-voice-slide]')]
  const dotsWrap = voiceSlider.querySelector('[data-voice-dots]')
  const prevBtn = voiceSlider.querySelector('[data-voice-prev]')
  const nextBtn = voiceSlider.querySelector('[data-voice-next]')
  let index = 0
  let timer = null

  const goTo = (next) => {
    index = (next + slides.length) % slides.length
    track.style.transform = `translateX(-${index * 100}%)`
    dotsWrap?.querySelectorAll('.voice-dot').forEach((dot, i) => {
      dot.classList.toggle('is-active', i === index)
      dot.setAttribute('aria-selected', String(i === index))
    })
  }

  slides.forEach((_, i) => {
    const dot = document.createElement('button')
    dot.type = 'button'
    dot.className = `voice-dot${i === 0 ? ' is-active' : ''}`
    dot.setAttribute('role', 'tab')
    dot.setAttribute('aria-label', `Show testimonial ${i + 1}`)
    dot.setAttribute('aria-selected', String(i === 0))
    dot.addEventListener('click', () => {
      goTo(i)
      restart()
    })
    dotsWrap?.appendChild(dot)
  })

  const restart = () => {
    window.clearInterval(timer)
    timer = window.setInterval(() => goTo(index + 1), 6500)
  }

  prevBtn?.addEventListener('click', () => {
    goTo(index - 1)
    restart()
  })
  nextBtn?.addEventListener('click', () => {
    goTo(index + 1)
    restart()
  })

  voiceSlider.addEventListener('pointerenter', () => window.clearInterval(timer))
  voiceSlider.addEventListener('pointerleave', restart)

  goTo(0)
  restart()
}
