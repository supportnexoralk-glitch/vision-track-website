import sharp from 'sharp'

const { data, info } = await sharp('public/assets/sections/laptop-open-angle.jpg')
  .raw()
  .ensureAlpha()
  .toBuffer({ resolveWithObject: true })

const W = info.width
const H = info.height

function lum(x, y) {
  x = Math.round(x)
  y = Math.round(y)
  if (x < 0 || y < 0 || x >= W || y >= H) return 0
  const i = (y * W + x) * 4
  return 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
}

// Screen content is light; bezel is very dark. Walk from center until we hit dark bezel.
const cx = 800
const cy = 300

function findEdge(dx, dy, maxSteps = 500) {
  let x = cx
  let y = cy
  let lastBright = { x: cx, y: cy }
  for (let s = 0; s < maxSteps; s += 1) {
    x += dx
    y += dy
    const L = lum(x, y)
    if (L > 90) {
      lastBright = { x: Math.round(x), y: Math.round(y) }
    }
    // bezel / outside: dark
    if (L < 55 && s > 40) {
      return lastBright
    }
  }
  return lastBright
}

// Cast many rays; collect bright-edge points
const edgePts = []
for (let a = 0; a < 360; a += 2) {
  const rad = (a * Math.PI) / 180
  edgePts.push(findEdge(Math.cos(rad), Math.sin(rad)))
}

// Estimate corners as extremes in diagonal directions
function extreme(scoreFn) {
  let best = edgePts[0]
  let bestScore = -Infinity
  for (const p of edgePts) {
    const s = scoreFn(p)
    if (s > bestScore) {
      bestScore = s
      best = p
    }
  }
  return best
}

const tl = extreme((p) => -p.x - p.y)
const tr = extreme((p) => p.x - p.y)
const br = extreme((p) => p.x + p.y)
const bl = extreme((p) => -p.x + p.y)

console.log({ tl, tr, br, bl, sampleEdges: edgePts.filter((_, i) => i % 30 === 0) })

// Also compute convex-ish top/bottom edge by y extremes for left and right halves
const leftHalf = edgePts.filter((p) => p.x < cx)
const rightHalf = edgePts.filter((p) => p.x >= cx)
const topLeft = leftHalf.reduce((a, p) => (p.y < a.y ? p : a), leftHalf[0])
const topRight = rightHalf.reduce((a, p) => (p.y < a.y ? p : a), rightHalf[0])
const botLeft = leftHalf.reduce((a, p) => (p.y > a.y ? p : a), leftHalf[0])
const botRight = rightHalf.reduce((a, p) => (p.y > a.y ? p : a), rightHalf[0])
console.log({ topLeft, topRight, botLeft, botRight })

const dots = edgePts
  .map((p) => `<circle cx="${p.x}" cy="${p.y}" r="2" fill="#00ff88"/>`)
  .join('')

const corners = [
  ['TL', tl],
  ['TR', tr],
  ['BR', br],
  ['BL', bl],
]
  .map(
    ([label, p]) =>
      `<circle cx="${p.x}" cy="${p.y}" r="10" fill="#ff2bd6"/><text x="${p.x + 12}" y="${p.y + 5}" fill="#ff2bd6" font-size="22" font-family="Arial" font-weight="700">${label} ${p.x},${p.y}</text>`,
  )
  .join('')

const alt = [
  ['aTL', topLeft],
  ['aTR', topRight],
  ['aBR', botRight],
  ['aBL', botLeft],
]
  .map(
    ([label, p]) =>
      `<circle cx="${p.x}" cy="${p.y}" r="8" fill="#fff"/><text x="${p.x + 12}" y="${p.y - 8}" fill="#fff" font-size="18" font-family="Arial">${label} ${p.x},${p.y}</text>`,
  )
  .join('')

const poly = `<polygon points="${tl.x},${tl.y} ${tr.x},${tr.y} ${br.x},${br.y} ${bl.x},${bl.y}" fill="#ff2bd622" stroke="#ff2bd6" stroke-width="2"/>`
const poly2 = `<polygon points="${topLeft.x},${topLeft.y} ${topRight.x},${topRight.y} ${botRight.x},${botRight.y} ${botLeft.x},${botLeft.y}" fill="#00e5ff22" stroke="#00e5ff" stroke-width="2"/>`

await sharp('public/assets/sections/laptop-open-angle.jpg')
  .composite([
    {
      input: Buffer.from(
        `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${dots}${poly}${poly2}${corners}${alt}</svg>`,
      ),
      top: 0,
      left: 0,
    },
  ])
  .png()
  .toFile('public/assets/sections/_debug-detect.png')

console.log('wrote _debug-detect.png')
