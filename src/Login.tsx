import { useEffect, useState } from 'react'
import { Layers, LockKeyhole, ArrowRight } from 'lucide-react'
import { configured, unlock } from './vault'
export function Login({ onEnter }: { onEnter: () => Promise<void> }) {
  const [create, setCreate] = useState<boolean>(),
    [error, warn] = useState(''),
    [busy, setBusy] = useState(false)
  useEffect(() => {
    configured()
      .then((v) => setCreate(!v))
      .catch(() => warn('Bu tarayıcıda yerel depolamaya izin verin.'))
  }, [])
  return (
    <main className="login">
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (busy || create === undefined) return
          const data = new FormData(e.currentTarget)
          const password = String(data.get('password'))
          if (create && password !== data.get('confirm')) return warn('Şifreler eşleşmiyor.')
          warn('')
          setBusy(true)
          try {
            await unlock(password, create)
            await onEnter()
          } catch (err) {
            warn((err as Error).message)
            setBusy(false)
          }
        }}
      >
        <div className="brand">
          <div>
            <Layers />
          </div>
          SafeAccounts
        </div>
        <h1>{create ? 'Çalışma alanını oluştur' : 'Çalışma alanını aç'}</h1>
        <p>
          {create
            ? 'Bu tarayıcıdaki projelerini korumak için bir şifre belirle. Şifreyi unutursan kayıtları kurtaramazsın.'
            : 'Bu tarayıcıda kayıtlı projelerine erişmek için şifreni gir.'}
        </p>
        <label>
          Şifre
          <input
            name="password"
            type="password"
            required
            minLength={8}
            placeholder="En az 8 karakter"
            autoComplete={create ? 'new-password' : 'current-password'}
          />
        </label>
        {create && (
          <label>
            Şifreyi tekrarla
            <input name="confirm" type="password" required autoComplete="new-password" />
          </label>
        )}
        {error && (
          <div className="warning" role="alert">
            {error}
          </div>
        )}
        <button className="primary" disabled={busy || create === undefined}>
          {busy ? 'Açılıyor…' : create ? 'Şifre oluştur ve başla' : 'Giriş yap'}
          <ArrowRight />
        </button>
        <small>
          <LockKeyhole /> Kayıtlar bu tarayıcıda şifreli saklanır.
        </small>
      </form>
    </main>
  )
}
