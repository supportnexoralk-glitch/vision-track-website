import sharp from 'sharp'
import fs from 'fs'

// Keep a backup of the original once
const srcPath = 'public/assets/vision-track-logo.png'
const bakPath = 'public/assets/vision-track-logo-source.png'
if (!fs.existsSync(bakPath)) {
  fs.copyFileSync(srcPath, bakPath)
}

const source = fs.existsSync(bakPath) ? bakPath : srcPath
const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
const out = Buffer.alloc(data.length)

for (let i = 0; i < data.length; i += 4) {
  const r = data[i]
  const g = data[i + 1]
  const b = data[i + 2]
  const a = data[i + 3]

  if (a < 8) {
    out[i] = 0
    out[i + 1] = 0
    out[i + 2] = 0
    out[i + 3] = 0
    continue
  }

  // leftover light pad fringe -> transparent
  if (r > 210 && g > 210 && b > 210) {
    out[i] = 0
    out[i + 1] = 0
    out[i + 2] = 0
    out[i + 3] = 0
    continue
  }

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2 / 255
  const t = Math.min(1, Math.max(0, (l - 0.02) / 0.55))

  // bright brand purple gradient (readable on dark UI)
  let nr = Math.round(140 + t * 95) // ~140..235
  let ng = Math.round(100 + t * 110) // ~100..210
  let nb = Math.round(255)

  nr = Math.min(255, Math.round(nr * 0.85 + r * 0.4))
  ng = Math.min(255, Math.round(ng * 0.85 + g * 0.28))
  nb = Math.min(255, Math.round(nb * 0.8 + b * 0.45))

  let na = a
  if (max < 24 && a < 160) na = Math.round(a * 0.25)

  out[i] = nr
  out[i + 1] = ng
  out[i + 2] = nb
  out[i + 3] = na
}

const bright = await sharp(out, {
  raw: { width: info.width, height: info.height, channels: 4 },
}).png().toBuffer()

await sharp(bright)
  .trim({ threshold: 12 })
  .png()
  .toFile(srcPath)

const meta = await sharp(srcPath).metadata()
console.log('saved transparent bright logo', meta.width, 'x', meta.height, 'alpha=', meta.hasAlpha)
