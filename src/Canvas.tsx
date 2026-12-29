import { useLayoutEffect, useState, useRef, type PointerEvent } from 'react'
import { Stage, Layer as Overlay, Rect, Circle, Line } from 'react-konva'
import { useStudio } from './state'
import { draw } from './render'
import { applyWorld, transform, union, overflow, type Item } from './geometry'
import { type Scene } from './model'
import {
  Hand,
  MousePointer2,
  Type,
  Shapes,
  ImagePlus,
  Maximize,
  Minus,
  Plus,
  ScanEye,
  Magnet,
  Scan,
} from 'lucide-react'
import { Button } from './widgets'
export function matches(i: Item, x: number, y: number) {
  const { n, matrix, bounds: b } = i
  if (
    n.kind === 'group' ||
    n.kind === 'shadow' ||
    n.kind === 'shine' ||
    n.kind === 'pattern' ||
    i.locked ||
    i.opacity === 0
  )
    return false
  if (n.kind === 'text') return x >= b.x && y >= b.y && x <= b.x + b.w && y <= b.y + b.h
  const v = matrix.inverse().transformPoint({ x, y })
  return Math.abs(v.x) <= n.w / 2 && Math.abs(v.y) <= n.h / 2
}
export function Canvas() {
  const {
    p,
    geo,
    zoom,
    setZoom,
    guides,
    setGuides,
    snap,
    setSnap,
    hand,
    setHand,
    addShape,
    dialog,
    sel,
    pick,
    choose,
    display,
    commit,
    visible,
  } = useStudio()
  const canvas = useRef<HTMLCanvasElement>(null),
    space = useRef<HTMLDivElement>(null)
  const [area, resize] = useState([720, 570]),
    [lines, setLines] = useState<number[][]>([])
  const z = zoom || Math.min((area[0] - 58) / p.w, (area[1] - 40) / p.h)
  const w = p.w * z,
    h = p.h * z
  const bad = overflow(p, geo)
  useLayoutEffect(() => {
    const obs = new ResizeObserver(([entry]) =>
      resize([Math.max(150, entry.contentRect.width), Math.max(150, entry.contentRect.height)]),
    )
    obs.observe(space.current!)
    return () => obs.disconnect()
  }, [])
  useLayoutEffect(() => {
    const c = canvas.current!,
      s = Math.min(Math.max(2 * devicePixelRatio, 2), 4800 / Math.max(w, h))
    c.width = Math.round(w * s)
    c.height = Math.round(h * s)
    const ctx = c.getContext('2d')!
    ctx.scale(c.width / p.w, c.height / p.h)
    draw(ctx, p, geo)
  }, [geo, w, h, p])
  const bounds = visible.length ? union(visible.map((i) => i.bounds)) : null
  const b = bounds && {
    x: bounds.x * z - 3,
    y: bounds.y * z - 3,
    width: bounds.w * z + 6,
    height: bounds.h * z + 6,
  }
  const corners = b
    ? [
        [b.x, b.y],
        [b.x + b.width, b.y],
        [b.x, b.y + b.height],
        [b.x + b.width, b.y + b.height],
      ]
    : []
  const rot = b ? [b.x + b.width / 2, b.y > 32 ? b.y - 25 : b.y + b.height + 25] : [0, 0]
  const last = useRef({ time: -500, id: '' })
  function begin(e: PointerEvent) {
    if (e.button !== 0 && e.button !== 1) return
    const el = space.current!,
      x0 = e.clientX,
      y0 = e.clientY,
      left = el.scrollLeft,
      top = el.scrollTop
    const pos = canvas.current!.getBoundingClientRect(),
      x = x0 - pos.x,
      y = y0 - pos.y
    const pan = hand || e.button === 1
    const near = ([u, v]: number[]) => Math.hypot(x - u, y - v) < 11
    const mode = pan ? 'pan' : b && near(rot) ? 'rotate' : corners.some(near) ? 'resize' : 'move'
    const hit = geo.list
      .slice()
      .reverse()
      .find((i) => matches(i, x / z, y / z))
    const deep = hit ? [...hit.chain, hit.n.id] : []
    let items = visible
    if (mode === 'move') {
      if (!hit) {
        pick([])
        return
      }
      if (hit.n.kind === 'background' && !e.shiftKey) {
        if (e.timeStamp - last.current.time < 430 && last.current.id === hit.n.id) pick(['base'])
        else pick([])
        last.current = { time: e.timeStamp, id: hit.n.id }
        return
      }
      const idx = deep.findIndex((id) => sel.includes(id))
      const twice = e.timeStamp - last.current.time < 430 && last.current.id === hit.n.id
      last.current = { time: twice ? -500 : e.timeStamp, id: hit.n.id }
      const level = twice && idx >= 0 ? Math.min(deep.length - 1, idx + 1) : idx >= 0 ? idx : 0
      const id = deep[level]
      if (e.shiftKey) {
        choose(id, true)
        return
      }
      if (!sel.includes(id)) {
        choose(id)
        items = [geo.byId.get(id)!]
      }
    }
    items = items.filter((i) => !i.locked)
    if (!items.length && !pan) return
    const box = union(items.map((i) => i.bounds)),
      cx = box.x + box.w / 2,
      cy = box.y + box.h / 2
    let draft: Scene | undefined
    const margin = (p.guide * p.w) / 100
    function drag(ev: globalThis.PointerEvent) {
      let dx = (ev.clientX - x0) / z,
        dy = (ev.clientY - y0) / z
      if (pan) {
        el.scrollLeft = left - dx * z
        el.scrollTop = top - dy * z
        return
      }
      if (Math.hypot(dx, dy) * z < 2 && !draft) return
      const u = x / z - cx,
        v = y / z - cy
      let m
      if (mode === 'resize' || mode === 'rotate') {
        const a =
          mode === 'rotate' ? ((Math.atan2(v + dy, u + dx) - Math.atan2(v, u)) * 180) / Math.PI : 0
        const k = mode === 'resize' ? Math.max(0.02, Math.hypot(u + dx, v + dy) / Math.hypot(u, v)) : 1
        m = transform(cx, cy, ev.shiftKey ? Math.round(a / 15) * 15 : a, k).translate(-cx, -cy)
      } else {
        if (snap && !ev.altKey) {
          const marks: number[][] = []
          function align(d: number, spots: number[], limit: number, vertical: boolean) {
            for (const t of [limit / 2, 0, limit, ...(guides ? [margin, limit - margin] : [])])
              for (const pt of spots)
                if (Math.abs(pt + d - t) * z < 5) {
                  marks.push(vertical ? [t * z, 0, t * z, h] : [0, t * z, w, t * z])
                  return t - pt
                }
            return d
          }
          dx = align(dx, [cx, box.x, box.x + box.w], p.w, true)
          dy = align(dy, [cy, box.y, box.y + box.h], p.h, false)
          setLines(marks)
        }
        m = transform(dx, dy)
      }
      const d = structuredClone(p)
      for (const i of items) applyWorld(d, i, m)
      draft = d
      display(d)
    }
    function end() {
      if (draft) commit(draft, '', p)
      setLines([])
      window.removeEventListener('pointermove', drag)
      window.removeEventListener('pointerup', end)
    }
    window.addEventListener('pointermove', drag)
    window.addEventListener('pointerup', end)
  }
  const blue = '#316bf8',
    margin = (p.guide * w) / 100
  return (
    <main className="workspace">
      <div className="rail">
        <div className="tools">
          <Button label="Seçim" active={!hand} onClick={() => setHand(false)}>
            <MousePointer2 />
          </Button>
          <Button label="Tuvali kaydır" active={hand} onClick={() => setHand(true)}>
            <Hand />
          </Button>
          <i />
          <Button label="Metin ekle" onClick={() => addShape('text')}>
            <Type />
          </Button>
          <Button label="Şekil ekle" onClick={() => dialog('add')}>
            <Shapes />
          </Button>
          <Button label="Görsel ekle" onClick={() => addShape('image')}>
            <ImagePlus />
          </Button>
          <i />
          <Button label="Kılavuzlar" active={guides} onClick={() => setGuides(!guides)}>
            <Scan />
          </Button>
          <Button label="Kılavuza yakala" active={snap} onClick={() => setSnap(!snap)}>
            <Magnet />
          </Button>
        </div>
      </div>
      <div className="scrollSurface" ref={space}>
        <div className="holder" style={{ width: w + 56, height: h + 38 }}>
          <div
            className="paper"
            style={{ width: w, height: h, cursor: hand ? 'grab' : 'default' }}
            onPointerDown={begin}
          >
            <canvas style={{ width: w, height: h }} ref={canvas} />
            <div className="overlay">
              <Stage width={w + 68} height={h + 68}>
                <Overlay x={34} y={34} listening={false}>
                  {guides && (
                    <Rect
                      x={margin}
                      y={margin}
                      width={w - 2 * margin}
                      height={h - 2 * margin}
                      stroke={blue}
                      strokeWidth={1}
                      dash={[5, 4]}
                    />
                  )}
                  {guides &&
                    bad.map((i) => (
                      <Rect
                        key={i.n.id}
                        x={i.bounds.x * z}
                        y={i.bounds.y * z}
                        width={i.bounds.w * z}
                        height={i.bounds.h * z}
                        stroke="#ff3344"
                        strokeWidth={2}
                      />
                    ))}
                  {lines.map((points, i) => (
                    <Line key={i} points={points} stroke="#f326ae" strokeWidth={1} />
                  ))}
                  {b && (
                    <>
                      <Rect {...b} stroke={blue} strokeWidth={1.6} />
                      <Line
                        points={[rot[0], b.y > 32 ? b.y : b.y + b.height, ...rot]}
                        stroke={blue}
                        strokeWidth={1.2}
                      />
                      {[...corners, rot].map(([x, y], i) => (
                        <Circle
                          key={i}
                          x={x}
                          y={y}
                          radius={i === 4 ? 6 : 4.5}
                          stroke={blue}
                          strokeWidth={1.5}
                          fill="white"
                        />
                      ))}
                    </>
                  )}
                </Overlay>
              </Stage>
            </div>
          </div>
        </div>
      </div>
      <div className="zoom">
        <button onClick={() => dialog('preview')}>
          <ScanEye />
          Önizle
        </button>
        <div className="tools">
          <Button label="Uzaklaştır" onClick={() => setZoom(Math.max(0.05, z - 0.1))}>
            <Minus />
          </Button>
          <button title="Gerçek boyut" onClick={() => setZoom(1)}>
            %{Math.round(z * 100)}
          </button>
          <Button label="Yakınlaştır" onClick={() => setZoom(Math.min(4, z + 0.1))}>
            <Plus />
          </Button>
          <i />
          <Button label="Ekrana sığdır" onClick={() => setZoom(0)}>
            <Maximize />
          </Button>
        </div>
        <button title="Ölçü" onClick={() => dialog('resize')}>
          {p.w} × {p.h} px
        </button>
      </div>
    </main>
  )
}
