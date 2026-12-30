import { decode, type Tables } from './decode.ts'
import { HACK_SLOTS } from './hacks.ts'
import { decodeInsurgence, decodeSave, isInsurgence, SAVE, type InsurgenceTables } from './insurgence.ts'
import type { LinkData, LinkProblem, LinkResult } from './types.ts'

export type LinkStatus =
  | { state: 'live' }
  /** The file stopped changing: the emulator is paused, closed, or the script is not running. */
  | { state: 'waiting' }
  /** Read from a save file, which is as new as the last time the player saved (Insurgence only). */
  | { state: 'saved'; time: number }
  | { state: 'problem'; problem: LinkProblem; code: string }
  | { state: 'lost'; reason: string }
export interface LinkOptions { gameId: string; onData: (d: LinkData) => void; onStatus: (s: LinkStatus) => void }
interface Handle { getFile(): Promise<File>; queryPermission?(o: object): Promise<string>; requestPermission?(o: object): Promise<string> }

const POLL = 500, STALE = 15000
/** What the desktop app (desktop/) adds to the page: it finds the link file by itself. Undefined in a browser. */
interface Desktop { version: number; read(game?: string): Promise<{ time: number; text: string } | null>; setup(): void }
export const desktop = (): Desktop | undefined => (typeof window === 'undefined' ? undefined : (window as any).nuzlockeDesktop)
/** Chrome and Edge can keep reading a file you pick. Firefox, Safari and phones cannot, so the button should be hidden there. */
export const canConnect = () => !!desktop() || (typeof window !== 'undefined' && 'showOpenFilePicker' in window)
/** Stands in for the picked file. No fresh file looks like one that stopped changing, so the page waits instead of giving up. */
const desktopHandle = (app: Desktop, gameId: string): Handle => ({
  async getFile() {
    const f = await app.read(isInsurgence(gameId) ? 'insurgence' : undefined)
    return { lastModified: f?.time ?? 0, text: async () => f?.text ?? '', arrayBuffer: async () => new TextEncoder().encode(f?.text ?? '').buffer } as unknown as File
  }
})

/** Call from a click. Returns null when the player closes the picker. */
export async function connectGame(o: LinkOptions): Promise<{ stop(): void } | null> {
  const app = desktop()
  if (app) return watch(desktopHandle(app, o.gameId), o)
  let h: Handle
  try {
    ;[h] = await (window as any).showOpenFilePicker({ id: 'nuzlocke-link', types: [{ description: 'Nuzlocke link file', accept: { 'application/json': isInsurgence(o.gameId) ? ['.json', '.rxdata'] : ['.json'] } }] })
  } catch (e: any) { if (e?.name === 'AbortError') return null; throw e }
  await remember(h).catch(() => {})
  return watch(h, o)
}
/** Reopens the file from last time. Call from a click: the browser may ask the player to allow it again. */
export async function reconnectGame(o: LinkOptions): Promise<{ stop(): void } | null> {
  if (desktop()) return connectGame(o)
  const h = await recall().catch(() => null)
  if (!h) return null
  const mode = { mode: 'read' }
  if ((await h.queryPermission?.(mode)) !== 'granted' && (await h.requestPermission?.(mode)) !== 'granted') return null
  return watch(h, o)
}
/** Insurgence: the file of the script inside the game, or a save file, as it is or (from the desktop app) wrapped in text. */
function readInsurgence(b: Uint8Array, time: number, t: InsurgenceTables): LinkResult {
  if (b[0] === 4 && b[1] === 8) return decodeSave(b, time, t)
  const f = JSON.parse(new TextDecoder().decode(b))
  if (f.save) return decodeSave(Uint8Array.from(atob(f.save), (c) => c.charCodeAt(0)), time, t)
  return f.family === 'insurgence' && f.v === 1 ? decodeInsurgence(f, t) : { ok: false, problem: 'unsupported-game', code: String(f.code ?? '') }
}
export async function watch(h: Handle, o: LinkOptions, poll = POLL): Promise<{ stop(): void }> {
  const tables = (await import('./tables.json', { with: { type: 'json' } })).default as unknown as Tables
  const slots = HACK_SLOTS[o.gameId]
  const insurgence = isInsurgence(o.gameId) ? ((await import('./insurgence.json', { with: { type: 'json' } })).default as unknown as InsurgenceTables) : null
  let stopped = false, saved = false, seen = 0, seq = -1, shown = '', misses = 0
  const status = (s: LinkStatus) => { const k = JSON.stringify(s); if (k !== shown) { shown = k; o.onStatus(s) } }
  const tick = async () => {
    try {
      const file = await h.getFile()
      misses = 0
      if (file.lastModified !== seen) {
        const got = insurgence ? new Uint8Array(await file.arrayBuffer()) : await file.text()
        let r
        try { r = typeof got === 'string' ? decode(got, tables, slots) : readInsurgence(got, file.lastModified, insurgence!) } catch { r = null } // caught the script mid-write
        if (r && !stopped) {
          seen = file.lastModified
          saved = r.ok && r.data.code === SAVE
          if (r.ok) { if (r.data.seq !== seq) { seq = r.data.seq; o.onData(r.data) } status(saved ? { state: 'saved', time: seen } : { state: 'live' }) }
          else status({ state: 'problem', problem: r.problem, code: r.code })
        }
      }
      if (!stopped && !(saved && file.lastModified === seen) && Date.now() - file.lastModified > STALE) status({ state: 'waiting' })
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
