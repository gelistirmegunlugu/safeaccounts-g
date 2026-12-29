import { open } from './open.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
if (!fs.existsSync('output')) fs.mkdirSync('output')
const { browser, page } = await open()
try {
  await page.evaluate(
    async () =>
      Object.assign(window, {
        ...(await import('/src/model.ts')),
        ...(await import('/src/render.ts')),
      }) && true,
  )
  for (const [w, h] of [
    [1000, 640],
    [1110, 750],
  ])
    for (const id of ['55K', '55000', '1000']) {
      const url = await page.evaluate(
        async ({ w, h, id }) => {
          const p = { ...window.template(), w, h, mode: id === '55K' ? 'shortExact' : 'dot' }
          if (id === '1000') {
            p.xp = 1000
            p.mode = 'plain'
          }
          const b = await window.encode(p, 'image/png')
          const reader = new FileReader()
          return new Promise((resolve) => {
            reader.onload = () => resolve(reader.result)
            reader.readAsDataURL(b)
          })
        },
        { w, h, id },
      )
      const img = Buffer.from(url.split(',')[1], 'base64')
      fs.writeFileSync('output/' + id + '-' + w + '.png', img)
      const ref = await sharp('references/yellow-' + id + '.png')
          .resize(w)
          .png()
          .toBuffer(),
        small = await sharp(img).resize(250).png().toBuffer()
      await sharp({ create: { width: w * 2 + 298, height: h + 24, channels: 3, background: '#25252a' } })
        .composite([
          { input: ref, top: 12, left: 12 },
          { input: img, top: 12, left: w + 24 },
          { input: small, left: 2 * w + 36, top: 12 },
        ])
        .png()
        .toFile('output/compare-' + id + '-' + w + '.png')
    }
} finally {
  await browser.close()
}
