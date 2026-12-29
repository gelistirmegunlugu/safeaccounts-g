import main from '../layout.json'
import ref from '../reference-layout.json'
import rules from '../itemsatis.rules.json'
export { main, ref, rules }
export type Profile = typeof rules
export type Dock = 'bottom' | 'top' | 'free' | 'hidden'
export type Mode = 'shortExact' | 'plain' | 'dot' | 'custom'
export type Kind =
  | 'group'
  | 'text'
  | 'card'
  | 'foil'
  | 'shine'
  | 'stripe'
  | 'glint'
  | 'attention'
  | 'brush'
  | 'logo'
  | 'bolt'
  | 'background'
  | 'pattern'
  | 'rect'
  | 'circle'
  | 'line'
  | 'image'
  | 'shadow'
export type Layer = {
  id: string
  origin?: string
  name: string
  kind: Kind
  x: number
  y: number
  w: number
  h: number
  a: number
  s: number
  opacity: number
  hidden?: boolean
  locked?: boolean
  children?: Layer[]
  painted?: boolean
  brushColor?: string
  brushInk?: string
  brushSize?: number
  color: string
  gradient?: string[]
  dir?: number
  density?: number
  pattern?: string
  cx?: number
  cy?: number
  text?: string
  font?: string
  autoFont?: boolean
  size?: number
  weight?: number
  tracking?: number
  skew?: number
  align?: 'left' | 'center' | 'right'
  leading?: number
  outline?: string
  stroke?: number
  shadow?: number
  shadowColor?: string
  upper?: boolean
  image?: string
  path?: string
  part?: string
  brightness?: number
  frame?: string
  frameBright?: number
  thickness?: number
  blur?: number
  rays?: number
  seed?: number
}
export type Scene = {
  projectId?: string
  theme?: number
  version: 1
  name: string
  w: number
  h: number
  profile: 'itemsatis' | 'free'
  format: string
  quality: number
  ratio: boolean
  flow: 'fit' | 'flow' | 'crop'
  bandStates?: Partial<Record<'fixed' | 'free', Pick<Layer, 'x' | 'y' | 'a' | 's'>>>
  xp: number
  mode: Mode
  linked: boolean
  sets: string
  custom: string
  inline: boolean
  dock: Dock
  band: number
  mask: string
  foil: string
  manual: boolean
  stock: string
  cards: string
  guide: number
  layers: Layer[]
  uploads: Record<string, string>
  fonts: Record<string, string>
}
export const uid = () => crypto.randomUUID()
export function xpValue(input: string) {
  const t = input
    .trim()
    .replace(/\s*xp$/i, '')
    .trim()
  if (!/^(?:\d+|\d{1,2}\.\d{3}|\d+\s*k)$/i.test(t))
    throw Error('Tam sayı girin. Örneğin 55000, 55.000 veya 55K XP.')
  const v = Number(t.replace('.', '').replace(/\s*k$/i, '000'))
  if (v < 1 || v > 99999) throw Error('XP değeri 1 ile 99.999 arasında olmalı.')
  return v
}
export function display(p: Pick<Scene, 'mode' | 'xp' | 'custom'>) {
  if (p.mode === 'custom') return p.custom
  if (p.mode === 'shortExact' && p.xp % 1000 === 0) return p.xp / 1000 + 'K'
  return p.mode === 'plain' ? String(p.xp) : p.xp.toLocaleString('tr-TR')
}
export const count = (p: Scene) =>
  p.linked ? (p.xp % main.defaults.xpPerSet ? '' : String(p.xp / main.defaults.xpPerSet)) : p.sets
export function flatten(nodes: Layer[]): Layer[] {
  return nodes.flatMap((n) => [n, ...flatten(n.children || [])])
}
export const find = (p: Scene, id: string) => flatten(p.layers).find((n) => n.id === id)
export const parentOf = (p: Scene, id: string) =>
  flatten(p.layers).find((n) => n.children?.some((k) => k.id === id))
export const siblings = (p: Scene, id: string) => parentOf(p, id)?.children || p.layers
export function layer(
  id: string,
  name: string,
  kind: Kind,
  [x, y, w, h]: number[],
  params: Partial<Layer> = {},
): Layer {
  return {
    id,
    name,
    kind,
    x: x + w / 2,
    y: y + h / 2,
    w,
    h,
    a: 0,
    s: 1,
    opacity: 1,
    color: '#000000',
    ...params,
  }
}
export const centered = (x: number, y: number, w: number, h: number = w) => [x - w / 2, y - h / 2, w, h]
export const textLayer = (
  id: string,
  name: string,
  b: number[],
  text: string,
  font: string,
  params: Partial<Layer> = {},
) =>
  layer(id, name, 'text', b, {
    text,
    font,
    tracking: 0,
    weight: 0,
    leading: 1.1,
    skew: 0,
    align: 'center',
    ...params,
  })
