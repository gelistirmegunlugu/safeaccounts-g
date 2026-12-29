import { find, main, original, type Scene } from './model'

export const themes = [
  {
    name: 'Sarı',
    base: main.background.color,
    dots: main.background.halftone,
    ink: '#000000',
    paint: main.headline.brushColor,
    body: '#101014',
    accent: main.productGroup.amount.color,
    band: '#000000',
    metal: main.productGroup.stripeGradient,
  },
  {
    name: 'Mercan',
    base: '#ff996d',
    dots: '#ed4a12',
    ink: '#230d16',
    paint: '#cf0710',
    body: '#40101c',
    accent: '#ffb771',
    band: '#230d16',
    metal: ['#aa3514', '#ff8545', '#fff2be', '#fa5c24', '#ffc582'],
  },
  {
    name: 'Buz',
    base: '#85e4ff',
    dots: '#1383de',
    ink: '#071633',
    paint: '#1042d8',
    body: '#0b2456',
    accent: '#7cf3ff',
    band: '#06132d',
    metal: ['#2267ae', '#66caff', '#ffffff', '#1b87ee', '#c7ffff'],
  },
  {
    name: 'Lila',
    base: '#ccafff',
    dots: '#8747ed',
    ink: '#200c39',
    paint: '#7120bd',
    body: '#32145a',
    accent: '#f3b7ff',
    band: '#1e0936',
    metal: ['#7533b6', '#e797ff', '#fff5ff', '#bd60ef', '#f1c3ff'],
  },
  {
    name: 'Nane',
    base: '#76f2c1',
    dots: '#00a477',
    ink: '#032e28',
    paint: '#006958',
    body: '#073d34',
    accent: '#83ffbe',
    band: '#052721',
    metal: ['#15795d', '#7bffe4', '#f5ffff', '#29ba8d', '#bdffbe'],
  },
]
export function applyTheme(p: Scene, index: number) {
  const theme = themes[index]
  p.theme = index
  const colors: Record<string, string> = {
    base: theme.base,
    pattern: theme.dots,
    paint: theme.paint,
    body: theme.body,
    bolt: theme.base,
    amount: theme.accent,
    bandFill: theme.band,
    shade: index ? theme.band : '#341000',
  }
  function walk(nodes: Scene['layers']) {
    for (const n of nodes) {
      if (n.locked) continue
      const key = n.origin || n.id
      if (key === 'base') {
        n.pattern = 'solid'
        n.gradient = [theme.base, theme.dots]
      }
      if (n.kind === 'stripe') n.gradient = [...theme.metal]
      if (n.kind === 'text') n.brushColor = theme.paint
      if (colors[key]) n.color = colors[key]
      else if (['steamText', 'levelText', 'steamIcon', 'markL', 'markR'].includes(key))
        n.color = theme.ink
      else if (['unit', 'sets', 'setLabel', 'delivery', 'raiseText', 'separator'].includes(key))
        n.color = find(original, key)!.color
      if (n.children) walk(n.children)
    }
  }
  walk(p.layers)
}
