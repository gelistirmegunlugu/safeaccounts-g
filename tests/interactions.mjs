import { open } from './open.mjs'
import assert from 'node:assert/strict'
const { page, browser } = await open()
page.setDefaultTimeout(5000)
const btn = (name, ctx = page) => ctx.getByRole('button', { name, exact: true }).first()
const right = page.locator('.right')
const prop = (name) => right.getByLabel(name, { exact: true }).first()
const row = (id) => page.locator('[data-layer="' + id + '"] .layerName')
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
const tick = () => page.waitForTimeout(150)
async function drag(x, y, dx, dy) {
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 4 })
  await page.mouse.up()
  await tick()
}
async function upload(button, file) {
  const [choose] = await Promise.all([page.waitForEvent('filechooser'), button.click()])
  await choose.setFiles(file)
  await tick()
}
try {
  await btn('Katman ekle').click()
  await btn('Dikdörtgen').click()
  const before = Number(await prop('X').inputValue())
  const paper = await page.locator('.paper').boundingBox()
  const x = paper.x + paper.width / 2,
    y = paper.y + paper.height / 2,
    z = paper.width / 1110
  await drag(x, y, 38, -26)
  const x2 = Number(await prop('X').inputValue())
  assert.ok(x2 > before + 30, 'drag')
  const startX = Number(await prop('X').inputValue()) * z + paper.x
  const startY = Number(await prop('Y').inputValue()) * z + paper.y
  await drag(startX - 3, startY - 3, -29, -16)
  assert.ok(Number(await prop('Ölçek %').inputValue()) > 110, 'scale')
  const rotateY = Number(await prop('Y').inputValue()) * z + paper.y - 28
  await drag(x + 38, rotateY, 26, 7)
  assert.ok(Math.abs(Number(await prop('Açı °').inputValue())) > 4, 'rotate')
  await page.keyboard.press('Control+d')
  assert.equal(await page.locator('.layerRow.selected').count(), 1)
  await page
    .locator('.tree >div')
    .nth(1)
    .locator('.layerName')
    .first()
    .click({ modifiers: ['Shift'] })
  await btn('Grupla').click()
  await btn('Grubu çöz').click()
  await page.keyboard.press('Delete')
  await btn('Hızlı düzenle').click()
  await btn('Serbest', right).click()
  await row('band').click()
  const baseY = await prop('Y').inputValue()
  await page.keyboard.press('Shift+ArrowUp')
  await btn('Hızlı düzenle').click()
  await btn('Alt', right).click()
  await row('band').click()
  assert.equal(await prop('Y').inputValue(), baseY)
  await row('amount').click()
  await prop('Gösterim').selectOption('custom')
  const custom = right.getByLabel('Özel yazı')
  await custom.fill('ÖZEL')
  await prop('XP miktarı').fill('8000')
  assert.equal(await custom.inputValue(), 'ÖZEL')
  await prop('Gösterim').selectOption('shortExact')
  await btn('Hızlı düzenle').click()
  await btn('Ayarlar', right).click()
  await btn('Maske noktalarını düzenle').click()
  const anchor = page.locator('.maskView circle').first(),
    ab = await anchor.boundingBox()
  await drag(ab.x + ab.width / 2, ab.y + ab.height / 2, 18, 19)
  assert.notEqual((await anchor.boundingBox()).x, ab.x)
  await btn('Kapat').click()
  await btn('Özgün dokuyu geri getir').click()
  await upload(btn('Görsel ekle'), {
    name: 'local.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="220"><rect x="0" y="0" width="400" height="220" fill="blue"/></svg>',
    ),
  })
  await btn('Görseli değiştir').waitFor()
  await upload(btn('Görseli değiştir'), {
    name: 'unsafe.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>void 0</script></svg>'),
  })
  await page.getByRole('status').waitFor()
  await btn('Metin ekle').click()
  await prop('Metin').fill('Türkçe İı Iİ ğĞ üÜ şŞ çÇ öÖ')
  await upload(btn('Font yükle'), 'public/fonts/anton-latin-400-normal.woff2')
  assert.match(await prop('Yazı tipi').inputValue(), /^Font /)
  await btn('Hızlı düzenle').click()
  await btn('Arka plan').click()
  await prop('Zemin türü').selectOption('gradient')
  await btn('Deseni düzenle').click()
  await prop('Desen türü').selectOption('rays')
  await page.locator('.projectName').click()
  await btn('İlan kontrolleri', page.locator('.dialog')).click()
  await page.locator('summary').click()
  const rules = await page.evaluate(async () =>
    structuredClone((await import('/itemsatis.rules.json')).default),
  )
  rules.image.maxImagesPerListing = 8
  await upload(btn('Yerel kural dosyası seç'), {
    name: 'new.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(rules)),
  })
  await page.locator('.dialog pre').waitFor()
  await page.locator('.dialog details input[type=checkbox]').check()
  await btn('Onayla ve uygula').click()
  await page.getByText(/Tek ilan en fazla 8/).waitFor()
  await btn('Önceki profile dön').click()
  await page.getByText(/Tek ilan en fazla 10/).waitFor()
  assert.deepEqual(errors, [])
  console.log('drag / scale / rotate / group / free band / mask / SVG / font / rules PASS')
} catch (e) {
  await page.screenshot({ path: 'output/interactions-failure.png' })
  throw e
} finally {
  await browser.close()
}
