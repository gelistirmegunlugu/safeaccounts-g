import { chromium } from 'playwright'
import { login } from './open.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(7500)
  page.on('pageerror', console.error)
  await page.goto('http://127.0.0.1:5178')
  await page.evaluate(async () => {
    const { template } = await import('/src/model.ts')
    const { set } = await import('/node_modules/.vite/deps/idb-keyval.js')
    await set('studio-v1', { ...template(), name: 'Eski proje', xp: 8000 })
  })
  await page.screenshot({ path: 'output/entry.png' })
  await login(page)
  const btn = (name) => page.getByRole('button', { name, exact: true }).first()
  await page.locator('.projectName').getByText('Eski proje').waitFor()
  await btn('Projelerim').click()
  await btn('Kopya oluştur').click()
  await page.locator('.dialog').waitFor({ state: 'hidden' })
  await page.getByTitle('Mercan').click()
  await btn('Projelerim').click()
  await page.locator('.workList button').nth(1).waitFor()
  await page.screenshot({ path: 'output/projects.png' })
  await page.locator('.workList button').nth(1).click()
  await page.locator('.dialog').waitFor({ state: 'hidden' })
  assert.equal(await page.getByTitle('Sarı').getAttribute('aria-pressed'), 'true')
  await btn('Kilitle ve çık').click()
  await page.locator('.login input').first().fill('not-correct')
  await btn('Giriş yap').click()
  await page.getByRole('alert').waitFor()
  assert.equal(await page.locator('.paper').count(), 0)
  assert.equal(
    await page.evaluate(async () => {
      const { get } = await import('/node_modules/.vite/deps/idb-keyval.js')
      const value = await get('studio-v1')
      return value.data instanceof ArrayBuffer && !value.name
    }),
    true,
  )
  await login(page)
  await btn('Projelerim').click()
  await page.locator('.workList button').nth(1).waitFor()
  console.log('Migration, encrypted projects, unlock, wrong password, copy and reopen PASS')
} finally {
  await browser.close()
}
