import { browser } from '$app/environment'
import { get, writable } from 'svelte/store'
import { getGameStore, patch } from '$lib/store'
import { fetchData, fetchItemFlags, fetchRoute } from '$utils/fetchers'
import { Expanded as Games } from '$lib/data/games.js'
import { normalise } from '$utils/string'
import { applyFeed, fromShare, isSameRun, norm, ownIds, shortened, toShare } from '$utils/soul'
import { newest, readFlags, readRed, readSave, readState } from '$utils/gen3-save'
import { noteTaken, takenItems } from '$utils/items'

/** Tetherwalk (https://github.com/tetherwalk/tetherwalk) plays these. Its feed only reaches the desktop app, not a website. */
const SOUL_GAMES = 'emerald em firered fr leafgreen lg radical-red radical-red-hardcore radred radred_hard'.split(' ')
export const isSoulGame = (game) => SOUL_GAMES.includes(game)
export const canSoul = (game) => browser && !!window.nuzlockeDesktop && isSoulGame(game)
/** An older desktop app cannot read Tetherwalk */
export const needsUpdate = () => browser && !!window.nuzlockeDesktop && !window.nuzlockeDesktop.tetherwalk

const PORT = 'nuzlocke.tetherwalk.port', DEFAULT_PORT = 38125
export const readPort = () => Number(localStorage.getItem(PORT)) || DEFAULT_PORT
export const savePort = (p) => localStorage.setItem(PORT, String(p))

/** state: off (no answer from Tetherwalk), idle (no game open), empty (a game without a Pokémon yet), ask (a game this run has not met), live */
export const soul = writable({ state: 'off' })
/** The direct connection to the partner's tracker: { state: off | waiting | connected, role, code, problem } */
export const sharing = writable({ state: 'off' })
export const canShare = () => browser && !!window.nuzlockeDesktop?.share
let run = 0, accepted = false

/** By the game's own species number, which works in every language. Radical Red has its own numbers. */
const finder = async (gameKey) => {
  const isRed = gameKey.startsWith('rad'), kind = isRed ? 'red' : gameKey.startsWith('em') ? 'emerald' : 'firered'
  const [dex, tables, numbers] = await Promise.all([fetchData(), import('../link/tables.json'), isRed && import('../link/radicalred.json')])
  const t = isRed ? { ...tables.default.gen3, ...numbers.default } : tables.default.gen3
  // Megas share their Pokémon's name, so what is called exactly that wins
  const all = Object.values(dex.aliasMap)
  const names = new Map([...all.map((p) => [norm(p.name), p]), ...all.map((p) => [norm(p.alias), p])])
  const known = [...names.keys()], short = new Map()
  const guess = (name) => { if (!short.has(name)) short.set(name, names.get(shortened(name, known))); return short.get(name) }
  const find = (m) => (m && (dex.aliasMap[normalise(t.species[m.species] || '')] || dex.aliasMap[normalise(m.name || '')] || names.get(norm(m.name)) || (m.name && guess(m.name)))) || null
  return { find, read: (bytes) => (isRed ? readRed(bytes, t) : readSave(bytes, t) || readState(bytes, t)) || [], flags: (bytes) => readFlags(bytes, kind) }
}

/** The player's Pokémon from Tetherwalk's save and checkpoint files. Of Radical Red only the checkpoints, because it arranges its save in its own way. */
const saveReader = (read, find, flags) => {
  const files = new Map()
  let next = 0
  return async (ids) => {
    if (!window.nuzlockeDesktop.tetherwalkSaves) return { mons: [] }
    if (Date.now() >= next) {
      next = Date.now() + 5000
      const found = await window.nuzlockeDesktop.tetherwalkSaves([...files.keys()])
      for (const f of found) {
        if (f.data) {
          const bytes = Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0))
          files.set(f.id, { mons: read(bytes), flags: flags(bytes) })
        }
        if (files.has(f.id)) files.get(f.id).at = f.at || 0 // app 0.4.0 does not say when
      }
      for (const id of files.keys()) if (!found.some((f) => f.id === id)) files.delete(id)
    }
    const mine = [...files.values()].filter((f) => f.mons.some((m) => ids.includes(m.pid)))
    const last = mine.filter((f) => f.flags).sort((a, b) => b.at - a.at)[0]
    return { flags: last?.flags, at: Math.max(0, ...mine.map((f) => f.at)), mons: newest(mine).map((m) => ({ ...m, species: find({ name: m.species })?.alias || m.species })) }
  }
}

