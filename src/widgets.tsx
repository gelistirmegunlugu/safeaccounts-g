import { useState, useEffect, type ReactNode, type ButtonHTMLAttributes } from 'react'
import { Star, ChevronDown } from 'lucide-react'
export function Button({
  label,
  active,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={'icon ' + (active ? 'active' : '')}
      {...props}
    >
      {children}
    </button>
  )
}
export function Num({
  title,
  value,
  on,
  min = -99999,
  max = 99999,
  step = 1,
  disabled = false,
}: {
  title: string
  value: number
  on: (v: number) => void
  min?: number
  max?: number
  step?: number
  disabled?: boolean
}) {
  const [v, put] = useState(String(+value.toFixed(2)))
  useEffect(() => put(String(+value.toFixed(2))), [value])
  return (
    <label className="num">
      <span>{title}</span>
      <input
        type="number"
        aria-label={title}
        value={v}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          put(e.target.value)
          if (
            e.target.value &&
            e.target.validity.rangeUnderflow === false &&
            !e.target.validity.rangeOverflow
          )
            on(+e.target.value)
        }}
        onBlur={() => put(String(+value.toFixed(2)))}
      />
    </label>
  )
}
export function Picker({
  title,
  value,
  on,
  options,
}: {
  title: string
  value: string
  on: (s: string) => void
  options: Record<string, string>
}) {
  return (
    <label className="picker">
      <select aria-label={title} value={value} onChange={(e) => on(e.target.value)}>
        {Object.entries(options).map(([id, v]) => (
          <option key={id} value={id}>
            {v}
          </option>
        ))}
      </select>
      <ChevronDown />
    </label>
  )
}
export function Tabs({
  value,
  on,
  options,
  title,
}: {
  value: string
  on: (s: string) => void
  options: Record<string, ReactNode>
  title: string
}) {
  return (
    <div className="tabs" aria-label={title}>
      {Object.entries(options).map(([k, v]) => (
        <button key={k} className={value === k ? 'chosen' : ''} onClick={() => on(k)}>
          {v}
        </button>
      ))}
    </div>
  )
}
export function Color({ value, on, title }: { value: string; on: (s: string) => void; title: string }) {
  const [hex, put] = useState(value),
    [show, toggle] = useState(false)
  const colors = (key: string): string[] => JSON.parse(localStorage.getItem(key) || '[]')
  useEffect(() => put(value), [value])
  function apply(v: string) {
    v = v.toLowerCase()
    on(v)
    localStorage.setItem(
      'recent',
      JSON.stringify([v, ...colors('recent').filter((c) => c !== v)].slice(0, 7)),
    )
  }
  function fav() {
    const list = colors('favs')
    localStorage.setItem(
      'favs',
      JSON.stringify(list.includes(value) ? list.filter((k) => k !== value) : [value, ...list]),
    )
    toggle(false)
  }
  return (
    <div className="color">
      <div className="row">
        <label className="flex">{title}</label>
        <div className="swatch">
          <input
            aria-label={title + ' rengi'}
            type="color"
            value={value}
            onChange={(e) => apply(e.target.value)}
          />
          <input
            aria-label={title + ' HEX'}
            value={hex}
            maxLength={7}
            onChange={(e) => {
              const v = e.target.value
              put(v)
              if (/^#?[0-9a-f]{6}$/i.test(v)) apply('#' + v.replace('#', ''))
            }}
            onBlur={() => put(value)}
          />
        </div>
        <Button label="Renk paleti" onClick={() => toggle(!show)}>
          <Star fill={colors('favs').includes(value) ? '#ffca32' : 'none'} />
        </Button>
      </div>
      {show && (
        <div className="palette">
          <button onClick={fav}>
            {colors('favs').includes(value) ? 'Favoriden çıkar' : 'Favorilere ekle'}
          </button>
          {['favs', 'recent'].map((k) => (
            <div key={k}>
              {k === 'favs' ? 'Favoriler' : 'Son renkler'}
              <div className="dots">
                {colors(k).map((c) => (
                  <button key={c} onClick={() => apply(c)} style={{ background: c }} title={c} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
export function Check({
  title,
  on,
  value,
}: {
  title: string
  on: (b: boolean) => void
  value: boolean
}) {
  return (
    <label className="check">
      <input type="checkbox" checked={value} onChange={(e) => on(e.target.checked)} />
      {title}
    </label>
  )
}
export function Section({
  title,
  children,
  action,
}: {
  title: ReactNode
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <section>
      <div className="row sectionTitle">
        <strong className="flex">{title}</strong>
        {action}
      </div>
      {children}
    </section>
  )
}
