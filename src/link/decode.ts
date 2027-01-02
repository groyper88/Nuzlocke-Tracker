import type { Stats } from '../lib/schema.ts'
import type { ActiveMon, Battle, GameMove, LinkData, LinkedMon, LinkResult, SideState, StatusId, Weather } from './types.ts'
import type { HackSlots } from './hacks.ts'
import { learn, type DexTables, type GbaGame } from './gba.ts'

export interface Tables {
  gen3: GenTables
  gen4: GenTables & { growth: number[] }
  gen5: GenTables & { growth: number[] }
  gen6: GenTables & { growth: number[] }
  gen7: GenTables & { growth: number[] }
  dex: DexTables
}
interface GenTables { species: (string | null)[]; moves: (string | null)[]; abilities: (string | null)[]; items: (string | null)[]; locations: (string | null)[]; chars: Record<string, string> }

const NATURES = ['Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty', 'Bold', 'Docile', 'Relaxed', 'Impish', 'Lax', 'Timid', 'Hasty', 'Serious', 'Jolly', 'Naive', 'Modest', 'Mild', 'Quiet', 'Bashful', 'Rash', 'Calm', 'Gentle', 'Sassy', 'Careful', 'Quirky']
/** Type numbers are the same in the Game Boy Advance and DS games. 9 is the ??? type. */
const TYPES = ['Normal', 'Fighting', 'Flying', 'Poison', 'Ground', 'Rock', 'Bug', 'Ghost', 'Steel', '???', 'Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark']
/** Black and White dropped the ??? type, so everything after Steel moves down by one. */
const TYPES5 = TYPES.filter((t) => t !== '???')
/** Which of the four data blocks sits where, by personality value. */
const ORDER = ['ABCD', 'ABDC', 'ACBD', 'ACDB', 'ADBC', 'ADCB', 'BACD', 'BADC', 'BCAD', 'BCDA', 'BDAC', 'BDCA', 'CABD', 'CADB', 'CBAD', 'CBDA', 'CDAB', 'CDBA', 'DABC', 'DACB', 'DBAC', 'DBCA', 'DCAB', 'DCBA']
const FORMS: Record<string, string[]> = {
  deoxys: ['deoxys', 'deoxys-attack', 'deoxys-defense', 'deoxys-speed'],
  wormadam: ['wormadam', 'wormadam-sandy', 'wormadam-trash'],
  giratina: ['giratina', 'giratina-origin'],
  shaymin: ['shaymin', 'shaymin-sky'],
  rotom: ['rotom', 'rotom-heat', 'rotom-wash', 'rotom-frost', 'rotom-fan', 'rotom-mow'],
  basculin: ['basculin', 'basculin-blue-striped'],
  tornadus: ['tornadus', 'tornadus-therian'],
  thundurus: ['thundurus', 'thundurus-therian'],
  landorus: ['landorus', 'landorus-therian'],
  kyurem: ['kyurem', 'kyurem-white', 'kyurem-black'],
  darmanitan: ['darmanitan', 'darmanitan-zen'],
  meloetta: ['meloetta', 'meloetta-pirouette']
}

const bytesOf = (s: string) => new Uint8Array(fromHex(s).buffer)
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

interface Ctx { gen: number; t: GenTables; growth: (species: number) => number | null; slots: HackSlots }
const moveId = (c: Ctx, n: number) => c.slots.moves?.[n] ?? c.t.moves[n] ?? null
const itemId = (c: Ctx, n: number) => (n ? c.slots.items?.[n] ?? c.t.items[n] ?? null : null)
const boosts = (d: DataView, at: number) => {
  const b = (n: number) => Math.max(-6, Math.min(6, d.getInt8(at + n) - 6))
  return { atk: b(1), def: b(2), spe: b(3), spa: b(4), spd: b(5), accuracy: b(6), evasion: b(7) }
}

