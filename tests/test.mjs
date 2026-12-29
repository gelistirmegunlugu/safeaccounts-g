import { open, login } from './open.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import JSZip from 'jszip'
import sharp from 'sharp'
const engine = process.argv[2] || 'chromium'
if (!fs.existsSync('output')) fs.mkdirSync('output')
const { browser, page } = await open(engine, 1366, 820)
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.setDefaultTimeout(8000)
const button = (name, ctx = page) => ctx.getByRole('button', { name, exact: true }).first()
const label = (name, ctx = page) => ctx.getByLabel(name, { exact: true }).first()
const shot = async (name) => page.screenshot({ path: 'output/' + name + '-' + engine + '.png' })
const wait = (ms) => page.waitForTimeout(ms)
async function inputMatches(loc, value) {
  await page.waitForFunction(
    ([selector, expected]) =>
      document.querySelector('[aria-label="' + selector + '"]').value === expected,
    [await loc.getAttribute('aria-label'), value],
  )
  assert.equal(await loc.inputValue(), value)
}
async function download(btn, file) {
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 45000 }), btn.click()])
  await d.saveAs('output/' + file)
  return 'output/' + file
}
try {
  await page.waitForSelector('.paper')
  const report = await page.evaluate(async () => {
    const M = await import('/src/model.ts'),
      G = await import('/src/geometry.ts'),
      A = await import('/src/material.ts'),
      T = await import('/src/type.ts'),
      C = await import('/src/checks.ts'),
      R = await import('/src/render.ts')
    const s = M.template()
    await A.prepare(s)
    const check = (flag, detail) => {
      if (!flag) throw Error(detail)
    }
    for (const v of ['55K XP', '55.000', '55000']) check(M.xpValue(v) === 55000, 'value')
    for (const v of ['0', '-1', '125.6', '12.22', '100000', 'A', '', '10KTT']) {
      let rejected = false
      try {
        M.xpValue(v)
      } catch {
        rejected = true
      }
      check(rejected, v)
    }
    const metrics = []
    for (const xp of [1, 500, 1000, 8000, 10000, 55000, 99900, 99999]) {
      s.xp = xp
      check(M.count(s) === (xp % 100 ? '' : String(xp / 100)), 'sets')
      for (const mode of ['plain', 'dot', 'shortExact']) {
        s.mode = mode
        const geo = G.layout(s)
        const { n } = geo.byId.get('amount'),
          text = T.typography(s, n),
          unit = geo.byId.get('unit')
        check(text.width <= n.w + 0.01 && text.height <= n.h + 0.01 && text.height > 50, 'bounds')
        if (xp === 99999) check(M.display(s) === (mode === 'plain' ? '99999' : '99.999'), '99999')
        check(!!geo.byId.get('separator') === (xp % 100 === 0), 'separator')
        const b = geo.byId.get('amount').bounds
        check(b.y + b.h <= unit.bounds.y, 'overlapping amount')
        metrics.push({
          xp,
          mode,
          text: M.display(s),
          font: text.font,
          w: text.width,
          h: text.height,
          unit: unit.bounds,
        })
      }
    }
    const strings = ['İı Iİ ğĞ üÜ şŞ çÇ öÖ', 'SEVİYENİ', 'YÜKSELT!', '7/24 OTOMATİK TESLİMAT']
    const ctx = A.surface(1050, 180)
    for (const [i, font] of A.fonts.entries())
      for (const [k, text] of strings.entries()) {
        check(document.fonts.check('40px "' + font + '"', text), 'font missing ' + font)
        const layout = T.typography(s, M.textLayer('test', 'Test', [0, 0, 1020, 160], text, font))
        check(layout.width > 120 && layout.width <= 1021 && layout.height <= 161, 'ink ' + font)
      }
    const test = M.template()
    check(!C.review(test, M.rules, true, 10).some((n) => n.level === 'listingError'), '10 accepted')
    check(
      C.review(test, M.rules, true, 11).some((n) => n.id === 'count'),
      '11 rejected',
    )
    check(!C.review(test, M.rules).some((n) => n.id === 'contactOrRedirect'), 'false positive')
    test.manual = true
    test.w = 920
    test.linked = false
    test.sets = '999'
    M.find(test, 'levelText').text = 'anlık test@ornek.com'
    const issues = C.review(test, M.rules).map((n) => n.id)
    for (const id of ['deliveryMismatch', 'contactOrRedirect', 'amountMismatch', 'dimensions'])
      check(issues.includes(id), id)
    test.profile = 'free'
    check(!C.review(test, M.rules).length, 'free')
    check(
      C.review(test, M.rules, true, 11, 'image/webp').some((n) => n.id === 'format'),
      'bundle recheck',
    )
    C.validateRules(M.rules)
    let rejected = false
    try {
      C.validateRules({ ...M.rules, image: { ...M.rules.image, maxImagesPerListing: 0 } })
    } catch {
      rejected = true
    }
    check(rejected, 'rules')
    return { metrics, fonts: A.fonts, strings, issues }
  })
  fs.writeFileSync('output/measurements-' + engine + '.json', JSON.stringify(report, null, 2))
  console.log(engine, 'metrics passed')
  await shot('studio')
  const xp = label('XP miktarı'),
    sets = label('Kart seti')
  await xp.fill('100000')
  await page.getByRole('alert').waitFor()
  await xp.fill('99.999')
  await inputMatches(sets, '')
  await xp.fill('55K XP')
  await inputMatches(sets, '550')
  await sets.fill('80')
  await inputMatches(xp, '8000')
  await xp.fill('55000')
  await label('Gösterim').selectOption('dot')
  for (const dock of ['Üst', 'Gizle', 'Serbest', 'Alt'])
    await button(dock, page.locator('.right')).click()
  await button('#7939cb').click()
  await shot('purple')
  const loc = page.locator('.paper')
  const b = await loc.boundingBox()
  const point = (x, y) => ({ x: b.width * x, y: b.height * y })
  await loc.dblclick({ position: point(0.115, 0.159) })
  await wait(50)
  console.log('selected', await page.locator('.layerRow.selected').getAttribute('data-layer'))
  assert.equal(await page.locator('.layerRow.selected').getAttribute('data-layer'), 'steamIcon')
  const before = Number(await label('X').inputValue())
  await page.keyboard.press('Shift+ArrowRight')
  assert.ok(Math.abs(Number(await label('X').inputValue()) - before - 10) < 0.05)
  await page.keyboard.press('Control+z')
  await page.locator('[data-layer="cards"] .fold').click()
  await page.locator('[data-layer="gold"] .layerName').click()
  const x = Number(await label('X').inputValue())
  await page.keyboard.press('ArrowRight')
  assert.ok(Math.abs(Number(await label('X').inputValue()) - x - 1) < 0.05)
  await shot('card')
  await button('1110 × 750 px').click()
  await button('1000 × 640').click()
  await button('Uygula').click()
  await page.locator('header .dim').getByText('1000 × 640 px').waitFor()
  await button('Geri al').click()
  await page.locator('header .dim').getByText('1110 × 750 px').waitFor()
  await label('Tasarım profili').selectOption('free')
  await button('Dışa aktar').click()
  if (await button('WebP').isVisible()) await button('WebP').click()
  await button('Kapat').click()
  await label('Tasarım profili').selectOption('itemsatis')
  await page.getByText('Ölçüyü koru', { exact: false }).click()
  await button('Dışa aktar').click()
  await page.locator('.finalPreview').waitFor()
  await shot('export')
  const jpg = await download(button('JPG indir'), 'browser-' + engine + '.jpg')
  const meta = await sharp(jpg).metadata()
  assert.equal(meta.width, 1110)
  assert.equal(meta.height, 750)
  await button('PNG').click()
  const png = await download(button('PNG indir'), 'browser-' + engine + '.png')
  assert.equal((await sharp(png).metadata()).format, 'png')
  if (engine === 'chromium') {
    await button('İlan galerisi').click()
    for (let i = 0; i < 10; i++) await button('Galeriye ekle').click()
    assert.ok(await button('Galeriye ekle').isDisabled())
    await button('Aşağı', page.locator('.gallery')).click()
    await button('Toplu üretim').click()
    await page.locator('.export textarea').fill('1,500,1000,2000,3000,4000,5000,8000,55000,99900,99999')
    const zip = await download(button('ZIP indir (11)'), 'batch.zip')
    const files = await JSZip.loadAsync(fs.readFileSync(zip))
    assert.equal(Object.keys(files.files).length, 11)
  }
  await button('Kapat').click()
  await page.locator('.projectName').click()
  const zip = await download(button('Taşınabilir proje indir'), 'transfer-' + engine + '.zip')
  await wait(550)
  const content = () => page.locator('.paper>canvas').evaluate((e) => e.toDataURL())
  const beforeReload = await content()
  await page.reload()
  await login(page)
  await page.waitForSelector('.paper')
  await wait(600)
  async function samePixels(a, b, stage) {
    const image = async (data) =>
      sharp(Buffer.from(data.split(',')[1], 'base64'))
        .raw()
        .toBuffer()
    const [x, y] = await Promise.all([image(a), image(b)])
    assert.equal(x.length, y.length, stage)
    let diff = 0
    for (let i = 0; i < x.length; i++) diff += Math.abs(x[i] - y[i])
    console.log(stage, 'mean absolute error', diff / x.length)
    assert.ok(diff / x.length < 0.01, stage)
  }
  await samePixels(beforeReload, await content(), 'autosave')
  const empty = await browser.newPage({ viewport: { width: 1366, height: 820 } })
  await empty.goto('http://127.0.0.1:5178')
  await login(empty)
  await empty.locator('.projectName').click()
  const [chooser] = await Promise.all([
    empty.waitForEvent('filechooser'),
    button('Proje aç', empty).click(),
  ])
  await chooser.setFiles(zip)
  await empty.locator('.dialog').waitFor({ state: 'hidden', timeout: 10000 })
  await empty.waitForTimeout(500)
  const after = await empty.locator('.paper>canvas').evaluate((e) => e.toDataURL())
  await samePixels(beforeReload, after, 'transfer')
  await empty.close()
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('mobile')
  await button('Düzenle').click()
  await page.locator('.right.shown').waitFor()
  assert.deepEqual(errors, [])
  console.log(engine, 'UI / downloads / persistence PASS')
} catch (e) {
  await shot('failure')
  console.error(e)
  process.exitCode = 1
} finally {
  await browser.close()
}
