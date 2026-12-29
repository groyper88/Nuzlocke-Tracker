import { decode, type Tables } from './decode.ts'
import { HACK_SLOTS } from './hacks.ts'
import type { LinkData, LinkProblem } from './types.ts'

export type LinkStatus =
  | { state: 'live' }
  /** The file stopped changing: the emulator is paused, closed, or the script is not running. */
  | { state: 'waiting' }
  | { state: 'problem'; problem: LinkProblem; code: string }
  | { state: 'lost'; reason: string }
export interface LinkOptions { gameId: string; onData: (d: LinkData) => void; onStatus: (s: LinkStatus) => void }
interface Handle { getFile(): Promise<File>; queryPermission?(o: object): Promise<string>; requestPermission?(o: object): Promise<string> }

const POLL = 500, STALE = 15000
/** Chrome and Edge can keep reading a file you pick. Firefox, Safari and phones cannot, so the button should be hidden there. */
export const canConnect = () => typeof window !== 'undefined' && 'showOpenFilePicker' in window

/** Call from a click. Returns null when the player closes the picker. */
export async function connectGame(o: LinkOptions): Promise<{ stop(): void } | null> {
  let h: Handle
  try {
    ;[h] = await (window as any).showOpenFilePicker({ id: 'nuzlocke-link', types: [{ description: 'Nuzlocke link file', accept: { 'application/json': ['.json'] } }] })
  } catch (e: any) { if (e?.name === 'AbortError') return null; throw e }
  await remember(h).catch(() => {})
  return watch(h, o)
}
/** Reopens the file from last time. Call from a click: the browser may ask the player to allow it again. */
export async function reconnectGame(o: LinkOptions): Promise<{ stop(): void } | null> {
  const h = await recall().catch(() => null)
  if (!h) return null
  const mode = { mode: 'read' }
  if ((await h.queryPermission?.(mode)) !== 'granted' && (await h.requestPermission?.(mode)) !== 'granted') return null
  return watch(h, o)
}
export async function watch(h: Handle, o: LinkOptions, poll = POLL): Promise<{ stop(): void }> {
  const tables = (await import('./tables.json', { with: { type: 'json' } })).default as unknown as Tables
  const slots = HACK_SLOTS[o.gameId]
  let stopped = false, seen = 0, seq = -1, shown = '', misses = 0
  const status = (s: LinkStatus) => { const k = JSON.stringify(s); if (k !== shown) { shown = k; o.onStatus(s) } }
  const tick = async () => {
    try {
      const file = await h.getFile()
      misses = 0
      if (file.lastModified !== seen) {
        const text = await file.text()
        let r
        try { r = decode(text, tables, slots) } catch { r = null } // caught the script mid-write
        if (r && !stopped) {
          seen = file.lastModified
          if (r.ok) { if (r.data.seq !== seq) { seq = r.data.seq; o.onData(r.data) } status({ state: 'live' }) }
          else status({ state: 'problem', problem: r.problem, code: r.code })
        }
      }
      if (!stopped && Date.now() - file.lastModified > STALE) status({ state: 'waiting' })
    } catch (e: any) {
      // Reading while the script writes fails now and then; only give up when it keeps failing.
      if (++misses >= 10 && !stopped) { stopped = true; o.onStatus({ state: 'lost', reason: e?.message ?? String(e) }) }
    }
    if (!stopped) setTimeout(tick, poll)
  }
  void tick()
  return { stop() { stopped = true } }
}

function db<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return new Promise((ok, no) => {
    const open = indexedDB.open('nuzlocke-link', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('h')
    open.onerror = () => no(open.error)
    open.onsuccess = () => {
      let q: IDBRequest
      try { q = run(open.result.transaction('h', mode).objectStore('h')) } catch (e) { open.result.close(); return no(e) }
      q.onsuccess = () => { ok(q.result); open.result.close() }
      q.onerror = () => { no(q.error); open.result.close() }
    }
  })
}
const remember = (h: Handle) => db('readwrite', (s) => s.put(h, 'file'))
const recall = () => db<Handle | undefined>('readonly', (s) => s.get('file'))
