import { chromium, webkit } from 'playwright'
export async function login(page) {
  await page.locator('.login input[name=password]').waitFor()
  await page.waitForSelector('.login button:enabled')
  for (const f of await page.locator('.login input').all()) await f.fill('temporary-test-profile')
  await page.locator('.login button').click()
  await page.waitForSelector('.paper')
  await page.waitForTimeout(400)
}
export async function open(engine = 'chromium', w = 1440, h = 900) {
  const browser = await (engine === 'webkit' ? webkit : chromium).launch()
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  page.on('pageerror', (err) => console.error(err))
  page.on('console', (m) => {
    if (m.type() !== 'debug') console.log(m.text().substring(0, 600))
  })
  await page.goto('http://127.0.0.1:5178/')
  await page.waitForLoadState('networkidle')
  await login(page)
  return { browser, page }
}
if (process.argv[1].endsWith('open.mjs')) {
  const { browser, page } = await open(
    process.argv[2],
    Number(process.argv[3]) || 1440,
    Number(process.argv[4]) || 900,
  )
  await page.screenshot({ path: 'output/editor.png', fullPage: true })
  await browser.close()
}