// DS --------------------------------------------------------------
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
  for (let i = 0; i < max; i++) { const v = u16(d, at + i * 2); if (v === 0xffff) break; s += c.gen >= 5 ? String.fromCharCode(v) : c.t.chars[v] ?? '?' }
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
  const loc = (c.gen === 4 && u16(B, 0x1e)) || u16(D, 0x18)
  const mon: LinkedMon = {
    personality: pid, species, nickname: text4(c, C, 0, 11), nature: NATURES[(c.gen >= 5 ? u8(B, 0x19) : pid) % 25],
    abilities: [c.t.abilities[u8(A, 0x0d)]].filter((x): x is string => !!x),
    level: rate === null ? null : levelFromExp(rate, u32(A, 8)), ivs: ivs(iv),
    evs: { hp: u8(A, 16), atk: u8(A, 17), def: u8(A, 18), spe: u8(A, 19), spa: u8(A, 20), spd: u8(A, 21) },
    moves: [0, 2, 4, 6].map((o) => moveId(c, u16(B, o))).filter((x): x is string => !!x),
    item: itemId(c, u16(A, 2)), friendship: u8(A, 0x0c), isEgg: !!((iv >>> 30) & 1),
    metLocation: c.t.locations[loc] ?? null, metLocationId: loc, metLevel: u8(D, 0x1c) & 127, party, slot
  }
  if (party) {
    const len = c.gen >= 5 ? 84 : 100, p = open & 1 ? cut(raw, 136, len) : crypt(raw, 136, len, pid)
    mon.status = c.gen >= 5 ? SICK5[u32(p, 0) & 255] ?? '' : statusOf(u32(p, 0)); mon.level = u8(p, 4); mon.hp = u16(p, 6)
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
const SICK5: StatusId[] = ['', 'par', 'slp', 'frz', 'brn', 'psn']
/** Black and White keep each fighter in its own structure, which names the Pokemon it came from. */
function active5(c: Ctx, d: DataView, pid: number, known: LinkedMon[]): ActiveMon | null {
  const num = u16(d, 0x0c), maxHp = u16(d, 0x0e), hp = u16(d, 0x10), level = u8(d, 0x18), base = known.find((m) => m.personality === pid)
  let species = c.t.species[num]
  if (!base || !species || level < 1 || level > 100 || maxHp < 1 || maxHp > 999 || hp > maxHp) return null
  if (base.species.startsWith(species)) species = base.species // same species: keep the form
  const b = (n: number) => Math.max(-6, Math.min(6, u8(d, 0xfc + n) - 6)), sick = SICK5.findIndex((_, i) => i > 0 && u32(d, 0x1c + i * 4))
  return {
    ...base, species, level, hp, abilities: [c.t.abilities[u16(d, 0x16)]].filter((x): x is string => !!x), item: itemId(c, u16(d, 0x12)),
    status: SICK5[sick] ?? '',
    types: [...new Set([TYPES5[u8(d, 0xf8)], TYPES5[u8(d, 0xf9)]].filter(Boolean))],
    moves: [0, 1, 2, 3].map((i) => moveId(c, u16(d, 0x104 + i * 14))).filter((x): x is string => !!x),
    stats: { hp: maxHp, atk: u16(d, 0xee), def: u16(d, 0xf0), spa: u16(d, 0xf2), spd: u16(d, 0xf4), spe: u16(d, 0xf6) },
    boosts: { atk: b(0), def: b(1), spa: b(2), spd: b(3), spe: b(4), accuracy: b(5), evasion: b(6) }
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

// Game Boy Advance ----------------------------------------------------------
function text3(c: Ctx, d: DataView, at: number, max: number): string {
  let s = ''
  for (let i = 0; i < max; i++) { const v = u8(d, at + i); if (v === 0xff) break; s += c.t.chars[v] ?? '?' }
  return s
}
/** The four 12-byte blocks of one Pokemon, in order A to D, plus the bytes in front of them. */
interface Raw3 { raw: DataView; pid: number; blocks: DataView }
/** null for an empty slot, undefined when the bytes are not a valid Pokemon. */
function open3(raw: DataView, size: number, plain: boolean): Raw3 | null | undefined {
  const pid = u32(raw, 0), ot = u32(raw, 4), key = (pid ^ ot) >>> 0
  if (pid === 0 && ot === 0) return null
  // Complete Fire Red Upgrade hacks do not scramble. Their boxes leave out the checksum.
  if (size === 58) return { raw, pid, blocks: small(raw) }
  const d = new DataView(new ArrayBuffer(48))
  for (let i = 0; i < 48; i += 4) d.setUint32(i, (u32(raw, 32 + i) ^ key) >>> 0, true)
  if (sum16(d) !== u16(raw, 28)) return plain || u16(raw, 28) === 0 ? { raw, pid, blocks: cut(raw, 32, 48) } : undefined // Gaia leaves the checksum at zero and does not scramble either
  const order = ORDER[pid % 24], blocks = new DataView(new ArrayBuffer(48))
  ;[...'ABCD'].forEach((k, i) => { for (let j = 0; j < 12; j++) blocks.setUint8(i * 12 + j, u8(d, order.indexOf(k) * 12 + j)) })
  return { raw, pid, blocks }
}
/** Boxed Pokemon in Complete Fire Red Upgrade hacks: 58 bytes. The four moves take 10 bits each, and PP, contest stats and ribbons are left out. */
export function small(raw: DataView): DataView {
  const out = new DataView(new ArrayBuffer(48)), copy = (from: number, to: number, n: number) => { for (let i = 0; i < n; i++) out.setUint8(to + i, u8(raw, from + i)) }
  copy(28, 0, 11); copy(44, 24, 6); copy(50, 36, 8)
  for (let i = 0; i < 4; i++) out.setUint16(12 + i * 2, (u16(raw, 39 + i) >>> (i * 2)) & 1023, true)
  return out
}
/** How a game packs the numbers inside those blocks. */
interface Pack { species: (b: DataView) => number; item: (b: DataView) => number; exp: (b: DataView) => number; move: (n: number) => number }
const PACKS: Record<string, Pack> = {
  classic: { species: (b) => u16(b, 0), item: (b) => u16(b, 2), exp: (b) => u32(b, 4), move: (n) => n },
  // Newer pokeemerald-expansion: the spare bits hold the Tera type, evolution counters and longer nicknames.
  packed: { species: (b) => u16(b, 0) & 2047, item: (b) => u16(b, 2) & 1023, exp: (b) => u32(b, 4) & 0x1fffff, move: (n) => n & 2047 },
  // Emerald Rogue
  rogue: { species: (b) => u32(b, 0) & 2047, item: (b) => (u32(b, 0) >>> 11) & 2047, exp: (b) => u32(b, 4) & 0x1fffff, move: (n) => n }
}
interface Style { pack: Pack; ability: (b: DataView, pid: number) => number; nature: 'personality' | 'stored'; late: boolean }
const BARE_STYLE: Style = { pack: PACKS.classic, ability: () => 0, nature: 'personality', late: false }
const statsOf = (base: number[], iv: Stats, ev: Stats, level: number, nature: number): number[] =>
  (['atk', 'def', 'spe', 'spa', 'spd'] as const).map((k, i) => {
    const n = Math.floor(((2 * base[i + 1] + iv[k] + (ev[k] >> 2)) * level) / 100) + 5
    const up = Math.floor(nature / 5), down = nature % 5
    return up === down ? n : i === up ? Math.floor((n * 110) / 100) : i === down ? Math.floor((n * 90) / 100) : n
  })
const ivWord = (b: DataView, late: boolean) => (late ? ((u32(b, 40) >>> 1) | ((u8(b, 44) & 1) << 31)) >>> 0 : u32(b, 40))
const evsOf = (b: DataView): Stats => ({ hp: u8(b, 24), atk: u8(b, 25), def: u8(b, 26), spe: u8(b, 27), spa: u8(b, 28), spd: u8(b, 29) })
/** Elite Redux since 2.5: 76 bytes in the party and 52 in a box, not scrambled, every number squeezed into as few bits as it needs. */
const BARE = 76, BARE_BOX = 52
const bits = (d: DataView, bit: number, n: number) => { let v = 0; for (let i = 0; i < n; i++) v += ((u8(d, (bit + i) >> 3) >> ((bit + i) & 7)) & 1) * 2 ** i; return v }
const ivsBare = (d: DataView): Stats => ({ hp: 31, atk: 31, def: 31, spe: bits(d, 405, 1) ? 0 : 31, spa: 31, spd: 31 })
function monBare(c: Ctx, g: GbaGame, raw: DataView, party: boolean, slot: number): LinkedMon | null | undefined {
  const num = u16(raw, 16)
  if (num === 0) return null
  const species = g.species[num], nature = NATURES[bits(raw, 170, 5)], own = g.slots(num), rate = g.growth(num), loc = u8(raw, 30)
  if (!species || !nature) return undefined
  const mon: LinkedMon = {
    personality: u32(raw, 0), species, nickname: text3(c, raw, 38, 10), nature,
    abilities: [...new Set([own[bits(raw, 190, 2)] ?? own[0], ...g.innates(num)].filter((x): x is string => !!x))],
    level: rate === null ? null : levelFromExp(rate, bits(raw, 75, 21)), ivs: ivsBare(raw), evs: evsOf(raw),
    moves: [64, 96, 107, 144].map((o) => g.moves[bits(raw, o, 11)]).filter((x): x is string => !!x),
    item: g.items[bits(raw, 160, 10)] ?? null, friendship: bits(raw, 118, 8), isEgg: !!bits(raw, 175, 1),
    metLocation: place(g, loc, c.t.locations[loc]) ?? c.t.locations[loc] ?? null, metLocationId: loc, metLevel: bits(raw, 179, 7), party, slot
  }
  if (party) {
    mon.status = statusOf(u32(raw, 56)); mon.level = u8(raw, 60); mon.hp = u16(raw, 62)
    mon.stats = { hp: u16(raw, 64), atk: u16(raw, 66), def: u16(raw, 68), spe: u16(raw, 70), spa: u16(raw, 72), spd: u16(raw, 74) }
  }
  return mon
}
function activeBare(g: GbaGame, d: DataView, known: LinkedMon[]): ActiveMon | null {
  const base = known.find((m) => m.personality === u32(d, 0)), species = g.species[u16(d, 16)]
  if (!base || !species) return null
  // Newer versions put more abilities in front of the hit points, so count back from the level: it follows eight stages, three types and the PP.
  let lv = 0x3c
  const stages = (at: number) => [0, 1, 2, 3, 4, 5, 6, 7].every((i) => u8(d, at - 15 + i) <= 12)
  while (lv < d.byteLength - 16 && !(u8(d, lv) === base.level && u16(d, lv - 19) === base.stats?.hp && stages(lv))) lv++
  if (lv >= d.byteLength - 16) return null
  const abilities = [36, 38, 40, 42].map((o) => g.abilities[u16(d, o)])
  return {
    ...base, species, hp: u16(d, lv - 21), item: g.items[u16(d, lv - 17)] ?? null, status: statusOf(u32(d, 4)),
    abilities: [...new Set(abilities.filter((x): x is string => !!x))],
    types: [...new Set([7, 6, 5].map((o) => g.type(u8(d, lv - o))).filter((x): x is string => !!x))],
    moves: [28, 30, 32, 34].map((o) => g.moves[u16(d, o)]).filter((x): x is string => !!x),
    stats: { hp: u16(d, lv - 19), atk: u16(d, 18), def: u16(d, 20), spe: u16(d, 22), spa: u16(d, 24), spd: u16(d, 26) }, boosts: boosts(d, lv - 15)
  }
}
const shown = (raw: DataView) => [90, 92, 94, 96, 98].map((o) => u16(raw, o))
/** Works out the packing from the party: only the right one gives known Pokemon, known moves and a level that matches. */
function style3(g: GbaGame, mons: Raw3[], lateHint = false): Style {
  let pack = PACKS.classic, top = -1
  for (const p of Object.values(PACKS)) {
    let n = 0
    for (const m of mons) {
      const s = p.species(m.blocks), rate = g.growth(s), item = p.item(m.blocks)
      if (g.species[s]) n += 4
      if (rate !== null && levelFromExp(rate, p.exp(m.blocks)) === u8(m.raw, 84)) n += 4
      if (!item || g.items[item]) n += 2
      if ([12, 14, 16, 18].every((o) => { const v = p.move(u16(m.blocks, o)); return !v || g.moves[v] })) n += 2
      if (g.stats(s) && Math.abs(statsOf(g.stats(s)!, ivs(u32(m.blocks, 40)), evsOf(m.blocks), u8(m.raw, 84), 0)[1] - u16(m.raw, 92)) < 9) n += 1
    }
    if (n > top) { top = n; pack = p }
  }
  // Where the ability slot is kept. Three slots need two bits, and hacks put them in two different places.
  let ability = (b: DataView) => u32(b, 40) >>> 31
  let nature: Style['nature'] = 'personality', late = false
  if (g.hiddenApart) ability = ((b: DataView, pid: number) => (u32(b, 40) >>> 31 ? 2 : pid & 1)) as typeof ability
  else if (g.wide && pack !== PACKS.rogue) {
    // In one family the ball type sits in front of the ability slot, and the nature is stored on its own.
    const balls = mons.filter((m) => u32(m.blocks, 44) & 31).length
    // Mints aside, a stored nature is the one the personality value gives.
    const stored = mons.filter((m) => ((u16(m.blocks, 38) >>> 10) & 31) === m.pid % 25).length
    if (pack === PACKS.classic && (balls * 2 > mons.length || stored * 2 >= mons.length)) { ability = (b) => (u32(b, 44) >>> 5) & 3; nature = 'stored' }
    else {
      ability = (b) => (u32(b, 44) >>> 29) & 3
      // Run & Bun starts the IVs one bit later, behind the trainer's gender. Its table sizes give it away; in an unknown hack the stats decide.
      if (pack === PACKS.classic) {
        const fit = (late: boolean) => mons.filter((m) => { const s = g.stats(pack.species(m.blocks)); return s && NATURES.some((_, n) => statsOf(s, ivs(ivWord(m.blocks, late)), evsOf(m.blocks), u8(m.raw, 84), n).join() === shown(m.raw).join()) }).length
        const early = fit(false), after = fit(true)
        late = after > early || (after === early && lateHint)
      }
    }
  }
  return { pack, ability, nature, late }
}
function mon3(c: Ctx, g: GbaGame, st: Style, m: Raw3, party: boolean, slot: number): LinkedMon | null | undefined {
  const { raw, pid, blocks: b } = m, num = st.pack.species(b)
  if (num === 0) return null
  const species = g.species[num]
  if (!species) return undefined
  const word = ivWord(b, st.late), rate = g.growth(num), loc = u8(b, 37), own = g.slots(num), pick = own[st.ability(b, pid)] ?? own[0]
  const iv = ivs(word), evs = evsOf(b)
  let nature = st.nature === 'stored' ? (u16(b, 38) >>> 10) & 31 : pid % 25
  if (st.pack === PACKS.packed || st.pack === PACKS.rogue) nature = nature ^ (u8(raw, 18) >>> 3)
  if (party && u8(raw, 84)) {
    // The numbers on the summary screen settle it when a hack stores a changed nature some other way.
    const base = g.stats(num), level = u8(raw, 84), real = shown(raw).join()
    if (base && nature < 25 && statsOf(base, iv, evs, level, nature).join() !== real) {
      const fits = NATURES.map((_, n) => n).filter((n) => statsOf(base, iv, evs, level, n).join() === real)
      if (fits.length === 1) nature = fits[0]
    }
  }
  const mon: LinkedMon = {
    personality: pid, species, nickname: text3(c, raw, 8, 10), nature: NATURES[nature] ?? NATURES[pid % 25],
    abilities: [...new Set([pick, ...g.innates(num)].filter((x): x is string => !!x))],
    level: rate === null ? null : levelFromExp(rate, st.pack.exp(b)), ivs: iv, evs,
    moves: [12, 14, 16, 18].map((o) => g.moves[st.pack.move(u16(b, o))]).filter((x): x is string => !!x),
    item: g.items[st.pack.item(b)] ?? null, friendship: u8(b, 9), isEgg: !!((word >>> 30) & 1),
    metLocation: place(g, loc, c.t.locations[loc]) ?? c.t.locations[loc] ?? null, metLocationId: loc, metLevel: u16(b, 38) & 127, party, slot
  }
  if (party) {
    mon.status = statusOf(u32(raw, 80)); mon.level = u8(raw, 84); mon.hp = u16(raw, 86)
    mon.stats = { hp: u16(raw, 88), atk: u16(raw, 90), def: u16(raw, 92), spe: u16(raw, 94), spa: u16(raw, 96), spd: u16(raw, 98) }
  }
  return mon
}
const same = (a: string, b: string) => a.toLowerCase().replace(/[^a-z0-9]/g, '') === b.toLowerCase().replace(/[^a-z0-9]/g, '')
/** The hack's own name of a place. Emerald's list starts at 0, FireRed's at 88. Names in capitals are mostly the original game's, which our own list spells better; Emerald hacks that rename places in capitals (SuperMarioMon) get them in normal letters. */
function place(g: GbaGame, n: number, official: string | null | undefined): string | null {
  const emerald = (g.places?.length ?? 0) > 150, s = g.places?.[emerald ? n : n - 88]?.trim()
  if (!s || s.includes('?')) return null
  if (s !== s.toUpperCase()) return s
  return !emerald || (official && same(s, official)) ? null : s.toLowerCase().replace(/(^|[ .-])([a-z])/g, (_, a, b) => a + b.toUpperCase())
}
function list3(c: Ctx, g: GbaGame, st: Style | null, hex: string, size: number, party: boolean, lateHint = false) {
  const d = fromHex(hex), raws: (Raw3 | null | undefined)[] = []
  if (size === BARE || size === BARE_BOX) {
    const read = []
    for (let at = 0; at + size <= d.byteLength; at += size) read.push(monBare(c, g, cut(d, at, size), party, at / size))
    return { mons: read.filter((m): m is LinkedMon => !!m), bad: read.filter((m) => m === undefined).length, style: BARE_STYLE }
  }
  for (let at = 0; at + size <= d.byteLength; at += size) raws.push(open3(cut(d, at, size), size, g.hiddenApart))
  const good = raws.filter((r): r is Raw3 => !!r), style = st ?? style3(g, good, lateHint)
  const read = raws.map((r, i) => (r ? mon3(c, g, style, r, party, i) : r))
  return { mons: read.filter((m): m is LinkedMon => !!m), bad: read.filter((m) => m === undefined).length, style }
}
function active3(g: GbaGame, d: DataView, known: LinkedMon[]): ActiveMon | null {
  const num = u16(d, 0), species = g.species[num], shift = g.wide ? 2 : 0
  // Hacks make this structure longer, so find the personality value first; the numbers in front of it move together.
  let at = 0x40, base: LinkedMon | undefined
  for (; at + 8 <= d.byteLength && at <= 0x70 && !base; at += 4) base = known.find((m) => m.personality === u32(d, at))
  if (!base || !species) return null
  const status = u32(d, at)
  let h = 0x28
  while (h < 0x34 && !(u8(d, h + 2) === base.level && u16(d, h + 4) > 0 && u16(d, h) <= u16(d, h + 4) && u16(d, h + 4) >= (base.stats?.hp ?? 1))) h += 2
  if (h >= 0x34) return null
  const ability = g.abilities[g.wide ? u16(d, 0x20) : u8(d, 0x20)]
  return {
    ...base, species, level: u8(d, h + 2), hp: u16(d, h), abilities: [...new Set([ability, ...g.innates(num)].filter((x): x is string => !!x))],
    ivs: ivs(u32(d, 0x14)), item: g.items[u16(d, h + 6)] ?? null, status: statusOf(status),
    types: [...new Set([g.type(u8(d, 0x21 + shift / 2)), g.type(u8(d, 0x22 + shift / 2))].filter((x): x is string => !!x))],
    moves: [0, 1, 2, 3].map((i) => g.moves[u16(d, 0x0c + i * 2)]).filter((x): x is string => !!x),
    stats: { hp: u16(d, h + 4), atk: u16(d, 2), def: u16(d, 4), spe: u16(d, 6), spa: u16(d, 8), spd: u16(d, 10) }, boosts: boosts(d, 0x18)
  }
}

// 3DS -----------------------------------------------------------------------
const TYPES6 = [...TYPES5, 'Fairy']
const FORMS6: Record<string, string[]> = {
  ...FORMS,
  castform: ['castform', 'castform-sunny', 'castform-rainy', 'castform-snowy'],
  kyogre: ['kyogre', 'kyogre-primal'], groudon: ['groudon', 'groudon-primal'],
  keldeo: ['keldeo', 'keldeo-resolute'],
  greninja: ['greninja', 'greninja-bond', 'greninja-ash'],
  meowstic: ['meowstic', 'meowstic-f'], floette: ['floette', 'floette', 'floette', 'floette', 'floette', 'floette-eternal'],
  aegislash: ['aegislash', 'aegislash-blade'],
  pumpkaboo: ['pumpkaboo', 'pumpkaboo-small', 'pumpkaboo-large', 'pumpkaboo-super'],
  gourgeist: ['gourgeist', 'gourgeist-small', 'gourgeist-large', 'gourgeist-super'],
  zygarde: ['zygarde', 'zygarde-10', 'zygarde-10', 'zygarde', 'zygarde-complete'],
  hoopa: ['hoopa', 'hoopa-unbound'],
  oricorio: ['oricorio', 'oricorio-pom-pom', 'oricorio-pau', 'oricorio-sensu'],
  lycanroc: ['lycanroc', 'lycanroc-midnight', 'lycanroc-dusk'],
  wishiwashi: ['wishiwashi', 'wishiwashi-school'],
  minior: Array(7).fill('minior-meteor'),
  mimikyu: ['mimikyu', 'mimikyu-busted'],
  necrozma: ['necrozma', 'necrozma-dusk-mane', 'necrozma-dawn-wings', 'necrozma-ultra'],
  pikachu: []
}
interface Ctx6 extends Ctx { slugs: Set<string> }
interface Mon6 { num: number; mon: LinkedMon }
function form6(c: Ctx6, species: string, form: number): string {
  const own = FORMS6[species]
  if (own) return own[form] ?? species
  const guess = form === 1 ? ['-mega', '-mega-x', c.gen === 7 ? '-alola' : ''] : form === 2 ? ['-mega-y', c.gen === 7 ? '-alola' : ''] : []
  return guess.filter(Boolean).map((g) => species + g).find((s) => c.slugs.has(s)) ?? species
}
/** 232 bytes in a box. In the party 28 more follow with the current numbers. */
const BOX6 = 232, PARTY6 = 260
function mon6(c: Ctx6, raw: DataView, party: boolean, slot: number): Mon6 | null | undefined {
  const key = u32(raw, 0)
  if (key === 0 && u16(raw, 6) === 0) return null
  const d = crypt(raw, 8, 224, key)
  if (sum16(d) !== u16(raw, 6)) return undefined
  const order = ORDER[((key >>> 13) & 31) % 24], block = (k: string) => cut(d, order.indexOf(k) * 56, 56)
  const A = block('A'), B = block('B'), C = block('C'), D = block('D'), num = u16(A, 0)
  if (num === 0) return null
  const species = c.t.species[num], nature = NATURES[u8(A, 0x14)]
  if (!species || !nature) return undefined
  const word = u32(B, 0x34), rate = c.growth(num), loc = u16(D, 0x2a)
  let nickname = ''
  for (let i = 0; i < 12; i++) { const v = u16(B, i * 2); if (!v) break; nickname += v === 0xe08e ? '\u2642' : v === 0xe08f ? '\u2640' : String.fromCharCode(v) }
  const mon: LinkedMon = {
    personality: u32(A, 0x10), species: form6(c, species, u8(A, 0x15) >> 3), nickname, nature,
    abilities: [c.t.abilities[u8(A, 0x0c)]].filter((x): x is string => !!x),
    level: rate === null ? null : levelFromExp(rate, u32(A, 8)), ivs: ivs(word),
    evs: { hp: u8(A, 0x16), atk: u8(A, 0x17), def: u8(A, 0x18), spe: u8(A, 0x19), spa: u8(A, 0x1a), spd: u8(A, 0x1b) },
    moves: [0x1a, 0x1c, 0x1e, 0x20].map((o) => moveId(c, u16(B, o))).filter((x): x is string => !!x),
    // One number for the first trainer and one for whoever has it after a trade
    item: itemId(c, u16(A, 2)), friendship: u8(C, 0x1b) ? u8(C, 0x2a) : u8(D, 0x1a), isEgg: !!((word >>> 30) & 1),
    metLocation: c.t.locations[loc] || null, metLocationId: loc, metLevel: u8(D, 0x2d) & 127, party, slot
  }
  if (party) {
    const p = crypt(raw, BOX6, 28, key), level = u8(p, 4), hp = u16(p, 8), max = u16(p, 10)
    if (level > 100 || hp > max || max > 999) return undefined
    mon.status = SICK5[u32(p, 0)] ?? ''; mon.level = level; mon.hp = hp
    mon.stats = { hp: max, atk: u16(p, 12), def: u16(p, 14), spe: u16(p, 16), spa: u16(p, 18), spd: u16(p, 20) }
  }
  return { num, mon }
}
function list6(c: Ctx6, hex: string, size: number) {
  const d = fromHex(hex), mons: Mon6[] = []
  let bad = 0
  for (let i = 0; (i + 1) * size <= d.byteLength; i++) {
    const m = mon6(c, cut(d, i * size, size), size === PARTY6, i)
    if (m) mons.push(m)
    else if (m === undefined) bad++
  }
  return { mons, bad }
}
/** Where a fighter keeps its numbers. The newer games moved most of them. */
const AT6 = { sick: 0x18, sickStep: 4, stats: 0xee, types: 0xf8, boosts: 0xfc, moves: 0x10e, ability: 0x146, form: 0x14b }
const AT7 = { sick: 0x20, sickStep: 8, stats: 0x1d2, types: 0x1dc, boosts: 0x1e2, moves: 0x1f4, ability: 0x22c, form: 0x231 }
interface Fighter { num: number; max: number; hp: number; level: number; slot: number; exp: number; sent: number; d: DataView }
function fighters(c: Ctx6, d: DataView, step: number): Fighter[] {
  const out: Fighter[] = []
  for (let i = 0; (i + 1) * step <= d.byteLength; i++) {
    const b = cut(d, i * step, step)
    const f: Fighter = { exp: u32(b, 0), num: u16(b, 4), max: u16(b, 6), hp: u16(b, 8), level: u8(b, 0x10), slot: u8(b, 0x11), sent: c.gen === 6 ? u16(b, 0x152) : 0, d: b }
    if (!c.t.species[f.num] || !f.max || f.max > 999 || f.hp > f.max || f.level < 1 || f.level > 100 || f.slot > 23) continue
    if (out.some((x) => x.slot === f.slot)) continue // X, Y and the Hoenn remakes keep every fighter twice
    out.push(f)
  }
  return out
}
const NOT_YET = 10000
/** Who is on the field: the game's own list by species first, then whoever was sent out last, then the first one standing. */
function onField(c: Ctx6, side: Fighter[], on: number[]): Fighter[] {
  const newest = [...side].sort((a, b) => (b.sent === NOT_YET ? -1 : b.sent) - (a.sent === NOT_YET ? -1 : a.sent) || Number(b.hp > 0) - Number(a.hp > 0))
  const out: Fighter[] = []
  for (const n of on) { const f = newest.find((x) => x.num === n && !out.includes(x)); if (f) out.push(f) }
  if (out.length) return out
  const sent = c.gen === 6 && newest[0]?.sent !== NOT_YET ? newest[0] : null
  const one = sent ?? side.find((f) => f.hp > 0) ?? side[0]
  return one ? [one] : []
}
function active6(c: Ctx6, f: Fighter, known: Mon6[]): ActiveMon | null {
  const d = f.d, at = c.gen === 6 ? AT6 : AT7
  const same = known.filter((k) => k.num === f.num)
  const base = (same.find((k) => k.mon.level === f.level && k.mon.stats?.hp === f.max) ?? same[0])?.mon
  const b = (n: number) => Math.max(-6, Math.min(6, u8(d, at.boosts + n) - 6)), stat = (n: number) => u16(d, at.stats + n * 2)
  const sick = SICK5.findIndex((_, i) => { const v = i ? u8(d, at.sick + (i - 1) * at.sickStep) : 0; return v > 0 && v !== 248 })
  const form = u8(d, at.form), slug = c.t.species[f.num]!, species = form ? form6(c, slug, form) : base?.species ?? slug
  const none = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }
  return {
    // Without a full copy of the Pokemon its IVs and EVs are unknown. Its stats are the game's own numbers, so damage is still right.
    ...(base ?? { personality: 0, nickname: '', nature: 'Hardy', ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, evs: none, isEgg: false, metLocation: null, metLocationId: 0, metLevel: 0, party: true, slot: f.slot % 6 }),
    species, level: f.level, hp: f.hp, abilities: [c.t.abilities[u8(d, at.ability)]].filter((x): x is string => !!x), item: itemId(c, u16(d, 0x0a)),
    status: SICK5[sick] ?? '', types: [...new Set([TYPES6[u8(d, at.types)], TYPES6[u8(d, at.types + 1)]].filter(Boolean))],
    moves: [0, 1, 2, 3].map((i) => moveId(c, u16(d, at.moves + i * 14))).filter((x): x is string => !!x),
    stats: { hp: f.max, atk: stat(0), def: stat(1), spa: stat(2), spd: stat(3), spe: stat(4) },
    boosts: { atk: b(0), def: b(1), spa: b(2), spd: b(3), spe: b(4), accuracy: b(5), evasion: b(6) }
  }
}
function decode3ds(f: any, code: string, gen: number, tables: Tables, slots: HackSlots): LinkResult {
  if (!f.party) return { ok: false, problem: 'no-game', code }
  const t = gen === 6 ? tables.gen6 : tables.gen7
  const c: Ctx6 = { gen, t, slots, growth: (n) => t.growth[n] ?? null, slugs: new Set(tables.dex.species.map((s) => s[0])) }
  const party = list6(c, f.party.d, PARTY6)
  if (party.bad && !party.mons.length) return { ok: false, problem: 'unreadable', code }
  let battle: Battle | null = null
  if (f.battle) {
    const all = fighters(c, fromHex(f.battle.blocks), f.battle.step), mine = all.filter((x) => x.slot < 12), theirs = all.filter((x) => x.slot >= 12)
    const copies = list6(c, f.battle.foes.join(''), PARTY6).mons
    const foes = theirs.map((x) => copies.find((k) => k.num === x.num && k.mon.level === x.level && k.mon.stats?.hp === x.max)).filter((x): x is Mon6 => !!x)
    battle = battleOf(onField(c, mine, f.battle.on[0]).map((x) => active6(c, x, party.mons)), onField(c, theirs, f.battle.on[1]).map((x) => active6(c, x, foes)), foes.map((x, i) => ({ ...x.mon, slot: i })), null)
  }
  return { ok: true, data: { seq: f.seq, code, party: party.mons.map((m) => m.mon), boxes: f.boxes ? list6(c, f.boxes, BOX6).mons.map((m) => m.mon) : null, battle, gameMoves: null, gameSpecies: null } }
}

// Both ----------------------------------------------------------------------
/** `pad`: some games leave a few bytes after every box of 30. */
function list(c: Ctx, hex: string, size: number, party: boolean, read: typeof mon4, pad = 0) {
  const d = fromHex(hex), mons: LinkedMon[] = []
  let bad = 0
  for (let i = 0; ; i++) {
    const at = i * size + Math.floor(i / 30) * pad
    if (at + size > d.byteLength) break
    const m = read(c, cut(d, at, size), party, i)
    if (m) mons.push(m)
    else if (m === undefined) bad++
  }
  return { mons, bad }
}
const side4 = (w: number): SideState => ({ reflect: !!(w & 1), lightScreen: !!(w & 2), spikes: !!(w & 4), stealthRock: !!(w & 0x80), tailwind: !!(w & 0x300) })
const side3 = (w: number): SideState => ({ reflect: !!(w & 1), lightScreen: !!(w & 2), spikes: !!(w & 0x10), stealthRock: false, tailwind: false })
const weather4 = (w: number): Weather => (w & 3 ? 'Rain' : w & 0xc ? 'Sand' : w & 0x30 ? 'Sun' : w & 0xc0 ? 'Hail' : '')
const weather3 = (w: number): Weather => (w & 7 ? 'Rain' : w & 0x18 ? 'Sand' : w & 0x60 ? 'Sun' : w & 0x80 ? 'Hail' : '')

const GEN: Record<string, number> = { gba: 3, diamond: 4, platinum: 4, heartgold: 4, black: 5, black2: 5, xy: 6, oras: 6, sm: 7, usum: 7 }
/** Turns the script's file into Pokemon. Throws only when the text is not complete JSON (the file was mid-write: try again). */
export function decode(text: string, tables: Tables, slots: HackSlots = {}): LinkResult {
  const f = JSON.parse(text), code = String(f.code ?? '')
  if (f.v !== 1) return { ok: false, problem: 'unreadable', code }
  if (!code) return { ok: false, problem: 'no-game', code }
  const gen = GEN[f.family]
  if (!gen) return { ok: false, problem: 'unsupported-game', code }
  if (gen === 3) return decodeGba(f, code, tables)
  if (gen >= 6) return decode3ds(f, code, gen, tables, slots)
  const t = gen === 5 ? tables.gen5 : tables.gen4
  const c: Ctx = { gen, t, slots, growth: (n) => t.growth[n] ?? null }
  const size = gen === 5 ? 220 : 236
  if (!f.party) return { ok: false, problem: 'no-game', code } // still on the title screen
  const party = list(c, f.party.d, size, true, mon4)
  // Every party slot must pass the game's own checksum; if none does, this hack keeps its party somewhere else.
  if (party.bad && !party.mons.length) return { ok: false, problem: 'unreadable', code }
  const boxes = f.boxes ? list(c, f.boxes, 136, false, mon4, f.boxPad) : null

  let battle: Battle | null = null, gameMoves: LinkData['gameMoves'] = null
  if (f.battle?.active) {
    const foes = list(c, f.battle.enemy.d, size, true, mon4).mons
    const act = (side: number) => f.battle.active.filter((a: any) => a.side === side).map((a: any) => active5(c, fromHex(a.d), a.pid, side ? foes : party.mons)).filter((x: ActiveMon | null) => !!x)
    battle = battleOf(act(0), act(1), foes, null)
  } else if (f.battle) {
    const b = f.battle, foes = list(c, b.enemy.d, size, true, mon4).mons, d = fromHex(b.mons)
    const act = [0, 1, 2, 3].map((i) => active4(c, cut(d, i * 0xc0, 0xc0), i % 2 ? foes : party.mons))
    battle = battleOf([act[0], act[2]], [act[1], act[3]], foes, { weather: weather4(b.field), gravity: !!(b.field & 0x7000), sides: { player: side4(b.sides[0]), foe: side4(b.sides[1]) } })
    if (battle && b.moves) gameMoves = moves4(c, fromHex(b.moves))
  }
  return { ok: true, data: { seq: f.seq, code, party: party.mons, boxes: boxes && boxes.mons, battle, gameMoves, gameSpecies: null, flags: flagBytes(f.flags) } }
}
/** `field` is null when the link cannot read weather and side effects in this game; the player sets them. */
function battleOf(mine: (ActiveMon | null)[], theirs: (ActiveMon | null)[], foeParty: LinkedMon[], field: Pick<Battle, 'weather' | 'gravity' | 'sides'> | null): Battle | null {
  const player = mine.filter((x): x is ActiveMon => !!x), foe = theirs.filter((x): x is ActiveMon => !!x)
  if (!player.length && !foe.length) return null
  return { player, foe, foeParty, ...(field ?? { weather: '' as Weather, gravity: false, sides: { player: side4(0), foe: side4(0) }, manualField: true }) }
}
const isRunAndBun = (rom: any) => rom.stats?.d.length / 2 / rom.stats?.size === 1238 && rom.movedata?.d.length / 2 / rom.movedata?.size === 780
const flagBytes = (f: any) => (f ? { at: f.at, bytes: bytesOf(f.d), more: f.more ? bytesOf(f.more) : null, ...(f.badges == null ? {} : { badges: f.badges }) } : null)

function decodeGba(f: any, code: string, tables: Tables): LinkResult {
  if (!f.party || !f.rom) return { ok: false, problem: 'no-game', code } // title screen, or the script is still looking through the cartridge
  const g = learn(f.rom, tables.gen3.chars, tables.dex)
  if (!g) return { ok: false, problem: 'unsupported-game', code }
  const c: Ctx = { gen: 3, t: tables.gen3, slots: {}, growth: g.growth }
  const party = list3(c, g, null, f.party.d, f.party.size, true, isRunAndBun(f.rom))
  if (party.bad && !party.mons.length) return { ok: false, problem: 'unreadable', code }
  const boxes = f.boxes ? list3(c, g, party.mons.length ? party.style : null, f.boxes, f.boxSize ?? 80, false) : null
  let battle: Battle | null = null
  if (f.battle) {
    const b = f.battle, foes = list3(c, g, party.style, b.enemy.d, b.enemy.size, true).mons, d = fromHex(b.mons)
    const act = [0, 1, 2, 3].map((i) => (b.battlers && i >= b.battlers ? null : (f.party.size === BARE ? activeBare : active3)(g, cut(d, i * b.step, b.step), i % 2 ? foes : party.mons)))
    battle = battleOf([act[0], act[2]], [act[1], act[3]], foes, b.field === null ? null : { weather: weather3(b.field), gravity: false, sides: { player: side3(b.sides[0]), foe: side3(b.sides[1]) } })
  }
  return { ok: true, data: { seq: f.seq, code, party: party.mons, boxes: boxes && boxes.mons, battle, gameMoves: g.gameMoves, gameSpecies: g.gameSpecies,
    flags: flagBytes(f.flags) } }
}
