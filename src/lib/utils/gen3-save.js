/**
 * Reads the Pokémon out of a Ruby, Sapphire, Emerald, FireRed or LeafGreen save file (128 KB). Layout: pret/pokeemerald and pret/pokefirered.
 * Hacks that rearrange their save, such as Radical Red, fail the checks and give null (for that one: readRed).
 */
const SECTOR = 4096, SECTORS = 14, SIGNATURE = 0x08012025
// How much of each sector the checksum covers: party in 1, boxes in 5 to 13
const SIZE = { 1: 3968, 5: 3968, 6: 3968, 7: 3968, 8: 3968, 9: 3968, 10: 3968, 11: 3968, 12: 3968, 13: 2000 }
const ORDER = ['GAEM', 'GAME', 'GEAM', 'GEMA', 'GMAE', 'GMEA', 'AGEM', 'AGME', 'AEGM', 'AEMG', 'AMGE', 'AMEG', 'EGAM', 'EGMA', 'EAGM', 'EAMG', 'EMGA', 'EMAG', 'MGAE', 'MGEA', 'MAGE', 'MAEG', 'MEGA', 'MEAG']
const NATURES = ['Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty', 'Bold', 'Docile', 'Relaxed', 'Impish', 'Lax', 'Timid', 'Hasty', 'Serious', 'Jolly', 'Naive', 'Modest', 'Mild', 'Quiet', 'Bashful', 'Rash', 'Calm', 'Gentle', 'Sassy', 'Careful', 'Quirky']

const sum = (d, at, len) => {
  let s = 0
  for (let i = 0; i < len; i += 4) s = (s + d.getUint32(at + i, true)) >>> 0
  return ((s >>> 16) + s) & 0xffff
}
/** One half of the file: sector number > where its data starts. Null when a sector we need is missing or damaged. */
const half = (d, from) => {
  const at = {}
  let count = 0
  for (let i = 0; i < SECTORS; i++) {
    const o = from + i * SECTOR, id = d.getUint16(o + 0xff4, true)
    if (d.getUint32(o + 0xff8, true) !== SIGNATURE || id >= SECTORS) return null
    if (SIZE[id] && sum(d, o, SIZE[id]) !== d.getUint16(o + 0xff6, true)) return null
    at[id] = o
    count = d.getUint32(o + 0xffc, true)
  }
  return Object.keys(at).length === SECTORS ? { at, count } : null
}

/** t: the gen 3 name tables of src/link/tables.json. Returns null for an empty slot or a damaged Pokémon. */
const mon = (d, o, t, party) => {
  const pid = d.getUint32(o, true), key = (pid ^ d.getUint32(o + 4, true)) >>> 0
  if (!pid && !key) return null
  const b = new DataView(new ArrayBuffer(48))
  let check = 0
  for (let i = 0; i < 48; i += 4) b.setUint32(i, (d.getUint32(o + 32 + i, true) ^ key) >>> 0, true)
  for (let i = 0; i < 48; i += 2) check = (check + b.getUint16(i, true)) & 0xffff
  if (check !== d.getUint16(o + 28, true)) return null
  const at = (k) => ORDER[pid % 24].indexOf(k) * 12, G = at('G'), A = at('A'), E = at('E'), M = at('M')
  const species = t.species[b.getUint16(G, true)]
  if (!species) return null
  const word = b.getUint32(M + 4, true), iv = (n) => (word >>> (n * 5)) & 31, ev = (n) => b.getUint8(E + n)
  let nickname = ''
  for (let i = 0; i < 10; i++) { const c = d.getUint8(o + 8 + i); if (c === 0xff) break; nickname += t.chars[c] ?? '?' }
  return {
    pid, species, nickname, nature: NATURES[pid % 25], abilitySlot: word >>> 31, egg: !!((word >>> 30) & 1), exp: b.getUint32(G + 4, true),
    ivs: { hp: iv(0), atk: iv(1), def: iv(2), spe: iv(3), spa: iv(4), spd: iv(5) },
    evs: { hp: ev(0), atk: ev(1), def: ev(2), spe: ev(3), spa: ev(4), spd: ev(5) },
    moves: [0, 2, 4, 6].map((n) => t.moves[b.getUint16(A + n, true)]).filter(Boolean),
    item: t.items[b.getUint16(G + 2, true)] || null, friendship: b.getUint8(G + 9), metLocation: t.locations[b.getUint8(M + 1)] || null, metLevel: b.getUint16(M + 2, true) & 127,
    level: party ? d.getUint8(o + 84) : null, party
  }
}

