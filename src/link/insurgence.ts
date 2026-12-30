// Pokemon Insurgence, which is no emulator game: it runs by itself on a computer. Two ways in:
// - Insurgence 2 loads static/rgss/nuzlocke-link.rb when it starts, and that script writes the link file while you play
// - a save file (Game.rxdata, any version), which is as new as the last time the player saved
import type { Stats } from '../lib/schema.ts'
import type { ActiveMon, LinkedMon, LinkResult, SideState, StatusId, Weather } from './types.ts'
import { readStreams, type RubyObject } from './rxdata.ts'

export interface InsurgenceTables { species: (string | null)[]; forms: Record<string, string>; moves: (string | null)[]; abilities: (string | null)[]; items: (string | null)[]; growth: (string | null)[]; slots: (number[] | null)[] }
export const isInsurgence = (game: string) => /^insurgence\b/.test(game)
export const SAVE = 'INSURGENCE-SAVE'

const NATURES = ['Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty', 'Bold', 'Docile', 'Relaxed', 'Impish', 'Lax', 'Timid', 'Hasty', 'Serious', 'Jolly', 'Naive', 'Modest', 'Mild', 'Quiet', 'Bashful', 'Rash', 'Calm', 'Gentle', 'Sassy', 'Careful', 'Quirky']
const STATUS: StatusId[] = ['', 'slp', 'psn', 'brn', 'par', 'frz']
const WEATHER: Weather[] = ['', 'Sun', 'Rain', 'Sand', 'Hail', 'Sun', 'Rain']
/** The game's order: HP, Attack, Defense, Speed, Special Attack, Special Defense */
const stats = (l: number[]): Stats => ({ hp: l[0], atk: l[1], def: l[2], spe: l[3], spa: l[4], spd: l[5] })
const slug = (s: string) => s.normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').toLowerCase()
/** Number and name from the game. The name helps when a later version adds something our table lacks. */
type Named = [number, string | null] | null
const pick = (list: (string | null)[], v: Named, tidy = slug) => (v ? list[v[0]] ?? (v[1] ? tidy(v[1]) : null) : null)

function mon(t: InsurgenceTables, m: any, party: boolean): LinkedMon | null {
  const base = t.species[m.species]
  if (!base) return null
  const form = t.forms[`${m.species}_${m.form}`]
  const ability = pick(t.abilities, m.ability, (s) => s), place: string | null = m.text || m.place || null
  return {
    personality: m.pid, species: form && !/-(mega|armor|primal|shadow)/.test(form) ? form : base, nickname: m.name, nature: NATURES[m.nature] ?? 'Hardy',
    abilities: ability ? [ability] : [], level: m.level, ivs: stats(m.iv), evs: stats(m.ev),
    moves: (m.moves as Named[]).map((x) => pick(t.moves, x)).filter((x): x is string => !!x), item: pick(t.items, m.item), friendship: m.happiness, isEgg: m.egg,
    // "Victory Road - Volcanic" is a part of Victory Road
    metLocation: place && place.replace(/ - .*/, ''), metLocationId: m.map ?? 0, metLevel: m.met ?? 0, party, slot: m.slot,
    ...(party && m.stats ? { hp: m.hp, status: STATUS[m.status] ?? '', stats: stats(m.stats) } : {})
  }
}
const mons = (t: InsurgenceTables, l: any[], party: boolean) => l.map((m) => mon(t, m, party)).filter((m): m is LinkedMon => !!m)
function active(t: InsurgenceTables, m: any): ActiveMon | null {
  const base = mon(t, m, true)
  if (!base) return null
  const [atk, def, spe, spa, spd, accuracy, evasion] = m.stages
  return {
    ...base, species: t.forms[`${m.species}_${m.form}`] ?? base.species, hp: m.hp, stats: stats(m.stats), status: m.status === 2 && m.sleep ? 'tox' : STATUS[m.status] ?? '',
    types: m.types.map((x: string) => (x === 'Crystal' ? '???' : x)), boosts: { atk, def, spa, spd, spe, accuracy, evasion }
  }
}
const side = (s: boolean[]): SideState => ({ reflect: s[0], lightScreen: s[1], spikes: s[2], stealthRock: s[3], tailwind: s[4] })

