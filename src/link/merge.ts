import type { Stats } from '../lib/schema.ts'
import type { LinkedMon } from './types.ts'

/** The parts of a saved Pokemon this file reads or writes. The app's own type may hold more; everything else is kept. */
export interface Mon {
  species: string; nickname: string; status: string; nature: string; abilities: string[]
  level: number | null; ivs: Stats | null; evs: Stats | null; moves: string[]; item: string | null; friendship?: number
  party: boolean; source: 'manual' | 'link'; personality?: number; updatedAt: string
  /** The game's own numbers, last seen while it was in the party. */
  stats?: Stats
}
interface Area { id: string; name: string }
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')

export interface MergeResult {
  mons: Record<string, Mon>
  updated: string[]
  added: string[]
  /** Caught in a place whose encounter is already filled, or a place with no area (often the starter). Ask the player. */
  unplaced: LinkedMon[]
  /** At 0 HP in the party but not marked dead. Offer to mark them; never do it for the player. */
  fainted: string[]
}
/**
 * Applies what the game says to a run. `mons` is keyed by area id. Pokemon marked dead are never changed.
 * starter: the area of the first partner, and whether a Pokemon can be one. The game names a normal town as its meeting place.
 */
export function mergeLinked(mons: Record<string, Mon>, linked: LinkedMon[], areas: Area[], make: (areaId: string) => Mon,
  starter?: { id: string; is: (l: LinkedMon, areaId?: string) => boolean }): MergeResult {
  const out = { ...mons }, res: MergeResult = { mons: out, updated: [], added: [], unplaced: [], fainted: [] }
  const byPlace = new Map<string, string>()
  for (const a of areas) { byPlace.set(norm(a.name), a.id); if (!byPlace.has(norm(a.id))) byPlace.set(norm(a.id), a.id) }
  // One that is saved already stays where it is, and so does what the player wrote in the starter's row
  const partner = starter && !out[starter.id]?.species
    ? linked.filter((l) => !l.isEgg && !Object.values(out).some((m) => m.personality === l.personality) && starter.is(l, l.metLocation ? byPlace.get(norm(l.metLocation)) : undefined))
      .sort((a, b) => a.metLevel - b.metLevel)[0]
    : undefined
  const taken = new Set<string>()
  const free = ([k, m]: [string, Mon], l: LinkedMon) => !taken.has(k) && m.personality === undefined && norm(m.species) === norm(l.species)
  for (const l of linked) {
    if (l.isEgg) continue
    const all = Object.entries(out)
    const hit = all.find(([, m]) => m.personality === l.personality)
      ?? all.find((e) => free(e, l) && !!e[1].nickname && norm(e[1].nickname) === norm(l.nickname))
    let key = hit?.[0] ?? (l === partner ? starter!.id : undefined)
    if (!key) {
      const area = l.metLocation ? byPlace.get(norm(l.metLocation)) : undefined
      const there = area ? out[area] : undefined
      // An empty slot, or one the player filled in by hand with this species and no nickname yet.
      if (area && (!there?.species || (free([area, there], l) && !there.nickname))) key = area
    }
    if (!key) { res.unplaced.push(l); continue }
    taken.add(key)
    const old = out[key], isNew = !old?.species, base = old ?? make(key)
    if (base.status === 'dead') continue
    const next: Mon = {
      ...base, species: l.species, nickname: l.nickname, nature: l.nature, abilities: l.abilities.length ? l.abilities : base.abilities,
      level: l.level ?? base.level, ivs: l.ivs, evs: l.evs, moves: l.moves, item: l.item, party: l.party, ...(l.friendship === undefined ? {} : { friendship: l.friendship }),
      status: base.status && base.status !== 'missed' ? base.status : 'captured', source: 'link', personality: l.personality
    }
    // A boxed Pokemon shows no stats, so the last ones count until something they depend on changes.
    const same = (['level', 'species', 'nature', 'ivs', 'evs'] as const).every((k) => JSON.stringify(k === 'species' || k === 'nature' ? norm(next[k]) : next[k]) === JSON.stringify(k === 'species' || k === 'nature' ? norm(base[k]) : base[k]))
    if (l.stats) next.stats = l.stats
    else if (!same) delete next.stats
    if (l.party && l.hp === 0) res.fainted.push(key)
    if (JSON.stringify({ ...next, updatedAt: 0 }) === JSON.stringify({ ...base, updatedAt: 0 })) continue
    next.updatedAt = new Date().toISOString()
    out[key] = next
    ;(isNew ? res.added : res.updated).push(key)
  }
  return res
}
