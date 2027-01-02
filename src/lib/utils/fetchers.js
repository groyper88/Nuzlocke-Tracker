import { base } from '$app/paths'
import { browser } from '$app/environment'
import { getGen } from '$store'

import { DATA } from '$utils/rewrites'
import { Expanded as Games } from '$lib/data/games.js'
import { normalise } from '$utils/string'

const data = {}
export const fetchData = async () => {
  if (!browser) return

  const gen = await getGen()
  const uri = `${DATA}/pokemon/${gen}.json`

  if (data[gen]) return data[gen] // Return the raw data if it exists

  if (!data[uri]) {
    data[uri] = fetch(uri) // "Cache" the promise rather than make a new fetch each time
      .then((res) => res.json())
      .then((data) => {
        let result = { idMap: {}, aliasMap: {}, nameMap: {} }
        for (const d of data) {
          result.idMap[d.num] = d
          result.aliasMap[normalise(d.alias)] = d
          result.nameMap[normalise(d.name.toLowerCase())] = d
        }
        return result
      })
  }

  data[gen] = await data[uri]
  return data[gen]
}

const league = {}
export const fetchLeague = async (game, starter = 'fire') => {
  if (!browser) return

  const id = `${game}@${starter}`
  const uri = `${DATA}/league/${game}.${starter}.json`

  if (league[id]) return league[id]
  if (!league[uri]) league[uri] = fetch(uri).then((res) => res.json())

  league[id] = await league[uri]
  return league[id]
}

const route = {}
export const fetchRoute = async (game) => {
  if (!browser) return

  const uri = `${base}/api/route/${game}.json`
  if (route[game]) return route[game]
  if (!route[uri]) route[uri] = fetch(uri).then((res) => res.json())

  route[game] = await route[uri]
  return route[game]
}

let trainers
export const fetchTrainers = async (game) => {
  if (!browser) return
  if (!trainers) trainers = fetch(`${DATA}/trainers.json`).then((res) => res.json())

  const all = await trainers
  return all[Games[game]?.gen?.toLowerCase()] || [...new Set(Object.values(all).flat())]
}

const abilities = {}
/** Ability name > what it does, for one game */
export const fetchAbilities = async (game) => {
  if (!browser) return {}
  const cfg = Games[game]
  const id = cfg?.splitData ? cfg.pid : `gen${cfg?.typing?.gen ?? 9}`
  if (!abilities[id]) abilities[id] = fetch(`${DATA}/abilities/${id}.json`).then((res) => res.json())
  return abilities[id]
}

const learnsets = {}
/** { species, moves, own }: moves and learnsets of one game. `own` says whether a Pokémon's list is really this game's. */
export const fetchLearnsets = async (game) => {
  if (!browser) return
  const cfg = Games[game]
  const uri = cfg?.splitData ? `${base}/games/${cfg.pid}.json` : `${DATA}/learnset/gen${cfg?.typing?.gen ?? 9}.json`
  if (!learnsets[game])
    learnsets[game] = fetch(uri).then((res) => res.json()).then((d) => {
      const { species, moves } = d.dex || d
      const changed = cfg?.gen === 'romhack' || ['bd', 'sp'].includes(game) || Object.values(species).some((s) => s.changed)
      return { species, moves, own: (id) => !changed || !!species[id]?.changed?.includes('learnset') }
    })
  return learnsets[game]
}

const tips = {}
/** Ratings, notes and strategies for the tips in the Box. Null for games that have none. */
export const fetchTips = async (game) => {
  if (!browser || !Games[game]?.splitData) return null
  const { pid } = Games[game]
  if (!tips[pid]) tips[pid] = fetch(`${DATA}/tips/${pid}.json`).then((res) => (res.ok ? res.json() : null)).catch(() => null)
  return tips[pid]
}

const guides = {}
/** What opens in each split. Only games with split data have one. */
export const fetchGuide = async (game) => {
  if (!browser || !Games[game]?.splitData) return
  const { pid } = Games[game]
  if (!guides[pid]) guides[pid] = fetch(`${DATA}/guide/${pid}.json`).then((res) => res.json())
  return guides[pid]
}

/** Which event flags of the game mean that an item was taken. Null where nobody has worked that out. */
const itemFlags = {}
export const fetchItemFlags = async (game) => {
  if (!browser || !Games[game]?.itemFlags) return null
  const { pid } = Games[game]
  return (itemFlags[pid] ??= fetch(`${DATA}/items/${pid}.json`).then((res) => res.json()))
}
