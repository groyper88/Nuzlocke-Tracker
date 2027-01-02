/** Damage calculator. No interface code. The formulas are @smogon/calc's (MIT); every type, stat, move and matchup comes from the game's own data. */
import { calculate, Field, Generations, Move, Pokemon, toID } from '@smogon/calc'
import type { Stats } from '../lib/schema.ts'
import type { BoostId, GameMove, SideState, StatusId, Weather } from '../link/types.ts'
import { QUIRKS } from './quirks.ts'

export interface DexSpecies { name: string; types: string[]; stats: Stats }
export interface DexMove { name: string; type: string; category: string; power: number; priority: number; accuracy?: number | null }
/** The built game file (static/games/<id>.json). Only these parts are used. */
export interface CalcGame {
  id: string
  baseGen: number
  mechanics: { physicalSpecialSplit: boolean }
  dex: { species: Record<string, DexSpecies>; moves: Record<string, DexMove>; abilities: Record<string, { name: string }>; chart: Record<string, Record<string, number>>; types: string[] }
}
export interface CalcMon {
  species: string
  level: number
  nature?: string
  abilities?: string[]
  item?: string | null
  ivs?: Partial<Stats> | null
  evs?: Partial<Stats> | null
  boosts?: Partial<Record<BoostId, number>>
  status?: StatusId
  /** Current HP. Full when left out. */
  hp?: number
  /** From a live battle: the types right now. */
  types?: string[]
  /** From the game: the real summary-screen stats. Used only to check the calculated ones. */
  stats?: Stats
  /** Flash Fire already triggered, Slow Start active, and so on. */
  abilityOn?: boolean
}
export interface CalcField {
  doubles?: boolean
  weather?: Weather
  gravity?: boolean
  /** The side being hit. */
  defenderSide?: Partial<SideState> & { spikesLayers?: number }
  attackerSide?: { helpingHand?: boolean; tailwind?: boolean }
}
export interface CalcOptions { crit?: boolean; hits?: number; field?: CalcField; /** Move data read from the running game; wins over the game file. */ gameMoves?: Record<string, GameMove> | null }
export interface DamageResult {
  move: string
  type: string
  category: string
  power: number
  effectiveness: number
  /** The 16 possible results for a single-hit move, lowest first; the possible totals for a multi-hit one. */
  rolls: number[]
  min: number
  max: number
  minPercent: number
  maxPercent: number
  /** Chance from 0 to 1 that this move knocks out from the current HP in 1, 2, 3 and 4 uses. Ignores healing, recoil and chip damage. */
  ko: [number, number, number, number]
  /** For a move whose damage is not known beforehand (Counter, Fissure, Magnitude): what to show instead of a number. */
  varies?: string
  /** What the calculator had to assume, in plain words. Show these. */
  notes: string[]
}

const norm = (s: string) => toID(s) as string
const WEIRD = '\u200b' // hides a name from built-in special cases without changing how it reads
const NEUTRAL = '???'
const cache = new WeakMap<object, any>()

/** Moves only SuperMarioMon has: how often they hit, from the game's own descriptions. */
const OWN_MOVES: Record<string, { multihit: number | number[]; note: string }> = {
  hammerthrow: { multihit: [2, 5], note: 'Hammer Throw hits 2 to 5 times (counted as 3 unless you set it). The weather changes its extra effect, which is not counted' },
  boomerang: { multihit: 2, note: 'Boomerang hits twice' },
  fireball: { multihit: 3, note: 'Fire Ball hits up to 3 times (counted as 3 unless you set it)' },
  icetoss: { multihit: 3, note: 'Ice Toss hits up to 3 times (counted as 3 unless you set it)' }
}

const HALVES = ['superfang', 'naturesmadness', 'ruination']
/** Some hacks give these a power, which makes them ordinary attacks. */
const SET_DAMAGE = ['sonicboom', 'dragonrage']
const ONE_HIT = ['fissure', 'guillotine', 'horndrill', 'sheercold']
/** Moves that ignore power: the possible damage to a target with h HP left, or null for an ordinary move. */
function fixedDamage(id: string, power: number, gen: number, level: number, userHp: number): ((h: number) => number[]) | null {
  if (power > 1) return null // some hacks turned these into ordinary attacks
  if (HALVES.includes(id)) return (h) => [Math.max(1, Math.floor(h / 2))]
  if (id === 'endeavor') return (h) => [Math.max(0, h - userHp)]
  if (id !== 'psywave') return null
  const steps = gen <= 2 ? Array.from({ length: Math.max(1, Math.ceil(level * 1.5) - 1) }, (_, i) => i + 1)
    : gen <= 4 ? Array.from({ length: 11 }, (_, i) => Math.floor((level * (50 + i * 10)) / 100))
    : Array.from({ length: 101 }, (_, i) => Math.floor((level * (50 + i)) / 100))
  return () => steps.map((n) => Math.max(1, n))
}

