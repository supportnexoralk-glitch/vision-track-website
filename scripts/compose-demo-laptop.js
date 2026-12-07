import sharp from 'sharp'
import fs from 'fs'

const laptopPath = 'public/assets/sections/laptop-base-photo.jpg'
const outPath = 'public/assets/sections/demo-laptop-real.png'

const meta = await sharp(laptopPath).metadata()
const W = meta.width
const H = meta.height

// tighter screen fit inside bezel for this MacBook photo
const left = Math.round(W * 0.258)
const top = Math.round(H * 0.158)
const width = Math.round(W * 0.484)
const height = Math.round(H * 0.335)

const screenSvg = fs.readFileSync('public/assets/sections/demo-screen.svg')
const screenPng = await sharp(screenSvg, { density: 200 })
  .resize(width, height, { fit: 'fill' })
  .png()
  .toBuffer()

// soft rounded mask so UI sits inside screen glass
const radius = Math.max(8, Math.round(width * 0.012))
const rounded = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect x="0" y="0" width="${width}" height="${height}" rx="${radius}" ry="${radius}" fill="#fff"/>
  </svg>`,
)

const screenMasked = await sharp(screenPng)
  .composite([{ input: rounded, blend: 'dest-in' }])
  .png()
  .toBuffer()

await sharp(laptopPath)
  .composite([{ input: screenMasked, left, top }])
  .png()
  .toFile(outPath)

console.log(`composed ${outPath} screen@${left},${top} ${width}x${height}`)
