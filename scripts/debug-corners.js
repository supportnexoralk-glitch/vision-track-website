import sharp from 'sharp'

const W = 1600
const H = 1067

const old = {
  A: { x: W * 0.325, y: H * 0.175 },
  B: { x: W * 0.715, y: H * 0.145 },
  C: { x: W * 0.74, y: H * 0.475 },
  D: { x: W * 0.295, y: H * 0.495 },
}

const candidates = {
  A: { x: 540, y: 165 },
  B: { x: 1060, y: 150 },
  C: { x: 1095, y: 430 },
  D: { x: 505, y: 450 },
}

function mark(c, color) {
  const pts = Object.entries(c)
  const circles = pts
    .map(
      ([k, p]) =>
        `<circle cx="${p.x}" cy="${p.y}" r="10" fill="${color}"/><text x="${p.x + 14}" y="${p.y + 5}" fill="${color}" font-size="28" font-family="Arial" font-weight="700">${k}</text>`,
    )
    .join('')
  const { A: tl, B: tr, C: br, D: bl } = c
  const poly = `<polygon points="${tl.x},${tl.y} ${tr.x},${tr.y} ${br.x},${br.y} ${bl.x},${bl.y}" fill="${color}33" stroke="${color}" stroke-width="3"/>`
  return circles + poly
}

const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${mark(old, '#ff00aa')}${mark(candidates, '#00ff88')}</svg>`

await sharp('public/assets/sections/laptop-open-angle.jpg')
  .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
  .png()
  .toFile('public/assets/sections/_debug-corners.png')

console.log('wrote public/assets/sections/_debug-corners.png')
