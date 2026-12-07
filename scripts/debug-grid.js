import sharp from 'sharp'

const W = 1600
const H = 1067

// Dense labeled grid over screen region for manual corner picking
const labels = []
for (let y = 120; y <= 480; y += 30) {
  for (let x = 500; x <= 1120; x += 40) {
    labels.push(
      `<circle cx="${x}" cy="${y}" r="2.5" fill="#ff2bd6"/><text x="${x + 3}" y="${y - 3}" fill="#ff2bd6" font-size="9" font-family="Arial">${x},${y}</text>`,
    )
  }
}

// Also draw thicker candidates we think might be corners
const guesses = [
  [560, 160],
  [1045, 145],
  [1085, 425],
  [520, 445],
  [575, 175],
  [1030, 160],
  [1070, 410],
  [535, 430],
  [590, 180],
  [1020, 165],
  [1055, 400],
  [550, 420],
]

guesses.forEach(([x, y], i) => {
  labels.push(
    `<circle cx="${x}" cy="${y}" r="7" fill="#00ff88" stroke="#000" stroke-width="1"/><text x="${x + 8}" y="${y + 4}" fill="#00ff88" stroke="#000" stroke-width="0.4" font-size="14" font-family="Arial" font-weight="700">G${i} ${x},${y}</text>`,
  )
})

const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${labels.join('')}</svg>`

await sharp('public/assets/sections/laptop-open-angle.jpg')
  .extract({ left: 480, top: 100, width: 700, height: 420 })
  .composite([
    {
      input: await sharp(Buffer.from(svg))
        .extract({ left: 480, top: 100, width: 700, height: 420 })
        .png()
        .toBuffer(),
      top: 0,
      left: 0,
    },
  ])
  .png()
  .toFile('public/assets/sections/_debug-grid.png')

console.log('wrote _debug-grid.png')