/** Every Pokémon of the newer of the two saved games, party first, or null when this is no save we can read. */
export const readSave = (bytes, t) => {
  if (bytes.byteLength < 2 * SECTORS * SECTOR) return null
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const [a, b] = [half(d, 0), half(d, SECTORS * SECTOR)]
  const s = a && b ? (((a.count - b.count) | 0) > 0 ? a : b) : a || b
  if (!s) return null
  // FireRed and LeafGreen keep 1 here; Emerald keeps a random key and Ruby and Sapphire 0
  const start = s.at[1] + (d.getUint32(s.at[0] + 0xac, true) === 1 ? 0x34 : 0x234)
  const party = [], count = d.getUint32(start, true)
  if (count > 6) return null
  for (let i = 0; i < count; i++) party.push(mon(d, start + 4 + i * 100, t, true))
  // The boxes run on from sector to sector
  const pc = new Uint8Array(9 * 3968)
  for (let i = 5; i <= 13; i++) pc.set(new Uint8Array(d.buffer, d.byteOffset + s.at[i], SIZE[i]), (i - 5) * 3968)
  const box = new DataView(pc.buffer), boxed = []
  for (let i = 0; i < 420; i++) boxed.push(mon(box, 4 + i * 80, t, false))
  return party.concat(boxed).filter((m) => m && !m.egg)
}

// Where the games keep the party, and the pointers to the boxes (they differ by release): pret/pokeemerald and pret/pokefirered.
// Emulator checkpoints of mGBA 0.10 hold the console's memory as it is (include/mgba/internal/gba/serialize.h).
const STATE = 0x61000, IWRAM = 0x19000 - 0x03000000, EWRAM = 0x21000 - 0x02000000
const GAMES = [{ count: 0x020244e9, party: 0x020244ec, boxes: [0x03005d94] }, { count: 0x02024029, party: 0x02024284, boxes: [0x03005010, 0x03004f60] }]

/** The same from an emulator checkpoint, which has the game as it was at that moment, saved or not. */
export const readState = (bytes, t) => {
  if (bytes.byteLength < STATE) return null
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  // mGBA counts its format up in the lowest digits
  if ((d.getUint32(0, true) & 0xffffff00) >>> 0 !== 0x01000000) return null
  for (const g of GAMES) {
    const count = d.getUint8(EWRAM + g.count)
    if (!count || count > 6) continue
    const party = Array.from({ length: count }, (_, i) => mon(d, EWRAM + g.party + i * 100, t, true))
    if (!party.every(Boolean)) continue
    for (const pointer of g.boxes) {
      const at = d.getUint32(IWRAM + pointer, true)
      if (at < 0x02000000 || at + 4 + 420 * 80 > 0x02040000) continue
      const boxed = Array.from({ length: 420 }, (_, i) => mon(d, EWRAM + at + 4 + i * 80, t, false))
      return party.concat(boxed).filter((m) => m && !m.egg)
    }
    return party.filter((m) => !m.egg)
  }
  return null
}

/**
 * Radical Red 4.1 from an emulator checkpoint. Its engine (Complete Fire Red Upgrade) scrambles nothing and has no checksum, so every
 * number has to make sense instead. Boxed Pokémon are 58 bytes; the first 19 of its 25 boxes lie where FireRed has its boxes.
 * t: the gen 3 letters and places plus the numbers of src/link/radicalred.json.
 */