const group = (id: string, name: string, b: number[], children: Layer[], params: Partial<Layer> = {}) =>
  layer(id, name, 'group', b, { children, ...params })
export function template(l = main): Scene {
  const { canvas: c, background: bg, headline: hl, contentBoxesXYWH: b, productGroup: g } = l
  const { width: w, height: h, bandHeight: bh } = c,
    ch = h - bh,
    { cards, foil, amount, unit } = g
  const [fw, fh] = foil.size,
    [px, py] = g.pivotInFoil
  const [tx, ty, tw, th] = b.setText
  const band = group(
    'band',
    'Bilgi bandı',
    [0, ch, w, bh],
    [
      layer('bandFill', 'Bant zemini', 'rect', [0, ch, w, bh]),
      textLayer(
        'sets',
        'Set sayısı',
        [tx, ty + th * 0.18, tw * 0.29, th * 0.77],
        '',
        'Barlow Condensed',
        { color: hl.light, tracking: 0.01 },
      ),
      textLayer(
        'setLabel',
        'Kart seti',
        [tx + tw * 0.32, ty, tw * 0.68, th],
        'KART SETİ',
        'Barlow Condensed',
        { color: hl.light, tracking: 0.014 },
      ),
      layer('separator', 'Ayırıcı', 'rect', b.separator, { color: hl.light }),
      layer('bolt', 'Şimşek', 'bolt', b.bolt, { color: bg.color }),
      textLayer(
        'delivery',
        'Teslimat',
        [...b.deliveryText],
        l.defaults.deliveryLabel,
        'Barlow Condensed',
        { color: hl.light, tracking: 0.011 },
      ),
    ],
  )
  const cardList = cards.backToFront.map(({ id, width, angleDeg, center, tint }, i) => {
    const height = (width * cards.size[1]) / cards.size[0],
      bounds = centered(center[0], center[1], width, height)
    const [lx, ly] = cards.logoCenterOnFrontCard,
      k = width / cards.size[0]
    const label = ['Altın', 'Kırmızı', 'Siyah'][i] + ' kart'
    return group(
      id,
      label,
      bounds,
      [
        layer(id + 'Card', label + ' dokusu', 'card', bounds, {
          color: tint || '#101521',
          frame: tint || '#b9bec8',
          brightness: 100,
          frameBright: 100,
        }),
        layer(
          id + 'Logo',
          'Kart logosu',
          'logo',
          centered(bounds[0] + lx * k, bounds[1] + ly * k, cards.logoDiameter * k),
          { part: 'mark', color: '#ffffff', hidden: i !== 2 },
        ),
      ],
      { a: angleDeg },
    )
  })
  const stripes = g.graphics.flatMap(({ path }, i) =>
    path.split(/(?=M)/).map((seg, j) => {
      const nums = seg.match(/[\d.]+/g)!.map(Number),
        x = nums.filter((_, i) => !(i % 2)),
        y = nums.filter((_, i) => i % 2)
      return layer(
        'stripe' + i + j,
        ['Üst sol', 'Alt sol', 'Alt sağ'][i] + ' · ' + (j + 1),
        'stripe',
        [
          Math.min(...x),
          Math.min(...y),
          Math.max(...x) - Math.min(...x),
          Math.max(...y) - Math.min(...y),
        ],
        { path: seg, gradient: g.stripeGradient, dir: 12, thickness: 1 },
      )
    }),
  )
  const pack = group(
    'pack',
    'XP paketi',
    [0, -380, fw, fh + 380],
    [
      layer('shade', 'Temas gölgesi', 'shadow', [0, 0, fw, fh], {
        opacity: 0.77,
        blur: 34,
        color: '#341000',
      }),
      group('cards', 'Kartlar', [0, -380, fw, 720], cardList),
      group(
        'wrap',
        'Folyo',
        [0, 0, fw, fh],
        [
          layer('body', 'Paket gövdesi', 'foil', [94, 250, fw - 188, 990], {
            part: 'body',
            color: '#101014',
            brightness: 100,
          }),
          layer('top', 'Gümüş yırtık', 'foil', [75, 60, fw - 150, 240], {
            part: 'top',
            color: '#bebebe',
            brightness: 100,
          }),
          layer('bottom', 'Alt pres', 'foil', [90, 1240, fw - 180, 104], {
            part: 'bottom',
            color: '#bebebe',
            brightness: 100,
          }),
        ],
      ),
      group('stripes', 'Altın şeritler', [94, 250, fw - 188, 850], stripes),
      textLayer('amount', 'XP miktarı', amount.boxXYWH, '', 'League Spartan', {
        color: amount.color,
        a: amount.angleDeg,
        skew: 15,
        autoFont: true,
      }),
      textLayer('unit', 'XP birimi', unit.boxXYWH, unit.text, 'League Spartan', {
        color: unit.color,
        a: unit.angleDeg,
        skew: 14,
      }),
      layer('shine', 'Yüzey ışığı', 'shine', [94, 250, fw - 188, 990], { opacity: 0.5 }),
      group(
        'stars',
        'Parıltılar',
        [120, 120, fw - 180, 1150],
        g.glintsXYRadius.map(([x, y, r], i) =>
          layer('star' + i, 'Parıltı ' + (i + 1), 'glint', centered(x, y, r * 2), {
            color: '#fff3d0',
            rays: 8,
            a: -17,
          }),
        ),
      ),
    ],
    { x: px, y: py, a: g.clockwiseDegrees, s: g.scale },
  )
  const headline = group(
    'title',
    'Başlık',
    [0, 0, b.brushBounds[2] + b.brushBounds[0], ch],
    [
      layer('steamIcon', 'Steam simgesi', 'logo', b.steamIcon),
      textLayer('steamText', 'Steam', b.steamText, hl.top, 'League Spartan', { tracking: 0.012 }),
      textLayer('levelText', 'Seviyeni', b.levelText, hl.middle, 'Anton', {
        a: hl.middleAngleDeg,
        skew: 8,
        tracking: 0.028,
        weight: 0.006,
      }),
      layer('paint', 'Kuru fırça', 'brush', b.brushBounds, {
        a: hl.brushAngleDeg,
        color: hl.brushColor,
        seed: 170,
      }),
      textLayer('raiseText', 'Yükselt!', b.raiseTextBounds, hl.bottom, 'Anton', {
        color: hl.light,
        a: hl.brushAngleDeg,
        skew: 16,
        tracking: 0.042,
        weight: 0.017,
      }),
    ],
  )
  const [cx, cy] = bg.halftoneCenter
  const layers = [
    group(
      'back',
      'Arka plan',
      [0, 0, w, h],
      [
        layer('base', 'Zemin', 'background', [0, 0, w, h], {
          color: bg.color,
          pattern: 'solid',
          gradient: [bg.color, '#ff9708'],
          dir: 90,
        }),
        layer('pattern', 'Tram deseni', 'pattern', [0, 0, w, h], {
          pattern: 'dots',
          color: bg.halftone,
          opacity: bg.halftoneOpacity,
          cx: cx / w,
          cy: cy / h,
          dir: 0,
          density: 100,
        }),
      ],
    ),
    headline,
    group(
      'marks',
      'Vurgu çizgileri',
      [w * 0.58, h * 0.17, w * 0.38, h * 0.57],
      [
        layer('markL', 'Sol vurgu', 'attention', [w * 0.58, ch * 0.2, w * 0.053, ch * 0.167]),
        layer('markR', 'Sağ vurgu', 'attention', [w * 0.905, ch * 0.684, w * 0.057, ch * 0.161], {
          a: 145,
        }),
      ],
    ),
    pack,
    band,
  ]
  return {
    version: 1,
    name: 'Steam XP Paketi',
    w,
    h,
    ratio: rules.profiles.itemsatis.lockAspectInitially,
    format: rules.profiles.itemsatis.defaultFormat,
    quality: 96,
    profile: 'itemsatis',
    flow: 'flow',
    mode: amount.format as Mode,
    xp: amount.raw,
    custom: '',
    linked: l.defaults.autoSets,
    sets: '',
    dock: c.bandDock as Dock,
    band: bh,
    inline: false,
    mask: foil.bodyMaskPath,
    foil: 'foil',
    manual: false,
    cards: '',
    stock: '',
    guide: 3,
    layers,
    uploads: {},
    fonts: {},
  }
}
export const original = template(),
  reference = template(ref)
export function content(n: Layer, p: Scene) {
  const t = n.id === 'amount' ? display(p) : n.id === 'sets' ? count(p) : n.text || ''
  return (n.upper ? t.toLocaleUpperCase('tr-TR') : t).normalize('NFC')
}
