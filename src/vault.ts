import * as db from 'idb-keyval'
import { uid, type Scene } from './model'
type Box = { iv: Uint8Array<ArrayBuffer>; data: ArrayBuffer }
const header = 'safeaccounts:lock-v1'
const enc = new TextEncoder()
let key: CryptoKey
const bytes = (n: number) => crypto.getRandomValues(new Uint8Array(n))
export async function configured() {
  return !!(await db.get(header))
}
async function seal(name: string, value: unknown, k = key) {
  const iv = bytes(12)
  return {
    iv,
    data: await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: enc.encode(name) },
      k,
      enc.encode(JSON.stringify(value)),
    ),
  }
}
async function unseal<T>(name: string, box: Box, k = key): Promise<T> {
  const data = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: box.iv, additionalData: enc.encode(name) },
    k,
    box.data,
  )
  return JSON.parse(new TextDecoder().decode(data))
}
export async function unlock(password: string, create: boolean) {
  const stored = await db.get<{ salt: Uint8Array<ArrayBuffer>; check: Box }>(header)
  if (!!stored === create) throw Error('Sayfayı yenileyin ve tekrar deneyin.')
  const salt = stored?.salt || bytes(16)
  const raw = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey'])
  const derived = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
    raw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
  if (stored) {
    try {
      await unseal(header, stored.check, derived)
    } catch {
      throw Error('Şifre doğru değil. Tekrar deneyin.')
    }
  } else {
    const check = await seal(header, 'SafeAccounts', derived)
    const entries: [string, unknown][] = [[header, { salt, check }]]
    for (const name of ['studio-v1', 'templates', 'bundle', 'profile', 'previous']) {
      const legacy = await db.get(name)
      if (legacy !== undefined) entries.push([name, await seal(name, legacy, derived)])
    }
    await db.createStore('keyval-store', 'keyval')('readwrite', (store) => {
      store.add(entries[0][1], header)
      for (const [name, value] of entries.slice(1)) store.put(value, name)
      return db.promisifyRequest(store.transaction)
    })
  }
  key = derived
}
export async function get<T>(name: string): Promise<T | undefined> {
  const value = await db.get<Box>(name)
  return value ? unseal<T>(name, value) : undefined
}
export async function set(name: string, value: unknown) {
  await db.set(name, await seal(name, value))
}
let pending = Promise.resolve()
export function saveProject(p: Scene) {
  const id = p.projectId!
  const run = async () => {
    const name = 'safeaccounts:work:' + id
    await db.setMany([
      ['studio-v1', await seal('studio-v1', p)],
      [name, await seal(name, { scene: p, time: Date.now() })],
    ])
  }
  pending = pending.catch(() => {}).then(run)
  return pending
}
export async function recent() {
  await pending
  const names = (await db.keys()).filter(
    (k): k is string => typeof k === 'string' && k.startsWith('safeaccounts:work:'),
  )
  const list = await Promise.all(
    names.map(async (name) => (await get<{ scene: Scene; time: number }>(name))!),
  )
  return list.sort((a, b) => b.time - a.time)
}
export const newProject = (p: Scene, name: string) => ({ ...p, name, projectId: uid() })
