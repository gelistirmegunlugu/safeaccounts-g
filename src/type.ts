import { content, type Layer, type Scene } from './model'
import { memo, surface, type Ctx } from './material'
const cache = memo<{ x: number; y: number; w: number; h: number }>(700)
export const rad = (d: number) => (d * Math.PI) / 180
const EM = 220
function write(c: Ctx, n: Layer, t: string, font: string, spacing: number, measuring: boolean) {
  c.font = EM + 'px "' + font + '"'
  c.textBaseline = 'alphabetic'
  c.fillStyle = measuring ? '#000' : n.color
  c.lineJoin = 'round'
  const lines = t.split('\n')
  if ('letterSpacing' in c) c.letterSpacing = EM * spacing + 'px'
  lines.forEach((line, i) => {
    const w = c.measureText(line).width
    const x = n.align === 'left' ? 0 : n.align === 'right' ? -w : -w / 2,
      y = i * EM * (n.leading ?? 1.1)
    const extra = EM * (n.weight || 0)
    if (n.stroke) {
      c.strokeStyle = measuring ? '#000' : n.outline || '#000'
      c.lineWidth = n.stroke * EM * 0.02 + extra
      c.strokeText(line, x, y)
    }
    if (extra) {
      c.strokeStyle = c.fillStyle
      c.lineWidth = extra
      c.strokeText(line, x, y)
    }
    c.fillText(line, x, y)
  })
}
export function typography(p: Scene, n: Layer) {
  const t = content(n, p)
  const auto = n.autoFont && n.id === 'amount'
  const font = auto
    ? t.length <= 4
      ? 'Barlow Condensed'
      : t.length === 5
        ? 'Anton'
        : 'Saira Extra Condensed'
    : n.font!
  const track =
    (n.tracking || 0) + (auto ? (t.length <= 3 ? 0.012 : t.length === 4 ? -0.004 : -0.008) : 0)
  const shear = -Math.tan(rad(n.skew || 0))
  const ink = cache(
    JSON.stringify([t, font, track, shear, n.weight, n.leading, n.align, n.stroke]),
    () => {
      const lines = t.split('\n'),
        g = surface(1, 1, true)
      g.font = EM + 'px "' + font + '"'
      const width = Math.max(
        ...lines.map((l) => g.measureText(l).width + l.length * EM * Math.abs(track)),
      )
      const height = EM * (2 + lines.length * (n.leading || 1.1))
      const ww = Math.ceil(width + EM * 2 + height * Math.abs(shear) * 2),
        hh = Math.ceil(height)
      const factor = Math.min(1, 8000 / ww, 4000 / hh, Math.sqrt(4000000 / (ww * hh)))
      const ctx = surface(ww * factor, hh * factor, true)
      const ox = n.align === 'left' ? (ww - width) / 2 : n.align === 'right' ? (ww + width) / 2 : ww / 2,
        oy = EM * 1.5
      ctx.scale(factor, factor)
      ctx.translate(ox, oy)
      ctx.transform(1, 0, shear, 1, 0, 0)
      write(ctx, n, t, font, track, true)
      const { width: w, height: h } = ctx.canvas
      const d = ctx.getImageData(0, 0, w, h).data
      let x0 = w,
        x1 = 0,
        y0 = h,
        y1 = 0
      for (let i = 3; i < d.length; i += 4)
        if (d[i] > 5) {
          const x = (i >> 2) % w,
            y = Math.floor((i >> 2) / w)
          if (x < x0) x0 = x
          if (x > x1) x1 = x
          if (y < y0) y0 = y
          if (y > y1) y1 = y
        }
      if (x1 < x0) return { x: 0, y: 0, w: 1, h: EM }
      return {
        x: x0 / factor - ox,
        y: y0 / factor - oy,
        w: (x1 - x0 + 1) / factor,
        h: (y1 - y0 + 1) / factor,
      }
    },
  )
  let lo = 0,
    hi = EM * Math.max(n.w, n.h)
  for (let i = 0; i < 32; i++) {
    const mid = (hi + lo) / 2
    if ((ink.w * mid) / EM <= n.w && (ink.h * mid) / EM <= n.h) lo = mid
    else hi = mid
  }
  const size = n.size || lo,
    k = size / EM,
    width = ink.w * k,
    height = ink.h * k
  const offset = n.align === 'left' ? (width - n.w) / 2 : n.align === 'right' ? (n.w - width) / 2 : 0
  const stretch =
    ['levelText', 'raiseText', 'steamText', 'setLabel', 'delivery'].includes(n.id) && !n.size
      ? Math.min(n.w / width, 1.14)
      : 1
  const tall =
    ['steamText', 'setLabel', 'delivery'].includes(n.id) && !n.size ? Math.min(n.h / height, 1.19) : 1
  return {
    size,
    width: width * stretch,
    height: height * tall,
    offset,
    font,
    draw(c: Ctx) {
      c.scale(stretch, tall)
      c.translate(offset - width / 2, -height / 2)
      c.scale(k, k)
      c.translate(-ink.x, -ink.y)
      c.transform(1, 0, shear, 1, 0, 0)
      if (n.shadow) {
        c.shadowBlur = n.shadow * Math.hypot(c.getTransform().a, c.getTransform().b)
        c.shadowColor = n.shadowColor || '#000000'
        c.shadowOffsetY = c.shadowBlur * 0.6
      }
      write(c, n, t, font, track, false)
    },
  }
}
