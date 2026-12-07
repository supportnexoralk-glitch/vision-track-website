import sharp from 'sharp'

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
  const h = gaussianSolve(A, b)
  return [...h, 1]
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

const laptopPath = 'public/assets/sections/laptop-open-angle.jpg'
const meta = await sharp(laptopPath).metadata()
const W = meta.width
const H = meta.height

// Tuned inward from previous green quad
const tl = { x: 558, y: 185 }
const tr = { x: 1042, y: 170 }
const br = { x: 1072, y: 415 }
const bl = { x: 528, y: 432 }

const Hfwd = solveHomography(tl, tr, br, bl)
const Hinv = invertH(Hfwd)

const xs = [tl.x, tr.x, br.x, bl.x]
const ys = [tl.y, tr.y, br.y, bl.y]
const minX = Math.max(0, Math.floor(Math.min(...xs)) - 2)
const maxX = Math.min(W - 1, Math.ceil(Math.max(...xs)) + 2)
const minY = Math.max(0, Math.floor(Math.min(...ys)) - 2)
const maxY = Math.min(H - 1, Math.ceil(Math.max(...ys)) + 2)

const out = Buffer.alloc(W * H * 4)
for (let y = minY; y <= maxY; y += 1) {
  for (let x = minX; x <= maxX; x += 1) {
    const uv = applyH(Hinv, x, y)
    if (uv.x < 0 || uv.y < 0 || uv.x > 1 || uv.y > 1) continue
    const di = (y * W + x) * 4
    // magenta fill with checker so perspective is obvious
    const check = (Math.floor(uv.x * 8) + Math.floor(uv.y * 5)) % 2 === 0
    out[di] = check ? 255 : 40
    out[di + 1] = check ? 0 : 200
    out[di + 2] = check ? 180 : 255
    out[di + 3] = 180
  }
}

const markers = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <circle cx="${tl.x}" cy="${tl.y}" r="8" fill="#fff"/><text x="${tl.x + 10}" y="${tl.y}" fill="#fff" font-size="22">TL</text>
  <circle cx="${tr.x}" cy="${tr.y}" r="8" fill="#fff"/><text x="${tr.x + 10}" y="${tr.y}" fill="#fff" font-size="22">TR</text>
  <circle cx="${br.x}" cy="${br.y}" r="8" fill="#fff"/><text x="${br.x + 10}" y="${br.y}" fill="#fff" font-size="22">BR</text>
  <circle cx="${bl.x}" cy="${bl.y}" r="8" fill="#fff"/><text x="${bl.x + 10}" y="${bl.y}" fill="#fff" font-size="22">BL</text>
</svg>`

const overlay = await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer()

await sharp(laptopPath)
  .composite([
    { input: overlay, blend: 'over' },
    { input: Buffer.from(markers), top: 0, left: 0 },
  ])
  .png()
  .toFile('public/assets/sections/_debug-fill.png')

console.log('wrote _debug-fill.png')
