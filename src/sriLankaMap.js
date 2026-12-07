import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import outline from './lk-outline.json'

const SURFACE_Y = 8.6
const TRAIL_LEN = 90

function makeShape(points) {
  const shape = new THREE.Shape()
  points.forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, -y)
    else shape.lineTo(x, -y)
  })
  shape.closePath()
  return shape
}

function getBounds(points) {
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  points.forEach(([x, y]) => {
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minY = Math.min(minY, y)
    maxY = Math.max(maxY, y)
  })
  return { minX, maxX, minY, maxY, w: maxX - minX, h: maxY - minY }
}

function createIslandGeometry(points) {
  const geometry = new THREE.ExtrudeGeometry(makeShape(points), {
    depth: 6,
    bevelEnabled: true,
    bevelThickness: 0.6,
    bevelSize: 0.45,
    bevelSegments: 1,
    curveSegments: 4,
  })
  geometry.rotateX(-Math.PI / 2)
  geometry.computeVertexNormals()
  return geometry
}

/** Clean quiet map — land + soft roads only (no diagram lines) */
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

function createPinTexture(hex = '#c62828') {
  const w = 256
  const h = 320
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, w, h)

  // tip sits exactly at bottom-center so sprite center (0.5, 0) pins to ground
  ctx.save()
  ctx.translate(w / 2, 18)
  ctx.beginPath()
  ctx.moveTo(0, 286)
  ctx.bezierCurveTo(-72, 190, -82, 78, -82, 78)
  ctx.arc(0, 78, 82, Math.PI, 0, false)
  ctx.bezierCurveTo(82, 78, 72, 190, 0, 286)
  ctx.closePath()

  const fill = ctx.createLinearGradient(-82, 0, 82, 0)
  fill.addColorStop(0, '#8e1b1b')
  fill.addColorStop(0.48, hex)
  fill.addColorStop(1, '#6f1212')
  ctx.fillStyle = fill
  ctx.shadowColor = 'rgba(0,0,0,0.35)'
  ctx.shadowBlur = 12
  ctx.shadowOffsetY = 4
  ctx.fill()
  ctx.shadowColor = 'transparent'

  // center hole
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.arc(0, 78, 32, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

function createWaveRing(color) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 1.05, 48),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  )
  ring.rotation.x = -Math.PI / 2
  return ring
}

/** Red map pin + pulsing ground waves (like the reference) */
function createMapPinMarker(color = 0xc62828) {
  const group = new THREE.Group()
  const texture = createPinTexture('#d32f2f')

  const pin = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  )
  // aspect ~ 256/320
  pin.scale.set(6.4, 8, 1)
  pin.position.y = 0.05
  pin.center.set(0.5, 0)

  const waves = [0, 1, 2].map((i) => {
    const wave = createWaveRing(color)
    wave.userData.phase = i / 3
    group.add(wave)
    return wave
  })

  const tip = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 20),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  )
  tip.rotation.x = -Math.PI / 2
  tip.position.y = 0.05

  group.add(pin, tip)
  group.userData = { pin, waves, tip, texture }
  return group
}

/** Beige sedan similar to Google Maps tracking car */
function createCar() {
  const group = new THREE.Group()
  const paint = new THREE.MeshStandardMaterial({
    color: 0xc4a574,
    metalness: 0.35,
    roughness: 0.45,
  })
  const dark = new THREE.MeshStandardMaterial({
    color: 0x2a2a2a,
    metalness: 0.5,
    roughness: 0.4,
  })
  const glass = new THREE.MeshStandardMaterial({
    color: 0x7ec8e3,
    metalness: 0.3,
    roughness: 0.15,
    transparent: true,
    opacity: 0.85,
  })

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.5, 3.1), paint)
  chassis.position.y = 1.15

  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.45, 2.9), paint)
  hood.position.set(1.7, 1.95, 0)

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.35, 2.85), paint)
  cabin.position.set(-0.35, 2.45, 0)

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.1, 2.55), glass)
  windshield.position.set(1.05, 2.45, 0)
  windshield.rotation.z = -0.35

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.0, 2.55), glass)
  rearGlass.position.set(-1.7, 2.4, 0)
  rearGlass.rotation.z = 0.35

  const wheelGeo = new THREE.CylinderGeometry(0.7, 0.7, 0.45, 16)
  const wheels = [
    [1.8, 0.7, 1.45],
    [1.8, 0.7, -1.45],
    [-1.9, 0.7, 1.45],
    [-1.9, 0.7, -1.45],
  ].map(([x, y, z]) => {
    const w = new THREE.Mesh(wheelGeo, dark)
    w.rotation.z = Math.PI / 2
    w.position.set(x, y, z)
    return w
  })

  group.add(chassis, hood, cabin, windshield, rearGlass, ...wheels)
  return group
}

