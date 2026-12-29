import cardURL from '../assets/card.png'
import foilURL from '../assets/foil.png'
import catalog from './fonts.json'
import { main, type Layer, type Scene } from './model'
export { catalog }
export type Ctx = CanvasRenderingContext2D
export function surface(w: number, h: number, read = false) {
  const c = document.createElement('canvas')
  c.width = Math.round(w)
  c.height = Math.round(h)
  return c.getContext('2d', { willReadFrequently: read })!
}
export const builtin = { card: cardURL, foil: foilURL }
export const images: Record<string, HTMLImageElement> = {}
export const fonts = [...new Set(catalog.map((f) => f.name))]
let ready: Promise<void> | undefined
export async function prepare(p: Scene) {
  if (!ready)
    ready = (async () => {
      await Promise.all(
        catalog.map(async (f) =>
          document.fonts.add(
            await new FontFace(
              f.name,
              'url(' +
                new URL(import.meta.env.BASE_URL + 'fonts/' + f.file, document.baseURI).href +
                ')',
              { unicodeRange: f.range },
            ).load(),
          ),
        ),
      )
    })()
  await ready
  await Promise.all(
    Object.entries({ ...builtin, ...p.uploads }).map(async ([key, url]) => {
      if (images[key]) return
      const i = new Image()
      i.src = url
      await i.decode()
      images[key] = i
    }),
  )
  for (const [name, data] of Object.entries(p.fonts)) {
    if (!fonts.includes(name)) {
      document.fonts.add(await new FontFace(name, 'url(' + data + ')').load())
      fonts.push(name)
    }
  }
  await document.fonts.ready
}
export function memo<T>(limit: number) {
  const map = new Map<string, T>()
  return (key: string, fn: () => T) => {
    if (map.has(key)) return map.get(key)!
    if (map.size >= limit) map.delete(map.keys().next().value!)
    const result = fn()
    map.set(key, result)
    return result
  }
}
const mats = memo<HTMLCanvasElement>(14)
const masks = memo<Uint8ClampedArray>(3)
const { foil, cards } = main.productGroup
const [fw, fh] = foil.size
export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
function lut(color: string, metal: boolean, card: boolean) {
  const base = rgb(color)
  const anchors = metal
    ? [0, 65, 160, 222, 255]
    : card
      ? [0, 11, 44, 120, 200, 255]
      : [0, 9, 21, 62, 151, 255]
  return Array.from({ length: 256 }, (_, i) => {
    const j = Math.max(
        1,
        anchors.findIndex((x) => x >= i),
      ),
      t = (i - anchors[j - 1]) / (anchors[j] - anchors[j - 1])
    return base.map((c) => {
      const stops = metal
        ? [0, c * 0.38, c, c * 0.35 + 165, 255]
        : card
          ? [0, c * 0.23, c, c * 0.82 + 46, c * 0.32 + 171, 255]
          : [0, c * 0.36, c, c * 0.79 + 53, c * 0.35 + 165, 255]
      return mix(stops[j - 1], stops[j], t)
    })
  })
}
function mask(path: string) {
  return masks(path, () => {
    const g = surface(fw, fh, true)
    g.fill(new Path2D(path))
    return g.getImageData(0, 0, fw, fh).data
  })
}
function texture(id: string, w: number, h: number) {
  const g = surface(w, h, true)
  g.drawImage(images[id], 0, 0, w, h)
  return g
}
export function material(p: Scene, n: Layer) {
  const card = n.kind === 'card',
    shine = n.kind === 'shine',
    key = card ? 'card' : p.foil
  const [w, h] = card ? cards.size : foil.size
  return mats(
    [key, n.kind, n.part, n.color, n.brightness, n.frame, n.frameBright, card ? '' : p.mask].join('|'),
    () => {
      const g = texture(key, w, h),
        pixels = g.getImageData(0, 0, w, h),
        d = pixels.data
      let m: Uint8ClampedArray
      if (card) {
        const ctx = surface(w, h, true),
          [x, y, bw, bh, r] = cards.interiorRoundedRectXYWHR
        ctx.roundRect(x, y, bw, bh, r)
        ctx.fill()
        m = ctx.getImageData(0, 0, w, h).data
      } else m = mask(p.mask)
      const body = n.part === 'body' || shine
      const tint = n.color !== (card ? '#101521' : body ? '#101014' : '#bebebe')
      const table = tint ? lut(n.color, !card && !body, card) : null
      const rim = n.frame && n.frame !== '#b9bec8' ? lut(n.frame, true, false) : null
      const exposure = (n.brightness ?? 100) / 100,
        border = (n.frameBright ?? 100) / 100
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue
        const inside = m[i + 3] >= 128
        if (!card && (inside !== body || (!inside && i / 4 / w < 650 !== (n.part === 'top')))) {
          d[i + 3] = 0
          continue
        }
        const lum = Math.round(d[i] * 0.23 + d[i + 1] * 0.68 + d[i + 2] * 0.09)
        if (shine) {
          d[i + 3] *= Math.min(1, Math.max(0, (lum - 34) / 221))
          d[i] = d[i + 1] = d[i + 2] = 255
          continue
        }
        const map = card && !inside ? rim : table,
          fac = card && !inside ? border : exposure
        if (map || fac !== 1) for (let c = 0; c < 3; c++) d[i + c] = (map ? map[lum][c] : d[i + c]) * fac
      }
      g.putImageData(pixels, 0, 0)
      return g.canvas
    },
  )
}
const clips = memo<Path2D>(3)
export function foilClip(p: Scene, card: boolean) {
  return clips(p.foil + card, () => {
    const d = texture(p.foil, fw, fh).getImageData(0, 0, fw, fh).data,
      path = new Path2D()
    const solid = (x: number, y: number) => d[4 * (y * fw + x) + 3] > 220
    if (card) {
      path.moveTo(-300, -fh)
      path.lineTo(fw + 300, -fh)
      path.lineTo(fw + 300, 67)
      for (let x = fw - 1; x >= 0; x -= 2) {
        let y = 30
        while (y < 240 && !solid(x, y)) y++
        path.lineTo(x, y === 240 ? 68 : y + 48)
      }
      path.lineTo(-300, 68)
    } else {
      for (let y = 215; y <= 1270; y += 2) {
        let x = 0
        while (x < fw / 2 && !solid(x, y)) x++
        path.lineTo(x + 2, y)
      }
      for (let y = 1270; y >= 215; y -= 2) {
        let x = fw - 1
        while (x > fw / 2 && !solid(x, y)) x--
        path.lineTo(x - 2, y)
      }
    }
    path.closePath()
    return path
  })
}
export function radial(c: Ctx, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color + '00')
  return g
}
export function gradient(c: Ctx, w: number, h: number, angle: number, colors: string[]) {
  const a = (angle * Math.PI) / 180,
    cos = Math.cos(a),
    sin = Math.sin(a),
    d = (Math.abs(w * cos) + Math.abs(h * sin)) / 2
  const g = c.createLinearGradient(-d * cos, -d * sin, d * cos, d * sin)
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
  return g
}
export function brush(n: Layer) {
  return mats('brush' + n.color + n.seed, () => {
    const g = surface(1800, 600),
      w = 1800,
      h = 600
    let seed = n.seed || 1
    function rand() {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    g.fillStyle = n.color
    for (let i = 0; i < 4900; i++) {
      const y = rand() * h,
        e = Math.abs(y / h - 0.5) * 2
      let start = 92 + 25 * Math.sin(y / 27) + 24 * Math.sin(y / 7.4) - 0.19 * (y - 260) + rand() * 84,
        end = w - 84 - 0.14 * (y - 230) + 20 * Math.cos(y / 21) - rand() * 89
      const fringe = Math.min(1, Math.max(0, (e - 0.817) * 6))
      if (rand() < 0.12) {
        start -= rand() * 43
        end += rand() * 41
      }
      const dy = rand() * 22 - 12,
        t = 1 + rand() * 8 * (1 - fringe * 0.83)
      if (fringe > 0) {
        start += rand() * (end - start)
        end = Math.min(w - 60 - rand() * 80, start + 9 + rand() * Math.pow(1.06 - fringe, 2) * 410)
        if (fringe > rand() * 0.92 + 0.08) continue
      }
      g.globalAlpha = 0.6 + rand() * 0.4
      g.beginPath()
      g.moveTo(start, y)
      g.lineTo(start + rand() * 14, y - t)
      g.lineTo(end, y + dy)
      g.lineTo(end - 9, y + dy + t)
      g.closePath()
      g.fill()
    }
    g.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 12000; i++) {
      g.fillStyle = rand() < 0.5 ? '#330000' : '#ffffff'
      g.globalAlpha = rand() * 0.025
      g.fillRect(rand() * w, rand() * h, rand() * 60, 0.5 + rand() * 2)
    }
    return g.canvas
  })
}