const RED = { count: 0x02024029, party: 0x02024284, boxes: 0x02029318, boxed: 19 * 30 }
const red = (d, o, t, party) => {
  const pid = d.getUint32(o, true)
  if (!pid) return null
  const G = o + (party ? 32 : 28), E = o + (party ? 56 : 44), M = o + (party ? 68 : 50)
  const num = d.getUint16(G, true), species = t.species[num], exp = d.getUint32(G + 4, true), level = party ? d.getUint8(o + 84) : null
  const numbers = [0, 1, 2, 3].map((i) => (party ? d.getUint16(o + 44 + i * 2, true) : (d.getUint16(o + 39 + i, true) >>> (i * 2)) & 1023))
  const evs = [0, 1, 2, 3, 4, 5].map((i) => d.getUint8(E + i)), held = d.getUint16(G + 2, true)
  if (!species || exp > 1640000 || !numbers[0] || numbers.some((n) => n >= t.moves.length) || held >= t.items.length || evs.reduce((a, b) => a + b) > 510 || (party && !(level >= 1 && level <= 100))) return null
  const word = d.getUint32(M + 4, true), iv = (n) => (word >>> (n * 5)) & 31, [first, second, hidden] = t.speciesAbilities[num]
  const ability = word >>> 31 && hidden ? hidden : pid & 1 && second ? second : first
  let nickname = ''
  for (let i = 0; i < 10; i++) { const c = d.getUint8(o + 8 + i); if (c === 0xff) break; nickname += t.chars[c] ?? '?' }
  return {
    pid, species, nickname, nature: NATURES[pid % 25], ability: t.abilities[ability], abilitySlot: [...new Set([first, second, hidden].filter(Boolean))].indexOf(ability), egg: !!((word >>> 30) & 1), exp,
    ivs: { hp: iv(0), atk: iv(1), def: iv(2), spe: iv(3), spa: iv(4), spd: iv(5) },
    evs: { hp: evs[0], atk: evs[1], def: evs[2], spe: evs[3], spa: evs[4], spd: evs[5] },
    moves: numbers.map((n) => t.moves[n]).filter(Boolean), item: t.items[held] || null, friendship: d.getUint8(G + 9),
    metLocation: t.locations[d.getUint8(M + 1)] || null, metLevel: d.getUint16(M + 2, true) & 127, level, party
  }
}
export const readRed = (bytes, t) => {
  if (bytes.byteLength < STATE) return null
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if ((d.getUint32(0, true) & 0xffffff00) >>> 0 !== 0x01000000) return null
  const count = d.getUint8(EWRAM + RED.count)
  if (!count || count > 6) return null
  const party = Array.from({ length: count }, (_, i) => red(d, EWRAM + RED.party + i * 100, t, true))
  if (!party.every(Boolean)) return null
  const boxed = Array.from({ length: RED.boxed }, (_, i) => red(d, EWRAM + RED.boxes + i * 58, t, false))
  return party.concat(boxed).filter((m) => m && !m.egg)
}

/** files: [{ at, mons }] of one game, at = when each was written. Every Pokémon as the newest file has it. */
export const newest = (files) => [...new Map([...files].sort((a, b) => a.at - b.at).flatMap((f) => f.mons.map((m) => [m.pid, m]))).values()]

// Where each game points to its first save block in memory (the second address is a later release), and where its event flags are in it
const FLAGS = { emerald: { pointers: [0x03005d8c], at: 0x1270 }, firered: { pointers: [0x03005008, 0x03004f58], at: 0xee0 } }
const FLAG_BYTES = 0x12c, MORE_FLAGS = 0x0203b174
/**
 * The event flags in a checkpoint or, for the official games, a save file: { at, bytes, more }, as the live link has them, or null.
 * kind: emerald, firered (and LeafGreen) or red (Radical Red, which keeps extra flags elsewhere).
 */
export const readFlags = (bytes, kind) => {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), g = FLAGS[kind === 'red' ? 'firered' : kind]
  const cut = (from, n) => bytes.slice(from, from + n)
  if (bytes.byteLength >= STATE && (d.getUint32(0, true) & 0xffffff00) >>> 0 === 0x01000000) {
    for (const p of g.pointers) {
      const at = d.getUint32(IWRAM + p, true)
      if (at >= 0x02000000 && at + g.at + FLAG_BYTES <= 0x02040000) return { at: g.at, bytes: cut(EWRAM + at + g.at, FLAG_BYTES), more: kind === 'red' ? cut(EWRAM + MORE_FLAGS, 0x200) : null }
    }
    return null
  }
  if (kind === 'red' || bytes.byteLength < 2 * SECTORS * SECTOR) return null
  const [a, b] = [half(d, 0), half(d, SECTORS * SECTOR)], s = a && b ? (((a.count - b.count) | 0) > 0 ? a : b) : a || b
  if (!s) return null
  // The first save block runs on through sectors 1 to 4, 3968 bytes in each
  const out = new Uint8Array(FLAG_BYTES)
  for (let i = 0; i < FLAG_BYTES; i++) { const o = g.at + i; out[i] = bytes[s.at[1 + Math.floor(o / 3968)] + (o % 3968)] }
  return { at: g.at, bytes: out, more: null }
}
