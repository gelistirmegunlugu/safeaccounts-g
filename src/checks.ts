import { rules, content, count, main, type Profile, type Scene } from './model'
import { overflow } from './geometry'
export type Notice = { id: string; message: string; level: string; target?: string }
export function review(p: Scene, r: Profile, listing = false, total = 1, format = p.format) {
  const notes: Notice[] = []
  if (p.profile === 'free' && !listing) return notes
  function add(id: string, target?: string, message?: string) {
    const rule = r.checks.find((c) => c.id === id)!
    notes.push({ id, level: rule.level, target, message: message || rule.message })
  }
  if (!r.image.formatsShown.includes(format)) add('format')
  if (listing && total > r.image.maxImagesPerListing) add('count')
  if (p.w !== r.image.recommended.width || p.h !== r.image.recommended.height)
    add(
      'dimensions',
      undefined,
      'Önerilen ölçü ' +
        r.image.recommended.width +
        ' × ' +
        r.image.recommended.height +
        ' px. Mevcut ölçüyü koruyabilirsiniz.',
    )
  if (p.mode === 'custom' || (!p.linked && Number(count(p)) * main.defaults.xpPerSet !== p.xp))
    add(
      'amountMismatch',
      'sets',
      'XP ve set bilgisini doğrulayın. ' + main.defaults.xpPerSet + ' XP bir set eder.',
    )
  const active = (nodes: Scene['layers']): Scene['layers'] =>
    nodes.flatMap((n) =>
      n.hidden || !n.opacity || (n.id === 'band' && p.dock === 'hidden')
        ? []
        : [n, ...active(n.children || [])],
    )
  for (const n of active(p.layers).filter((n) => n.kind === 'text')) {
    const t = content(n, p)
    if (p.manual && /otomati[kğ]|7\s*\/\s*24/iu.test(t.toLocaleLowerCase('tr-TR')))
      add(
        'deliveryMismatch',
        n.id,
        'Manuel teslimat seçili. Otomatik teslimat ifadesini gözden geçirin.',
      )
    if (
      /(?:\+?\d[ ().-]*){10,}|\S+@\S+\.\S+|https?:|www\.|\b\w+\.(?:com|net|gg|org|me|tr)\b|whats?app|telegram|discord|arkadaş kod|trade|takas bağlant|hesap (bilgi|giriş|şifre)/iu.test(
        t,
      )
    )
      add('contactOrRedirect', n.id)
    if (/garanti|kesin seviye|saniye|dakikada|cüzdan kod/i.test(t)) add('misleadingTitle', n.id)
  }
  for (const i of overflow(p))
    notes.push({ id: 'over', level: 'advice', message: i.n.name + ' tuvalden taşıyor.', target: i.n.id })
  add('rights')
  add('duplicate')
  return notes
}
export function validateRules(value: Profile) {
  function same(a: unknown, b: unknown): boolean {
    if (a === null) return b === null || (typeof b === 'number' && Number.isFinite(b) && b > 0)
    if (Array.isArray(a))
      return Array.isArray(b) && b.length === a.length && a.every((v, i) => same(v, b[i]))
    if (typeof a === 'object')
      return (
        !!b &&
        typeof b === 'object' &&
        Object.entries(a).every(([key, v]) => same(v, (b as Record<string, unknown>)[key])) &&
        Object.keys(a).length === Object.keys(b).length
      )
    if (typeof a === 'number') return Number.isInteger(b) && Number(b) > 0
    if (typeof a === 'string') return typeof b === 'string' && b.trim().length > 0
    return a === b
  }
  if (
    !same(rules, value) ||
    value.schemaVersion !== rules.schemaVersion ||
    value.id !== rules.id ||
    value.scope.site !== rules.scope.site ||
    value.scope.selection.join() !== rules.scope.selection.join() ||
    value.scope.deliveryTypesChecked.join() !== rules.scope.deliveryTypesChecked.join() ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value.checkedOn) ||
    isNaN(Date.parse(value.checkedOn)) ||
    new Date(value.checkedOn).toISOString().slice(0, 10) !== value.checkedOn ||
    !Object.values({ ...value.sources, formUrl: value.scope.form }).every((u) =>
      /^https:\/\/(?:www\.|cdn\.)?itemsatis\.com\//.test(u),
    ) ||
    value.checks.some(
      (v, i) =>
        v.id !== rules.checks[i].id ||
        v.level !== rules.checks[i].level ||
        v.source !== rules.checks[i].source,
    ) ||
    value.image.formatsShown.slice().sort().join() !== rules.image.formatsShown.slice().sort().join() ||
    !value.image.formatsShown.includes(value.profiles.itemsatis.defaultFormat) ||
    value.image.recommended.width !== value.profiles.itemsatis.defaultSize[0] ||
    value.image.recommended.height !== value.profiles.itemsatis.defaultSize[1] ||
    Math.max(...value.profiles.itemsatis.defaultSize) > 5500
  )
    throw Error('Şema, kategori, kaynaklar veya değerler uyumsuz.')
  return value
}
export function differences(a: unknown, b: unknown, path = ''): string[] {
  if (a && typeof a === 'object' && b && typeof b === 'object')
    return Object.entries(a).flatMap(([key, v]) =>
      differences(v, (b as Record<string, unknown>)[key], path ? path + '.' + key : key),
    )
  return a === b ? [] : [path + ' · ' + String(a) + ' → ' + String(b)]
}
