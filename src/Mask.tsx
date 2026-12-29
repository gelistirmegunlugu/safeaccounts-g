import { useRef } from 'react'
import { images } from './material'
import { main } from './model'
import { useStudio } from './state'
export function Mask() {
  const { p, patch } = useStudio(),
    ref = useRef<SVGSVGElement>(null)
  const [w, h] = main.productGroup.foil.size
  const pattern = /-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi
  const values = p.mask.match(pattern)?.map(Number) || []
  const editable = /^[MQLCZ0-9, .\s-]+$/.test(p.mask) && values.length % 2 === 0
  return (
    <div className="stack">
      <p>
        Kırmızı alan paket gövdesidir. Sınırı ayarlamak için noktaları sürükleyin. Eğri üzerindeki
        kontrol noktalarını da değiştirebilirsiniz.
      </p>
      <svg ref={ref} className="maskView" viewBox={[-30, -30, w + 60, h + 60].join(' ')}>
        <image href={images[p.foil]?.src} width={w} height={h} />
        <path d={p.mask} fill="#ff284333" stroke="#ff3250" strokeWidth={6} />
        {editable &&
          values.map((x, i) =>
            i % 2 ? null : (
              <circle
                key={i}
                cx={x}
                cy={values[i + 1]}
                r={16}
                fill="white"
                stroke="#235bed"
                strokeWidth="6"
                onPointerDown={() => {
                  const inverse = ref.current!.getScreenCTM()!.inverse()
                  function move(ev: PointerEvent) {
                    const v = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(inverse)
                    let idx = -1
                    const mask = p.mask.replace(pattern, (t) => {
                      idx++
                      return idx === i
                        ? String(Math.round(Math.min(w, Math.max(0, v.x))))
                        : idx === i + 1
                          ? String(Math.round(Math.min(h, Math.max(0, v.y))))
                          : t
                    })
                    patch({ mask }, 'anchor' + i)
                  }
                  function release() {
                    window.removeEventListener('pointermove', move)
                    window.removeEventListener('pointerup', release)
                  }
                  window.addEventListener('pointermove', move)
                  window.addEventListener('pointerup', release)
                }}
              />
            ),
          )}
      </svg>
      <button className="outline" onClick={() => patch({ mask: main.productGroup.foil.bodyMaskPath })}>
        Sınırı sıfırla
      </button>
    </div>
  )
}