function createTrail(colorHex) {
  const positions = new Float32Array(TRAIL_LEN * 3)
  const colors = new Float32Array(TRAIL_LEN * 3)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.setDrawRange(0, 0)

  const c = new THREE.Color(colorHex)
  const material = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })

  const line = new THREE.Line(geometry, material)
  line.frustumCulled = false

  // soft glow dots along the same trail for a thicker fade feel
  const pointMat = new THREE.PointsMaterial({
    size: 4.2,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  })
  const points = new THREE.Points(geometry, pointMat)
  points.frustumCulled = false

  const group = new THREE.Group()
  group.add(line, points)
  group.userData = { positions, colors, base: c, history: [], geometry }
  return group
}

function pushTrail(trail, x, y, z) {
  const { history, positions, colors, base } = trail.userData
  history.push(new THREE.Vector3(x, y, z))
  if (history.length > TRAIL_LEN) history.shift()

  for (let i = 0; i < history.length; i += 1) {
    const p = history[i]
    positions[i * 3] = p.x
    positions[i * 3 + 1] = p.y
    positions[i * 3 + 2] = p.z
    // fade toward the tail (older points)
    const t = i / Math.max(history.length - 1, 1)
    const fade = t * t
    colors[i * 3] = base.r * fade
    colors[i * 3 + 1] = base.g * fade
    colors[i * 3 + 2] = base.b * fade
  }

  const geo = trail.userData.geometry
  geo.attributes.position.needsUpdate = true
  geo.attributes.color.needsUpdate = true
  geo.setDrawRange(0, history.length)
  geo.computeBoundingSphere()
}

function buildRoute(points) {
  const vectors = points.map(([x, z]) => new THREE.Vector3(x, SURFACE_Y + 0.55, z))
  return new THREE.CatmullRomCurve3(vectors, false, 'catmullrom', 0.15)
}

/** Extra waypoints so cars glide along a natural direction */
function smoothPath(points, bends = 1) {
  if (points.length < 2) return points
  const out = [points[0]]
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x1, z1] = points[i]
    const [x2, z2] = points[i + 1]
    const dx = x2 - x1
    const dz = z2 - z1
    const len = Math.hypot(dx, dz) || 1
    const nx = -dz / len
    const nz = dx / len
    for (let b = 1; b <= bends; b += 1) {
      const t = b / (bends + 1)
      const side = b % 2 === 0 ? -1 : 1
      const amp = len * 0.12 * side
      out.push([x1 + dx * t + nx * amp, z1 + dz * t + nz * amp])
    }
    out.push([x2, z2])
  }
  return out
}