/** A generation whose species, moves and type chart are this game's. */
export function generationOf(g: CalcGame): any {
  let gen = cache.get(g.dex)
  if (gen) return gen
  const base: any = Generations.get(g.baseGen as any), modern: any = Generations.get(9)
  const type = (id: string) => {
    const name = g.dex.types.find((t) => norm(t) === id)
    if (!name) return base.types.get(id) // ??? and the like
    return { kind: 'Type', id, name, effectiveness: { ...g.dex.chart[name], [NEUTRAL]: 1 } }
  }
  gen = {
    num: base.num, abilities: base.abilities, items: base.items, natures: base.natures,
    species: { get(id: string) {
      const s = g.dex.species[id], b = base.species.get(id) ?? modern.species.get(id)
      return s ? { weightkg: 0, ...b, kind: 'Species', id, name: b?.name ?? s.name, types: s.types, baseStats: s.stats } : b
    } },
    moves: { get(id: string) {
      const m = g.dex.moves[id], b = base.moves.get(id) ?? modern.moves.get(id)
      if (!m) return b
      const out = { flags: {}, ...(b ?? (OWN_MOVES[id] && { multihit: OWN_MOVES[id].multihit })), kind: 'Move', id, name: b?.name ?? m.name, type: m.type, basePower: m.power ?? 0, category: m.category, priority: m.priority ?? 0 }
      // Before the physical/special split the type decides, unless the move does no damage.
      if (!g.mechanics.physicalSpecialSplit && m.category !== 'Status') out.category = categoryByType(m.type)
      return out
    } },
    types: { get: type }
  }
  cache.set(g.dex, gen)
  return gen
}
export const categoryByType = (t: string) => (['Fire', 'Water', 'Grass', 'Electric', 'Ice', 'Psychic', 'Dragon', 'Dark'].includes(t) ? 'Special' : 'Physical')

export function toPokemon(g: CalcGame, gen: any, m: CalcMon, ability: string | undefined, who: string, notes: Set<string>): Pokemon {
  const id = norm(m.species), sp = g.dex.species[id]
  if (!sp) throw new Error(`${m.species} is not in ${g.id}`)
  const read = !m.ivs && m.stats // the game shows its stats but not what they are made of
  if (read) notes.add(`${who}: IVs, EVs and nature unknown, uses the stats read from the game`)
  if (!m.ivs && !read) notes.add(`${who}: IVs unknown, assumed 31`)
  if (!m.evs && !read) notes.add(`${who}: EVs unknown, assumed 0`)
  if (!m.nature && !read) notes.add(`${who}: nature unknown, assumed neutral`)
  // Its own species record, so types and base stats are exactly this game's and never blended with the original's.
  const record = { ...gen.species.get(id), types: m.types?.length ? m.types : sp.types, baseStats: sp.stats }
  const own = { ...gen, species: { get: () => record } }
  const p = new Pokemon(own, record.name, {
    level: m.level, nature: (m.nature || 'Serious') as any, ability: ability && (g.dex.abilities[norm(ability)]?.name ?? ability) as any,
    abilityOn: m.abilityOn, item: itemName(gen, m.item) as any, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31, ...m.ivs },
    evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, ...m.evs }, boosts: pick(m.boosts), status: (m.status || '') as any
  })
  if (read) keepStats(p, m.stats!)
  if (m.hp !== undefined) p.originalCurHP = Math.min(m.hp, p.rawStats.hp)
  if (m.stats) {
    const off = (Object.keys(m.stats) as (keyof Stats)[]).filter((k) => m.stats![k] !== p.rawStats[k])
    if (off.length) notes.add(`${who}: ${off.join(', ')} in the game does not match this game's stat data`)
  }
  return p
}
/** The calculator copies a Pokemon before using it, which would work its stats out again */
function keepStats(p: Pokemon, stats: Stats) {
  Object.assign(p.rawStats, stats)
  const clone = p.clone.bind(p)
  p.clone = () => { const c = clone(); keepStats(c, stats); return c }
}
const pick = (b?: CalcMon['boosts']) => ({ atk: b?.atk ?? 0, def: b?.def ?? 0, spa: b?.spa ?? 0, spd: b?.spd ?? 0, spe: b?.spe ?? 0 })
const itemName = (gen: any, id?: string | null) => (id ? gen.items.get(norm(id))?.name ?? Generations.get(9).items.get(norm(id) as any)?.name ?? id : undefined)

