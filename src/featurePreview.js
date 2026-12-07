const ROUTES = {
  0: 'M 36 210 C 70 180 95 150 130 140 S 190 120 230 95 S 280 70 320 88',
  1: 'M 40 200 C 90 190 120 140 160 120 S 230 90 280 110 S 320 150 340 180',
  2: 'M 50 190 C 100 170 140 160 180 150 S 250 130 290 100 S 330 80 350 70',
  3: 'M 30 220 C 80 200 120 160 170 140 S 240 110 300 90 S 340 75 360 60',
  4: 'M 60 180 C 110 170 150 160 200 155 S 270 145 310 130',
  5: 'M 45 200 C 100 185 150 150 200 130 S 280 100 330 95',
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
}

export function initFeaturePreview(root) {
  if (!root) return () => {}

  let raf = 0
  let mode = 0
  let start = performance.now()
  let disposed = false

  const ensureMarkup = () => {
    if (root.querySelector('[data-fp-route]')) return
    root.innerHTML = `
      <div class="dash-map" data-fp-map>
        <div class="dash-map-scan" aria-hidden="true"></div>
        <svg class="dash-svg" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="fp-trail" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0">
              <stop offset="0%" stop-color="#8b6cf0" stop-opacity="0"/>
              <stop offset="35%" stop-color="#8b6cf0" stop-opacity="0.25"/>
              <stop offset="70%" stop-color="#7c5cff" stop-opacity="0.7"/>
              <stop offset="100%" stop-color="#2dd4bf" stop-opacity="1"/>
            </linearGradient>
            <filter id="fp-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.2" result="b"/>
              <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>
          <path class="dash-route-guide" d="${ROUTES[0]}" fill="none" stroke="rgba(148,163,184,0.18)" stroke-width="2" stroke-dasharray="4 8"/>
          <path data-fp-route d="${ROUTES[0]}" fill="none" stroke="none"/>
          <path class="dash-route-trail" data-fp-trail d="" fill="none" stroke="url(#fp-trail)" stroke-width="3.5" stroke-linecap="round" filter="url(#fp-glow)"/>
          <circle class="dash-zone" data-fp-zone cx="300" cy="95" r="28" fill="rgba(139,108,240,0.08)" stroke="rgba(139,108,240,0.35)" stroke-width="1.5" stroke-dasharray="5 5"/>
          <g data-fp-pin filter="url(#fp-glow)">
            <circle class="dash-pin-ring" r="14" fill="rgba(45,212,191,0.18)"/>
            <circle class="dash-pin-core" r="5.5" fill="#2dd4bf"/>
          </g>
        </svg>
      </div>
      <div class="dash-side">
        <div class="dash-stat"><span>Speed</span><strong data-fp-speed>54 km/h</strong></div>
        <div class="dash-stat"><span>Fuel</span><strong data-fp-fuel>68%</strong></div>
        <div class="dash-stat"><span>Status</span><strong class="ok" data-fp-status>Online</strong></div>
        <div class="dash-stat"><span>Alerts</span><strong data-fp-alerts>0 open</strong></div>
      </div>
    `
  }

  ensureMarkup()

  const els = () => ({
    route: root.querySelector('[data-fp-route]'),
    trail: root.querySelector('[data-fp-trail]'),
    grad: root.querySelector('#fp-trail'),
    pin: root.querySelector('[data-fp-pin]'),
    zone: root.querySelector('[data-fp-zone]'),
    guide: root.querySelector('.dash-route-guide'),
    speed: root.querySelector('[data-fp-speed]'),
    fuel: root.querySelector('[data-fp-fuel]'),
    status: root.querySelector('[data-fp-status]'),
    alerts: root.querySelector('[data-fp-alerts]'),
    map: root.querySelector('[data-fp-map]'),
  })

  const trailPathFrom = (route, fromLen, toLen) => {
    const span = Math.max(0, toLen - fromLen)
    if (span < 1) return ''
    const steps = Math.max(8, Math.ceil(span / 6))
    let d = ''
    for (let i = 0; i <= steps; i += 1) {
      const pt = route.getPointAtLength(fromLen + (span * i) / steps)
      d += `${i === 0 ? 'M' : 'L'}${pt.x.toFixed(2)} ${pt.y.toFixed(2)} `
    }
    return d.trim()
  }

  const setMode = (nextMode, labels = null) => {
    mode = nextMode
    start = performance.now()
    ensureMarkup()
    const e = els()
    const d = ROUTES[mode] || ROUTES[0]
    if (e.route) e.route.setAttribute('d', d)
    if (e.guide) e.guide.setAttribute('d', d)
    e.map?.setAttribute('data-mode', String(mode))
    if (labels) {
      if (e.speed) e.speed.textContent = labels.speed
      if (e.fuel) e.fuel.textContent = labels.fuel
      if (e.status) {
        e.status.textContent = labels.status
        e.status.classList.toggle('ok', /online|en route|secure|history|report/i.test(labels.status))
        e.status.classList.toggle('warn', /idle|alert|exited|immobilize/i.test(labels.status))
      }
      if (e.alerts) e.alerts.textContent = labels.alerts
    }
  }

  const tick = (now) => {
    if (disposed) return
    const e = els()
    if (!e.route || !e.trail || !e.pin) {
      raf = requestAnimationFrame(tick)
      return
    }

    const total = e.route.getTotalLength()
    const t = (now - start) / 1000
    let progress
    let showZone = mode === 2

    if (mode === 0) {
      // live loop — slower cruise
      progress = (t * 0.085) % 1
      const speed = 48 + Math.round(Math.sin(t * 1.4) * 7 + Math.sin(t * 0.35) * 3)
      const fuel = Math.max(61, 68 - (t % 40) * 0.05)
      if (e.speed) e.speed.textContent = `${speed} km/h`
      if (e.fuel) e.fuel.textContent = `${fuel.toFixed(0)}%`
      if (e.status) {
        e.status.textContent = 'Online'
        e.status.classList.add('ok')
        e.status.classList.remove('warn')
      }
      if (e.alerts) e.alerts.textContent = '0 open'
    } else if (mode === 1) {
      // replay — sweep along path then pause
      const cycle = 4.8
      const u = (t % cycle) / cycle
      progress = u < 0.85 ? easeInOut(u / 0.85) : 1
    } else if (mode === 2) {
      // approach geofence then pulse
      const cycle = 5.2
      const u = (t % cycle) / cycle
      progress = Math.min(1, easeInOut(u / 0.7))
      const inside = progress > 0.72
      if (e.alerts) e.alerts.textContent = inside ? 'Exited Zone A' : 'Watching'
      if (e.status) {
        e.status.textContent = inside ? 'Alert' : 'Idle'
        e.status.classList.toggle('warn', inside)
        e.status.classList.toggle('ok', !inside)
      }
      if (e.zone) {
        e.zone.style.opacity = inside ? '1' : '0.55'
        e.zone.classList.toggle('is-hot', inside)
      }
    } else if (mode === 3) {
      const cycle = 5.5
      const u = (t % cycle) / cycle
      progress = easeInOut(Math.min(1, u / 0.9))
      const eta = Math.max(1, Math.ceil(12 * (1 - progress)))
      if (e.speed) e.speed.textContent = `ETA ${eta}m`
      if (e.status) {
        e.status.textContent = progress > 0.95 ? 'Arrived' : 'En route'
        e.status.classList.add('ok')
        e.status.classList.remove('warn')
      }
    } else if (mode === 4) {
      progress = 0.62
      if (e.speed) e.speed.textContent = 'Locked'
      if (e.status) {
        e.status.textContent = 'Secure'
        e.status.classList.add('ok')
      }
    } else {
      // reports — slow crawl
      progress = (t * 0.05) % 1
    }

    const len = progress * total
    const p = e.route.getPointAtLength(len)
    const look = e.route.getPointAtLength(Math.min(total, len + 8))
    const angle = (Math.atan2(look.y - p.y, look.x - p.x) * 180) / Math.PI
    e.pin.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${angle})`)

    // trail behind pin — fades out toward the tail
    const trailWindow = mode === 1 ? total * 0.55 : total * 0.38
    const startLen = Math.max(0, len - trailWindow)
    const tail = e.route.getPointAtLength(startLen)
    e.trail.setAttribute('d', trailPathFrom(e.route, startLen, len))
    if (e.grad) {
      e.grad.setAttribute('x1', tail.x)
      e.grad.setAttribute('y1', tail.y)
      e.grad.setAttribute('x2', p.x)
      e.grad.setAttribute('y2', p.y)
    }

    if (e.zone) e.zone.style.display = showZone ? 'block' : 'none'

    raf = requestAnimationFrame(tick)
  }

  setMode(0)
  raf = requestAnimationFrame(tick)

  return {
    setMode,
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
    },
  }
}
