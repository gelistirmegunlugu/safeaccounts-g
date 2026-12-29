import fs from 'node:fs'
const fonts = {
  anton: 400,
  'barlow-condensed': 900,
  oswald: 700,
  'archivo-black': 400,
  'big-shoulders-display': 900,
  'league-spartan': 900,
  montserrat: 900,
  'roboto-condensed': 900,
  'saira-extra-condensed': 900,
  'league-gothic': 400,
}
const catalog = []
for (const [family, weight] of Object.entries(fonts)) {
  const base = 'node_modules/@fontsource/' + family + '/'
  fs.copyFileSync(base + 'LICENSE', 'public/fonts/' + family + '.txt')
  for (const subset of ['latin', 'latin-ext']) {
    const css = fs.readFileSync(base + subset + '-' + weight + '.css', 'utf8')
    const file = css.match(/files\/(.*?)\)/)[1]
    fs.copyFileSync(base + 'files/' + file, 'public/fonts/' + file)
    catalog.push({ name: css.match(/family: '(.*?)'/)[1], file, range: css.match(/range: (.*?);/)[1] })
  }
}
fs.writeFileSync('src/fonts.json', JSON.stringify(catalog, null, 2))
