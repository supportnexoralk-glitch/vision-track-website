import fs from 'fs'

const path = new URL('../src/sriLankaMap.js', import.meta.url)
let src = fs.readFileSync(path, 'utf8')
const start = src.indexOf('/** Google-Maps style Sri Lanka surface')
const end = src.indexOf('function createPinTexture')
if (start < 0 || end < 0) {
  console.error('markers not found', start, end)
  process.exit(1)
}

const replacement = `/** Clean quiet map — land + soft roads only (no diagram lines) */
function createMapPlane(points, pins) {
  const size = 1024
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const bounds = getBounds(points)
  const pad = 0.04
  const minX = bounds.minX - bounds.w * pad
  const maxX = bounds.maxX + bounds.w * pad
  const minY = bounds.minY - bounds.h * pad
  const maxY = bounds.maxY + bounds.h * pad
  const w = maxX - minX
  const h = maxY - minY

  const toUv = (x, y) => {
    const u = ((x - minX) / w) * size
    const v = ((y - minY) / h) * size
    return [u, v]
  }

  ctx.clearRect(0, 0, size, size)

  ctx.beginPath()
  points.forEach(([x, y], i) => {
    const [u, v] = toUv(x, y)
    if (i === 0) ctx.moveTo(u, v)
    else ctx.lineTo(u, v)
  })
  ctx.closePath()
  ctx.save()
  ctx.clip()

  ctx.fillStyle = '#e9e5d8'
  ctx.fillRect(0, 0, size, size)

  ;[
    ['#d5e5c0', 0.3, 0.32, 220],
    ['#c9dcaf', 0.58, 0.45, 190],
    ['#e4edcc', 0.42, 0.7, 210],
    ['#f2eee6', 0.7, 0.68, 150],
  ].forEach(([color, px, py, r]) => {
    const g = ctx.createRadialGradient(px * size, py * size, 8, px * size, py * size, r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'rgba(233,229,216,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(px * size, py * size, r, 0, Math.PI * 2)
    ctx.fill()
  })

  ctx.lineCap = 'round'
  for (let i = 0; i < 26; i += 1) {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'
    ctx.lineWidth = 1
    const y = ((i + 1) / 28) * size
    ctx.beginPath()
    ctx.moveTo(30, y + Math.sin(i) * 6)
    ctx.lineTo(size - 30, y + Math.cos(i * 1.2) * 5)
    ctx.stroke()
  }
  for (let i = 0; i < 18; i += 1) {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'
    ctx.lineWidth = 1
    const x = ((i + 1) / 20) * size
    ctx.beginPath()
    ctx.moveTo(x + Math.sin(i * 0.8) * 8, 30)
    ctx.lineTo(x + Math.cos(i) * 6, size - 30)
    ctx.stroke()
  }

  ctx.font = '600 18px Figtree, Arial, sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  pins.forEach((pin) => {
    const [u, v] = toUv(pin.x, pin.y)
    ctx.fillStyle = 'rgba(55, 65, 80, 0.5)'
    ctx.fillText(pin.name, u + 8, v)
  })

  ctx.restore()

  ctx.beginPath()
  points.forEach(([x, y], i) => {
    const [u, v] = toUv(x, y)
    if (i === 0) ctx.moveTo(u, v)
    else ctx.lineTo(u, v)
  })
  ctx.closePath()
  ctx.strokeStyle = '#7aa0b5'
  ctx.lineWidth = 3
  ctx.stroke()

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  texture.needsUpdate = true
  texture.flipY = true

  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: true,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
  )
  plane.rotation.x = -Math.PI / 2
  plane.position.set((minX + maxX) / 2, SURFACE_Y, (minY + maxY) / 2)
  plane.renderOrder = 3
  plane.userData.texture = texture
  return plane
}

`

src = src.slice(0, start) + replacement + src.slice(end)
fs.writeFileSync(path, src)
console.log('ok')
