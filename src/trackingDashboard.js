export function initTrackingDashboard(root) {
  if (!root) return () => {}

  const board = root.querySelector('#track-board')
  const route = root.querySelector('#live-route')
  const trail = root.querySelector('#live-trail')
  const car = root.querySelector('#live-car')
  const speedEl = root.querySelector('#tele-speed')
  const fuelEl = root.querySelector('#tele-fuel')
  const fuelBar = root.querySelector('#tele-fuel-bar')
  const batteryEl = root.querySelector('#tele-battery')
  const tempEl = root.querySelector('#tele-temp')
  const odoEl = root.querySelector('#tele-odo')
  const dirEl = root.querySelector('#tele-dir')

  if (!route || !trail || !car) return () => {}

  const radarSweep = root.querySelector('#radar-sweep')
  const radarBlips = [...root.querySelectorAll('.radar-blip')].map((el) => ({
    el,
    angle: Number(el.dataset.angle) || 0,
    age: 999,
  }))
  const zones = [...root.querySelectorAll('.zone-group')].map((el) => ({
    el,
    cx: Number(el.dataset.cx),
    cy: Number(el.dataset.cy),
    r: Number(el.dataset.r),
  }))
  let lastSweep = -1

  const total = route.getTotalLength()
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  let raf = 0
  let start = performance.now()
  let odo = 48231

  /* ---- 3D tilt follows pointer (no click) ---- */
  const stage = root.querySelector('.track-stage') || board?.parentElement
  let rotX = 12
  let rotY = -10
  let targetX = rotX
  let targetY = rotY
  let hovering = false
  let autoTilt = true

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

  const applyTransform = () => {
    if (!board) return
    board.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`
  }
  applyTransform()

  const tiltFromPointer = (clientX, clientY) => {
    const el = board
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width < 1 || rect.height < 1) return
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1
    const ny = ((clientY - rect.top) / rect.height) * 2 - 1
    targetY = clamp(nx * 28, -36, 36)
    targetX = clamp(12 - ny * 18, -6, 32)
    autoTilt = false
    hovering = true
    board.classList.add('is-tilting')
  }

  const onPointerMove = (event) => {
    tiltFromPointer(event.clientX, event.clientY)
  }

  const onPointerLeave = () => {
    hovering = false
    board?.classList.remove('is-tilting')
    targetX = 12
    targetY = -10
    autoTilt = true
  }

  stage?.addEventListener('pointermove', onPointerMove)
  stage?.addEventListener('pointerleave', onPointerLeave)

  const wrap = (len) => {
    const l = len % total
    return l < 0 ? l + total : l
  }

  const pointAt = (t) => {
    const len = wrap((((t % 1) + 1) % 1) * total)
    const p = route.getPointAtLength(len)
    const look = route.getPointAtLength(wrap(len + 10))
    return { p, look, len }
  }

  const trailFrom = (len) => {
    const trailLen = total * 0.32
    const steps = 36
    let d = ''
    for (let i = 0; i <= steps; i += 1) {
      const l = wrap(len - trailLen + (trailLen * i) / steps)
      const pt = route.getPointAtLength(l)
      d += `${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)} `
    }
    return d.trim()
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')

  const tick = (now) => {
    raf = requestAnimationFrame(tick)
    const elapsed = (now - start) / 1000

    // smooth rotate toward targets
    rotX += (targetX - rotX) * 0.16
    rotY += (targetY - rotY) * 0.16
    if (!hovering && autoTilt && !reduce.matches) {
      targetX = 12 + Math.sin(elapsed * 0.35) * 3
      targetY = -10 + Math.cos(elapsed * 0.28) * 5
    }
    applyTransform()

    const speed = reduce.matches ? 0 : 0.028
    const t = elapsed * speed
    const { p, look, len } = pointAt(t)
    const angle = (Math.atan2(look.y - p.y, look.x - p.x) * 180) / Math.PI

    car.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${angle})`)
    trail.setAttribute('d', trailFrom(len))

    if (!reduce.matches) {
      const sweep = (elapsed * 72) % 360
      if (radarSweep) radarSweep.setAttribute('transform', `rotate(${sweep})`)

      // ping dots as the soft sweep passes them, then fade out
      const dt = Math.min(0.05, 1 / 60)
      for (const blip of radarBlips) {
        const crossed =
          lastSweep >= 0 &&
          ((lastSweep > sweep && (blip.angle >= lastSweep || blip.angle <= sweep)) ||
            (lastSweep <= blip.angle && blip.angle <= sweep))
        if (crossed) blip.age = 0
        else blip.age += dt

        const life = 1.35
        const tFade = Math.min(1, blip.age / life)
        const opacity = blip.age > life ? 0 : (1 - tFade) * (1 - tFade)
        const scale = 0.75 + opacity * 0.55
        blip.el.style.opacity = opacity.toFixed(3)
        blip.el.style.transform = `scale(${scale.toFixed(3)})`
      }
      lastSweep = sweep
    }

    for (const zone of zones) {
      const dx = p.x - zone.cx
      const dy = p.y - zone.cy
      const inside = dx * dx + dy * dy <= zone.r * zone.r
      zone.el.classList.toggle('is-active', inside)
    }

    const kmh = 62 + Math.round((Math.sin(elapsed * 1.4) + 1) * 12)
    const fuel = 30 + Math.sin(elapsed * 0.2) * 4
    const battery = 13.8 + Math.sin(elapsed * 0.35) * 0.4
    const temp = 30 + Math.sin(elapsed * 0.5) * 1.5
    odo += reduce.matches ? 0 : 0.012

    if (speedEl) speedEl.textContent = String(kmh)
    if (fuelEl) fuelEl.textContent = fuel.toFixed(1)
    if (fuelBar) fuelBar.style.width = `${Math.max(18, Math.min(92, fuel * 1.8))}%`
    if (batteryEl) batteryEl.textContent = battery.toFixed(1)
    if (tempEl) tempEl.textContent = temp.toFixed(1)
    if (odoEl) {
      odoEl.textContent = odo.toLocaleString('en-US', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })
    }
    if (dirEl) {
      const idx = Math.round((((angle % 360) + 360) % 360) / 45) % 8
      dirEl.textContent = dirs[idx]
    }
  }

  raf = requestAnimationFrame(tick)

  return () => {
    cancelAnimationFrame(raf)
    stage?.removeEventListener('pointermove', onPointerMove)
    stage?.removeEventListener('pointerleave', onPointerLeave)
  }
}
