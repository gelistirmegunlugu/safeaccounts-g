import JSZip from 'jszip'
import { raster } from './render'
import { builtin, catalog, prepare, surface } from './material'
import { flatten, uid, type Scene } from './model'
export const readData = (f: Blob) =>
  new Promise<string>((ok, fail) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result))
    r.onerror = () => fail(Error('Dosya okunamadı.'))
    r.readAsDataURL(f)
  })
export function askFile(accept: string) {
  return new Promise<File>((ok, fail) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.onchange = () => input.files?.[0] && ok(input.files[0])
    input.oncancel = () => fail(null)
    input.click()
  })
}
export async function importImage() {
  const f = await askFile('.png,.jpg,.jpeg,.svg,.webp')
  if (!['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'].includes(f.type))
    throw Error('Görsel biçimi desteklenmiyor.')
  if (f.type === 'image/svg+xml') {
    const xml = new DOMParser().parseFromString(await f.text(), 'image/svg+xml')
    if (
      xml.documentElement.localName !== 'svg' ||
      xml.querySelector('parsererror,script,foreignObject,iframe,animate,set,style,image') ||
      [...xml.querySelectorAll('*')].some((el) =>
        [...el.attributes].some(
          (a) =>
            /^on/i.test(a.name) ||
            (/href/i.test(a.name) && !a.value.startsWith('#')) ||
            /url\(\s*[^#]|@import|javascript:/i.test(a.value),
        ),
      )
    )
      throw Error('SVG dış bağlantı veya etkin içerik barındırıyor. Sade bir SVG veya PNG seçin.')
  }
  const img = new Image()
  img.src = await readData(f)
  await img.decode()
  let data = img.src
  if (f.type === 'image/svg+xml') {
    const s = Math.min(4, 3000 / Math.max(img.width, img.height)),
      g = surface(img.width * s, img.height * s)
    g.drawImage(img, 0, 0, g.canvas.width, g.canvas.height)
    data = g.canvas.toDataURL()
  }
  return { key: uid(), w: img.width, h: img.height, data }
}
export const fileStamp = () => new Date().toISOString().replace(/[-:TZ.]/g, '') + '-' + uid().slice(0, 5)
export function saveBlob(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.download = name
  a.href = URL.createObjectURL(blob)
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
export async function projectArchive(p: Scene) {
  const z = new JSZip()
  z.file('scene.json', JSON.stringify(p))
  await Promise.all([
    ...Object.entries(builtin).map(async ([id, url]) =>
      z.file('assets/' + id + '.png', await (await fetch(url)).blob()),
    ),
    ...Array.from(new Set(catalog.flatMap((f) => [f.file, f.file.split('-latin')[0] + '.txt']))).map(
      async (file) =>
        z.file('fonts/' + file, await (await fetch(import.meta.env.BASE_URL + 'fonts/' + file)).blob()),
    ),
  ])
  return z.generateAsync({ type: 'blob' })
}
export function validateScene(p: Scene) {
  if (
    p?.version !== 1 ||
    !Array.isArray(p.layers) ||
    ![p.w, p.h, p.xp].every((x) => Number.isInteger(x) && x > 0) ||
    p.xp > 99999 ||
    p.w * p.h > 32000000 ||
    Math.max(p.w, p.h) > 10000 ||
    typeof p.mask !== 'string'
  )
    throw Error('Uyumsuz veya geçersiz proje.')
  if (
    !Object.entries(p.uploads).every(
      ([id, s]) =>
        !['card', 'foil', '__proto__'].includes(id) && /^data:image\/(png|jpeg|webp);base64,/.test(s),
    ) ||
    !Object.entries(p.fonts).every(
      ([name, s]) =>
        /^Font [a-f0-9-]+$/.test(name) && /^data:[a-z0-9+./-]*;base64,[a-z0-9+/=]+$/i.test(s),
    )
  )
    throw Error('Proje yerel olmayan veri içeriyor.')
  if (
    !['itemsatis', 'free'].includes(p.profile) ||
    !['image/png', 'image/jpeg', 'image/webp'].includes(p.format) ||
    !['shortExact', 'plain', 'dot', 'custom'].includes(p.mode) ||
    !Number.isFinite(p.band) ||
    p.band <= 0 ||
    !Number.isFinite(p.quality) ||
    typeof p.custom !== 'string' ||
    typeof p.sets !== 'string' ||
    (p.foil !== 'foil' && !Object.hasOwn(p.uploads, p.foil))
  )
    throw Error('Geçersiz proje ayarları.')
  const layers = flatten(p.layers)
  const color = (t: string) => /^#[a-f0-9]{6}$/i.test(t)
  for (const n of layers) {
    if (
      typeof n.id !== 'string' ||
      !color(n.color) ||
      (n.text !== undefined && typeof n.text !== 'string') ||
      (n.gradient &&
        (!Array.isArray(n.gradient) || n.gradient.length < 2 || !n.gradient.every(color))) ||
      n.s <= 0 ||
      n.w <= 0 ||
      n.h <= 0 ||
      (n.rays !== undefined && (!Number.isInteger(n.rays) || n.rays > 100)) ||
      (n.leading !== undefined && !(n.leading > 0 && n.leading <= 10))
    )
      throw Error('Geçersiz katman özellikleri.')
  }
  if (
    new Set(layers.map((n) => n.id)).size !== layers.length ||
    !layers.every(
      (n) =>
        [n.x, n.y, n.a, n.s, n.w, n.h, n.opacity].every(Number.isFinite) &&
        (!n.image || Object.hasOwn(p.uploads, n.image)) &&
        (n.density === undefined || (n.density > 0 && n.density <= 300)),
    )
  )
    throw Error('Geçersiz katman.')
}
export async function importProject(blob: Blob) {
  const z = await JSZip.loadAsync(blob)
  const p: Scene = JSON.parse(await z.file('scene.json')!.async('text'))
  validateScene(p)
  await prepare(p)
  raster(p, Math.min(160, p.w))
  return p
}