export const startSoul = async (gameId, gameKey) => {
  if (!canSoul(gameKey) || needsUpdate()) return
  const me = ++run
  accepted = false
  const store = getGameStore(gameId)
  const [{ find, read, flags }, route, itemTable] = await Promise.all([finder(gameKey), fetchRoute(Games[gameKey].pid), fetchItemFlags(gameKey)])
  const rows = route.map((r, id) => ({ ...r, id })).filter((r) => r.type === 'route')
  const readOwn = saveReader(read, find, flags)
  const use = async (feed) => {
    const known = JSON.parse(get(store) || '{}').__soul?.ids || []
    const own = await readOwn([...new Set([...known, ...ownIds(feed)])]).catch((e) => (console.error(e), { mons: [] }))
    if (me !== run) return
    const save = JSON.parse(get(store) || '{}')
    const changes = { ...applyFeed({ feed, save, rows, find, own: own.mons }), ...noteTaken(save, takenItems(itemTable, own.flags)) }
    if (Object.keys(changes).length) store.update(patch(changes))
    soul.set({ state: 'live', partner: !!feed.partner?.party, details: own.at || null })
  }
  const tick = async () => {
    if (me !== run) return
    let feed = null
    try { feed = await window.nuzlockeDesktop.tetherwalk(readPort()) } catch (e) { console.error(e) }
    if (me !== run) return
    try {
      if (!feed) soul.set({ state: 'off', tried: true })
      else if (!feed.live) soul.set({ state: 'idle' })
      else if (!ownIds(feed).length) soul.set({ state: 'empty' })
      else if (isSameRun(JSON.parse(get(store) || '{}'), feed)) { accepted = false; await use(feed) }
      else if (accepted) await use(feed)
      else soul.set({ state: 'ask', team: feed.me.party.filter((m) => !m.egg).map((m) => m.nick || m.name), accept: () => { accepted = true; use(feed) } })
    } catch (e) { console.error(e) }
    setTimeout(tick, feed ? 1000 : 3000)
  }
  tick()
  if (canShare()) exchange(me, gameId, store, find)
}
/** Keeps both trackers up to date while they are connected. Without an agreed connection nothing is sent. */
const exchange = async (me, gameId, store, find) => {
  const { share } = window.nuzlockeDesktop
  let seen = 0
  await share.open(gameId)
  while (me === run) {
    try {
      const s = await share.state(gameId, seen)
      if (me !== run) return
      sharing.set(s)
      if (s.data) {
        seen = s.seq
        const save = JSON.parse(get(store) || '{}'), box = fromShare(s.data, find)
        if (box && JSON.stringify(box) !== JSON.stringify(save.__soul?.box)) store.update(patch({ __soul: { ...save.__soul, box } }))
      } else if (s.seq < seen) seen = 0
      if (s.state === 'connected') await share.send(gameId, toShare(JSON.parse(get(store) || '{}')))
    } catch (e) { console.error(e) }
    await new Promise((ok) => setTimeout(ok, 1000))
  }
}
/** Each returns once the app knows; the next look at `sharing` shows the result. */
export const makeCode = (gameId) => window.nuzlockeDesktop.share.create(gameId)
export const useCode = (gameId, code) => window.nuzlockeDesktop.share.join(gameId, code)
export const stopSharing = (gameId) => window.nuzlockeDesktop.share.stop(gameId)
export const stopSoul = () => {
  run++
  soul.set({ state: 'off' })
  sharing.set({ state: 'off' })
}
