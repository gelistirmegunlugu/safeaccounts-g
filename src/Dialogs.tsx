import { useEffect, useState } from 'react'
import { get, set, newProject } from './vault'
import { Projects } from './Projects'
import {
  X,
  Image,
  Type,
  Circle,
  RectangleHorizontal,
  Minus,
  Lock,
  LockOpen,
  FolderOpen,
  FileDown,
  Plus,
  RotateCcw,
  Keyboard,
  Bookmark,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react'
import { useStudio, type Modal } from './state'
import { original, main, rules, type Profile, type Scene } from './model'
import { prepare } from './material'
import { validateRules, review, differences } from './checks'
import { Button, Check, Num, Picker, Tabs } from './widgets'
import { Mask } from './Mask'
import { Export, Preview } from './Export'
import { askFile, saveBlob, importProject, projectArchive, fileStamp } from './files'
const titles: Record<Modal, string> = {
  '': '',
  project: 'Proje',
  projects: 'Projelerim',
  mask: 'Gövde maskesi',
  templates: 'Şablonlarım',
  resize: 'Tuval ölçüsü',
  return: 'İtemSatış • Steam',
  export: 'Dışa aktar',
  rules: 'İlan kontrolleri',
  preview: 'Önizleme',
  add: 'Katman ekle',
  background: 'Arka plan',
  help: 'Klavye ve tuval',
}
async function snapshot(p: Scene) {
  const list: Scene[] = (await get('templates')) || []
  await set('templates', [p, ...list])
}
function Resize() {
  const { p, patch, profile, dialog } = useStudio()
  const [w, width] = useState(p.w),
    [h, height] = useState(p.h),
    [ratio, lock] = useState(p.ratio),
    [flow, mode] = useState(p.flow),
    [guide, setGuide] = useState(p.guide)
  const [aspect, keep] = useState(w / h)
  const valid =
    w >= 32 &&
    h >= 32 &&
    w * h <= 32000000 &&
    Math.max(w, h) <= 10000 &&
    Number.isInteger(w) &&
    Number.isInteger(h)
  const sizes = [
    profile.profiles.itemsatis.defaultSize,
    ...main.sizes.slice(1),
    [1080, 1080],
    [1080, 1350],
    [1080, 1920],
  ]
  return (
    <div className="stack">
      <div className="presets">
        {sizes.map(([x, y]) => (
          <button
            key={x + '-' + y}
            className={w === x && h === y ? 'active' : ''}
            onClick={() => {
              width(x)
              height(y)
              keep(x / y)
            }}
          >
            {x} × {y}
          </button>
        ))}
      </div>
      <div className="row">
        <label>
          Genişlik
          <input
            type="number"
            value={w || ''}
            onChange={(e) => {
              const v = +e.target.value
              width(v)
              if (ratio) height(Math.round(v / aspect))
            }}
          />
        </label>
        <Button
          label="Oranı kilitle"
          active={ratio}
          onClick={() => {
            lock(!ratio)
            if (valid) keep(w / h)
          }}
        >
          {ratio ? <Lock /> : <LockOpen />}
        </Button>
        <label>
          Yükseklik
          <input
            type="number"
            value={h || ''}
            onChange={(e) => {
              const v = +e.target.value
              height(v)
              if (ratio) width(Math.round(v * aspect))
            }}
          />
        </label>
      </div>
      <Tabs
        title="Yerleşim"
        value={flow}
        options={{ flow: 'Yeniden akıt', fit: 'Sığdır', crop: 'Kırp' }}
        on={(v) => mode(v as Scene['flow'])}
      />
      {valid && <Preview p={{ ...p, w, h, flow }} width={Math.min(370, Math.ceil((320 * w) / h))} />}
      {!valid && (
        <div className="warning">
          Yerel işleme için kenarlar 32–10.000 px ve alan en fazla 32 megapiksel olmalı.
        </div>
      )}
      <Num title="Kılavuz boşluğu %" value={guide} min={0} max={30} on={setGuide} />
      <small>Kılavuzlar tasarım yardımcısıdır. Çıktıya eklenmez.</small>
      <button
        className="primary"
        disabled={!valid}
        onClick={() => {
          patch({ w, h, flow, ratio, guide })
          dialog('')
        }}
      >
        Uygula
      </button>
    </div>
  )
}
function Rules() {
  const { profile: r, changeProfile, p, patch, dialog, pick, attempt, notify } = useStudio()
  const [proposal, propose] = useState<Profile>(),
    [prev, previous] = useState<Profile>(),
    [verified, verify] = useState(false)
  useEffect(() => {
    get<Profile>('previous').then(previous)
  }, [])
  const notes = review(p, r)
  async function apply(value: Profile) {
    await set('previous', r)
    await set('profile', value)
    previous(r)
    changeProfile(value)
    propose(undefined)
    notify('Yerel profil güncellendi.')
  }
  return (
    <div className="stack">
      {p.profile === 'itemsatis' ? (
        <>
          <strong>
            {r.scope.selection.join(' › ')} · {r.image.recommended.width} × {r.image.recommended.height}{' '}
            px önerilir
          </strong>
          <small>
            Tek ilan en fazla {r.image.maxImagesPerListing} görsel ·{' '}
            {r.image.formatsShown.map((s) => s.slice(6).toUpperCase()).join(', ')} · MB, zorunlu oran,
            metin yüzdesi ve kenar payı belirtilmemiş.
          </small>
          <Picker
            title="Teslimat biçimi"
            value={p.manual ? 'manual' : 'stock'}
            options={{ manual: r.scope.deliveryTypesChecked[0], stock: r.scope.deliveryTypesChecked[1] }}
            on={(v) => patch({ manual: v === 'manual' })}
          />
          <div className="pair">
            <label>
              Kart adedi
              <input
                type="number"
                min="0"
                value={p.cards}
                onChange={(e) => patch({ cards: e.target.value })}
              />
            </label>
            <label>
              Sipariş stoku
              <input
                type="number"
                min="0"
                value={p.stock}
                onChange={(e) => patch({ stock: e.target.value })}
              />
            </label>
          </div>
          {notes
            .filter((n) => n.level !== 'manual')
            .map((n, i) => (
              <button
                key={i}
                className="note warning"
                onClick={() => {
                  if (n.target) {
                    dialog('')
                    pick([n.target], true)
                  } else if (n.id === 'dimensions') dialog('resize')
                }}
              >
                {n.message}
                {n.target && <ChevronRight />}
              </button>
            ))}
          <strong>Elle kontrol et</strong>
          {[
            ...notes.filter((n) => n.level === 'manual').map((n) => n.message),
            'XP, set, açıklama, stok ve teslimat gerçek ürünle uyumlu. Rozet işleme belirli bir son seviyeyi garanti etmiyor.',
            'Gömülü metin ve QR kodunda kişisel iletişim, dış reklam, hakaret veya uygunsuz içerik yok.',
          ].map((t) => (
            <label key={t} className="check">
              <input type="checkbox" />
              {t}
            </label>
          ))}
        </>
      ) : (
        <small>
          Serbest profilde site kontrolleri kapalı. İlan galerisi hazırlanırken tekrar uygulanır.
        </small>
      )}
      <details>
        <summary>
          Kaynaklar ve sürüm · {r.checkedOn} · v{r.schemaVersion}
        </summary>
        <p>{r.scope.method} Son bilinen yerel profil, otomatik doğrulama yapılmaz.</p>
        <div className="linksList">
          {Object.entries(r.sources).map(([k, url]) => (
            <a key={k} href={url} target="_blank" rel="noopener noreferrer">
              {
                (
                  {
                    form: 'Canlı form',
                    formGuide: 'İlan rehberi',
                    formGuideImage: 'Yükleme ekranı',
                    membership: 'Üyelik',
                    terms: 'İlan kuralları',
                    steam: 'Steam',
                    restricted: 'Yasaklı ilanlar',
                    seo: 'SEO rehberi',
                  } as Record<string, string>
                )[k]
              }
            </a>
          ))}
        </div>
        <p>
          Değişiklik özeti ·{' '}
          {differences(rules, r).join(', ') || 'Form, kategori ve SEO önerileri ayrıldı.'}
        </p>
        <button
          className="outline"
          onClick={() =>
            attempt(async () => {
              const f = await askFile('.json')
              propose(validateRules(JSON.parse(await f.text())))
              verify(false)
            })
          }
        >
          Yerel kural dosyası seç
        </button>
        {proposal && (
          <>
            <pre>{differences(r, proposal).join('\n') || 'Değişiklik yok.'}</pre>
            <Check
              title="Kategori ve teslimat türlerine göre yeni profili kontrol ettim."
              value={verified}
              on={verify}
            />
            <button
              disabled={!verified}
              className="primary"
              onClick={() => attempt(() => apply(proposal))}
            >
              Onayla ve uygula
            </button>
          </>
        )}
        {prev && (
          <button className="outline" onClick={() => attempt(() => apply(prev))}>
            Önceki profile dön
          </button>
        )}
      </details>
    </div>
  )
}
function Templates() {
  const { attempt, switchProject, p, notify } = useStudio()
  const [list, put] = useState<Scene[]>([])
  useEffect(() => {
    get<Scene[]>('templates').then(async (l) => {
      if (l) {
        for (const v of l) await prepare(v)
        put(l)
      }
    })
  }, [])
  return (
    <div className="stack">
      <button
        className="outline"
        onClick={() =>
          attempt(async () => {
            await snapshot(p)
            put([p, ...list])
            notify('Şablon kaydedildi.')
          })
        }
      >
        <Plus />
        Mevcut tasarımı kaydet
      </button>
      {list.map((v, i) => (
        <button
          className="template"
          key={i}
          onClick={() => {
            switchProject(newProject(v, v.name))
          }}
        >
          <Preview p={v} width={120} />
          {v.name} · {v.xp} XP
          <ChevronRight />
        </button>
      ))}
    </div>
  )
}
export function Dialogs() {
  const { modal, dialog, p, profile, attempt, patch, switchProject, addShape, notify } = useStudio()
  const [size, choose] = useState('250')
  if (!modal) return null
  function back(copy: boolean) {
    const rec = profile.image.recommended
    attempt(async () => {
      if (copy) await snapshot(p)
      patch({
        profile: 'itemsatis',
        ratio: profile.profiles.itemsatis.lockAspectInitially,
        format: profile.image.formatsShown.includes(p.format)
          ? p.format
          : profile.profiles.itemsatis.defaultFormat,
        ...(copy ? { w: rec.width, h: rec.height, name: p.name + ' · kopya' } : {}),
      })
      dialog('')
    })
  }
  return (
    <div
      className="veil"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) dialog('')
      }}
    >
      <div className={'dialog ' + modal} role="dialog" aria-label={titles[modal]}>
        <div className="dialogHead">
          <h2>{titles[modal]}</h2>
          <Button label="Kapat" onClick={() => dialog('')}>
            <X />
          </Button>
        </div>
        <div className="dialogBody">
          {modal === 'projects' && <Projects />}
          {modal === 'project' && (
            <div className="projectList">
              <label>
                Proje adı
                <input value={p.name} onChange={(e) => patch({ name: e.target.value }, 'name')} />
              </label>
              <button
                onClick={() =>
                  attempt(async () => {
                    saveBlob(await projectArchive(p), 'SafeAccounts-' + fileStamp() + '.safe.zip')
                    dialog('')
                  })
                }
              >
                <FileDown />
                Taşınabilir proje indir
              </button>
              <button
                onClick={() =>
                  attempt(async () => {
                    const v = await importProject(await askFile('.zip'))
                    await snapshot(p)
                    switchProject(newProject(v, v.name))
                  })
                }
              >
                <FolderOpen />
                Proje aç
              </button>
              <button onClick={() => dialog('projects')}>
                <FolderOpen />
                Projelerim ve son çalışmalar
              </button>
              <button onClick={() => dialog('templates')}>
                <Bookmark />
                Şablonlarım
              </button>
              <button
                onClick={() =>
                  attempt(async () => {
                    await snapshot(p)
                    switchProject(newProject(original, original.name))
                    notify('Önceki tasarım Şablonlarım’a kaydedildi.')
                  })
                }
              >
                <RotateCcw />
                Sarı şablona dön
              </button>
              <button onClick={() => dialog('rules')}>
                <ShieldCheck />
                İlan kontrolleri
              </button>
              <button onClick={() => dialog('help')}>
                <Keyboard />
                Kısayollar
              </button>
            </div>
          )}
          {modal === 'templates' && <Templates />}
          {modal === 'return' && (
            <div className="stack">
              <p>Geçişte tüm katmanlar korunur. WebP seçiliyse JPG’ye dönülür.</p>
              <button className="primary" onClick={() => back(false)}>
                Ölçüyü koru · {p.w} × {p.h}
              </button>
              <button className="outline" onClick={() => back(true)}>
                Kopyayı uyarla · {profile.profiles.itemsatis.defaultSize.join(' × ')}
              </button>
            </div>
          )}
          {modal === 'resize' && <Resize />}
          {modal === 'mask' && <Mask />}
          {modal === 'rules' && <Rules />}
          {modal === 'export' && <Export />}
          {modal === 'add' && (
            <div className="projectList">
              {[
                ['text', 'Metin', Type],
                ['image', 'Görsel yükle', Image],
                ['rect', 'Dikdörtgen', RectangleHorizontal],
                ['circle', 'Daire', Circle],
                ['line', 'Çizgi', Minus],
              ].map(([kind, name, Icon]) => (
                <button key={String(kind)} onClick={() => addShape(String(kind))}>
                  <Icon />
                  {String(name)}
                </button>
              ))}
            </div>
          )}
          {modal === 'preview' && (
            <div className="stack">
              <Tabs
                title="Önizleme boyutu"
                value={size}
                on={choose}
                options={{ '250': 'Liste · 250 px', '555': 'Detay · 555 px', full: '%100' }}
              />
              <div className="previewScroll">
                <Preview p={p} width={size === 'full' ? p.w : +size} />
              </div>
            </div>
          )}
          {modal === 'help' && (
            <div className="stack">
              <p>
                Çift tıklayarak gruba girin. Esc ile bir üst düzeye çıkın. Shift ile seçimlerinize katman
                ekleyin.
              </p>
              <p>
                Köşeler oranlı büyütür. Ortadaki tutamak döndürür. Alt tuşu yakalamayı geçici kapatır.
              </p>
              <p>Yön tuşları 1 px, Shift ile 10 px taşır.</p>
              <p>⌘ / Ctrl + Z geri alır. Shift ile yineler. D kopyalar, G gruplar. Delete siler.</p>
              <p>
                Katmana çift tıklayarak adını düzenleyin. Bant zemini ve içeriğini taşımak için Serbest’i
                seçin.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
