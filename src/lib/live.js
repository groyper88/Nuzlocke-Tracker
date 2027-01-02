import { browser } from '$app/environment'
import { get, writable } from 'svelte/store'
import { getGameStore, patch } from '$lib/store'
import { toMons, toSave, newMon } from '$utils/live-save'
import { fetchAbilities, fetchData, fetchItemFlags, fetchRoute } from '$utils/fetchers'
import { Expanded as Games } from '$lib/data/games.js'
import { normalise } from '$utils/string'
import { noteTaken, takenItems } from '$utils/items'

/** Games the emulator script can read, and whether that has been seen working in the real game. */
const linkable = (emulator, tested, keys) => keys.split(' ').map((k) => [k, { emulator, tested }])
export const LINKABLE = Object.fromEntries([
  ...linkable('DeSmuME', true, 'platinum-kaizo sacred-gold-storm-silver sacredgold stormsilv'),
  ...linkable('DeSmuME', true, 'bl2n bl2c wh2n wh2c black-2-version black-2-version-challenge white-2-version white-2-version-challenge blaze-black-2-volt-white-2-redux blaze-black-2-volt-white-2-redux-challenge blazevolt2_n blazevolt2_c'),
  ...linkable('DeSmuME', false, 'renegade-platinum renplat platinum pt diamond d pearl p hg heartgold ss soulsilver bl wh black-version white-version'),
  ...linkable('DeSmuME', false, 'blaze-black-volt-white blaze volt'),
  ...linkable('mGBA', true, 'emerald em emerald-kaizo emkaizo firered fr run-and-bun emrunbun inclement-emerald incem emerald-seaglass gaia emerald-rogue elite-redux super-mariomon new-generations'),
  ...linkable('mGBA', true, 'unbound-difficult unbound-expert unbound-insane unbound-vanilla unbound unbound_exp'),
  ...linkable('mGBA', true, 'radical-red radical-red-hardcore radred radred_hard'),
  ...linkable('mGBA', false, 'leafgreen lg fire-red-omega pokemon-glazed blazing-emerald ruby-version ruby sapphire-version saph'),
  // Runs by itself on a computer: a script inside the game, or its save file
  ...linkable('Insurgence', true, 'insurgence-easy insurgence-normal insurgence-hard'),
  ...linkable('Azahar', false, 'x y or as omega-ruby alpha-sapphire x-version y-version sun moon usun umoon sun-version moon-version ultra-sun-version ultra-moon-version rising-ruby-sinking-sapphire rrss ssaph')
])
/** Set by the optional desktop app (desktop/), which connects without the player picking a file. */
export const inDesktopApp = () => browser && !!window.nuzlockeDesktop
export const canLink = (game) => browser && !!LINKABLE[game] && (inDesktopApp() || 'showOpenFilePicker' in window)

/** { status, data, unplaced, fainted, ask } */
export const live = writable({ status: null })
let connection

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')

const apply = (gameId, gameKey) => async (data) => {
  const store = getGameStore(gameId)
  const [{ mergeLinked }, route, dex, abilities, itemTable] = await Promise.all([
    import('../link/merge.ts'), fetchRoute(Games[gameKey].pid), fetchData(), fetchAbilities(gameKey), fetchItemFlags(gameKey)
  ])
  const save = JSON.parse(get(store) || '{}')
  const find = (s) => dex.aliasMap[normalise(s)] || Object.values(dex.aliasMap).find((p) => norm(p.alias) === norm(s) || norm(p.name) === norm(s))
  const names = Object.fromEntries(Object.keys(abilities).map((a) => [norm(a), a]))
  const abilityName = (a) => names[norm(a)] || a

  const rows = route.filter((r) => r.type === 'route')
  const areas = rows.map((r) => ({ id: r.name, name: r.name })).concat((save.__custom || []).map((c) => ({ id: c.id, name: c.name })))
  const before = toMons(save)
  const linked = data.party.concat(data.boxes || [])

  // The game calls the first partner's meeting place a normal town, so it is matched on species instead,
  // unless that place really has this family to offer
  const line = (s) => find(s)?.evoline
  const starter = rows.find((r) => r.name === 'Starter')
  const starters = new Set((starter?.encounters || []).map(line).filter((l) => l !== undefined))
  const offers = (r) => (r?.encounters || []).concat(Object.keys(r?.how || {}), (r?.unlocks || []).flatMap((u) => u.encounters))
  const isStarter = (l, area) => !(save.__skipLink || []).includes(l.personality) && starters.has(line(l.species)) && !offers(rows.find((r) => r.name === area)).some((e) => line(e) === line(l.species))
  const res = mergeLinked(before, linked, areas, newMon, starter && { id: 'Starter', is: isStarter })
  const rest = res.unplaced.filter((l) => !(save.__skipLink || []).includes(l.personality))
  const changes = {}
  for (const key of res.added.concat(res.updated)) {
    const p = find(res.mons[key].species)
    if (p) changes[key] = toSave(res.mons[key], key, { old: save[key], id: route.findIndex((r) => r.name === key), alias: p.alias, abilityName })
  }
  const team = Object.entries(res.mons).filter(([k, m]) => m.party && m.personality !== undefined && (save[k]?.pokemon || changes[k]) && save[k]?.status !== 5).map(([k]) => k).slice(0, 6)
  if (team.length && [...team].sort().join() !== [...(save.__team || [])].sort().join()) changes.__team = team
  Object.assign(changes, noteTaken(save, takenItems(itemTable, data.flags)))
  if (Object.keys(changes).length) store.update(patch(changes))

  live.update((l) => ({
    ...l, data, fainted: res.fainted,
    unplaced: rest.map((mon) => {
      const pokemon = find(mon.species)
      return { mon, pokemon, suggest: pokemon && starters.has(pokemon.evoline) && !(changes.Starter || save.Starter)?.pokemon ? 'Starter' : null }
    }),
    free: rows.filter((r) => !(save[r.name]?.pokemon || changes[r.name])).map((r) => r.name)
  }))
}