export function initSriLankaMap(container) {
  if (!container) return () => {}

  const width = () => Math.max(container.clientWidth, 1)
  const height = () => Math.max(container.clientHeight, 1)

  const scene = new THREE.Scene()
  const fog = new THREE.FogExp2(0x7ea8c0, 0.0022)
  scene.fog = fog

  const camera = new THREE.PerspectiveCamera(40, width() / height(), 0.1, 800)
  camera.position.set(30, 145, 155)

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(width(), height())
  renderer.setClearColor(0x000000, 0)
  Object.assign(renderer.domElement.style, {
    width: '100%',
    height: '100%',
    display: 'block',
    touchAction: 'none',
  })
  renderer.domElement.setAttribute(
    'aria-label',
    'Interactive 3D Sri Lanka map with live vehicle tracking. Drag or swipe to rotate.',
  )
  container.appendChild(renderer.domElement)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.085
  controls.enablePan = false
  controls.minDistance = 110
  controls.maxDistance = 280
  controls.minPolarAngle = 0.35
  controls.maxPolarAngle = Math.PI / 2.05
  controls.autoRotate = true
  controls.autoRotateSpeed = 0.28
  controls.target.set(0, 6, 5)
  controls.update()

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let userInteracting = false
  let resumeTimer = 0
  const pauseAuto = () => {
    userInteracting = true
    controls.autoRotate = false
    window.clearTimeout(resumeTimer)
  }
  const maybeResume = () => {
    window.clearTimeout(resumeTimer)
    resumeTimer = window.setTimeout(() => {
      userInteracting = false
      if (!reduceMotion.matches) controls.autoRotate = true
    }, 2600)
  }
  controls.addEventListener('start', pauseAuto)
  controls.addEventListener('end', maybeResume)

  scene.add(new THREE.AmbientLight(0xffffff, 0.85))
  const key = new THREE.DirectionalLight(0xffffff, 1.05)
  key.position.set(55, 120, 45)
  const fill = new THREE.DirectionalLight(0xd7ecff, 0.55)
  fill.position.set(-70, 50, -35)
  const hemi = new THREE.HemisphereLight(0xd9eefc, 0xb9a88a, 0.55)
  scene.add(key, fill, hemi)

  const islandGroup = new THREE.Group()
  islandGroup.rotation.x = -0.38
  scene.add(islandGroup)

  const geometry = createIslandGeometry(outline.points)

  // terrain sides / thickness
  const sideMaterial = new THREE.MeshStandardMaterial({
    color: 0x9a917c,
    roughness: 0.92,
    metalness: 0.04,
  })
  const island = new THREE.Mesh(geometry, sideMaterial)
  // keep the solid base clearly below the map plane
  island.position.y = -2.2
  islandGroup.add(island)

  // real map surface (roads + city labels) — must sit above extrusion top
  const mapTop = createMapPlane(outline.points, outline.pins)
  islandGroup.add(mapTop)
  const mapTexture = mapTop.userData.texture

  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, 22),
    new THREE.LineBasicMaterial({
      color: 0x6d8ea3,
      transparent: true,
      opacity: 0.28,
    }),
  )
  islandGroup.add(edges)

  // ocean disc under island
  const ocean = new THREE.Mesh(
    new THREE.CircleGeometry(120, 64),
    new THREE.MeshStandardMaterial({
      color: 0x7eb6d4,
      roughness: 0.85,
      metalness: 0.05,
      transparent: true,
      opacity: 0.55,
    }),
  )
  ocean.rotation.x = -Math.PI / 2
  ocean.position.y = -2
  islandGroup.add(ocean)

  const byName = Object.fromEntries(outline.pins.map((p) => [p.name, p]))

  // 2 cars only — clean direction of travel, trail shows the path
  const routeDefs = [
    {
      speed: 0.028,
      path: ['Jaffna', 'Colombo', 'Piliyandala', 'Galle'],
    },
    {
      speed: 0.024,
      path: ['Trincomalee', 'Kandy', 'Colombo', 'Galle'],
    },
  ]

  const TRAIL_RED = 0xe53935

  const vehicles = routeDefs.map((def, index) => {
    const cityPts = def.path
      .map((name) => byName[name])
      .filter(Boolean)
      .map((p) => [p.x, p.y])
    const pts = smoothPath(cityPts, 2)
    const curve = buildRoute(pts)

    const car = createCar()
    const marker = createMapPinMarker(0xc62828)
    marker.scale.setScalar(1.05)
    const trail = createTrail(TRAIL_RED)

    const unit = new THREE.Group()
    unit.add(car)
    marker.position.y = 3.15
    unit.add(marker)
    islandGroup.add(unit, trail)

    return {
      curve,
      unit,
      car,
      marker,
      trail,
      speed: def.speed,
      offset: index * 0.45,
    }
  })

  const grid = new THREE.GridHelper(260, 26, 0x9ec0d4, 0xb7d4e4)
  grid.position.y = -6
  if (Array.isArray(grid.material)) {
    grid.material.forEach((m) => {
      m.transparent = true
      m.opacity = 0.22
    })
  } else {
    grid.material.transparent = true
    grid.material.opacity = 0.22
  }
  scene.add(grid)

  const pos = new THREE.Vector3()
  const next = new THREE.Vector3()
  let raf = 0
  const clock = new THREE.Clock()

  const animate = () => {
    raf = requestAnimationFrame(animate)
    const t = clock.getElapsedTime()
    const motion = reduceMotion.matches ? 0 : 1

    const animateWaves = (marker, time, scaleBase) => {
      const waves = marker.userData.waves || []
      waves.forEach((wave) => {
        const cycle = (time * 0.85 + wave.userData.phase) % 1
        const s = 0.8 + cycle * 4.8
        wave.scale.set(s, s, s)
        wave.material.opacity = (1 - cycle) * 0.65
        wave.position.y = 0.08
      })
      if (marker.userData.pin) {
        marker.userData.pin.position.y = 0.05 + Math.sin(time * 3.2) * 0.12
      }
      marker.scale.setScalar(scaleBase)
    }

    vehicles.forEach((v) => {
      const u = ((t * v.speed * motion + v.offset) % 1 + 1) % 1
      v.curve.getPointAt(u, pos)
      // look slightly ahead so turning feels smooth
      const lookU = Math.min(u + 0.018, 0.999)
      v.curve.getPointAt(lookU, next)

      v.unit.position.copy(pos)
      const yaw = Math.atan2(next.x - pos.x, next.z - pos.z)
      v.car.rotation.y = yaw

      animateWaves(v.marker, t + v.offset * 4, 1.05)

      if (motion) {
        pushTrail(v.trail, pos.x, pos.y + 0.45, pos.z)
      }
    })

    if (!userInteracting && motion) {
      islandGroup.position.y = Math.sin(t * 0.55) * 0.25
    }

    controls.update()
    renderer.render(scene, camera)
  }
  animate()

  const onResize = () => {
    const w = width()
    const h = height()
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
  }
  const ro = new ResizeObserver(onResize)
  ro.observe(container)

  const syncMotion = () => {
    controls.autoRotate = !reduceMotion.matches && !userInteracting
  }
  reduceMotion.addEventListener?.('change', syncMotion)
  syncMotion()

  return () => {
    cancelAnimationFrame(raf)
    window.clearTimeout(resumeTimer)
    ro.disconnect()
    controls.dispose()
    geometry.dispose()
    sideMaterial.dispose()
    mapTexture?.dispose()
    mapTop.geometry.dispose()
    mapTop.material.dispose()
    edges.geometry.dispose()
    edges.material.dispose()
    ocean.geometry.dispose()
    ocean.material.dispose()
    islandGroup.traverse((child) => {
      if (child.geometry) child.geometry.dispose()
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose())
        else child.material.dispose()
      }
    })
    renderer.dispose()
    renderer.domElement.remove()
  }
}
