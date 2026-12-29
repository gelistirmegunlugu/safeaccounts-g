import { useEffect, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Check as Tick,
  ChevronRight,
  Link2,
  Link2Off,
  SlidersHorizontal,
  Zap,
  Copy,
  Trash2,
  RotateCcw,
  Group,
  Ungroup,
  ArrowUp,
  ArrowDown,
  EyeOff,
  Move,
  ShieldCheck,
  X,
  Upload,
  AlignHorizontalDistributeCenter,
  AlignVerticalDistributeCenter,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  Palette,
  Plus,
  Lock,
  Unlock,
} from 'lucide-react'
import { Button, Check, Color, Num, Picker, Section, Tabs } from './widgets'
import {
  original,
  main,
  find,
  count,
  display,
  content,
  xpValue,
  uid,
  type Layer,
  type Mode,
  type Dock,
} from './model'
import { useStudio, type Action } from './state'
import { fonts, prepare } from './material'
import { typography } from './type'
import { askFile, readData, importImage } from './files'
import { review } from './checks'
import { applyTheme, themes } from './themes'
const palette = ['#101014', '#da1625', '#154ddd', '#c9cdd6', '#7939cb', '#07896f']
function Quantity() {
  const { p, patch, edit } = useStudio()
  const [value, put] = useState(String(p.xp)),
    [error, warn] = useState(''),
    [setText, set] = useState(count(p)),
    [setError, setWarn] = useState('')
  useEffect(() => {
    put(String(p.xp))
    set(count(p))
    warn('')
    setWarn('')
  }, [p.xp, p.linked, p.sets])
  function changeInput(s: string) {
    put(s)
    try {
      const xp = xpValue(s)
      warn('')
      patch({ xp }, 'xp')
    } catch (e) {
      warn((e as Error).message)
    }
  }
  const options: Record<string, string> = {
    shortExact: display({ ...p, mode: 'shortExact' }),
    dot: display({ ...p, mode: 'dot' }),
    plain: display({ ...p, mode: 'plain' }),
    custom: 'Özel',
  }
  return (
    <Section title="Paket bilgileri">
      <div className="pair">
        <label>
          XP miktarı
          <input
            aria-label="XP miktarı"
            className="big"
            value={value}
            onChange={(e) => changeInput(e.target.value)}
            onBlur={() => {
              if (!error) put(String(p.xp))
            }}
          />
        </label>
        <label>
          Gösterim
          <Picker
            title="Gösterim"
            value={p.mode}
            options={options}
            on={(v) =>
              edit((d) => {
                if (v === 'custom' && !d.custom) d.custom = display(d)
                d.mode = v as Mode
              })
            }
          />
        </label>
      </div>
      {error && (
        <div className="warning" role="alert">
          {error}
        </div>
      )}
      {p.mode === 'custom' && (
        <label>
          Özel yazı
          <input value={p.custom} onChange={(e) => patch({ custom: e.target.value }, 'custom')} />
        </label>
      )}
      <div className="row setHead">
        <label className="flex">Kart seti</label>
        <button
          className={'link ' + (p.linked ? 'on' : '')}
          onClick={() => patch({ linked: !p.linked, sets: count(p) })}
        >
          {p.linked ? <Link2 /> : <Link2Off />}
          {p.linked ? 'XP’ye bağlı' : 'Bağımsız'}
        </button>
      </div>
      <div className="unitInput">
        <input
          aria-label="Kart seti"
          placeholder={p.linked ? 'Tam set yok' : 'Özel metin'}
          value={setText}
          onChange={(e) => {
            const v = e.target.value
            set(v)
            if (!p.linked) {
              patch({ sets: v }, 'sets')
              return
            }
            if (!/^\d+$/.test(v) || +v < 1 || +v * main.defaults.xpPerSet > 99999) {
              setWarn('1–999 arasında tam set girin.')
              return
            }
            setWarn('')
            patch({ xp: +v * main.defaults.xpPerSet }, 'sets')
          }}
        />
        <span>set</span>
      </div>
      {setError && (
        <div role="alert" className="warning">
          {setError}
        </div>
      )}
      {!count(p) && <small>Set ve ayırıcı gizlendi. Teslimat ortalandı.</small>}
      <Tabs
        title="Yazı düzeni"
        value={p.inline ? 'one' : 'two'}
        on={(s) => patch({ inline: s === 'one' })}
        options={{ two: 'İki satır', one: 'Tek satır' }}
      />
    </Section>
  )
}
function Quick() {
  const { p, patch, edit, change, dialog, profile, pick } = useStudio(),
    body = find(p, 'body')
  const notes = review(p, profile).filter((n) => n.level !== 'manual')
  return (
    <>
      <section className="themeBox">
        <div className="row">
          <strong className="flex">İlan teması</strong>
          <small>{themes[p.theme ?? 0]?.name}</small>
        </div>
        <div className="themeChoices">
          {themes.map((t, i) => (
            <button
              key={t.name}
              aria-pressed={(p.theme ?? 0) === i}
              title={t.name}
              aria-label={t.name + ' teması'}
              onClick={() => edit((d) => applyTheme(d, i))}
              style={{
                background:
                  'linear-gradient(125deg,' +
                  t.base +
                  ' 53%, ' +
                  t.paint +
                  ' 54% 73%, ' +
                  t.body +
                  ' 74%)',
              }}
            >
              {(p.theme ?? 0) === i && <Tick />}
            </button>
          ))}
        </div>
      </section>
      <Quantity />
      {body && (
        <Section
          title="Paket rengi"
          action={
            <button className="textLink" onClick={() => pick(['body'])}>
              Ayarlar
              <ChevronRight />
            </button>
          }
        >
          <div className="dots">
            {palette.map((c) => (
              <button
                key={c}
                style={{ background: c }}
                title={c}
                aria-label={c}
                className={body.color === c ? 'current' : ''}
                onClick={() => change('body', { color: c })}
              >
                {body.color === c && <Tick />}
              </button>
            ))}
            <label className="rainbow">
              <Plus />
              <input
                aria-label="Özel paket rengi"
                type="color"
                value={body.color}
                onChange={(e) => change('body', { color: e.target.value }, 'tint')}
              />
            </label>
          </div>
        </Section>
      )}
      <Section title="Bilgi bandı">
        <Tabs
          title="Bant konumu"
          value={p.dock}
          on={(s) =>
            edit((d) => {
              const n = find(d, 'band')
              if (n) {
                const now = { x: n.x, y: n.y, s: n.s, a: n.a }
                const docked = d.dock === 'free' ? 'free' : 'fixed'
                const target = s === 'free' ? 'free' : 'fixed'
                d.bandStates = { ...d.bandStates, [docked]: now }
                const orig = find(original, 'band')!
                const defaults = { x: orig.x, y: orig.y, s: orig.s, a: orig.a }
                Object.assign(n, d.bandStates[target] || defaults)
              }
              d.dock = s as Dock
            })
          }
          options={{
            bottom: (
              <>
                <ArrowDownToLine />
                Alt
              </>
            ),
            top: (
              <>
                <ArrowUpToLine />
                Üst
              </>
            ),
            hidden: (
              <>
                <EyeOff />
                Gizle
              </>
            ),
            free: (
              <>
                <Move />
                Serbest
              </>
            ),
          }}
        />
        <Num
          title="Yükseklik"
          value={(p.band * p.w) / main.canvas.width}
          min={10}
          max={p.h * 0.4}
          on={(v) => patch({ band: (v * main.canvas.width) / p.w }, 'band')}
        />
      </Section>
      <section className="links">
        <button onClick={() => pick(['base'])}>
          <Palette />
          Arka plan
          <ChevronRight />
        </button>
        <button onClick={() => dialog('rules')}>
          <ShieldCheck />
          İlan kontrolleri
          <small>
            {p.profile === 'free' ? 'Kapalı' : notes.length ? notes.length + ' uyarı' : 'Açık'}
          </small>
          <ChevronRight />
        </button>
        {notes.length > 0 && <div className="warning">{notes[0].message}</div>}
      </section>
    </>
  )
}
const actions: [Action, string, typeof Copy][] = [
  ['copy', 'Kopyala', Copy],
  ['front', 'Öne getir', ArrowUp],
  ['back', 'Arkaya gönder', ArrowDown],
  ['reset', 'Sıfırla', RotateCcw],
  ['lock', 'Kilitle / aç', Lock],
  ['delete', 'Sil', Trash2],
]
const alignments: [Action, string, typeof Copy][] = [
  ['left', 'Sola', AlignStartVertical],
  ['center', 'Yatay ortala', AlignCenterVertical],
  ['right', 'Sağa', AlignEndVertical],
  ['top', 'Yukarı', AlignStartHorizontal],
  ['middle', 'Dikey ortala', AlignCenterHorizontal],
  ['bottom', 'Aşağı', AlignEndHorizontal],
  ['spaceX', 'Yatay dağıt', AlignHorizontalDistributeCenter],
  ['spaceY', 'Dikey dağıt', AlignVerticalDistributeCenter],
]
function BrushOptions({ n }: { n: Layer }) {
  const { p, change, pick } = useStudio()
  const paint = n.id === 'raiseText' ? find(p, 'paint') : undefined
  const enabled = paint ? !paint.hidden : !!n.painted
  return (
    <Section
      title="Fırça efekti"
      action={
        <Check
          title="Açık"
          value={enabled}
          on={(v) =>
            paint
              ? change(paint.id, { hidden: !v })
              : change(n.id, { painted: v, brushColor: n.brushColor || themes[p.theme ?? 0].paint })
          }
        />
      }
    >
      {enabled && (
        <>
          <Color
            title="Fırça"
            value={paint?.color || n.brushColor || themes[p.theme ?? 0].paint}
            on={(v) =>
              paint
                ? change(paint.id, { color: v }, 'color')
                : change(n.id, { brushColor: v }, 'brushColor')
            }
          />
          {paint ? (
            <button className="outline" onClick={() => pick([paint.id])}>
              Fırça katmanını düzenle
            </button>
          ) : (
            <Num
              title="Boyut %"
              value={n.brushSize ?? 100}
              min={50}
              max={200}
              on={(v) => change(n.id, { brushSize: v }, 'brushSize')}
            />
          )}
        </>
      )}
    </Section>
  )
}
function Detail({ n }: { n: Layer }) {
  const { p, change, patch, edit, attempt, pick, dialog } = useStudio()
  const update = (ch: Partial<Layer>) => change(n.id, ch, Object.keys(ch)[0])
  const color = (title: string, k: 'color' | 'outline' | 'shadowColor' | 'frame' = 'color') => (
    <Color title={title} value={n[k] || '#000000'} on={(v) => update({ [k]: v })} />
  )
  const number = (
    title: string,
    k: keyof Layer,
    min = 0,
    max = 1000,
    factor = 1,
    fallback = 0,
    step = 1,
  ) => (
    <Num
      title={title}
      value={Number(n[k] ?? fallback) * factor}
      min={min}
      max={max}
      step={step}
      on={(v) => update({ [k]: v / factor })}
    />
  )
  const imagePick = (foil = false) =>
    attempt(async () => {
      const img = await importImage(),
        uploads = { ...p.uploads, [img.key]: img.data }
      await prepare({ ...p, uploads })
      edit((d) => {
        d.uploads = uploads
        if (foil) d.foil = img.key
        else {
          const i = find(d, n.id)!
          i.image = img.key
          if (i.kind === 'background') i.pattern = 'image'
        }
      })
    })
  const fontPick = () =>
    attempt(async () => {
      const f = await askFile('.ttf,.woff,.woff2,.otf'),
        font = 'Font ' + uid().slice(0, 8)
      const added = { ...p.fonts, [font]: await readData(f) }
      await prepare({ ...p, fonts: added })
      edit((d) => {
        d.fonts = added
        Object.assign(find(d, n.id)!, { font, autoFont: false })
      })
    })
  return (
    <>
      {n.kind === 'text' && (
        <>
          <BrushOptions n={n} />
          {['amount', 'sets'].includes(n.id) && <Quantity />}
          <Section
            title="Tipografi"
            action={
              <Button label="Font yükle" onClick={fontPick}>
                <Upload />
              </Button>
            }
          >
            {!['amount', 'sets'].includes(n.id) && (
              <textarea
                aria-label="Metin"
                value={n.text}
                onChange={(e) => update({ text: e.target.value.normalize('NFC') })}
              />
            )}
            <Picker
              title="Yazı tipi"
              value={n.autoFont ? 'auto' : n.font!}
              options={{
                ...(n.id === 'amount' ? { auto: 'Otomatik · ' + typography(p, n).font } : {}),
                ...Object.fromEntries(fonts.map((f) => [f, f])),
              }}
              on={(font) => update({ font: font === 'auto' ? n.font : font, autoFont: font === 'auto' })}
            />
            <div className="sample" style={{ fontFamily: typography(p, n).font }}>
              {content(n, p) || 'İı Iİ ğĞ üÜ şŞ çÇ öÖ'}
            </div>
            {n.painted ? (
              <Color title="Yazı" value={n.brushInk || '#ffffff'} on={(v) => update({ brushInk: v })} />
            ) : (
              color('Yazı')
            )}
            <div className="pair">
              {number('Boyut', 'size', 0, 3000, 1, typography(p, n).size)}
              {number('Kalınlık', 'weight', 0, 100, 1000)}
            </div>
            <Check
              title="Otomatik sığdır"
              value={!n.size}
              on={(v) => update({ size: v ? 0 : typography(p, n).size })}
            />
            <div className="pair">
              {number('Aralık', 'tracking', -100, 600, 1000)}
              {number('Eğim °', 'skew', -60, 60)}
              {number('Satır', 'leading', 0.2, 5, 1, 1.1, 0.1)}
              {number('Kontur', 'stroke', 0, 15, 1, 0, 0.1)}
            </div>
            <Tabs
              title="Hizalama"
              value={n.align || 'center'}
              options={{ left: 'Sol', center: 'Orta', right: 'Sağ' }}
              on={(v) => update({ align: v as Layer['align'] })}
            />
            <Check title="Büyük harf" value={!!n.upper} on={(v) => update({ upper: v })} />
            {color('Kontur', 'outline')}
            {number('Gölge', 'shadow', 0, 80)}
            {color('Gölge', 'shadowColor')}
          </Section>
        </>
      )}
      {n.kind !== 'text' && !['group', 'image', 'shine', 'stripe'].includes(n.kind) && (
        <Section title="Görünüm">
          {n.kind === 'background' && (
            <Picker
              title="Zemin türü"
              value={n.pattern!}
              options={{ solid: 'Düz renk', gradient: 'Gradyan', image: 'Görsel' }}
              on={(pattern) => update({ pattern })}
            />
          )}
          {n.kind === 'pattern' && (
            <Picker
              title="Desen türü"
              value={n.pattern!}
              options={{
                dots: 'Radyal tram',
                rays: 'Işınlar',
                lines: 'Diyagonal çizgiler',
                geo: 'Geometrik şekiller',
              }}
              on={(pattern) => update({ pattern })}
            />
          )}
          {color(n.kind === 'card' ? 'Kart içi' : 'Renk')}
          {['card', 'foil'].includes(n.kind) && number('Parlaklık %', 'brightness', 0, 250)}
          {n.kind === 'card' && (
            <>
              {color('Metal çerçeve', 'frame')}
              {number('Çerçeve ışığı %', 'frameBright', 0, 250)}
            </>
          )}
          {n.kind === 'shadow' && number('Yumuşaklık', 'blur', 0, 200)}
          {n.kind === 'glint' && (
            <>
              {number('Işın sayısı', 'rays', 2, 32)}
              <button
                className="outline"
                onClick={() => {
                  const id = uid()
                  edit((d) => find(d, 'stars')?.children?.push({ ...n, id, x: n.x - 140, y: n.y + 80 }))
                  pick([id])
                }}
              >
                Parıltı ekle
              </button>
            </>
          )}
          {n.kind === 'pattern' && (
            <>
              {number('Sıklık %', 'density', 20, 250)}
              {number('Yön °', 'dir', -360, 360)}
              {number('Merkez X %', 'cx', 0, 100, 100)}
              {number('Merkez Y %', 'cy', 0, 100, 100)}
            </>
          )}
          {n.kind === 'brush' && number('Doku tohumu', 'seed', 1, 50000)}
          {['logo', 'background'].includes(n.kind) && (
            <button className="outline" onClick={() => imagePick()}>
              <Upload />
              Görsel yükle
            </button>
          )}
          {n.kind === 'background' && (
            <button className="outline" onClick={() => pick(['pattern'])}>
              Deseni düzenle
            </button>
          )}
        </Section>
      )}
      {n.kind === 'image' && (
        <section>
          <button className="outline" onClick={() => imagePick()}>
            Görseli değiştir
          </button>
        </section>
      )}
      {n.gradient && (
        <Section title="Gradyan">
          {number('Yön °', 'dir', -360, 360)}
          {n.kind === 'stripe' && number('Kalınlık %', 'thickness', 5, 400, 100)}
          {n.gradient.map((v, i) => (
            <div className="row" key={i}>
              <Color
                title={String(i + 1)}
                value={v}
                on={(val) => update({ gradient: n.gradient!.map((a, j) => (j === i ? val : a)) })}
              />
              <Button
                label="Durak sil"
                disabled={n.gradient!.length <= 2}
                onClick={() => update({ gradient: n.gradient!.filter((_, j) => j !== i) })}
              >
                <X />
              </Button>
            </div>
          ))}
          <button className="outline" onClick={() => update({ gradient: [...n.gradient!, '#ffffff'] })}>
            Durak ekle
          </button>
        </Section>
      )}
      {(n.kind === 'foil' || n.id === 'wrap') && (
        <Section title="Folyo dokusu">
          <button className="outline" onClick={() => imagePick(true)}>
            <Upload />
            Folyo yükle
          </button>
          <button className="outline" onClick={() => dialog('mask')}>
            Maske noktalarını düzenle
          </button>
          <label>
            Gövde maskesi · SVG yolu
            <textarea
              rows={5}
              value={p.mask}
              onChange={(e) => patch({ mask: e.target.value }, 'mask')}
            />
          </label>
          <button
            className="outline"
            onClick={() => patch({ mask: main.productGroup.foil.bodyMaskPath, foil: 'foil' })}
          >
            Özgün dokuyu geri getir
          </button>
        </Section>
      )}
      {n.children && (
        <Section title="Alt katmanlar">
          {n.children
            .slice()
            .reverse()
            .map((c) => (
              <button key={c.id} className="child" onClick={() => pick([c.id])}>
                {c.name}
                <ChevronRight />
              </button>
            ))}
        </Section>
      )}
    </>
  )
}
function Properties() {
  const { selected, visible, act, change, move } = useStudio()
  const n = selected[0],
    i = visible[0]
  if (!n) return <section>Tuvalden veya listeden bir katman seçin.</section>
  return (
    <>
      <Section title={selected.length === 1 ? 'Katman' : selected.length + ' katman'}>
        {selected.length === 1 && (
          <input
            aria-label="Katman adı"
            value={n.name}
            onChange={(e) => change(n.id, { name: e.target.value }, 'name')}
          />
        )}
        <div className="row distribute">
          {actions.map(([action, title, Icon]) => (
            <Button key={action} label={title} onClick={() => act(action)}>
              {action === 'lock' && n.locked ? <Unlock /> : <Icon />}
            </Button>
          ))}
        </div>
        {selected.length > 1 && (
          <button className="outline" onClick={() => act('group')}>
            <Group />
            Grupla
          </button>
        )}
        {n.w === 1 && n.children && (
          <button className="outline" onClick={() => act('ungroup')}>
            <Ungroup />
            Grubu çöz
          </button>
        )}
      </Section>
      <fieldset disabled={!!(i?.locked || n.locked)}>
        {i && (
          <Section title="Yerleşim">
            <div className="row distribute align">
              {alignments.map(([action, title, Icon], idx) => (
                <Button
                  key={action}
                  label={title}
                  disabled={idx >= 6 && selected.length < 3}
                  onClick={() => act(action)}
                >
                  <Icon />
                </Button>
              ))}
            </div>
            {selected.length === 1 && (
              <>
                <div className="pair">
                  <Num title="X" value={i.bounds.x} on={(v) => move(v - i.bounds.x, 0, 'x')} />
                  <Num title="Y" value={i.bounds.y} on={(v) => move(0, v - i.bounds.y, 'y')} />
                  <Num title="Açı °" value={n.a} on={(v) => change(n.id, { a: v }, 'a')} />
                  <Num
                    title="Ölçek %"
                    min={0.01}
                    value={i.scale * 100}
                    on={(v) => change(n.id, { s: (n.s * v) / (i.scale * 100) }, 's')}
                  />
                  {['line', 'rect', 'circle', 'text', 'image', 'logo'].includes(n.kind) && (
                    <>
                      <Num
                        title="G"
                        min={1}
                        value={n.w * i.scale}
                        on={(v) => change(n.id, { w: v / i.scale }, 'w')}
                      />
                      <Num
                        title="Yük."
                        min={1}
                        value={n.h * i.scale}
                        on={(v) => change(n.id, { h: v / i.scale }, 'h')}
                      />
                    </>
                  )}
                </div>
                <label className="row">
                  Opaklık
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={n.opacity * 100}
                    onChange={(e) => change(n.id, { opacity: +e.target.value / 100 }, 'opacity')}
                  />
                  %{Math.round(n.opacity * 100)}
                </label>
              </>
            )}
          </Section>
        )}
        {selected.length === 1 && <Detail key={n.id} n={n} />}
      </fieldset>
    </>
  )
}
export function Inspector() {
  const { quick, setQuick, drawer, open, sel } = useStudio()
  return (
    <aside className={'right ' + (drawer === 'right' ? 'shown' : '')}>
      <div className="panelTabs">
        <button className={quick ? 'chosen' : ''} onClick={() => setQuick(true)}>
          <Zap />
          Hızlı düzenle
        </button>
        <button onClick={() => setQuick(false)} className={!quick ? 'chosen' : ''}>
          <SlidersHorizontal />
          Özellikler
        </button>
        <button className="mobile" onClick={() => open('')}>
          <X />
        </button>
      </div>
      <div className="inspector" key={quick ? 'quick' : sel.join()}>
        {quick ? <Quick /> : <Properties />}
      </div>
    </aside>
  )
}
