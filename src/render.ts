import steam from 'simple-icons/icons/steam.svg?raw'
import { main, original, content, find, type Scene, type Layer } from './model'
import {
  surface,
  material,
  brush,
  gradient,
  images,
  prepare,
  foilClip,
  memo,
  radial,
  type Ctx,
} from './material'
import { typography, rad } from './type'
import { layout, type Layout, type Item } from './geometry'
const icon = new Path2D(steam.match(/d="(M[^"]+)"/)![1])
const [fw, fh] = main.productGroup.foil.size
const art = memo<HTMLCanvasElement>(8)
function pattern(c: Ctx, n: Layer) {
  const { w, h } = n,
    unit = w / original.w,
    step = 100 / (n.density || 100)
  c.translate(w * ((n.cx ?? 0.5) - 0.5), h * ((n.cy ?? 0.5) - 0.5))
  c.rotate(rad(n.dir || 0))
  c.scale(unit, unit)
  const R = Math.hypot(w, h) / unit
  c.beginPath()
  if (n.pattern === 'dots') {
    for (let i = 0; i < 40; i++) {
      for (let j = -2; j <= 2; j++) {
        const a = ((i + j * 0.135) * Math.PI) / 20
        for (let r = 60; r < 365; r += 8.4 * step) {
          const size =
            (2.05 - 0.24 * Math.abs(j)) * Math.min(1, (r - 60) / 205, Math.max(0, (364 - r) / 96))
          const x = Math.cos(a) * r,
            y = Math.sin(a) * r
          c.moveTo(x + size, y)
          c.arc(x, y, size, 0, Math.PI * 2)
        }
      }
    }
  } else if (n.pattern === 'rays') {
    const total = Math.round(28 / step)
    for (let i = 0; i < total; i++) {
      const a = (i * Math.PI * 2) / total,
        b = a + Math.PI / total
      c.moveTo(0, 0)
      c.lineTo(R * Math.cos(a), R * Math.sin(a))
      c.lineTo(R * Math.cos(b), R * Math.sin(b))
    }
  } else {
    c.rotate(-Math.PI / 4)
    for (let x = -R; x < R; x += 26 * step)
      if (n.pattern === 'lines') c.rect(x, -R, 5 * step, 2 * R)
      else for (let y = -R; y < R; y += 26 * step) c.rect(x, y, 13 * step, 13 * step)
  }
  c.fill()
}
function glint(c: Ctx, n: Layer) {
  const r = n.w / 2
  c.globalCompositeOperation = 'screen'
  c.fillStyle = radial(c, 0, 0, r, n.color)
  c.globalAlpha *= 0.3
  c.fillRect(-r, -r, r * 2, r * 2)
  c.globalAlpha /= 0.3
  for (let i = 0; i < (n.rays || 8); i++) {
    const len = i % 2 ? 0.6 * r : r
    c.fillStyle = radial(c, 0, 0, len, n.color)
    c.beginPath()
    c.moveTo(0, -0.067 * r)
    c.quadraticCurveTo(0.2 * r, -0.02 * r, len, 0)
    c.quadraticCurveTo(0.2 * r, 0.02 * r, 0, r * 0.067)
    c.fill()
    c.rotate((2 * Math.PI) / (n.rays || 8))
  }
  c.fillStyle = radial(c, 0, 0, r * 0.25, '#ffffff')
  c.fillRect(-r, -r, r * 2, r * 2)
  c.fillStyle = 'white'
  c.beginPath()
  c.arc(0, 0, r * 0.08, 0, Math.PI * 2)
  c.fill()
}
function marks(c: Ctx, n: Layer) {
  c.scale(n.w / 80, n.h / 140)
  for (const [x, y, u, v] of [
    [-4, -60, 37, 5],
    [-30, -7, 22, 33],
    [-25, 58, 21, 61],
  ]) {
    c.save()
    c.translate(x, y)
    c.rotate(Math.atan2(v - y, u - x))
    const len = Math.hypot(u - x, v - y)
    c.beginPath()
    c.arc(0, 0, 9, Math.PI / 2, Math.PI * 1.5)
    c.lineTo(len, -2.3)
    c.arc(len, 0, 2.3, -Math.PI / 2, Math.PI / 2)
    c.closePath()
    c.fill()
    c.restore()
  }
}
function drawOne(c: Ctx, p: Scene, item: Item, m: Layout, root: DOMMatrix) {
  const { n, matrix } = item,
    { w, h, kind } = n
  c.globalAlpha = item.opacity
  c.fillStyle = n.color
  const coord = (t: DOMMatrix) => c.setTransform(root.multiply(t))
  if (
    item.chain.some((k) => k === 'cards' || m.byId.get(k)?.n.origin === 'cards') ||
    kind === 'stripe'
  ) {
    const pack = item.chain.map((k) => m.byId.get(k)).find((i) => i?.n.origin === 'pack')
    coord(pack ? pack.matrix.translate(-fw / 2, -fh / 2) : kind === 'stripe' ? m.maskMatrix : m.foil)
    c.clip(foilClip(p, kind !== 'stripe'))
    if (kind === 'stripe') c.clip(new Path2D(p.mask))
  }
  coord(matrix)
  const base = find(original, n.origin || n.id)
  switch (kind) {
    case 'text': {
      const t = typography(p, n)
      if (n.painted && content(n, p).trim()) {
        const size = (n.brushSize ?? 100) / 100
        const bw = t.width * size * 1.15,
          bh = t.height * size * 1.29
        c.drawImage(
          brush({ ...n, color: n.brushColor || main.headline.brushColor, seed: 170 }),
          t.offset - bw / 2,
          -bh / 2,
          bw,
          bh,
        )
        typography(p, { ...n, color: n.brushInk || '#ffffff' }).draw(c)
      } else t.draw(c)
      break
    }
    case 'background':
      if (n.pattern === 'gradient') c.fillStyle = gradient(c, w, h, n.dir || 0, n.gradient!)
      if (n.pattern === 'image' && n.image) {
        const img = images[n.image],
          k = Math.max(w / img.width, h / img.height)
        c.drawImage(img, (-img.width * k) / 2, (-img.height * k) / 2, img.width * k, img.height * k)
      } else c.fillRect(-w / 2, -h / 2, w, h)
      break
    case 'rect':
    case 'line':
      c.fillRect(-w / 2, -h / 2, w, h)
      break
    case 'circle':
      c.beginPath()
      c.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2)
      c.fill()
      break
    case 'pattern':
      pattern(c, n)
      break
    case 'logo':
    case 'image':
      if (n.image) {
        const img = images[n.image],
          k = Math.min(w / img.width, h / img.height)
        c.drawImage(img, (-img.width * k) / 2, (-img.height * k) / 2, img.width * k, img.height * k)
      } else if (n.part === 'mark') {
        c.scale(w / 20.6, h / 20.6)
        c.translate(0, 0)
        c.rotate(-0.14)
        c.translate(-10.25, -12)
        const mark = new Path2D()
        mark.arc(12, 12, 11.96, 0, Math.PI * 2)
        mark.addPath(icon)
        c.save()
        c.beginPath()
        c.arc(12, 12, 11.93, 0, Math.PI * 2)
        c.clip()
        c.fill(mark, 'evenodd')
        c.restore()
      } else {
        c.scale(w / 24, h / 24)
        c.translate(-12, -12)
        c.fill(icon)
      }
      break
    case 'brush':
      c.drawImage(brush(n), -w * 0.51, -h * 0.432, w * 1.02, h * 0.864)
      break
    case 'card':
      c.drawImage(material(p, n), -w / 2, -h / 2, w, h)
      break
    case 'foil':
    case 'shine': {
      const anchor = find(original, n.part === 'top' ? 'top' : n.part === 'bottom' ? 'bottom' : 'body')!
      c.drawImage(material(p, n), -anchor.x, -anchor.y)
      break
    }
    case 'shadow': {
      const shade = art([p.foil, n.color, n.blur].join(''), () => {
        const g = surface(fw + 380, fh + 380)
        g.shadowColor = n.color
        g.shadowBlur = n.blur || 0
        g.shadowOffsetX = fw * 2 + 50
        g.shadowOffsetY = 57
        g.drawImage(images[p.foil], 190 - fw * 2, 190, fw, fh)
        return g.canvas
      })
      c.drawImage(shade, -fw / 2 - 190, -fh / 2 - 190)
      break
    }
    case 'stripe': {
      c.scale(1, n.thickness || 1)
      const a = rad(n.dir || 0),
        dx = (w / 2) * Math.cos(a),
        dy = (h / 2) * Math.sin(a),
        x = base?.x ?? n.x,
        y = base?.y ?? n.y
      const ink = c.createLinearGradient(x - dx, y - dy, x + dx, y + dy)
      n.gradient!.forEach((color, i) => ink.addColorStop(i / (n.gradient!.length - 1), color))
      c.fillStyle = ink
      c.translate(-(base?.x ?? n.x), -(base?.y ?? n.y))
      const path = new Path2D(n.path)
      c.fill(path)
      c.clip(path)
      // Reuse the original creases over the ink without altering the image alpha.
      coord(m.maskMatrix)
      const gloss = art('gloss' + p.foil, () => {
        const g = surface(fw, fh, true)
        g.drawImage(images[p.foil], 0, 0, fw, fh)
        const data = g.getImageData(0, 0, fw, fh)
        for (let k = 0; k < data.data.length; k += 4) {
          const lum = data.data[k + 1]
          const v = lum < 17 ? 0 : 255
          data.data[k + 3] *= Math.min(0.68, lum < 17 ? (17 - lum) / 31 : (lum - 17) / 185)
          data.data[k] = data.data[k + 1] = data.data[k + 2] = v
        }
        g.putImageData(data, 0, 0)
        return g.canvas
      })
      c.drawImage(gloss, 0, 0)
      break
    }
    case 'attention':
      marks(c, n)
      break
    case 'glint':
      glint(c, n)
      break
    case 'bolt':
      c.scale(w / 39, h / 60)
      c.translate(-19.5, -30)
      c.fill(
        new Path2D(
          'M30 0 Q32 -1 31 2 L23 24 L37 24 Q39 24 38 26 L5 60 Q3 61 4 58 L14 34 H1 Q-1 34 1 32Z',
        ),
      )
      break
  }
}
export function draw(c: Ctx, p: Scene, m = layout(p), only?: string) {
  const root = c.getTransform()
  for (const i of m.list) {
    if (i.n.kind === 'group' || (only && i.n.id !== only && !i.chain.includes(only))) continue
    c.save()
    drawOne(c, p, i, m, root)
    c.restore()
  }
}
export function raster(p: Scene, width = p.w, matte?: string) {
  const height = Math.max(1, Math.round((width * p.h) / p.w)),
    factor = Math.max(
      1,
      Math.min(3, Math.sqrt(19000000 / width / height), 10000 / Math.max(width, height)),
    )
  const high = surface(width * factor, height * factor)
  high.scale(high.canvas.width / p.w, high.canvas.height / p.h)
  if (matte) {
    high.fillStyle = matte
    high.fillRect(0, 0, p.w, p.h)
  }
  draw(high, p)
  const out = surface(width, height)
  out.imageSmoothingEnabled = true
  out.imageSmoothingQuality = 'high'
  out.drawImage(high.canvas, 0, 0, width, height)
  high.canvas.width = 0
  return out.canvas
}
export async function encode(p: Scene, format = p.format, matte = '#ffffff') {
  await prepare(p)
  const c = raster(p, p.w, format === 'image/jpeg' ? matte : undefined)
  const blob = await new Promise<Blob>((ok, fail) =>
    c.toBlob(
      (b) => (b && b.type === format ? ok(b) : fail(Error('Biçim desteklenmiyor'))),
      format,
      p.quality / 100,
    ),
  )
  c.width = 0
  const url = URL.createObjectURL(blob)
  try {
    const i = new Image()
    i.src = url
    await i.decode()
    if (i.naturalWidth !== p.w || i.naturalHeight !== p.h) throw Error('Piksel doğrulaması başarısız.')
  } finally {
    URL.revokeObjectURL(url)
  }
  return blob
}