function combine(hits: number[][]): Map<number, number> {
  let dist = new Map([[0, 1]])
  for (const rolls of hits) {
    const next = new Map<number, number>()
    for (const [sum, p] of dist) for (const r of rolls) next.set(sum + r, (next.get(sum + r) ?? 0) + p / rolls.length)
    dist = next
  }
  return dist
}
/** calc returns a number, a list of 16, or one list per hit. */
function hitsOf(d: any): number[][] {
  if (typeof d === 'number') return [[d]]
  if (Array.isArray(d[0])) return d as number[][]
  return [d as number[]]
}

/** Damage of one move. Throws when the species or move is not in the game. */
export function damage(g: CalcGame, attacker: CalcMon, defender: CalcMon, moveId: string, o: CalcOptions = {}): DamageResult {
  const gen = generationOf(g), id = norm(moveId), listed = g.dex.moves[id], notes = new Set<string>()
  if (!listed) throw new Error(`${moveId} is not in ${g.id}`)
  const live = o.gameMoves && Object.entries(o.gameMoves).find(([k]) => norm(k) === id)?.[1]
  const type = live && live.type !== NEUTRAL ? live.type : listed.type
  const category = live?.category ?? (g.mechanics.physicalSpecialSplit || listed.category === 'Status' ? listed.category : categoryByType(type))
  let power = live ? live.power : listed.power
  // Moves with a varying power are stored as 0 or 1 in some games; keep the listed value for those.
  if (live && live.power <= 1) power = listed.power
  if (live && (live.type !== listed.type && live.type !== NEUTRAL || live.power > 1 && live.power !== listed.power)) notes.add(`${listed.name}: used the running game's values (${type}, ${power}); the game file says ${listed.type}, ${listed.power}`)

  const atkAbilities = attacker.abilities?.length ? attacker.abilities : [undefined], defAbilities = defender.abilities?.length ? defender.abilities : [undefined]
  if (!attacker.abilities?.length) notes.add('Attacker: no ability set')
  if (!defender.abilities?.length) notes.add('Defender: no ability set')
  if (atkAbilities.length > 1 || defAbilities.length > 1) notes.add('Several abilities are active: this uses the one that matters most on each side, so stacked effects are not counted')

  const f = o.field ?? {}
  const field = () => new Field({
    gameType: f.doubles ? 'Doubles' : 'Singles', weather: (f.weather || undefined) as any, isGravity: f.gravity,
    attackerSide: { isHelpingHand: f.attackerSide?.helpingHand, isTailwind: f.attackerSide?.tailwind } as any,
    defenderSide: { isReflect: f.defenderSide?.reflect, isLightScreen: f.defenderSide?.lightScreen, isTailwind: f.defenderSide?.tailwind } as any
  })
  const quirk = QUIRKS[g.id]?.(id, { power, attacker, defender })
  const powers = quirk?.powers?.slice(0, o.hits ?? quirk.powers.length) ?? [power]
  if (quirk?.note) notes.add(quirk.note)
  if (OWN_MOVES[id]) notes.add(OWN_MOVES[id].note)

  const run = (aa?: string, da?: string) => {
    const a = toPokemon(g, gen, attacker, aa, 'Attacker', notes), d = toPokemon(g, gen, defender, da, 'Defender', notes)
    const double = quirk?.defenderHalf && defender.hp !== undefined && defender.hp * 2 <= d.rawStats.hp
    const hits: number[][] = []
    const fixed = fixedDamage(id, power, g.baseGen, attacker.level, Math.min(attacker.hp ?? a.rawStats.hp, a.rawStats.hp))
    if (fixed) {
      // An ordinary attack of the same type tells whether the target is immune. Gen 1 ignores that here.
      const probe = new Move(gen, id, { ability: a.ability, item: a.item, overrides: { type, category, basePower: 50, name: listed.name + WEIRD } as any })
      const immune = g.baseGen > 1 && !hitsOf(calculate(gen, a, d, probe, field()).damage).some((h) => h.some((n) => n > 0))
      const at = immune ? () => [0] : fixed, rolls = at(Math.min(defender.hp ?? d.rawStats.hp, d.rawStats.hp))
      return { hits: [rolls], at, avg: rolls.reduce((x, y) => x + y, 0) / rolls.length, maxHp: d.rawStats.hp }
    }
    for (const p of powers) {
      let bp = double ? p * 2 : p
      const item = a.item, ability = a.ability
      const boost = quirk?.itemBoost?.(attacker.item ? norm(attacker.item) : '', type)
      if (boost) {
        // Technician looks at the power before the item does.
        if (a.hasAbility('Technician') && bp <= 60) { bp = Math.floor(bp * 1.5); a.ability = undefined }
        bp = Math.floor(bp * boost); a.item = undefined
      }
      const m = new Move(gen, id, {
        isCrit: o.crit, hits: quirk?.powers ? 1 : o.hits, ability: a.ability, item: a.item,
        overrides: { type, category, basePower: bp, ...(quirk?.plain || power > 1 && SET_DAMAGE.includes(id) ? { name: listed.name + WEIRD, multihit: undefined } : {}) } as any
      })
      hits.push(...hitsOf(calculate(gen, a, d, m, field()).damage))
      a.item = item; a.ability = ability
    }
    return { hits, at: null as null | ((h: number) => number[]), avg: hits.reduce((s, h) => s + h.reduce((x, y) => x + y, 0) / h.length, 0), maxHp: d.rawStats.hp }
  }
  let best: ReturnType<typeof run> | null = null
  for (const da of defAbilities) {
    let top: ReturnType<typeof run> | null = null
    for (const aa of atkAbilities) { const r = run(aa, da); if (!top || r.avg > top.avg) top = r }
    if (!best || top!.avg < best.avg) best = top
  }
  const { hits, at, maxHp } = best!, dist = combine(hits), totals = [...dist.keys()].sort((x, y) => x - y)
  const hp = Math.min(defender.hp ?? maxHp, maxHp), min = totals[0], max = totals[totals.length - 1]
  const types = defender.types?.length ? defender.types : g.dex.species[norm(defender.species)].types
  const pct = (n: number) => Math.floor((n * 1000) / maxHp) / 10
  const ko: number[] = []
  let left = new Map([[hp, 1]]), done = 0
  for (let i = 0; i < 4; i++) {
    const next = new Map<number, number>()
    for (const [h, p] of left) for (const [dmg, q] of at ? combine([at(h)]) : dist) { if (dmg >= h) done += p * q; else next.set(h - dmg, (next.get(h - dmg) ?? 0) + p * q) }
    left = next; ko.push(Math.min(1, Math.round(done * 1e6) / 1e6))
  }
  const effectiveness = types.reduce((x, t) => x * (g.dex.chart[type]?.[t] ?? 1), 1)
  const varies = at || max > 0 || power > 1 || category === 'Status' || !effectiveness ? undefined : ONE_HIT.includes(id) ? 'Knocks out if it hits' : 'No set power, damage not calculated'
  return {
    move: listed.name, type, category, power, effectiveness, ...(varies && { varies }),
    rolls: hits.length === 1 ? [...hits[0]].sort((x, y) => x - y) : totals, min, max, minPercent: pct(min), maxPercent: pct(max), ko: ko as DamageResult['ko'], notes: [...notes]
  }
}

/** Where the running game disagrees with our game file. Anything listed here is wrong in the data and should be fixed there. */
export function compareWithGame(g: CalcGame, gameMoves: Record<string, GameMove>): { move: string; field: string; game: unknown; file: unknown }[] {
  const out: { move: string; field: string; game: unknown; file: unknown }[] = []
  for (const [k, m] of Object.entries(gameMoves)) {
    const f = g.dex.moves[norm(k)]
    if (!f) { out.push({ move: k, field: 'missing', game: m.type, file: null }); continue }
    if (m.type !== NEUTRAL && m.type !== f.type) out.push({ move: k, field: 'type', game: m.type, file: f.type })
    if (m.power > 1 && m.power !== f.power) out.push({ move: k, field: 'power', game: m.power, file: f.power })
    if (m.category && m.category !== f.category) out.push({ move: k, field: 'category', game: m.category, file: f.category })
  }
  return out
}
