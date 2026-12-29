import type { Stats } from '../lib/schema.ts'
import type { ActiveMon, Battle, GameMove, GameSpecies, LinkedMon, LinkResult, SideState, StatusId, Weather } from './types.ts'
import type { HackSlots } from './hacks.ts'

export interface Tables {
  gen3: GenTables
  gen4: GenTables & { growth: number[] }
}
interface GenTables { species: (string | null)[]; moves: (string | null)[]; abilities: (string | null)[]; items: (string | null)[]; locations: (string | null)[]; chars: Record<string, string> }

const NATURES = ['Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty', 'Bold', 'Docile', 'Relaxed', 'Impish', 'Lax', 'Timid', 'Hasty', 'Serious', 'Jolly', 'Naive', 'Modest', 'Mild', 'Quiet', 'Bashful', 'Rash', 'Calm', 'Gentle', 'Sassy', 'Careful', 'Quirky']
/** Type numbers are the same in the Game Boy Advance and DS games. 9 is the ??? type. */
const TYPES = ['Normal', 'Fighting', 'Flying', 'Poison', 'Ground', 'Rock', 'Bug', 'Ghost', 'Steel', '???', 'Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark']
/** Which of the four data blocks sits where, by personality value. */
const ORDER = ['ABCD', 'ABDC', 'ACBD', 'ACDB', 'ADBC', 'ADCB', 'BACD', 'BADC', 'BCAD', 'BCDA', 'BDAC', 'BDCA', 'CABD', 'CADB', 'CBAD', 'CBDA', 'CDAB', 'CDBA', 'DABC', 'DACB', 'DBAC', 'DBCA', 'DCAB', 'DCBA']
const FORMS: Record<string, string[]> = {
  deoxys: ['deoxys', 'deoxys-attack', 'deoxys-defense', 'deoxys-speed'],
  wormadam: ['wormadam', 'wormadam-sandy', 'wormadam-trash'],
  giratina: ['giratina', 'giratina-origin'],
  shaymin: ['shaymin', 'shaymin-sky'],
  rotom: ['rotom', 'rotom-heat', 'rotom-wash', 'rotom-frost', 'rotom-fan', 'rotom-mow']
}

export function fromHex(s: string): DataView {
  const out = new Uint8Array(s.length >> 1)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(s.substr(i * 2, 2), 16)
  return new DataView(out.buffer)
}
const cut = (d: DataView, at: number, len: number) => new DataView(d.buffer, d.byteOffset + at, len)
const u8 = (d: DataView, at: number) => d.getUint8(at)
const u16 = (d: DataView, at: number) => d.getUint16(at, true)
const u32 = (d: DataView, at: number) => d.getUint32(at, true)

function ivs(word: number): Stats {
  const at = (n: number) => (word >>> (n * 5)) & 31
  return { hp: at(0), atk: at(1), def: at(2), spe: at(3), spa: at(4), spd: at(5) }
}
function statusOf(word: number): StatusId {
  if (word & 7) return 'slp'
  if (word & 0x80) return 'tox'
  if (word & 8) return 'psn'
  if (word & 0x10) return 'brn'
  if (word & 0x20) return 'frz'
  if (word & 0x40) return 'par'
  return ''
}
/** Total experience needed for a level. Rates in the games' own order. */
function expFor(rate: number, n: number): number {
  const c = n ** 3, f = Math.floor
  if (n <= 1) return 0
  switch (rate) {
    case 1: return n <= 50 ? f(c * (100 - n) / 50) : n <= 68 ? f(c * (150 - n) / 100) : n <= 98 ? f(c * f((1911 - 10 * n) / 3) / 500) : f(c * (160 - n) / 100)
    case 2: return n <= 15 ? f(c * (f((n + 1) / 3) + 24) / 50) : n <= 36 ? f(c * (n + 14) / 50) : f(c * (f(n / 2) + 32) / 50)
    case 3: return f(6 * c / 5) - 15 * n * n + 100 * n - 140
    case 4: return f(4 * c / 5)
    case 5: return f(5 * c / 4)
    default: return c
  }
}
export function levelFromExp(rate: number, exp: number): number {
  let n = 1
  while (n < 100 && expFor(rate, n + 1) <= exp) n++
  return n
}

