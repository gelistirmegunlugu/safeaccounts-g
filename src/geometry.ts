import { original, reference, find, flatten, main, ref, count, type Layer, type Scene } from './model'
import { rgb } from './material'
import { typography } from './type'
export type Box = { x: number; y: number; w: number; h: number }
export type Item = {
  n: Layer
  source: Layer
  matrix: DOMMatrix
  parent: DOMMatrix
  bounds: Box
  angle: number
  scale: number
  opacity: number
  chain: string[]
  locked: boolean
}
export const transform = (x = 0, y = 0, a = 0, s = 1) =>
  new DOMMatrix().translate(x, y).rotate(a).scale(s)
export function box(m: DOMMatrix, w: number, h: number) {
  const points = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].map(([x, y]) => m.transformPoint({ x: (x * w) / 2, y: (y * h) / 2 }))
  const xx = points.map((v) => v.x),
    yy = points.map((v) => v.y),
    x = Math.min(...xx),
    y = Math.min(...yy)
  return { x, y, w: Math.max(...xx) - x, h: Math.max(...yy) - y }
}
export function union(list: Box[]) {
  const x = Math.min(...list.map((b) => b.x)),
    y = Math.min(...list.map((b) => b.y))
  return {
    x,
    y,
    w: Math.max(...list.map((b) => b.x + b.w)) - x,
    h: Math.max(...list.map((b) => b.y + b.h)) - y,
  }
}
const bases = [original, reference].map((p) => new Map(flatten(p.layers).map((n) => [n.id, n])))
const delta = (n: Layer, b: Layer | undefined, k: 'x' | 'y' | 'a') => n[k] - (b?.[k] || 0)
export function layout(p: Scene) {
  const list: Item[] = [],
    byId = new Map<string, Item>()
  const isRef = Math.abs(p.w / p.h - reference.w / reference.h) < 0.025
  const l = isRef ? ref : main,
    defaults = bases[isRef ? 1 : 0],
    g = l.productGroup
  const { width: W, height: H, bandHeight: B } = l.canvas,
    C = H - B
  const fixed = p.dock !== 'hidden'
  const bh = Math.min(p.h * 0.4, ((p.band / original.band) * B * p.w) / W)
  const available = p.h - (fixed ? bh : 0),
    top = p.dock === 'top' ? bh : 0
  const stacked = p.flow === 'flow' && p.w / available < 0.86
  const square = p.flow === 'flow' && !stacked && p.w / available < 1.23
  const scale = (p.flow === 'crop' ? Math.max : Math.min)(p.w / W, available / C)
  const content = transform((p.w - W * scale) / 2, top + (available - C * scale) / 2, 0, scale)
  const titleW = l.contentBoxesXYWH.brushBounds[2] + l.contentBoxesXYWH.brushBounds[0]
  const stackS = Math.min(p.w / (titleW * 1.04), available / (C * 2.06))
  const squareS = Math.min(p.w / W, available / (C * 1.37))
  const squareTop = top + (available - C * 1.37 * squareS) / 2
  const squareBase = transform((p.w - W * squareS) / 2, squareTop + C * 0.37 * squareS, 0, squareS)
  const title = square
    ? squareBase
    : stacked
      ? transform((p.w - titleW * stackS) / 2, top + (available - C * 2 * stackS) / 2, 0, stackS)
      : content
  const pivot = g.pivotInCanvas
  const product = square
    ? squareBase
    : stacked
      ? transform(
          p.w / 2 - pivot[0] * stackS,
          top + available / 2 + (available / 2 - C * stackS) / 2,
          0,
          stackS,
        )
      : content
  const bandScale = Math.min(p.w / W, bh / B)
  const band = transform(
    (p.w - W * bandScale) / 2,
    (p.dock === 'top' ? 0 : p.h - bh) + bh / 2 - (H - B / 2) * bandScale,
    0,
    bandScale,
  )
  const empty = !count(p).trim()
  const bgColor = rgb(find(p, 'body')?.color || '#000000')
  const bright = bgColor[0] * 0.25 + bgColor[1] * 0.66 + bgColor[2] * 0.09 > 164
  const scopes: Record<string, DOMMatrix> = {
    title,
    marks: product,
    pack: product,
    band,
    back: new DOMMatrix(),
  }
  function walk(layers: Layer[], parent: DOMMatrix, chain: string[], alpha: number, locked: boolean) {
    for (const source of layers) {
      const id = source.origin || source.id
      if (
        source.hidden ||
        (id === 'band' && p.dock === 'hidden') ||
        (empty && ['sets', 'setLabel', 'separator'].includes(id))
      )
        continue
      const base = bases[0].get(id),
        d = defaults.get(id)
      const n = { ...source }
      const root = chain.every((k) => byId.get(k)?.n.w === 1)
      let outer = root
        ? parent.multiply(
            scopes[id] || (n.w === 1 ? new DOMMatrix() : transform(0, 0, 0, p.w / original.w)),
          )
        : parent
      if (base && d) {
        for (const key of ['x', 'y', 'w', 'h'] as const) n[key] += d[key] - base[key]
      }
      if (square && ['steamText', 'steamIcon'].includes(id)) {
        const bounds = l.contentBoxesXYWH,
          mid = (bounds.steamIcon[0] + bounds.steamText[0] + bounds.steamText[2]) / 2
        outer = outer
          .translate(W * 0.5, -C * 0.15)
          .scale(1.35)
          .translate(-mid, -(bounds.steamIcon[1] + bounds.steamIcon[3] / 2))
      }
      if (square && ['paint', 'levelText', 'raiseText'].includes(id))
        outer = outer.translate(0, -C * 0.1)
      if (bright && ['unit', 'amount'].includes(id) && source.stroke === undefined) {
        n.stroke = 1.8
        n.outline = '#16172a'
      }
      if (id === 'pack') {
        outer = outer.translate(...(pivot as [number, number]))
        n.x = delta(source, base, 'x')
        n.y = delta(source, base, 'y')
        n.s *= g.scale / main.productGroup.scale
      }
      if (['back', 'base', 'pattern'].includes(id) && base) {
        n.w = p.w
        n.h = p.h
        n.x = p.w / 2 + delta(source, base, 'x')
        n.y = p.h / 2 + delta(source, base, 'y')
      }
      if (id === 'pattern' && (stacked || square)) {
        n.cx = (n.cx || 0) + (stacked ? 0.5 : 0.78) - l.background.halftoneCenter[0] / W
        n.cy = (n.cy || 0) + (stacked ? 0.69 : 0.54) - l.background.halftoneCenter[1] / H
      }
      if (id === 'bandFill') {
        n.w = p.w / bandScale
        n.h = bh / bandScale
      }
      if (empty && ['bolt', 'delivery'].includes(id))
        n.x -=
          (l.contentBoxesXYWH.bolt[0] -
            (W - l.contentBoxesXYWH.deliveryText[0] - l.contentBoxesXYWH.deliveryText[2])) /
          2
      if (p.inline && ['amount', 'unit'].includes(id)) {
        const [x, y, w, h] = g.amount.boxXYWH,
          unitWidth = w * 0.25
        const center = transform(
          x + w / 2,
          (y + g.unit.boxXYWH[1] + g.unit.boxXYWH[3]) * 0.46,
          g.amount.angleDeg,
        ).transformPoint({ x: id === 'unit' ? (w - unitWidth) / 2 : -unitWidth * 0.6, y: 0 })
        n.x = center.x + delta(source, base, 'x')
        n.y = center.y + delta(source, base, 'y')
        n.w = id === 'unit' ? unitWidth : w - unitWidth * 1.2
        n.h = h * 0.6
      }
      // Keep the painted edge clear of the emblem and the adjacent headline.
      if (n.painted && id === 'levelText') n.s *= 0.9
      if (n.painted && id === 'steamText') n.s *= 0.94
      const m = outer.multiply(transform(n.x, n.y, n.a, n.s))
      const item: Item = {
        source,
        n,
        parent: outer,
        matrix: m,
        bounds: box(m, n.w, n.h),
        angle: (Math.atan2(m.b, m.a) * 180) / Math.PI,
        scale: Math.hypot(m.a, m.b),
        opacity: alpha * n.opacity,
        chain,
        locked: locked || !!n.locked,
      }
      if (n.kind === 'brush') item.bounds = box(m, n.w * 0.988, n.h * 0.845)
      if (n.kind === 'text') {
        const t = typography(p, n)
        item.bounds = box(m.translate(t.offset), t.width, t.height)
      }
      list.push(item)
      byId.set(source.id, item)
      if (n.children) {
        const childM = m.translate(
          ...((id === 'pack'
            ? [-g.pivotInFoil[0], -g.pivotInFoil[1]]
            : id === 'back'
              ? [-p.w / 2, -p.h / 2]
              : [-(d?.x ?? 0), -(d?.y ?? 0)]) as [number, number]),
        )
        walk(n.children, childM, [...chain, source.id], item.opacity, item.locked)
        const parts = n.children
          .map((k) => byId.get(k.id))
          .filter((part): part is Item => !!part && part.n.kind !== 'shadow')
        if (parts.length) item.bounds = union(parts.map((k) => k.bounds))
      }
    }
  }
  walk(p.layers, new DOMMatrix(), [], 1, false)
  const pack = byId.get('pack')
  const foil = pack?.matrix.translate(-g.pivotInFoil[0], -g.pivotInFoil[1]) || new DOMMatrix()

  const body = byId.get('body')
  const bodyBase = bases[0].get('body')!
  const maskMatrix = body?.matrix.translate(-bodyBase.x, -bodyBase.y) ?? foil
  return { list, byId, foil, maskMatrix, bh }
}
export type Layout = ReturnType<typeof layout>
export function overflow(p: Scene, all = layout(p)) {
  return all.list.filter(
    ({ n, bounds: b }) =>
      !['group', 'shadow', 'shine', 'pattern', 'background', 'stripe'].includes(n.kind) &&
      (b.x < -0.6 || b.y < -0.6 || b.x + b.w > p.w + 0.6 || b.y + b.h > p.h + 0.6),
  )
}
export function applyWorld(p: Scene, item: Item, change: DOMMatrix) {
  const n = find(p, item.n.id)!
  const m = item.parent.inverse().multiply(change).multiply(item.matrix)
  n.x += m.e - item.n.x
  n.y += m.f - item.n.y
  n.a = (Math.atan2(m.b, m.a) * 180) / Math.PI
  n.s *= Math.hypot(m.a, m.b) / item.n.s
}
