import { useEffect, useState, useMemo, useRef } from 'react'
import { useStudio } from './state'
import { prepare } from './material'
import { encode, raster } from './render'
import { Color, Tabs, Button } from './widgets'
import { original, type Scene, xpValue, find } from './model'
import { review } from './checks'
import { fileStamp, saveBlob } from './files'
import { ArrowUp, ArrowDown, Download, X, CheckCircle2, Plus } from 'lucide-react'
import JSZip from 'jszip'
import { get, set } from 'idb-keyval'
export function Preview({ p, width = 250 }: { p: Scene; width?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!,
      img = raster(p, width)
    c.width = img.width
    c.height = img.height
    c.getContext('2d')!.drawImage(img, 0, 0)
  }, [p, width])
  return <canvas className="preview" ref={ref} />
}
const formatNames: Record<string, string> = {
  'image/png': 'PNG',
  'image/jpeg': 'JPG',
  'image/webp': 'WebP',
}
const bytes = (v: number) =>
  v > 1048576 ? (v / 1048576).toFixed(2) + ' MB' : (v / 1024).toFixed(1) + ' KB'
export function Export() {
  const { p, patch, profile, pick, dialog, attempt } = useStudio()
  const [tab, choose] = useState('single'),
    listing = tab === 'listing',
    batch = tab === 'batch'
  const [bundle, store] = useState<Scene[]>([]),
    [raw, put] = useState('1000, 8000, 55000'),
    [busy, wait] = useState(false),
    [matte, fill] = useState('#ffffff'),
    [filename, name] = useState('SafeAccounts-' + p.xp + 'XP')
  const [file, update] = useState<{ blob: Blob; url: string; key: string } | null>(null),
    [error, warn] = useState('')
  const [stamp, renew] = useState(fileStamp)
  const format = listing && p.format === 'image/webp' ? 'image/jpeg' : p.format
  const filenameSafe = filename.replace(/[^\p{L}\d _.-]/gu, '-').slice(0, 90) || 'İlan'
  const ext = formatNames[format].toLowerCase(),
    fileName = filenameSafe + '-' + stamp + '.' + ext
  const key = [p.quality, format, matte].join()
  const max = profile.image.maxImagesPerListing
  useEffect(() => {
    let alive = true,
      url = ''
    const t = setTimeout(() => {
      encode(p, format, matte)
        .then((blob) => {
          if (alive) {
            url = URL.createObjectURL(blob)
            update({ blob, url, key })
            warn('')
          }
        })
        .catch((e) => warn(e.message))
    }, 100)
    return () => {
      alive = false
      clearTimeout(t)
      if (url) URL.revokeObjectURL(url)
    }
  }, [key])
  useEffect(() => {
    get<Scene[]>('bundle').then(async (list) => {
      if (list) {
        await Promise.all(list.map(prepare))
        store(list)
      }
    })
  }, [])
  function saveBundle(list: Scene[]) {
    store(list)
    void set('bundle', list)
  }
  const variants = useMemo(
    () =>
      raw.split(',').map((s, index) => {
        try {
          if (!/^\d+$/.test(s.trim())) throw Error('Virgülle ayrılmış ham sayılar girin.')
          const xp = xpValue(s)
          return {
            scene: { ...p, xp, mode: p.mode === 'custom' ? ('dot' as const) : p.mode },
            error: '',
          }
        } catch (e) {
          return { error: index + 1 + '. değer · ' + (e as Error).message, scene: null }
        }
      }),
    [p, raw],
  )
  const scenes = listing ? bundle : batch ? variants.flatMap((v) => v.scene || []) : [p]
  const flags = scenes.flatMap((v, i) =>
    review(v, profile, listing, scenes.length, format).map((n) => ({ ...n, index: i })),
  )
  const errors = flags.filter((n) => n.level === 'listingError')
  const notices = flags.filter((n, i) => flags.findIndex((f) => f.message === n.message) === i)
  const single = tab === 'single'
  const transparent = scenes.some((v) => {
    const bg = find(v, 'base'),
      back = find(v, 'back')
    return (
      !bg ||
      bg.hidden ||
      bg.opacity < 1 ||
      back?.hidden ||
      back?.opacity !== 1 ||
      bg.pattern === 'image' ||
      bg.a ||
      bg.s !== 1 ||
      bg.x !== original.w / 2 ||
      bg.y !== original.h / 2 ||
      back.x !== original.w / 2 ||
      back.y !== original.h / 2 ||
      back.a ||
      back.s !== 1
    )
  })
  const invalid = batch && variants.some((v) => v.error)
  async function download() {
    if (!file) return
    if (single) {
      saveBlob(file.blob, fileName)
      renew(fileStamp())
      return
    }
    wait(true)
    try {
      const zip = new JSZip()
      for (const [i, v] of scenes.entries()) {
        const img = await encode(v, format, matte)
        zip.file(
          String(i + 1).padStart(3, '0') + (listing && !i ? '-kapak' : '') + '-' + v.xp + 'XP.' + ext,
          img,
        )
      }
      saveBlob(await zip.generateAsync({ type: 'blob' }), filenameSafe + '-' + stamp + '.zip')
      renew(fileStamp())
    } finally {
      wait(false)
    }
  }
  return (
    <div className="export">
      <Tabs
        title="Dışa aktarma türü"
        value={tab}
        on={choose}
        options={{ single: 'Tek görsel', listing: 'İlan galerisi', batch: 'Toplu üretim' }}
      />
      <div className="exportGrid">
        <div className="stack">
          {single && !file && <small>Görsel hazırlanıyor…</small>}
          {single && file && (
            <>
              <img className="finalPreview" src={file.url} />
              <strong>
                {p.w} × {p.h} px · {formatNames[format]} · {bytes(file.blob.size)}
              </strong>
              <small>
                <CheckCircle2 /> Dosya açıldı ve piksel ölçüsü doğrulandı.
              </small>
            </>
          )}
          {batch && (
            <>
              <label>
                Bağımsız ürünlerin XP değerleri
                <textarea value={raw} onChange={(e) => put(e.target.value)} />
              </label>
              <small>Virgülle ayırın. Her ürün için ayrı bir görsel oluşturulur.</small>
              {variants
                .filter((v) => v.error)
                .map((v) => (
                  <div className="warning" key={v.error}>
                    {v.error}
                  </div>
                ))}
            </>
          )}
          {listing && (
            <>
              <div className="row">
                <strong className="flex">
                  Tek ilan · {bundle.length} / {max}
                </strong>
                <button
                  className="outline"
                  disabled={bundle.length >= max}
                  onClick={() => saveBundle([...bundle, p])}
                >
                  <Plus />
                  Galeriye ekle
                </button>
              </div>
              {bundle.length >= max && (
                <div className="warning">Galeri dolu. Farklı ürünler için Toplu üretim’i kullanın.</div>
              )}
              {!bundle.length && (
                <small>
                  Bu tasarımı galeriye ekleyin. Düzenleyip geri geldiğinizde önceki görseller burada
                  kalır.
                </small>
              )}
            </>
          )}
          {!single && (
            <div className="gallery">
              {scenes.map((v, i) => (
                <div key={i}>
                  <Preview p={v} width={180} />
                  <div className="row">
                    <small className="flex">{listing && !i ? 'Kapak' : v.xp + ' XP'}</small>
                    {listing && (
                      <>
                        {[-1, 1].map((dir) => (
                          <Button
                            key={dir}
                            label={dir === 1 ? 'Aşağı' : 'Yukarı'}
                            disabled={!bundle[i + dir]}
                            onClick={() => {
                              const b = [...bundle]
                              b.splice(i, 1)
                              b.splice(i + dir, 0, v)
                              saveBundle(b)
                            }}
                          >
                            {dir === 1 ? <ArrowDown /> : <ArrowUp />}
                          </Button>
                        ))}
                        <Button
                          label="Galeriden çıkar"
                          onClick={() => saveBundle(bundle.filter((_, k) => k !== i))}
                        >
                          <X />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="stack">
          <label>
            Dosya adı
            <input value={filename} onChange={(e) => name(e.target.value)} />
          </label>
          <Tabs
            title="Dosya biçimi"
            value={format}
            on={(format) => patch({ format })}
            options={Object.fromEntries(
              [
                ...(p.profile === 'free' &&
                !listing &&
                document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp')
                  ? ['image/webp']
                  : []),
                ...profile.image.formatsShown,
              ].map((k) => [k, formatNames[k]]),
            )}
          />
          {format !== 'image/png' && (
            <label className="row">
              Kalite
              <input
                type="range"
                value={p.quality}
                min="1"
                max="100"
                onChange={(e) => patch({ quality: +e.target.value }, 'quality')}
              />
              %{p.quality}
            </label>
          )}
          {transparent && format === 'image/jpeg' && (
            <Color title="JPG zemini" value={matte} on={fill} />
          )}
          {listing && p.format !== format && <small>WebP görseller JPG’ye dönüştürülecek.</small>}
          {error && <div className="warning">{error}</div>}
          <small className="wrap">{single ? fileName : filenameSafe + '-' + stamp + '.zip'}</small>
          <button
            className="primary"
            disabled={
              !!(busy || invalid || error || !scenes.length || errors.length || file?.key !== key)
            }
            onClick={() => attempt(download)}
          >
            <Download />
            {busy
              ? 'Hazırlanıyor…'
              : single
                ? formatNames[format] + ' indir'
                : 'ZIP indir (' + scenes.length + ')'}
          </button>
        </div>
      </div>
      {(p.profile === 'itemsatis' || listing) && (
        <details open={notices.some((n) => n.level !== 'manual')}>
          <summary>
            İlan kontrolleri · {errors.length ? 'Biçim veya adet sorunu' : 'Biçim ve adet uygun'} ·{' '}
            {notices.length} inceleme
          </summary>
          {notices.map((n) => (
            <button
              key={n.message}
              className="note"
              onClick={() => {
                if (n.target && single) {
                  dialog('')
                  pick([n.target], true)
                }
              }}
            >
              {n.level === 'manual' ? 'Elle kontrol et · ' : n.level === 'advice' ? 'Öneri · ' : ''}
              {!single ? '#' + (n.index + 1) + ' ' : ''}
              {n.message}
            </button>
          ))}
          <small>
            Görsele gömülü yazı, QR, haklar, hizmet doğruluğu ve stok elle kontrol edilir. Sunucu kabulü
            bilinmiyor.
          </small>
        </details>
      )}
    </div>
  )
}
