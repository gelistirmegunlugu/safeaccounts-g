import { open } from './open.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
if (!fs.existsSync('output')) fs.mkdirSync('output')
const { browser, page } = await open()
try {
  await page.evaluate(async () => {
    Object.assign(
      window,
      await import('/src/model.ts'),
      await import('/src/render.ts'),
      await import('/src/geometry.ts'),
      await import('/src/material.ts'),
      await import('/src/type.ts'),
      await import('/src/checks.ts'),
    )
  })
  const cases = {
    black: {},
    red: { color: '#da1625' },
    cobalt: { color: '#154ddd' },
    silver: { color: '#c9cdd6' },
    purple: { color: '#7939cb' },
    stripe: { stripe: true },
    clean: { clean: true },
    small: { w: 555, h: 380 },
    square: { w: 1080, h: 1080 },
    portrait: { w: 850, h: 1400 },
    one: { xp: 99999, inline: true },
    max: { xp: 99999 },
    top: { dock: 'top' },
    free: { dock: 'free' },
    hidden: { dock: 'hidden' },
    onwhite: { ground: '#ffffff' },
    ondark: { ground: '#000000' },
    jpg: { format: 'image/jpeg' },
  }
  const collage = []
  let i = 0
  for (const [name, options] of Object.entries(cases)) {
    const { data, bad } = await page.evaluate(async (opts) => {
      const p = { ...template(), format: 'image/png', ...opts }
      await prepare(p)
      if (opts.color) find(p, 'body').color = opts.color
      if (opts.stripe) find(p, 'stripe00').gradient = ['#102174', '#3dfdff', '#193acc']
      if (opts.clean)
        for (const n of flatten(p.layers)) if (['text', 'logo'].includes(n.kind)) n.hidden = true
      if (opts.ground) {
        find(p, 'base').color = opts.ground
        for (const n of p.layers) if (!['pack', 'back'].includes(n.id)) n.hidden = true
        find(p, 'pattern').hidden = true
        find(p, 'shade').hidden = true
      }
      const b = await encode(p)
      const r = new FileReader()
      return {
        data: await new Promise((ok) => {
          r.onload = () => ok(r.result)
          r.readAsDataURL(b)
        }),
        bad: overflow(p).map((i) => i.n.name),
      }
    }, options)
    const img = Buffer.from(data.split(',')[1], 'base64')
    const info = await sharp(img).metadata()
    assert.equal(info.width, options.w || 1110)
    assert.equal(info.height, options.h || 750)
    if (bad.length) console.log(name, bad)
    fs.writeFileSync('output/' + name + (name === 'jpg' ? '.jpg' : '.png'), img)
    const mini = await sharp(img)
      .resize(390, 266, { fit: 'contain', background: '#222' })
      .png()
      .toBuffer()
    collage.push({ input: mini, left: (i % 3) * 400, top: Math.floor(i / 3) * 276 })
    i++
  }
  await sharp({
    create: { width: 1200, height: Math.ceil(i / 3) * 276, channels: 3, background: '#222' },
  })
    .composite(collage)
    .png()
    .toFile('output/variants.png')
  const [a, b] = await Promise.all(
    ['black', 'stripe'].map((id) =>
      sharp('output/' + id + '.png')
        .removeAlpha()
        .raw()
        .toBuffer(),
    ),
  )
  let changed = 0
  for (let j = 0; j < a.length; j += 3)
    if (a[j] !== b[j] || a[j + 1] !== b[j + 1] || a[j + 2] !== b[j + 2]) {
      const x = (j / 3) % 1110,
        y = Math.floor(j / 3 / 1110)
      assert.ok(x > 640 && x < 900 && y > 175 && y < 330, [x, y].join())
      changed++
    }
  assert.ok(changed > 500)
  console.log('changed stripe pixels', changed)
} finally {
  await browser.close()
}
