import { createRoot } from 'react-dom/client'
import {
  ChevronDown,
  CloudCheck,
  FolderOpen,
  LockKeyhole,
  Loader,
  Download,
  Undo2,
  Redo2,
  Layers,
  SlidersHorizontal,
  Scaling,
  ShieldCheck,
  LayoutGrid,
  X,
} from 'lucide-react'
import { Context, boot, useStudioState } from './state'
import { Button } from './widgets'
import { Inspector } from './Inspector'
import { Layers as Tree } from './Layers'
import { Canvas } from './Canvas'
import { Dialogs } from './Dialogs'
import '@fontsource-variable/inter/wght.css'
import { Login } from './Login'
import { saveProject } from './vault'
import './style.css'
function App({ start }: { start: Awaited<ReturnType<typeof boot>> }) {
  const value = useStudioState(start)
  const { p, undo, canUndo, canRedo, patch, dialog, saved, open, drawer, message, notify } = value
  return (
    <Context.Provider value={value}>
      <header>
        <div className="brand">
          <div>
            <Layers />
          </div>
          SafeAccounts
        </div>
        <i />
        <button className="projectName" onClick={() => dialog('project')}>
          <span>{p.name}</span>
          <ChevronDown />
        </button>
        <span className="saved" title={saved ? 'Yerel kaydedildi' : 'Kaydediliyor'}>
          {saved ? <CloudCheck /> : <Loader />}
        </span>
        <i />
        <Button label="Geri al" disabled={!canUndo} onClick={() => undo()}>
          <Undo2 />
        </Button>
        <Button label="Yinele" disabled={!canRedo} onClick={() => undo(true)}>
          <Redo2 />
        </Button>
        <div className="flex" />
        <button aria-label="Projelerim" className="libraryButton" onClick={() => dialog('projects')}>
          <FolderOpen />
          <span>Projelerim</span>
        </button>
        <Button
          label="Kilitle ve çık"
          onClick={() =>
            value.attempt(async () => {
              await saveProject(p)
              location.reload()
            })
          }
        >
          <LockKeyhole />
        </Button>
        <label className="profile">
          {p.profile === 'itemsatis' ? <ShieldCheck /> : <LayoutGrid />}
          <select
            aria-label="Tasarım profili"
            value={p.profile}
            onChange={(e) => {
              if (e.target.value === 'free') patch({ profile: 'free', ratio: false })
              else dialog('return')
            }}
          >
            <option value="itemsatis">İtemSatış • Steam</option>
            <option value="free">Serbest</option>
          </select>
          <ChevronDown />
        </label>
        <button className="dim" onClick={() => dialog('resize')}>
          <Scaling />
          <span>
            {p.w} × {p.h} px
          </span>
        </button>
        <button className="yellow" onClick={() => dialog('export')}>
          <Download />
          <span>Dışa aktar</span>
        </button>
      </header>
      <div className="body">
        <Tree />
        <Canvas />
        <Inspector />
      </div>
      <div className="mobileBar">
        <button onClick={() => open('left')}>
          <Layers />
          Katmanlar
        </button>
        <button onClick={() => open('right')}>
          <SlidersHorizontal />
          Düzenle
        </button>
      </div>
      {drawer && <div className="mobileShade" onClick={() => open('')} />}
      <Dialogs />
      {message && (
        <div role="status" className="toast">
          {message}
          <button onClick={() => notify('')}>
            <X />
          </button>
        </div>
      )}
    </Context.Provider>
  )
}
const root = createRoot(document.getElementById('root')!)
root.render(
  <Login
    onEnter={async () => {
      const start = await boot()
      root.render(<App start={start} />)
    }}
  />,
)
