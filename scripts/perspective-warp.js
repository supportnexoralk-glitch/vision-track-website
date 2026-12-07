import sharp from 'sharp'
import fs from 'fs'

function solveHomography(tl, tr, br, bl) {
  const src = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]
  const dst = [tl, tr, br, bl]
  const A = []
  const b = []
  for (let i = 0; i < 4; i += 1) {
    const [x, y] = src[i]
    const { x: X, y: Y } = dst[i]
    A.push([x, y, 1, 0, 0, 0, -x * X, -y * X])
    b.push(X)
    A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y])
    b.push(Y)
  }
  return [...gaussianSolve(A, b), 1]
}

function gaussianSolve(A, b) {
  const n = b.length
  const M = A.map((row, i) => [...row, b[i]])
  for (let col = 0; col < n; col += 1) {
    let pivot = col
    for (let r = col + 1; r < n; r += 1) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r
    }
    ;[M[col], M[pivot]] = [M[pivot], M[col]]
    const div = M[col][col] || 1e-12
    for (let c = col; c <= n; c += 1) M[col][c] /= div
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue
      const f = M[r][col]
      for (let c = col; c <= n; c += 1) M[r][c] -= f * M[col][c]
    }
  }
  return M.map((row) => row[n])
}

function applyH(H, u, v) {
  const w = H[6] * u + H[7] * v + H[8]
  return {
    x: (H[0] * u + H[1] * v + H[2]) / w,
    y: (H[3] * u + H[4] * v + H[5]) / w,
  }
}

function invertH(H) {
  const [a, b, c, d, e, f, g, h, i] = H
  const A = e * i - f * h
  const B = c * h - b * i
  const C = b * f - c * e
  const D = f * g - d * i
  const E = a * i - c * g
  const F = c * d - a * f
  const G = d * h - e * g
  const Hh = b * g - a * h
  const I = a * e - b * d
  const det = a * A + b * D + c * G
  const s = 1 / (det || 1e-12)
  return [A * s, B * s, C * s, D * s, E * s, F * s, G * s, Hh * s, I * s]
}

function sample(src, w, h, sx, sy) {
  if (sx < 0 || sy < 0 || sx >= w - 1 || sy >= h - 1) return null
  const x0 = Math.floor(sx)
  const y0 = Math.floor(sy)
  const x1 = x0 + 1
  const y1 = y0 + 1
  const fx = sx - x0
  const fy = sy - y0
  const out = [0, 0, 0, 0]
  for (let c = 0; c < 4; c += 1) {
    const v00 = src[(y0 * w + x0) * 4 + c]
    const v10 = src[(y0 * w + x1) * 4 + c]
    const v01 = src[(y1 * w + x0) * 4 + c]
    const v11 = src[(y1 * w + x1) * 4 + c]
    out[c] = Math.round(
      v00 * (1 - fx) * (1 - fy) +
        v10 * fx * (1 - fy) +
        v01 * (1 - fx) * fy +
        v11 * fx * fy,
    )
  }
  return out
}

function warpToQuad(srcBuf, srcW, srcH, W, H, tl, tr, br, bl, alpha = 255) {
  const Hfwd = solveHomography(tl, tr, br, bl)
  const Hinv = invertH(Hfwd)
  const xs = [tl.x, tr.x, br.x, bl.x]
  const ys = [tl.y, tr.y, br.y, bl.y]
  const minX = Math.max(0, Math.floor(Math.min(...xs)) - 1)
  const maxX = Math.min(W - 1, Math.ceil(Math.max(...xs)) + 1)
  const minY = Math.max(0, Math.floor(Math.min(...ys)) - 1)
  const maxY = Math.min(H - 1, Math.ceil(Math.max(...ys)) + 1)
  const out = Buffer.alloc(W * H * 4)

  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const uv = applyH(Hinv, x, y)
      if (uv.x < 0 || uv.y < 0 || uv.x > 1 || uv.y > 1) continue
      const edge = Math.min(uv.x, uv.y, 1 - uv.x, 1 - uv.y)
      const feather = Math.max(0, Math.min(1, edge / 0.004))
      const rgba = sample(srcBuf, srcW, srcH, uv.x * (srcW - 1), uv.y * (srcH - 1))
      if (!rgba) continue
      const di = (y * W + x) * 4
      // slight darken so UI sits in the glass
      out[di] = Math.round(rgba[0] * 0.96)
      out[di + 1] = Math.round(rgba[1] * 0.97)
      out[di + 2] = Math.round(rgba[2] * 0.99)
      out[di + 3] = Math.round(alpha * feather * (rgba[3] / 255))
    }
  }
  return out
}

// Angled MacBook Pro (slight 3/4) — primary marketing mockup
const laptopSrc = 'public/assets/sections/_ang-0.jpg'
const laptopPath = 'public/assets/sections/laptop-open-angle.jpg'
fs.copyFileSync(laptopSrc, laptopPath)

const outPath = 'public/assets/sections/demo-laptop-real.png'
const laptopMeta = await sharp(laptopPath).metadata()
const W = laptopMeta.width
const H = laptopMeta.height

// Full LCD glass (inside black bezel) for _ang-0 @ 1600x1023 — must cover menu bar + dock
const tl = { x: 468, y: 185 }
const tr = { x: 1205, y: 200 }
const br = { x: 1230, y: 722 }
const bl = { x: 442, y: 708 }

const screenSvg = fs.readFileSync('public/assets/sections/demo-screen.svg')
const screen = await sharp(screenSvg, { density: 240 })
  .resize(1600, 1000, { fit: 'fill' })
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })

const warped = warpToQuad(
  screen.data,
  screen.info.width,
  screen.info.height,
  W,
  H,
  tl,
  tr,
  br,
  bl,
  255,
)

const shadowFlat = await sharp({
  create: {
    width: 24,
    height: 24,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 1 },
  },
})
  .raw()
  .toBuffer({ resolveWithObject: true })

const shadow = warpToQuad(
  shadowFlat.data,
  shadowFlat.info.width,
  shadowFlat.info.height,
  W,
  H,
  { x: tl.x + 6, y: tl.y + 10 },
  { x: tr.x + 8, y: tr.y + 10 },
  { x: br.x + 10, y: br.y + 14 },
  { x: bl.x + 6, y: bl.y + 14 },
  70,
)

const shadowImg = await sharp(shadow, { raw: { width: W, height: H, channels: 4 } })
  .blur(6)
  .png()
  .toBuffer()

const uiImg = await sharp(warped, { raw: { width: W, height: H, channels: 4 } })
  .png()
  .toBuffer()

// Soft glass glare
const glareSvg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.14"/>
      <stop offset="35%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="100%" stop-color="#67e8f9" stop-opacity="0.04"/>
    </linearGradient>
  </defs>
  <polygon points="${tl.x},${tl.y} ${tr.x},${tr.y} ${br.x},${br.y} ${bl.x},${bl.y}" fill="url(#g)"/>
</svg>`

await sharp(laptopPath)
  .composite([
    { input: shadowImg, blend: 'over' },
    { input: uiImg, blend: 'over' },
    { input: Buffer.from(glareSvg), blend: 'over' },
  ])
  .png()
  .toFile(outPath)

// Also keep the clean desk front mockup as an alternate asset
const deskPath = 'public/assets/sections/laptop-macbook-desk.jpg'
if (fs.existsSync('public/assets/sections/_cand-laptop-1.jpg') && !fs.existsSync(deskPath)) {
  fs.copyFileSync('public/assets/sections/_cand-laptop-1.jpg', deskPath)
}

console.log('wrote angled Vision Track laptop mockup', outPath, `${W}x${H}`)
