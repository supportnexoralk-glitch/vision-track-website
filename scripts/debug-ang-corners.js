import sharp from 'sharp'

const W = 1600
const H = 1023

// Wider guess set covering center-right where the laptop actually sits
const candidates = [
  {
    name: 'A',
    color: '#ff2bd6',
    tl: { x: 455, y: 175 },
    tr: { x: 1220, y: 195 },
    br: { x: 1245, y: 730 },
    bl: { x: 430, y: 715 },
  },
  {
    name: 'B',
    color: '#00ff88',
    tl: { x: 480, y: 190 },
    tr: { x: 1190, y: 205 },
    br: { x: 1215, y: 710 },
    bl: { x: 455, y: 700 },
  },
  {
    name: 'C',
    color: '#00e5ff',
    tl: { x: 500, y: 200 },
    tr: { x: 1165, y: 215 },
    br: { x: 1190, y: 695 },
    bl: { x: 480, y: 685 },
  },
]

function mark(c) {
  const { tl, tr, br, bl, color, name } = c
  return `
    <polygon points="${tl.x},${tl.y} ${tr.x},${tr.y} ${br.x},${br.y} ${bl.x},${bl.y}" fill="${color}22" stroke="${color}" stroke-width="2"/>
    <circle cx="${tl.x}" cy="${tl.y}" r="7" fill="${color}"/><text x="${tl.x + 10}" y="${tl.y}" fill="${color}" font-size="18" font-family="Arial" font-weight="700">${name}-TL ${tl.x},${tl.y}</text>
    <circle cx="${tr.x}" cy="${tr.y}" r="7" fill="${color}"/><text x="${tr.x - 160}" y="${tr.y}" fill="${color}" font-size="18" font-family="Arial" font-weight="700">${name}-TR ${tr.x},${tr.y}</text>
    <circle cx="${br.x}" cy="${br.y}" r="7" fill="${color}"/><text x="${br.x - 160}" y="${br.y + 20}" fill="${color}" font-size="18" font-family="Arial" font-weight="700">${name}-BR ${br.x},${br.y}</text>
    <circle cx="${bl.x}" cy="${bl.y}" r="7" fill="${color}"/><text x="${bl.x + 10}" y="${bl.y + 20}" fill="${color}" font-size="18" font-family="Arial" font-weight="700">${name}-BL ${bl.x},${bl.y}</text>
  `
}

const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${candidates.map(mark).join('')}</svg>`

await sharp('public/assets/sections/_ang-0.jpg')
  .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
  .png()
  .toFile('public/assets/sections/_debug-ang.png')

console.log('wrote _debug-ang.png')