interface Ctx { t: GenTables; growth: (species: number) => number | null; abilities: (species: number) => string[] | null; slots: HackSlots }
const moveId = (c: Ctx, n: number) => c.slots.moves?.[n] ?? c.t.moves[n] ?? null
const itemId = (c: Ctx, n: number) => (n ? c.slots.items?.[n] ?? c.t.items[n] ?? null : null)
const boosts = (d: DataView, at: number) => {
  const b = (n: number) => Math.max(-6, Math.min(6, d.getInt8(at + n) - 6))
  return { atk: b(1), def: b(2), spe: b(3), spa: b(4), spd: b(5), accuracy: b(6), evasion: b(7) }
}

// DS, Platinum --------------------------------------------------------------
function crypt(src: DataView, at: number, len: number, seed: number): DataView {
  const out = new DataView(new ArrayBuffer(len))
  let r = seed >>> 0
  for (let i = 0; i < len; i += 2) {
    r = (Math.imul(r, 0x41c64e6d) + 0x6073) >>> 0
    out.setUint16(i, u16(src, at + i) ^ (r >>> 16), true)
  }
  return out
}
function sum16(d: DataView): number {
  let s = 0
  for (let i = 0; i < d.byteLength; i += 2) s = (s + u16(d, i)) & 0xffff
  return s
}
function text4(c: Ctx, d: DataView, at: number, max: number): string {
  let s = ''
  for (let i = 0; i < max; i++) { const v = u16(d, at + i * 2); if (v === 0xffff) break; s += c.t.chars[v] ?? '?' }
  return s
}
/** Returns null for an empty slot and undefined when the bytes are not a valid Pokemon. */
function mon4(c: Ctx, raw: DataView, party: boolean, slot: number): LinkedMon | null | undefined {
  const pid = u32(raw, 0), sum = u16(raw, 6), open = u16(raw, 4)
  // The game briefly leaves a Pokemon unscrambled while it works on it. Bit 0 covers party data, bit 1 box data.
  let d = open & 3 ? cut(raw, 8, 128) : crypt(raw, 8, 128, sum)
  if (sum16(d) !== sum) {
    d = open & 3 ? crypt(raw, 8, 128, sum) : cut(raw, 8, 128)
    if (sum16(d) !== sum) return undefined
  }
  const order = ORDER[((pid >>> 13) & 31) % 24]
  const block = (k: string) => cut(d, order.indexOf(k) * 32, 32)
  const A = block('A'), B = block('B'), C = block('C'), D = block('D')
  const num = u16(A, 0)
  if (num === 0) return null
  let species = c.t.species[num]
  if (!species) return undefined
  const form = u8(B, 0x18) >> 3
  species = FORMS[species]?.[form] ?? species
  const iv = u32(B, 0x10), rate = c.growth(num)
  const loc = u16(B, 0x1e) || u16(D, 0x18)
  const mon: LinkedMon = {
    personality: pid, species, nickname: text4(c, C, 0, 11), nature: NATURES[pid % 25],
    abilities: [c.t.abilities[u8(A, 0x0d)]].filter((x): x is string => !!x),
    level: rate === null ? null : levelFromExp(rate, u32(A, 8)), ivs: ivs(iv),
    evs: { hp: u8(A, 16), atk: u8(A, 17), def: u8(A, 18), spe: u8(A, 19), spa: u8(A, 20), spd: u8(A, 21) },
    moves: [0, 2, 4, 6].map((o) => moveId(c, u16(B, o))).filter((x): x is string => !!x),
    item: itemId(c, u16(A, 2)), isEgg: !!((iv >>> 30) & 1),
    metLocation: c.t.locations[loc] ?? null, metLocationId: loc, metLevel: u8(D, 0x1c) & 127, party, slot
  }
  if (party) {
    const p = open & 1 ? cut(raw, 136, 100) : crypt(raw, 136, 100, pid)
    mon.status = statusOf(u32(p, 0)); mon.level = u8(p, 4); mon.hp = u16(p, 6)
    mon.stats = { hp: u16(p, 8), atk: u16(p, 10), def: u16(p, 12), spe: u16(p, 14), spa: u16(p, 16), spd: u16(p, 18) }
  }
  return mon
}
function active4(c: Ctx, d: DataView, known: LinkedMon[]): ActiveMon | null {
  const num = u16(d, 0), level = u8(d, 0x34), maxHp = u32(d, 0x50), hp = d.getInt32(0x4c, true), pid = u32(d, 0x68)
  const base = known.find((m) => m.personality === pid)
  let species = c.t.species[num]
  if (!base || !species || level < 1 || level > 100 || maxHp < 1 || maxHp > 999 || hp < 0 || hp > maxHp) return null
  species = FORMS[species]?.[u8(d, 0x26) & 31] ?? species
  const t = [TYPES[u8(d, 0x24)], TYPES[u8(d, 0x25)]].filter(Boolean)
  return {
    ...base, species, level, hp, abilities: [c.t.abilities[u8(d, 0x27)]].filter((x): x is string => !!x),
    ivs: ivs(u32(d, 0x14)), item: itemId(c, u16(d, 0x78)), status: statusOf(u32(d, 0x6c)), types: [...new Set(t)],
    moves: [0, 1, 2, 3].map((i) => moveId(c, u16(d, 0x0c + i * 2))).filter((x): x is string => !!x),
    stats: { hp: maxHp, atk: u16(d, 2), def: u16(d, 4), spe: u16(d, 6), spa: u16(d, 8), spd: u16(d, 10) }, boosts: boosts(d, 0x18)
  }
}
function moves4(c: Ctx, d: DataView): Record<string, GameMove> | null {
  const out: Record<string, GameMove> = {}
  for (let n = 1; n < d.byteLength / 16; n++) {
    const at = n * 16, id = moveId(c, n), cls = u8(d, at + 2), type = TYPES[u8(d, at + 4)]
    if (cls > 2 || !type || u8(d, at + 6) > 64) return null // not the move table: say nothing rather than something wrong
    if (id) out[id] = { type, power: u8(d, at + 3), accuracy: u8(d, at + 5) || null, pp: u8(d, at + 6), priority: d.getInt8(at + 10), category: (['Physical', 'Special', 'Status'] as const)[cls] }
  }
  return out
}