/** What the script inside the game wrote */
export function decodeInsurgence(f: any, t: InsurgenceTables): LinkResult {
  if (!f.party) return { ok: false, problem: 'no-game', code: f.code }
  const b = f.battle, on = (s: number) => b.on.filter((x: any) => x[0] === s).map((x: any) => active(t, x[1])).filter((x: ActiveMon | null) => !!x)
  return { ok: true, data: {
    seq: f.seq, code: f.code, party: mons(t, f.party, true), boxes: f.boxes ? mons(t, f.boxes, false) : null, gameMoves: null, gameSpecies: null,
    battle: b ? { weather: WEATHER[b.weather] ?? '', gravity: b.gravity, player: on(0), foe: on(1), foeParty: mons(t, b.foes, true), sides: { player: side(b.sides[0]), foe: side(b.sides[1]) } } : null
  } }
}

/** Total experience for a level. Insurgence goes on to level 120. */
function expFor(rate: string | null, n: number): number {
  const c = n ** 3, f = Math.floor
  switch (rate) {
    case 'fast': return f(4 * c / 5)
    case 'medium-slow': return Math.max(0, f(6 * c / 5 - 15 * n * n + 100 * n - 140))
    case 'slow': return f(5 * c / 4)
    case 'erratic': return n <= 50 ? f(c * (100 - n) / 50) : n <= 68 ? f(c * (150 - n) / 100) : n <= 98 ? f(c * f((1911 - 10 * n) / 3) / 500) : f(c * (160 - n) / 100)
    case 'fluctuating': return n <= 15 ? f(c * (f((n + 1) / 3) + 24) / 50) : n <= 35 ? f(c * (n + 14) / 50) : f(c * (f(n / 2) + 32) / 50)
    default: return c
  }
}
/** The same Pokemon as the script reports, from a save file. Abilities and levels are worked out the way the game does. */
function saved(t: InsurgenceTables, o: RubyObject, slot: number) {
  const v = (k: string) => o.vars['@' + k], id: number = v('species'), rate = t.growth[id]
  let level = 1
  while (level < 120 && expFor(rate, level + 1) <= v('exp')) level++
  const slots = t.slots[id] ?? [], at = v('abilityflag') ?? v('personalID') % 2, ability = slots[at] || slots[v('personalID') % 2] || slots[0]
  return {
    slot, pid: v('personalID'), species: id, form: v('form') ?? 0, name: v('name'), level, nature: v('natureflag') ?? v('personalID') % 25,
    ability: ability ? [ability, null] : null, item: v('item') ? [v('item'), null] : null, moves: v('moves').map((m: RubyObject) => m?.vars['@id']).filter(Boolean).map((n: number) => [n, null]),
    iv: v('iv'), ev: v('ev'), happiness: v('happiness'), egg: v('eggsteps') > 0, map: v('obtainMap'), place: null, text: v('obtainText') || null, met: v('obtainLevel'),
    hp: v('hp'), status: v('status'), stats: ['totalhp', 'attack', 'defense', 'speed', 'spatk', 'spdef'].map(v)
  }
}
/** `seq` has to differ between two saves, so the time of the file does well. Throws when the file is not whole. */
export function decodeSave(bytes: Uint8Array, seq: number, t: InsurgenceTables): LinkResult {
  const all = readStreams(bytes), of = (c: string) => all.find((o) => o?.cls === c)?.vars
  const party = of('PokeBattle_Trainer')?.['@party'], boxes = of('PokemonStorage')?.['@boxes']
  if (!Array.isArray(party) || !Array.isArray(boxes)) return { ok: false, problem: 'unreadable', code: SAVE }
  const list = (l: any[], from = 0) => l.flatMap((p, i) => (p?.vars?.['@species'] ? [saved(t, p, from + i)] : []))
  return decodeInsurgence({ seq, code: SAVE, party: list(party), boxes: boxes.flatMap((b: any, i: number) => list(b?.vars['@pokemon'] ?? [], i * 30)) }, t)
}
