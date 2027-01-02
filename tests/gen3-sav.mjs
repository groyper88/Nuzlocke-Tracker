// Writes a save file as the game does, for the tests. Layout: pret/pokeemerald.
const PERM = ['GAEM', 'GAME', 'GEAM', 'GEMA', 'GMAE', 'GMEA', 'AGEM', 'AGME', 'AEGM', 'AEMG', 'AMGE', 'AMEG', 'EGAM', 'EGMA', 'EAGM', 'EAMG', 'EMGA', 'EMAG', 'MGAE', 'MGEA', 'MAGE', 'MAEG', 'MEGA', 'MEAG']
export const pokemon = (t, { pid, ot = 0x12345678, species, nick, item = 0, exp = 100, moves, evs, ivs, slot = 0, place, met, level, egg = 0 }) => {
  const b = Buffer.alloc(100), s = Buffer.alloc(48), code = Object.fromEntries(Object.entries(t.chars).map(([k, v]) => [v, +k])), at = (k) => PERM[pid % 24].indexOf(k) * 12
  b.writeUInt32LE(pid, 0); b.writeUInt32LE(ot, 4); b.fill(0xff, 8, 18);[...nick].forEach((c, i) => { b[8 + i] = code[c] })
  s.writeUInt16LE(t.species.indexOf(species), at('G')); s.writeUInt16LE(item, at('G') + 2); s.writeUInt32LE(exp, at('G') + 4); s[at('G') + 9] = 120
  moves.forEach((m, i) => s.writeUInt16LE(t.moves.indexOf(m), at('A') + 2 * i)); evs.forEach((v, i) => { s[at('E') + i] = v })
  s[at('M') + 1] = t.locations.indexOf(place); s.writeUInt16LE(met, at('M') + 2)
  s.writeUInt32LE((ivs.reduce((w, v, i) => w + v * 2 ** (5 * i), 0) + egg * 2 ** 30 + slot * 2 ** 31) >>> 0, at('M') + 4)
  let sum = 0
  for (let i = 0; i < 48; i += 2) sum = (sum + s.readUInt16LE(i)) & 0xffff
  b.writeUInt16LE(sum, 28)
  for (let i = 0; i < 48; i += 4) b.writeUInt32LE((s.readUInt32LE(i) ^ pid ^ ot) >>> 0, 32 + i)
  b[84] = level ?? 0
  return b
}
export const saveFile = ({ party, boxed, firered = false, counter = 7, flags }) => {
  const f = Buffer.alloc(131072, 0xff), size = [3884, 3968, 3968, 3968, 3848, ...Array(8).fill(3968), 2000]
  const data = size.map((n) => Buffer.alloc(3968)), pc = Buffer.alloc(9 * 3968), at = firered ? 0x34 : 0x234
  data[0].writeUInt32LE(firered ? 1 : 0xabcdef01, 0xac)
  data[1].writeUInt32LE(party.length, at); party.forEach((p, i) => p.copy(data[1], at + 4 + i * 100))
  if (flags) { const o = flags[0] + (flags[1] >> 3); data[1 + Math.floor(o / 3968)][o % 3968] |= 1 << (flags[1] & 7) }
  boxed.forEach(([n, p]) => p.copy(pc, 4 + n * 80, 0, 80))
  for (let i = 0; i < 9; i++) pc.copy(data[5 + i], 0, i * 3968, (i + 1) * 3968)
  const half = counter % 2
  for (let i = 0; i < 14; i++) { // the game moves every sector along by one each time it saves
    const id = (i + counter) % 14, o = (half * 14 + i) * 4096
    f.fill(0, o, o + 4096); data[id].copy(f, o)
    let s = 0
    for (let k = 0; k < size[id]; k += 4) s = (s + data[id].readUInt32LE(k)) >>> 0
    f.writeUInt16LE(id, o + 0xff4); f.writeUInt16LE(((s >>> 16) + s) & 0xffff, o + 0xff6); f.writeUInt32LE(0x08012025, o + 0xff8); f.writeUInt32LE(counter, o + 0xffc)
  }
  return f
}
/** Radical Red's Pokémon: nothing scrambled, and 58 bytes with moves of 10 bits each in a box. */
export const redPokemon = (t, { pid, species, nick, item = 0, exp = 100, moves, evs, ivs, hidden = 0, level, boxed }) => {
  const b = Buffer.alloc(boxed ? 58 : 100), code = Object.fromEntries(Object.entries(t.chars).map(([k, v]) => [v, +k])), G = boxed ? 28 : 32, E = boxed ? 44 : 56, M = boxed ? 50 : 68
  b.writeUInt32LE(pid, 0); b.fill(0xff, 8, 18); [...nick].forEach((c, i) => { b[8 + i] = code[c] })
  b.writeUInt16LE(t.species.indexOf(species), G); b.writeUInt16LE(item, G + 2); b.writeUInt32LE(exp, G + 4); b[G + 9] = 120
  const n = moves.map((m) => t.moves.indexOf(m))
  if (boxed) { let bits = 0n; n.forEach((v, i) => (bits |= BigInt(v) << BigInt(i * 10))); for (let i = 0; i < 5; i++) b[39 + i] = Number((bits >> BigInt(i * 8)) & 255n) } else { n.forEach((v, i) => b.writeUInt16LE(v, 44 + i * 2)); b[84] = level }
  evs.forEach((v, i) => { b[E + i] = v }); b[M + 1] = t.locations.indexOf('Pallet Town'); b.writeUInt16LE(5, M + 2)
  b.writeUInt32LE((ivs.reduce((w, v, i) => w + v * 2 ** (5 * i), 0) + hidden * 2 ** 31) >>> 0, M + 4)
  return b
}
export const redState = ({ party, boxed = [] }) => {
  const f = Buffer.alloc(0x61000), ew = (a) => a - 0x02000000 + 0x21000
  f.writeUInt32LE(0x01000007, 0); f[ew(0x02024029)] = party.length
  party.forEach((p, i) => p.copy(f, ew(0x02024284) + i * 100)); boxed.forEach(([n, p]) => p.copy(f, ew(0x02029318) + n * 58))
  return f
}
/** An mGBA checkpoint: the console's memory, with the party and the boxes where the game keeps them. */
export const stateFile = ({ party, boxed, firered = false }) => {
  const f = Buffer.alloc(0x61000), ew = (a) => a - 0x02000000 + 0x21000, boxes = 0x02029808
  f.writeUInt32LE(0x01000006, 0)
  f[ew(firered ? 0x02024029 : 0x020244e9)] = party.length
  party.forEach((p, i) => p.copy(f, ew(firered ? 0x02024284 : 0x020244ec) + i * 100))
  f.writeUInt32LE(boxes, (firered ? 0x03004f60 : 0x03005d94) - 0x03000000 + 0x19000)
  boxed.forEach(([n, p]) => p.copy(f, ew(boxes) + 4 + n * 80, 0, 80))
  return f
}
