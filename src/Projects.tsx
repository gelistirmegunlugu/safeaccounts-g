import { useState, useEffect } from 'react'
import { Copy, Plus, Save } from 'lucide-react'
import { useStudio } from './state'
import { original } from './model'
import { prepare } from './material'
import { recent, newProject, saveProject } from './vault'
import { Preview } from './Export'
export function Projects() {
  const { p, switchProject, attempt, patch, notify, dialog } = useStudio()
  const [list, setList] = useState<Awaited<ReturnType<typeof recent>>>([]),
    [q, search] = useState('')
  useEffect(() => {
    void attempt(async () => {
      await saveProject(p)
      const items = await recent()
      for (const i of items) await prepare(i.scene)
      setList(items)
    })
  }, [])
  return (
    <div className="stack">
      <label>
        Proje adı
        <input value={p.name} onChange={(e) => patch({ name: e.target.value }, 'name')} />
      </label>
      <div className="row projectActions">
        <button
          className="primary"
          onClick={() =>
            attempt(async () => {
              await saveProject(p)
              notify('Proje kaydedildi.')
              dialog('')
            })
          }
        >
          <Save />
          Kaydet
        </button>
        <button className="outline" onClick={() => switchProject(newProject(p, p.name + ' · kopya'))}>
          <Copy />
          Kopya oluştur
        </button>
        <button
          className="outline"
          onClick={() => switchProject(newProject(original, 'Yeni proje ' + (list.length + 1)))}
        >
          <Plus />
          Yeni proje
        </button>
      </div>
      <strong>Son çalışmalar</strong>
      <input type="search" placeholder="Proje ara" value={q} onChange={(e) => search(e.target.value)} />
      <div className="workList">
        {list
          .filter((i) => i.scene.name.toLocaleLowerCase('tr-TR').includes(q.toLocaleLowerCase('tr-TR')))
          .map(({ scene, time }) => {
            const active = scene.projectId === p.projectId
            return (
              <button
                key={scene.projectId}
                className={active ? 'active' : ''}
                onClick={() => (active ? dialog('') : switchProject(scene))}
              >
                <Preview p={scene} width={185} />
                <strong>{active ? p.name : scene.name}</strong>
                <small>
                  {active ? 'Açık · ' : ''}
                  {scene.w} × {scene.h} · {scene.xp} XP
                </small>
                <small>
                  {new Date(time).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}
                </small>
              </button>
            )
          })}
      </div>
    </div>
  )
}