// Game Boy Advance, Emerald -------------------------------------------------
function text3(c: Ctx, d: DataView, at: number, max: number): string {
  let s = ''
  for (let i = 0; i < max; i++) { const v = u8(d, at + i); if (v === 0xff) break; s += c.t.chars[v] ?? '?' }
  return s
}
function mon3(c: Ctx, raw: DataView, party: boolean, slot: number): LinkedMon | null | undefined {
  const pid = u32(raw, 0), ot = u32(raw, 4), key = (pid ^ ot) >>> 0
  if (pid === 0 && ot === 0) return null
  const d = new DataView(new ArrayBuffer(48))
  for (let i = 0; i < 48; i += 4) d.setUint32(i, (u32(raw, 32 + i) ^ key) >>> 0, true)
  if (sum16(d) !== u16(raw, 28)) return undefined
  const order = ORDER[pid % 24]
  const block = (k: string) => cut(d, order.indexOf(k) * 12, 12)
  const A = block('A'), B = block('B'), C = block('C'), D = block('D')
  const num = u16(A, 0)
  if (num === 0) return null
  const species = c.t.species[num]
  if (!species) return undefined
  const iv = u32(D, 4), rate = c.growth(num), own = c.abilities(num), loc = u8(D, 1)
  const ability = own && (own[iv >>> 31] ?? own[0])
  const mon: LinkedMon = {
    personality: pid, species, nickname: text3(c, raw, 8, 10), nature: NATURES[pid % 25], abilities: ability ? [ability] : [],
    level: rate === null ? null : levelFromExp(rate, u32(A, 4)), ivs: ivs(iv),
    evs: { hp: u8(C, 0), atk: u8(C, 1), def: u8(C, 2), spe: u8(C, 3), spa: u8(C, 4), spd: u8(C, 5) },
    moves: [0, 2, 4, 6].map((o) => moveId(c, u16(B, o))).filter((x): x is string => !!x),
    item: itemId(c, u16(A, 2)), isEgg: !!((iv >>> 30) & 1),
    metLocation: c.t.locations[loc] ?? null, metLocationId: loc, metLevel: u16(D, 2) & 127, party, slot
  }
  if (party) {
    mon.status = statusOf(u32(raw, 80)); mon.level = u8(raw, 84); mon.hp = u16(raw, 86)
    mon.stats = { hp: u16(raw, 88), atk: u16(raw, 90), def: u16(raw, 92), spe: u16(raw, 94), spa: u16(raw, 96), spd: u16(raw, 98) }
  }
  return mon
}
function active3(c: Ctx, d: DataView, known: LinkedMon[]): ActiveMon | null {
  const species = c.t.species[u16(d, 0)], pid = u32(d, 0x48), level = u8(d, 0x2a), hp = u16(d, 0x28), maxHp = u16(d, 0x2c)
  const base = known.find((m) => m.personality === pid)
  if (!base || !species || level < 1 || level > 100 || maxHp < 1 || maxHp > 999 || hp > maxHp) return null
  return {
    ...base, species, level, hp, abilities: [c.t.abilities[u8(d, 0x20)]].filter((x): x is string => !!x),
    ivs: ivs(u32(d, 0x14)), item: itemId(c, u16(d, 0x2e)), status: statusOf(u32(d, 0x4c)),
    types: [...new Set([TYPES[u8(d, 0x21)], TYPES[u8(d, 0x22)]].filter(Boolean))],
    moves: [0, 1, 2, 3].map((i) => moveId(c, u16(d, 0x0c + i * 2))).filter((x): x is string => !!x),
    stats: { hp: maxHp, atk: u16(d, 2), def: u16(d, 4), spe: u16(d, 6), spa: u16(d, 8), spd: u16(d, 10) }, boosts: boosts(d, 0x18)
  }
}
function moves3(c: Ctx, d: DataView): Record<string, GameMove> {
  const out: Record<string, GameMove> = {}
  for (let n = 1; n < d.byteLength / 12; n++) {
    const at = n * 12, id = moveId(c, n), type = TYPES[u8(d, at + 2)]
    if (id && type) out[id] = { type, power: u8(d, at + 1), accuracy: u8(d, at + 3) || null, pp: u8(d, at + 4), priority: d.getInt8(at + 7), category: null }
  }
  return out
}

