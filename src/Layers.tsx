import { useState, useLayoutEffect, useRef } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  Plus,
  Layers3,
  X,
  ChevronsDownUp,
  Folder,
} from 'lucide-react'
import { type Layer, flatten, content, parentOf } from './model'
import { useStudio } from './state'
import { draw } from './render'
import { Button } from './widgets'
function Thumbnail({ n }: { n: Layer }) {
  const { p, geo } = useStudio()
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    if (!ref.current) return
    const g = ref.current!.getContext('2d')!,
      i = geo.byId.get(n.id)
    if (!i) return
    const b = i.bounds,
      k = Math.min(58 / b.w, 46 / b.h)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, 64, 52)
    g.translate(32, 26)
    g.scale(k, k)
    g.translate(-b.x - b.w / 2, -b.y - b.h / 2)
    draw(g, p, geo, n.id)
  }, [p, n, geo])
  return (
    <span
      className={
        'thumb ' +
        (n.color.toLowerCase() === '#ffffff' || n.kind === 'glint' || n.id === 'amount' ? 'dark' : '')
      }
    >
      {!geo.byId.has(n.id) ? (
        n.children ? (
          <Folder />
        ) : (
          <EyeOff />
        )
      ) : (
        <canvas width="64" height="52" ref={ref} />
      )}
    </span>
  )
}
export function Layers() {
  const { p, sel, choose, dialog, change, drawer, open } = useStudio()
  const [expanded, expand] = useState<string[]>(['title', 'pack', 'band']),
    [renaming, rename] = useState('')
  useLayoutEffect(() => {
    if (!sel.length) return
    let parent = parentOf(p, sel[0])
    const ids: string[] = []
    while (parent) {
      ids.push(parent.id)
      parent = parentOf(p, parent.id)
    }
    expand((v) => [...new Set([...v, ...ids])])
  }, [sel])
  function rows(layers: Layer[], depth = 0): React.ReactNode {
    return layers
      .slice()
      .reverse()
      .map((n) => {
        const ext = expanded.includes(n.id)
        const toggle = () => expand(ext ? expanded.filter((id) => id !== n.id) : [...expanded, n.id])
        const name =
          n.kind === 'text' &&
          n.text &&
          n.name === n.text[0]?.toLocaleUpperCase('tr-TR') + n.text.slice(1).toLocaleLowerCase('tr-TR')
            ? content(n, p)
            : n.name
        return (
          <div key={n.id} className={n.hidden ? 'hiddenLayer' : ''}>
            <div
              data-layer={n.id}
              className={
                'layerRow ' + (sel.includes(n.id) ? 'selected ' : '') + (n.children ? 'folder' : '')
              }
              style={{ paddingLeft: 7 + depth * 13 }}
              onClick={(e) => choose(n.id, e.shiftKey)}
              onDoubleClick={() => rename(n.id)}
            >
              <button
                className="fold"
                aria-label={n.name + ' alt katmanları'}
                onClick={(e) => {
                  e.stopPropagation()
                  toggle()
                }}
              >
                {n.children ? ext ? <ChevronDown /> : <ChevronRight /> : null}
              </button>
              <Thumbnail n={n} />
              {renaming === n.id ? (
                <input
                  autoFocus
                  defaultValue={n.name}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur()
                  }}
                  onBlur={(e) => {
                    if (e.target.value) change(n.id, { name: e.target.value })
                    rename('')
                  }}
                />
              ) : (
                <span className="layerName" title={name}>
                  {name}
                </span>
              )}
              <div
                className={'buttons ' + (n.locked ? 'pinned' : '')}
                onClick={(e) => e.stopPropagation()}
              >
                <Button
                  label={n.locked ? 'Kilidi aç' : 'Kilitle'}
                  onClick={() => change(n.id, { locked: !n.locked })}
                >
                  {n.locked ? <Lock /> : <LockOpen />}
                </Button>
                <Button
                  label={n.hidden ? 'Göster' : 'Gizle'}
                  onClick={() => change(n.id, { hidden: !n.hidden })}
                >
                  {n.hidden ? <EyeOff /> : <Eye />}
                </Button>
              </div>
            </div>
            {ext && n.children && rows(n.children, depth + 1)}
          </div>
        )
      })
  }
  return (
    <aside className={'left ' + (drawer === 'left' ? 'shown' : '')}>
      <div className="panelHead">
        <Layers3 />
        <strong>Katmanlar</strong>
        <small>{flatten(p.layers).filter((n) => !n.children).length}</small>
        <div className="flex" />
        <Button
          label="Tümünü katla"
          onClick={() => expand(expanded.length ? [] : flatten(p.layers).map((n) => n.id))}
        >
          <ChevronsDownUp />
        </Button>
        <Button label="Katman ekle" onClick={() => dialog('add')}>
          <Plus />
        </Button>
        <button className="mobile" onClick={() => open('')}>
          <X />
        </button>
      </div>
      <div className="tree">{rows(p.layers)}</div>
      <button className="addLayer" onClick={() => dialog('add')}>
        <Plus />
        Katman ekle
      </button>
    </aside>
  )
}
