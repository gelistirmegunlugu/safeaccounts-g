import { open, login } from './open.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import fs from 'node:fs'
fs.mkdirSync('output', { recursive: true })
const { browser, page } = await open(process.argv[2])
try {
  const select = (id) => page.locator('[data-layer="' + id + '"] .layerName').click()
  const toggle = page.getByRole('checkbox', { name: 'Açık', exact: true })
  const pixels = () => page.locator('.paper > canvas').evaluate((c) => c.toDataURL())
  const quick = page.getByRole('button', { name: 'Hızlı düzenle' })
  await quick.waitFor()
  assert.equal(await page.locator('.themeChoices button').count(), 5)
  await page.screenshot({ path: 'output/themed.png' })
  const initial = await pixels()
  async function same() {
    const decode = (s) =>
      sharp(Buffer.from(s.split(',')[1], 'base64'))
        .raw()
        .toBuffer()
    const a = await decode(initial),
      b = await decode(await pixels())
    let diff = 0
    for (let j = 0; j < a.length; j++) diff += Math.abs(a[j] - b[j])
    return diff / a.length < 0.01
  }
  let samples = []
  for (const name of ['Sarı', 'Mercan', 'Buz', 'Lila', 'Nane']) {
    await page.getByTitle(name).click()
    const img = await pixels()
    samples.push({
      input: await sharp(Buffer.from(img.split(',')[1], 'base64'))
        .resize(510)
        .png()
        .toBuffer(),
      left: (samples.length % 2) * 520,
      top: Math.floor(samples.length / 2) * 355,
    })
  }
  assert.equal(new Set(samples.map((s) => s.input.toString('base64'))).size, 5)
  await page.getByTitle('Sarı').click()
  assert.equal(await same(), true)
  for (const id of [
    'levelText',
    'raiseText',
    'steamText',
    'delivery',
    'sets',
    'setLabel',
    'unit',
    'amount',
  ]) {
    await select(id)
    await toggle.click()
    const img = await pixels()
    assert.ok(img !== initial, id)
    if (id === 'levelText')
      samples.push({
        input: await sharp(Buffer.from(img.split(',')[1], 'base64'))
          .resize(510)
          .png()
          .toBuffer(),
        left: 520,
        top: 710,
      })
    await toggle.click()
    assert.ok(await same(), id)
  }
  await sharp({ create: { width: 1030, height: 1055, channels: 3, background: '#ddd' } })
    .composite(samples)
    .png()
    .toFile('output/themes.png')
  await page.getByTitle('Metin ekle').click()
  await toggle.click()
  await page.getByLabel('Metin', { exact: true }).fill('ismet')
  await page.waitForTimeout(650)
  await page.reload({ waitUntil: 'networkidle' })
  await login(page)
  await page.locator('.themeChoices').waitFor()
  await page.locator('.tree .layerName').first().click()
  assert.ok(await toggle.isChecked())
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload({ waitUntil: 'networkidle' })
  await login(page)
  await page.locator('.right.shown .themeChoices').waitFor()
  console.log('PASS five themes, 8 toggles, custom text, persistence and quick start')
} finally {
  await browser.close()
}