// Both ----------------------------------------------------------------------
function list(c: Ctx, hex: string, size: number, party: boolean, read: typeof mon4) {
  const d = fromHex(hex), mons: LinkedMon[] = []
  let bad = 0
  for (let i = 0; (i + 1) * size <= d.byteLength; i++) {
    const m = read(c, cut(d, i * size, size), party, i)
    if (m) mons.push(m)
    else if (m === undefined) bad++
  }
  return { mons, bad }
}
const side4 = (w: number): SideState => ({ reflect: !!(w & 1), lightScreen: !!(w & 2), spikes: !!(w & 4), stealthRock: !!(w & 0x80), tailwind: !!(w & 0x300) })
const side3 = (w: number): SideState => ({ reflect: !!(w & 1), lightScreen: !!(w & 2), spikes: !!(w & 0x10), stealthRock: false, tailwind: false })
const weather4 = (w: number): Weather => (w & 3 ? 'Rain' : w & 0xc ? 'Sand' : w & 0x30 ? 'Sun' : w & 0xc0 ? 'Hail' : '')
const weather3 = (w: number): Weather => (w & 7 ? 'Rain' : w & 0x18 ? 'Sand' : w & 0x60 ? 'Sun' : w & 0x80 ? 'Hail' : '')

/** Turns the script's file into Pokemon. Throws only when the text is not complete JSON (the file was mid-write: try again). */
export function decode(text: string, tables: Tables, slots: HackSlots = {}): LinkResult {
  const f = JSON.parse(text), code = String(f.code ?? '')
  if (f.v !== 1) return { ok: false, problem: 'unreadable', code }
  if (!code) return { ok: false, problem: 'no-game', code }
  if (f.family !== 'platinum' && f.family !== 'emerald') return { ok: false, problem: 'unsupported-game', code }
  const ds = f.family === 'platinum'
  const t = ds ? tables.gen4 : tables.gen3
  const info = f.rom?.species ? fromHex(f.rom.species) : null
  const c: Ctx = {
    t, slots,
    growth: (n) => (ds ? tables.gen4.growth[n] ?? null : info && (n + 1) * 28 <= info.byteLength ? u8(info, n * 28 + 19) : null),
    abilities: (n) => (info && (n + 1) * 28 <= info.byteLength ? [22, 23].map((o) => t.abilities[u8(info, n * 28 + o)]).filter((x): x is string => !!x) : null)
  }
  const read = ds ? mon4 : mon3, size = ds ? 236 : 100
  if (!f.party) return { ok: false, problem: 'no-game', code } // still on the title screen
  const party = list(c, f.party.d, size, true, read)
  // Every party slot must pass the game's own checksum; if none does, this hack keeps its party somewhere else.
  if (party.bad && !party.mons.length) return { ok: false, problem: 'unreadable', code }
  const boxes = f.boxes ? list(c, f.boxes, ds ? 136 : 80, false, read) : null

  let battle: Battle | null = null
  let gameMoves = !ds && f.rom?.moves ? moves3(c, fromHex(f.rom.moves)) : null
  if (f.battle) {
    const b = f.battle, foes = list(c, b.enemy.d, size, true, read).mons, d = fromHex(b.mons), step = ds ? 0xc0 : 0x58
    const act = [0, 1, 2, 3].map((i) => (b.battlers && i >= b.battlers ? null : (ds ? active4 : active3)(c, cut(d, i * step, step), i % 2 ? foes : party.mons)))
    const player = [act[0], act[2]].filter((x): x is ActiveMon => !!x), foe = [act[1], act[3]].filter((x): x is ActiveMon => !!x)
    if (player.length || foe.length) {
      const side = ds ? side4 : side3
      battle = { weather: (ds ? weather4 : weather3)(b.field), gravity: ds && !!(b.field & 0x7000), player, foe, foeParty: foes, sides: { player: side(b.sides[0]), foe: side(b.sides[1]) } }
      if (ds && b.moves) gameMoves = moves4(c, fromHex(b.moves))
    }
  }
  let gameSpecies: Record<string, GameSpecies> | null = null
  if (info) {
    gameSpecies = {}
    for (let n = 1; (n + 1) * 28 <= info.byteLength; n++) {
      const id = t.species[n], at = n * 28, v = (o: number) => u8(info, at + o)
      if (id) gameSpecies[id] = { types: [...new Set([TYPES[v(6)], TYPES[v(7)]].filter(Boolean))], baseStats: { hp: v(0), atk: v(1), def: v(2), spe: v(3), spa: v(4), spd: v(5) }, abilities: c.abilities(n) ?? [] }
    }
  }
  return { ok: true, data: { seq: f.seq, code, party: party.mons, boxes: boxes && boxes.mons, battle, gameMoves, gameSpecies } }
}