/** Puts a Pokémon the link could not place at a location the player chose. */
export const place = async (gameId, gameKey, { mon, pokemon }, location) => {
  const store = getGameStore(gameId)
  const [route, abilities] = await Promise.all([fetchRoute(Games[gameKey].pid), fetchAbilities(gameKey)])
  const names = Object.fromEntries(Object.keys(abilities).map((a) => [norm(a), a]))
  store.update(patch({ [location]: toSave(mon, location, { id: route.findIndex((r) => r.name === location), alias: pokemon.alias, abilityName: (a) => names[norm(a)] || a }) }))
  live.update((l) => ({ ...l, unplaced: l.unplaced.filter((u) => u.mon.personality !== mon.personality), free: l.free.filter((f) => f !== location) }))
}
/** Leaves a Pokémon out of the run, e.g. one that is only there for an HM. */
export const skip = (gameId, { mon }) => {
  const store = getGameStore(gameId)
  const save = JSON.parse(get(store) || '{}')
  store.update(patch({ __skipLink: (save.__skipLink || []).concat(mon.personality) }))
  live.update((l) => ({ ...l, unplaced: l.unplaced.filter((u) => u.mon.personality !== mon.personality) }))
}

/**
 * The desktop app connects by itself, so the game that is open may belong to another run.
 * It counts as this run's game once they share a Pokémon; until then the player is asked.
 */
let accepted = false
const sameRun = (gameId, data) => {
  const save = JSON.parse(get(getGameStore(gameId)) || '{}')
  const ids = new Set(Object.values(save).map((p) => p?.personality).filter((p) => p !== undefined))
  return data.party.concat(data.boxes || []).some((m) => ids.has(m.personality))
}
const guarded = (gameId, use) => (data) => {
  if (sameRun(gameId, data)) accepted = false // from here on the shared Pokémon decide
  else if (!accepted) {
    const team = data.party.filter((m) => !m.isEgg)
    return live.update((l) => ({ ...l, data: null, unplaced: [], fainted: [], ask: team.length ? { team, accept: () => { accepted = true; use(data) } } : null }))
  }
  use(data)
}

const receive = (gameId, gameKey) => (d) => {
  live.update((l) => ({ ...l, ask: null }))
  return apply(gameId, gameKey)(d).catch((e) => console.error(e))
}
const options = (gameId, gameKey) => ({
  gameId: gameKey,
  onData: inDesktopApp() ? guarded(gameId, receive(gameId, gameKey)) : receive(gameId, gameKey),
  onStatus: (status) => live.update((l) => ({ ...l, status }))
})
/** Both must be called from a click, because the browser asks the player which file to read. */
export const connect = async (gameId, gameKey, again = false) => {
  const link = await import('../link/connect.ts')
  disconnect()
  connection = await (again ? link.reconnectGame : link.connectGame)(options(gameId, gameKey))
  if (connection) live.update((l) => ({ ...l, status: l.status || { state: 'waiting' } }))
  return !!connection
}
/** For pages that connect by themselves: the next page may already have connected when this one goes away. */
let queue = Promise.resolve()
export const autoConnect = (gameId, gameKey) => {
  let mine = null, gone = false
  const end = () => { if (mine && mine === connection) disconnect() }
  queue = queue.then(async () => {
    if (gone) return
    await connect(gameId, gameKey)
    mine = connection
    if (gone) end()
  }).catch((e) => console.error(e))
  return () => { gone = true; end() }
}
export const disconnect = () => {
  connection?.stop()
  connection = null
  accepted = false
  live.set({ status: null })
}
