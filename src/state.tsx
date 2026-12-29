import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { get, saveProject } from './vault'
import {
  type Layer,
  type Scene,
  original,
  rules,
  find,
  uid,
  layer,
  centered,
  textLayer,
  siblings,
  flatten,
  type Profile,
  parentOf,
  content,
} from './model'
import { typography } from './type'
import { prepare } from './material'
import { applyWorld, layout, transform, union } from './geometry'
import { importImage } from './files'
export type Edit = (p: Scene) => void
export type Modal =
  | 'mask'
  | 'project'
  | 'projects'
  | 'resize'
  | 'return'
  | 'export'
  | 'rules'
  | 'preview'
  | 'add'
  | 'templates'
  | 'help'
  | 'background'
  | ''
export type Action =
  | 'delete'
  | 'copy'
  | 'reset'
  | 'front'
  | 'back'
  | 'group'
  | 'ungroup'
  | 'lock'
  | 'hide'
  | 'left'
  | 'center'
  | 'right'
  | 'top'
  | 'middle'
  | 'bottom'
  | 'spaceX'
  | 'spaceY'
export type Studio = ReturnType<typeof useStudioState>
export const Context = createContext<Studio>(null!)
export const useStudio = () => useContext(Context)
export async function boot() {
  const [saved, r] = await Promise.all([get<Scene>('studio-v1'), get<Profile>('profile')])
  const profile = r || rules
  const p = saved || {
    ...original,
    w: profile.image.recommended.width,
    h: profile.image.recommended.height,
    format: profile.profiles.itemsatis.defaultFormat,
  }
  p.projectId ??= uid()
  await prepare(p)
  return { p, profile }
}
export function useStudioState(start: Awaited<ReturnType<typeof boot>>) {
  const [p, render] = useState(start.p),
    [profile, changeProfile] = useState(start.profile)
  const [sel, select] = useState<string[]>([]),
    [modal, dialog] = useState<Modal>(''),
    [drawer, open] = useState(window.innerWidth <= 940 ? 'right' : ''),
    [message, notify] = useState(''),
    [zoom, setZoom] = useState(0),
    [guides, setGuides] = useState(false),
    [snap, setSnap] = useState(true),
    [hand, setHand] = useState(false),
    [saved, setSaved] = useState(true)
  const [quick, setQuick] = useState(true)
  const current = useRef(p),
    past = useRef<Scene[]>([]),
    next = useRef<Scene[]>([]),
    lastEdit = useRef({ time: 0, key: '' })
  const m = useRef<{ p: Scene; m: ReturnType<typeof layout> } | null>(null)
  if (p !== m.current?.p) m.current = { p, m: layout(p) }
  const geo = m.current.m
  const selected = sel.map((id) => find(p, id)).filter((n): n is Layer => !!n)
  const visible = sel.flatMap((id) => geo.byId.get(id) || [])
  function pick(ids: string[], show = false) {
    select(ids)
    setQuick(!ids.length)
    if (show && window.innerWidth <= 940) open('right')
  }
  function showError(e: unknown) {
    if (e) notify(e instanceof Error ? e.message : 'İşlem yapılamadı.')
  }
  async function attempt(fn: () => Promise<unknown>) {
    try {
      await fn()
    } catch (e) {
      showError(e)
    }
  }
  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => notify(''), 3700)
    return () => clearTimeout(t)
  }, [message])
  useEffect(() => {
    setSaved(false)
    const t = setTimeout(() => saveProject(p).then(() => setSaved(true), showError), 320)
    function flush() {
      void saveProject(current.current)
    }
    window.addEventListener('pagehide', flush)
    return () => {
      clearTimeout(t)
      window.removeEventListener('pagehide', flush)
    }
  }, [p])
  function switchProject(d: Scene) {
    void attempt(async () => {
      await saveProject(current.current)
      await prepare(d)
      past.current = []
      next.current = []
      lastEdit.current.key = ''
      display(d)
      pick([])
      dialog('')
      open('')
      setZoom(0)
    })
  }
  function display(d: Scene) {
    current.current = d
    render(d)
  }
  function commit(d: Scene, key = '', before = current.current) {
    const now = Date.now()
    if (!key || lastEdit.current.key !== key || now - lastEdit.current.time > 650) {
      past.current = [...past.current.slice(-69), before]
    }
    next.current = []
    lastEdit.current = { time: now, key }
    display(d)
  }
  function edit(op: Edit, key = '') {
    const d = structuredClone(current.current)
    op(d)
    commit(d, key)
  }
  function patch(ch: Partial<Scene>, key = '') {
    edit((d) => Object.assign(d, ch), key)
  }
  function change(id: string, ch: Partial<Layer>, key = '') {
    edit(
      (d) => {
        const n = find(d, id)
        if (n && ((!n.locked && !geo.byId.get(id)?.locked) || 'locked' in ch || 'hidden' in ch))
          Object.assign(n, ch)
      },
      key ? id + key : '',
    )
  }
  function undo(redo = false) {
    const [src, dst] = redo ? [next.current, past.current] : [past.current, next.current]
    const d = src.pop()
    if (d) {
      dst.push(current.current)
      display(d)
      lastEdit.current.key = ''
      pick([])
      dialog('')
    }
  }
  function add(n: Layer, data?: string) {
    edit((d) => {
      d.layers.push(n)
      if (data && n.image) d.uploads[n.image] = data
    })
    pick([n.id])
    dialog('')
  }
  function addShape(kind: string) {
    const id = uid(),
      w = original.w,
      h = (p.h * w) / p.w,
      b = centered(w / 2, h / 2, 245, 125)
    if (kind === 'text')
      add(textLayer(id, 'Yeni metin', b, 'Yeni metin', 'League Spartan', { color: '#15161b' }))
    else if (kind === 'line' || kind === 'rect' || kind === 'circle')
      add(
        layer(
          id,
          kind === 'line' ? 'Çizgi' : kind === 'rect' ? 'Dikdörtgen' : 'Daire',
          kind,
          centered(w / 2, h / 2, kind === 'circle' ? 165 : 245, kind === 'line' ? 7 : 165),
        ),
      )
    else
      attempt(async () => {
        const image = await importImage(),
          k = Math.min(420 / image.w, (h * 0.7) / image.h)
        await prepare({ ...p, uploads: { ...p.uploads, [image.key]: image.data } })
        add(
          layer(id, 'Görsel', 'image', centered(w / 2, h / 2, image.w * k, image.h * k), {
            image: image.key,
          }),
          image.data,
        )
      })
  }
  function move(x: number, y: number, key = '') {
    edit((d) => visible.filter((i) => !i.locked).forEach((i) => applyWorld(d, i, transform(x, y))), key)
  }
  function act(action: Action) {
    if (!selected.length) return
    const nodes = selected.filter(
      (n) => action === 'lock' || action === 'hide' || (!n.locked && !geo.byId.get(n.id)?.locked),
    )
    const items = visible.filter((i) => !i.locked)
    const box = union(items.map((i) => i.bounds))
    const dest = items.length === 1 ? { x: 0, y: 0, w: p.w, h: p.h } : box
    const ids: string[] = []
    if (action === 'group' && nodes.length < 2) {
      notify('En az iki kilitsiz katman seçin.')
      return
    }
    if (action === 'group' && new Set(nodes.map((n) => parentOf(p, n.id)?.id)).size !== 1) {
      notify('Aynı düzeydeki katmanları seçin.')
      return
    }
    edit((d) => {
      if (action === 'group' && nodes.length >= 2) {
        const list = siblings(d, nodes[0].id)
        const children = list.filter((n) => nodes.some((k) => k.id === n.id))
        const idx = list.indexOf(children[0])
        const id = uid(),
          g = layer(id, 'Yeni grup', 'group', centered(0, 0, 1, 1), { children })
        list.splice(0, list.length, ...list.filter((n) => !children.includes(n)))
        list.splice(idx, 0, g)
        ids.push(id)
        return
      }
      if (action === 'spaceX' || action === 'spaceY') {
        const x = action === 'spaceX',
          k = x ? 'x' : 'y',
          wh = x ? 'w' : 'h'
        let pos = box[k]
        const gap = (box[wh] - items.reduce((a, i) => a + i.bounds[wh], 0)) / (items.length - 1)
        for (const i of items.sort((a, b) => a.bounds[k] - b.bounds[k])) {
          const diff = pos - i.bounds[k]
          applyWorld(d, i, transform(x ? diff : 0, x ? 0 : diff))
          pos += i.bounds[wh] + gap
        }
        return
      }
      for (const node of nodes) {
        const n = find(d, node.id)!,
          list = siblings(d, n.id),
          i = list.indexOf(n),
          item = geo.byId.get(n.id)
        if (action === 'delete') list.splice(i, 1)
        else if (action === 'hide') n.hidden = !node.hidden
        else if (action === 'lock') n.locked = !node.locked
        else if (action === 'front' || action === 'back') {
          list.splice(i, 1)
          list.splice(action === 'front' ? list.length : 0, 0, n)
        } else if (action === 'reset') {
          const base = find(original, n.id)
          if (base) {
            list[i] = structuredClone(base)
            if (n.id === 'amount') d.mode = original.mode
            if (n.id === 'wrap') {
              d.foil = original.foil
              d.mask = original.mask
            }
          } else Object.assign(n, { a: 0, s: 1, opacity: 1, hidden: false })
        } else if (action === 'copy') {
          const copy = structuredClone(n)
          for (const v of flatten([copy])) {
            v.origin = v.origin || v.id
            if (v.kind === 'text') {
              v.text = content(v, p)
              if (v.autoFont) {
                v.font = typography(p, v).font
                v.autoFont = false
              }
            }
            v.id = uid()
          }
          copy.name += ' kopya'
          copy.x += 15
          copy.y += 15
          list.splice(i + 1, 0, copy)
          ids.push(copy.id)
        } else if (action === 'ungroup' && n.children && n.w === 1) {
          for (const child of n.children) {
            const before = geo.byId.get(child.id)
            const desired = before?.matrix
            if (desired && before && item) {
              const groupWorld = item.matrix.multiply(item.parent.inverse())
              const local = groupWorld.inverse().multiply(before.parent).inverse().multiply(desired)
              child.x += local.e - before.n.x
              child.y += local.f - before.n.y
              child.s *= n.s
              child.a += n.a
            }
            child.opacity *= n.opacity
          }
          list.splice(i, 1, ...n.children)
          ids.push(...n.children.map((c) => c.id))
        } else if (item) {
          const b = item.bounds
          const x =
            action === 'left'
              ? dest.x - b.x
              : action === 'right'
                ? dest.x + dest.w - b.x - b.w
                : action === 'center'
                  ? dest.x - b.x + (dest.w - b.w) / 2
                  : 0
          const y =
            action === 'top'
              ? dest.y - b.y
              : action === 'bottom'
                ? dest.y + dest.h - b.y - b.h
                : action === 'middle'
                  ? dest.y - b.y + (dest.h - b.h) / 2
                  : 0
          applyWorld(d, item, transform(x, y))
        }
      }
    })
    if (['copy', 'delete', 'group', 'ungroup'].includes(action)) pick(ids)
  }
  function choose(id: string, shift = false) {
    const ancestors = (id: string): string[] => {
      const k = parentOf(p, id)
      return k ? [k.id, ...ancestors(k.id)] : []
    }
    pick(
      shift
        ? sel.includes(id)
          ? sel.filter((k) => k !== id)
          : [...sel.filter((k) => !ancestors(k).includes(id) && !ancestors(id).includes(k)), id]
        : [id],
    )
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (modal) dialog('')
        else if (drawer) open('')
        else {
          const parent = parentOf(p, sel[0])
          pick(parent ? [parent.id] : [])
        }
        return
      }
      if (
        modal ||
        (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable]'))
      )
        return
      const k = e.key.toLowerCase(),
        cmd = e.metaKey || e.ctrlKey
      if (cmd && k === 'z') undo(e.shiftKey)
      else if (cmd && k === 'd') act('copy')
      else if (cmd && k === 'g') act(e.shiftKey ? 'ungroup' : 'group')
      else if (cmd && k === 's') dialog('project')
      else if (k === 'backspace' || k === 'delete') act('delete')
      else if (k.startsWith('arrow')) {
        const d = e.shiftKey ? 10 : 1
        move(
          k === 'arrowleft' ? -d : k === 'arrowright' ? d : 0,
          k === 'arrowup' ? -d : k === 'arrowdown' ? d : 0,
          'arrows',
        )
      } else return
      e.preventDefault()
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  })
  return {
    p,
    geo,
    profile,
    changeProfile,
    sel,
    pick,
    choose,
    selected,
    visible,
    modal,
    dialog,
    drawer,
    open,
    message,
    notify,
    zoom,
    setZoom,
    guides,
    setGuides,
    snap,
    setSnap,
    hand,
    setHand,
    saved,
    quick,
    setQuick,
    attempt,
    showError,
    display,
    commit,
    edit,
    patch,
    change,
    undo,
    switchProject,
    canUndo: !!past.current.length,
    canRedo: !!next.current.length,
    add,
    addShape,
    act,
    move,
  }
}
