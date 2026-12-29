import { browser } from '$app/environment'
import { get, writable } from 'svelte/store'
import { getGameStore, patch } from '$lib/store'
import { fetchData, fetchRoute } from '$utils/fetchers'
import { Expanded as Games } from '$lib/data/games.js'
import { normalise } from '$utils/string'
import { applyFeed, isSameRun, norm, ownIds } from '$utils/soul'

/** Tetherwalk (https://github.com/tetherwalk/tetherwalk) plays these. Its feed only reaches the desktop app, not a website. */
const SOUL_GAMES = 'emerald em firered fr leafgreen lg radical-red radical-red-hardcore radred radred_hard'.split(' ')
export const isSoulGame = (game) => SOUL_GAMES.includes(game)
export const canSoul = (game) => browser && !!window.nuzlockeDesktop && isSoulGame(game)
/** An older desktop app cannot read Tetherwalk */
export const needsUpdate = () => browser && !!window.nuzlockeDesktop && !window.nuzlockeDesktop.tetherwalk

const PORT = 'nuzlocke.tetherwalk.port', DEFAULT_PORT = 38125
export const readPort = () => Number(localStorage.getItem(PORT)) || DEFAULT_PORT
export const savePort = (p) => localStorage.setItem(PORT, String(p))

/** state: off (no answer from Tetherwalk), idle (no game open), ask (a game this run has not met), live */
export const soul = writable({ state: 'off' })
let run = 0, accepted = false

/** Vanilla games are read by the game's own species number, which works in every language. Radical Red numbers its own way, so by name. */
const finder = async (gameKey) => {
  const [dex, tables] = await Promise.all([fetchData(), import('../link/tables.json')])
  // Megas share their Pokémon's name, so what is called exactly that wins
  const all = Object.values(dex.aliasMap)
  const names = new Map([...all.map((p) => [norm(p.name), p]), ...all.map((p) => [norm(p.alias), p])])
  const own = gameKey.startsWith('rad') ? [] : tables.default.gen3.species
  return (m) => (m && (dex.aliasMap[normalise(own[m.species] || '')] || dex.aliasMap[normalise(m.name || '')] || names.get(norm(m.name)))) || null
}

export const startSoul = async (gameId, gameKey) => {
  if (!canSoul(gameKey) || needsUpdate()) return
  const me = ++run
  accepted = false
  const store = getGameStore(gameId)
  const [find, route] = await Promise.all([finder(gameKey), fetchRoute(Games[gameKey].pid)])
  const rows = route.map((r, id) => ({ ...r, id })).filter((r) => r.type === 'route')
  const use = (feed) => {
    const save = JSON.parse(get(store) || '{}')
    const changes = applyFeed({ feed, save, rows, find })
    if (Object.keys(changes).length) store.update(patch(changes))
    soul.set({ state: 'live', partner: !!feed.partner?.party })
  }
  const tick = async () => {
    if (me !== run) return
    let feed = null
    try { feed = await window.nuzlockeDesktop.tetherwalk(readPort()) } catch (e) { console.error(e) }
    if (me !== run) return
    try {
      if (!feed) soul.set({ state: 'off' })
      else if (!feed.live || !ownIds(feed).length) soul.set({ state: 'idle' })
      else if (isSameRun(JSON.parse(get(store) || '{}'), feed)) { accepted = false; use(feed) }
      else if (accepted) use(feed)
      else soul.set({ state: 'ask', team: feed.me.party.filter((m) => !m.egg).map((m) => m.nick || m.name), accept: () => { accepted = true; use(feed) } })
    } catch (e) { console.error(e) }
    setTimeout(tick, feed ? 1000 : 3000)
  }
  tick()
}
export const stopSoul = () => {
  run++
  soul.set({ state: 'off' })
}
