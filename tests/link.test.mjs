// Runs the real Lua script against a fake game: a memory image built here with the games' own scrambling, then read back through the decoder.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import fs from 'node:fs'
import fengari from 'fengari'
import { decode, levelFromExp, small } from '../src/link/decode.ts'
import { HACK_SLOTS } from '../src/link/hacks.ts'
import { mergeLinked } from '../src/link/merge.ts'
import { watch } from '../src/link/connect.ts'
import { newMon, toMons, toSave } from '../src/lib/utils/live-save.js'
import { nonnull } from '../src/lib/utils/obj.js'
const { lua, lauxlib, lualib, to_luastring: L, to_jsstring: J } = fengari
const T = JSON.parse(fs.readFileSync('src/link/tables.json'))
const ORDER = 'ABCD ABDC ACBD ACDB ADBC ADCB BACD BADC BCAD BCDA BDAC BDCA CABD CADB CBAD CBDA CDAB CDBA DABC DACB DBAC DBCA DCAB DCBA'.split(' ')
const w = (b, at, n, v) => { for (let i = 0; i < n; i++) b[at + i] = Math.floor(v / 2 ** (8 * i)) & 255 }
const ivWord = (s) => s.hp + s.atk * 32 + s.def * 1024 + s.spe * 32768 + s.spa * 2 ** 20 + s.spd * 2 ** 25
const code = (chars, c) => +Object.entries(chars).find(([, v]) => v === c)[0]
const crypt = (b, at, len, seed) => { let r = seed >>> 0; for (let i = 0; i < len; i += 2) { r = (Math.imul(r, 0x41c64e6d) + 0x6073) >>> 0; const v = (b[at + i] | b[at + i + 1] << 8) ^ (r >>> 16); w(b, at + i, 2, v) } }
const IV = { hp: 31, atk: 5, def: 12, spa: 30, spd: 7, spe: 19 }, EV = { hp: 4, atk: 252, def: 0, spa: 1, spd: 2, spe: 200 }

function mon4({ pid, species, ability, moves, item = 0, nick = 'Bidoof', level = 14, hp = 40, loc = 16, party = true, form = 0, exp = 14 ** 3, open = 0 }) {
  const m = new Uint8Array(party ? 236 : 136), blk = { A: new Uint8Array(32), B: new Uint8Array(32), C: new Uint8Array(32), D: new Uint8Array(32) }
  w(blk.A, 0, 2, species); w(blk.A, 2, 2, item); w(blk.A, 8, 4, exp); blk.A[13] = ability; blk.A[12] = 77
  ;['hp', 'atk', 'def', 'spe', 'spa', 'spd'].forEach((k, i) => (blk.A[16 + i] = EV[k]))
  moves.forEach((v, i) => w(blk.B, i * 2, 2, v)); w(blk.B, 16, 4, ivWord(IV)); blk.B[24] = form << 3; w(blk.B, 30, 2, loc)
  ;[...nick].forEach((c, i) => w(blk.C, i * 2, 2, code(T.gen4.chars, c))); w(blk.C, nick.length * 2, 2, 0xffff)
  blk.D[28] = 5
  const o = ORDER[((pid >>> 13) & 31) % 24]; [...o].forEach((k, i) => m.set(blk[k], 8 + i * 32))
  let sum = 0; for (let i = 8; i < 136; i += 2) sum = (sum + (m[i] | m[i + 1] << 8)) & 0xffff
  w(m, 0, 4, pid); w(m, 4, 2, open); w(m, 6, 2, sum)
  if (party) { m[140] = level; [hp, 45, 30, 31, 32, 33, 34].forEach((v, i) => w(m, 142 + i * 2, 2, v)); w(m, 136, 4, 0x10) }
  if (!open) { crypt(m, 8, 128, sum); if (party) crypt(m, 136, 100, pid) }
  return m
}
function mon3({ pid, ot = 0x12345678, species, moves, alt = 0, nick = 'ZIGGY', level = 9, hp = 20, loc = 16 }) {
  const m = new Uint8Array(100), blk = { A: new Uint8Array(12), B: new Uint8Array(12), C: new Uint8Array(12), D: new Uint8Array(12) }
  w(blk.A, 0, 2, species); w(blk.A, 2, 2, 200); w(blk.A, 4, 4, 729); blk.A[9] = 66; moves.forEach((v, i) => w(blk.B, i * 2, 2, v))
  ;['hp', 'atk', 'def', 'spe', 'spa', 'spd'].forEach((k, i) => (blk.C[i] = EV[k])); blk.D[1] = loc; w(blk.D, 2, 2, 3); w(blk.D, 4, 4, ivWord(IV) + alt * 2 ** 31)
  ;[...ORDER[pid % 24]].forEach((k, i) => m.set(blk[k], 32 + i * 12))
  let sum = 0; for (let i = 32; i < 80; i += 2) sum = (sum + (m[i] | m[i + 1] << 8)) & 0xffff
  const key = [0, 8, 16, 24].map((s) => ((pid ^ ot) >>> s) & 255); for (let i = 0; i < 48; i++) m[32 + i] ^= key[i % 4]
  w(m, 0, 4, pid); w(m, 4, 4, ot); [...nick].forEach((c, i) => (m[8 + i] = code(T.gen3.chars, c))); m[8 + nick.length] = 255; w(m, 28, 2, sum)
  m[84] = level; [hp, 25, 11, 12, 13, 14, 15].forEach((v, i) => w(m, 86 + i * 2, 2, v)); return m
}
class Ram {
  pages = new Map()
  page(a) { const k = a >>> 12; if (!this.pages.has(k)) this.pages.set(k, new Uint8Array(4096)); return this.pages.get(k) }
  get(a) { return this.pages.get(a >>> 12)?.[a & 4095] ?? 0 }
  put(a, bytes) { bytes.forEach((v, i) => (this.page(a + i)[(a + i) & 4095] = v)) }
  num(a, n, v) { const b = new Uint8Array(n); w(b, 0, n, v); this.put(a, b) }
  text(a, s) { this.put(a, new TextEncoder().encode(s)) }
}
/** Starts static/lua/nuzlocke-link.lua with a fake emulator. Lua 5.3 stands in for DeSmuME's 5.1 and mGBA's 5.4. */
function script(kind, ram) {
  const S = lauxlib.luaL_newstate(); lualib.luaL_openlibs(S); let out = null, reads = 0, peak = 0
  const fn = (name, f) => { lua.lua_pushcfunction(S, f); lua.lua_setglobal(S, L(name)) }
  const val = (a, n) => { let v = 0; for (let i = 0; i < n; i++) v += ram.get(a + i) * 2 ** (8 * i); return v }
  fn('_r', (S) => { reads++; lua.lua_pushnumber(S, val(lua.lua_tonumber(S, 1), lua.lua_tonumber(S, 2))); return 1 })
  fn('_s', (S) => { const a = lua.lua_tonumber(S, 1), n = lua.lua_tonumber(S, 2); peak = Math.max(peak, n); lua.lua_pushstring(S, Uint8Array.from({ length: n }, (_, i) => ram.get(a + i))); return 1 })
  fn('_w', (S) => { out = J(lua.lua_tostring(S, 1)); return 0 })
  const shim = kind === 'desmume'
    ? `memory={readbyte=function(a) return _r(a,1) end,readword=function(a) return _r(a,2) end,readdword=function(a) return _r(a,4) end,
       readbyterange=function(a,n) local s=_s(a,n) local t={} for i=1,n do t[i]=s:byte(i) end return t end} gui={register=function(f) _frame=f end} emu={}`
    : `local ud=setmetatable({},{}) local real=type type=function(x) if x==emu or x==callbacks or x==console then return x and "userdata" or "nil" end return real(x) end
       emu={read8=function(_,a) return math.floor(_r(a,1)) end,read16=function(_,a) return math.floor(_r(a,2)) end,read32=function(_,a) return math.floor(_r(a,4)) end,readRange=function(_,a,n) return _s(a,n) end,romSize=function() return ${ram.size ?? 0x400000} end}
       callbacks={add=function(_,n,f) assert(n=="frame") _frame=f end} console={log=function() end}`
  const run = (src) => { if (lauxlib.luaL_dostring(S, L(src))) throw new Error(J(lua.lua_tostring(S, -1))) }
  run(shim + `\nprint=function() end\nio.open=function() local b={} return {write=function(_,...) for _,v in ipairs({...}) do b[#b+1]=tostring(v) end end,close=function() _w(table.concat(b)) end} end`)
  run(fs.readFileSync('static/lua/nuzlocke-link.lua', 'utf8'))
  return { frames(n) { run(`for i=1,${n} do _frame() end`); return out }, get peak() { return peak } }
}
const SAVE = 0x02200000, PC = 0x02300000, HEAP = 0x02280000
function platinum(party, boxed = []) {
  const r = new Ram(); r.text(0x027ffe0c, 'CPUE'); r.num(0x02101d2c, 4, SAVE); r.num(0x021c0794, 4, PC)
  r.num(SAVE + 0xd094 - 8, 4, 6); r.num(SAVE + 0xd094 - 4, 4, party.length); party.forEach((m, i) => r.put(SAVE + 0xd094 + i * 236, m)); boxed.forEach(([i, m]) => r.put(PC + 0xcf44 + i * 136, m)); return r
}
const BID = { pid: 0xdeadbeef, species: 399, ability: 86, moves: [33, 4, 15, 0], item: 234 }
function battle(r, mine, foe) {
  r.num(0x0224a55a, 2, 0x2101); r.num(0x02000ba8, 4, HEAP); r.num(HEAP + 0x20, 4, HEAP + 0x1000)
  const base = HEAP + 0x1000, mons = base + 0x475b8; r.num(base + 0x4be5c - 4, 4, 1); r.put(base + 0x4be5c, foe)
  const act = (at, pid, species, t1, t2, ab, boost) => { const b = new Uint8Array(0xc0); w(b, 0, 2, species); w(b, 2, 2, 31); w(b, 12, 2, 4); b.fill(6, 0x18, 0x20); b[0x19] = boost; b[0x24] = t1; b[0x25] = t2; b[0x27] = ab; b[0x34] = 14; w(b, 0x4c, 4, 33); w(b, 0x50, 4, 45); w(b, 0x68, 4, pid); r.put(at, b) }
  act(mons, mine, 399, 0, 0, 86, 8); act(mons + 0xc0, 77, 74, 5, 4, 5, 6)
  r.num(mons - 11200, 4, 1); r.num(mons - 11136, 4, 1)
  for (let n = 1; n < 468; n++) { const at = mons - 10594 + n * 16; r.num(at + 2, 1, n === 4 ? 1 : 0); r.num(at + 3, 1, n === 4 ? 100 : 50); r.num(at + 4, 1, n === 4 ? 11 : n === 15 ? 12 : 0); r.num(at + 5, 1, 100); r.num(at + 6, 1, 15) }
}
const good = (text, slots) => { const r = decode(text, T, slots); assert.equal(r.ok, true, JSON.stringify(r)); return r.data }

test('DeSmuME: party with name, ability, IVs, EVs, nature, item, place', () => {
  const d = good(script('desmume', platinum([mon4(BID), mon4({ ...BID, pid: 7, species: 479, form: 2, nick: 'Wash' })])).frames(30), HACK_SLOTS['platinum-kaizo'])
  const m = d.party[0]
  assert.deepEqual([m.species, m.nickname, m.abilities, m.item, m.level, m.metLocation, m.status], ['bidoof', 'Bidoof', ['simple'], 'leftovers', 14, 'Route 201', 'brn'])
  assert.deepEqual(m.ivs, IV); assert.deepEqual(m.evs, EV); assert.equal(m.nature, ['Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty', 'Bold', 'Docile', 'Relaxed', 'Impish', 'Lax', 'Timid', 'Hasty', 'Serious', 'Jolly', 'Naive', 'Modest', 'Mild', 'Quiet', 'Bashful', 'Rash', 'Calm', 'Gentle', 'Sassy', 'Careful', 'Quirky'][0xdeadbeef % 25])
  assert.deepEqual(m.moves, ['tackle', 'water-ball', 'cut']); assert.deepEqual(m.stats, { hp: 45, atk: 30, def: 31, spe: 32, spa: 33, spd: 34 }); assert.equal(m.hp, 40)
  assert.equal(d.party[1].species, 'rotom-wash')
})
test('Platinum Kaizo changes the game code; the party position identifies it', () => {
  const r = platinum([mon4(BID)]); r.text(0x027ffe0c, 'JAK7'); assert.equal(good(script('desmume', r).frames(30)).party[0].species, 'bidoof')
  const other = new Ram(); other.text(0x027ffe0c, 'ZZZZ'); assert.equal(decode(script('desmume', other).frames(30), T).problem, 'unsupported-game')
})
test('every scramble order decodes, scrambled or not', () => {
  for (let i = 0; i < 32; i++) for (const open of [0, 3]) assert.equal(good(script('desmume', platinum([mon4({ ...BID, pid: ((i << 13) | 5) >>> 0, open })])).frames(30)).party[0]?.nickname, 'Bidoof', `order ${i} open ${open}`)
})
test('boxes are read in small slices and get a level from experience', () => {
  const s = script('desmume', platinum([mon4(BID)], [[0, mon4({ ...BID, pid: 9, party: false })], [539, mon4({ ...BID, pid: 10, party: false, nick: 'Last' })]]))
  assert.equal(good(s.frames(30)).boxes, null)
  const b = good(s.frames(60)).boxes; assert.equal(b.length, 2); assert(s.peak <= 4096); assert.deepEqual([b[0].level, b[1].nickname, b[1].slot, b[1].party], [14, 'Last', 539, false])
})
test('battle: foe, boosts, weather, screens and the game\'s own move data', () => {
  const r = platinum([mon4(BID)]); battle(r, BID.pid, mon4({ ...BID, pid: 77, species: 74, ability: 5, nick: 'Geodude' }))
  const d = good(script('desmume', r).frames(30), HACK_SLOTS['platinum-kaizo']), b = d.battle
  assert.equal(b.player[0].boosts.atk, 2); assert.equal(b.foe[0].species, 'geodude'); assert.deepEqual(b.foe[0].types, ['Rock', 'Ground']); assert.deepEqual(b.foe[0].evs, EV)
  assert.equal(b.weather, 'Rain'); assert.deepEqual([b.sides.player.reflect, b.sides.foe.reflect], [false, true])
  assert.deepEqual(d.gameMoves['water-ball'], { type: 'Water', power: 100, accuracy: 100, pp: 15, priority: 0, category: 'Special' }); assert.equal(d.gameMoves.cut.type, 'Grass')
})
const TYPE3 = 'Normal Fighting Flying Poison Ground Rock Bug Ghost Steel ? Fire Water Grass Electric Psychic Ice Dragon Dark'.split(' ')
/** A pretend cartridge: name lists and number tables like the real games', at the places given, so the script has to find them. */
function cartridge(r, code3, at = {}) {
  const put = (base, stride, list, pick) => list.forEach((v, i) => { const b = new Uint8Array(stride); [...pick(v)].slice(0, stride - 1).forEach((c, k) => (b[k] = code(T.gen3.chars, c))); b[Math.min(pick(v).length, stride - 1)] = 255; r.put(base + i * stride, b) })
  const title = (v) => (v ?? '?').split('-').map((p) => p[0].toUpperCase() + p.slice(1)).join(' ')
  r.text(0x080000ac, code3); r.num(0x080000b2, 1, 0x96)
  put(at.species ?? 0x08200000, 11, T.gen3.species, title); put(at.names ?? 0x08210000, 13, T.gen3.moves, title); put(at.abilities ?? 0x08220000, 13, T.gen3.abilities, title); put(at.items ?? 0x08230000, 44, T.gen3.items, title)
  const dex = new Map(T.dex.species.map((e) => [e[0], e])), mv = new Map(T.dex.moves.map((e) => [e[0], e]))
  T.gen3.species.forEach((n, i) => {
    const e = dex.get(n); if (!e) return
    const b = new Uint8Array(28), t = e[2].split('/').map((x) => Math.max(0, TYPE3.indexOf(x))), ab = e[4].filter((x) => x[0] !== '*').map((x) => Math.max(0, T.gen3.abilities.indexOf(x)))
    b.set([e[3][0], e[3][1], e[3][2], e[3][3], e[3][4], e[3][5], t[0], t[1] ?? t[0]]); b[19] = e[5] ?? 0; b[22] = ab[0]; b[23] = ab[1] ?? 0; r.put((at.stats ?? 0x08240000) + i * 28, b)
  })
  T.gen3.moves.forEach((n, i) => { const e = mv.get(n); if (e) r.put((at.moves ?? 0x0831c898) + i * 12, [0, e[2], n === 'cut' ? TYPE3.indexOf('Grass') : Math.max(0, TYPE3.indexOf(e[1])), e[3] ?? 0, e[4], 0, 0, e[6] & 255, 0, 0, 0, 0]) })
  return r
}
const ZIG = { pid: 12345, species: 288, moves: [33, 45, 15, 0] }
test('mGBA: Emerald party, with abilities and moves learned from the cartridge', () => {
  const r = cartridge(new Ram(), 'BPEE'); r.num(0x020244e9, 1, 1); r.put(0x020244ec, mon3(ZIG))
  const d = good(script('mgba', r).frames(240)), m = d.party[0]
  assert.deepEqual([m.species, m.nickname, m.abilities, m.item, m.level, m.metLocation], ['zigzagoon', 'ZIGGY', ['pickup'], 'leftovers', 9, 'Route 101']); assert.deepEqual(m.ivs, IV); assert.deepEqual(m.evs, EV)
  assert.equal(d.gameMoves.cut.type, 'Grass'); assert.equal(d.gameMoves.surf.type, 'Water'); assert.equal(d.gameSpecies.zigzagoon.baseStats.spe, 60)
})
test('mGBA: the event flags tell which items were taken', () => {
  const r = cartridge(new Ram(), 'BPEE'); r.num(0x020244e9, 1, 1); r.put(0x020244ec, mon3(ZIG)); r.num(0x03005d8c, 4, 0x02010000); r.num(0x02010000 + 0x1270 + 125, 1, 4)
  const { flags } = good(script('mgba', r).frames(240))
  assert.deepEqual([flags.at, flags.bytes.length, flags.bytes[125], flags.more], [0x1270, 0x12c, 4, null])
})
test('mGBA: Ruby and Sapphire keep the event flags at one fixed place', () => {
  const r = cartridge(new Ram(), 'AXVE'); r.num(0x03004350, 1, 1); r.put(0x03004360, mon3(ZIG)); r.num(0x02025734 + 0x1220 + 75, 1, 4)
  const { flags } = JSON.parse(script('mgba', r).frames(240))
  assert.deepEqual([flags.at, flags.d.length, parseInt(flags.d.slice(150, 152), 16), flags.more], [0x1220, 0x258, 4, undefined])
})
test('DeSmuME: the event flags and the badges of every DS game', () => {
  // where the first Pokemon, the flags and the badges were found in the running games
  const five = (code, first, flags, badges) => { const r = new Ram(); r.text(0x027ffe0c, code); r.num(0x02000024, 4, 0x02200000); r.num(first - 8, 4, 6); r.num(first - 4, 4, 1); return [r, flags, badges] }
  const pt = platinum([mon4(BID)]), G = SAVE + 0xd094 - 0xa0
  const hg = new Ram(); hg.text(0x027ffe0c, 'IPKE'); hg.num(0x02000ba8, 4, HEAP); hg.num(HEAP + 0x20, 4, HEAP + 0x1000); hg.num(HEAP + 0x10a0, 4, 6); hg.num(HEAP + 0x10a4, 4, 1); hg.put(HEAP + 0x10a8, mon4(BID))
  const H = HEAP + 0x1010, all = [[pt, G + 0xfec, [G + 0x82]], [hg, H + 0x10c4, [H + 0x7e, H + 0x83]],
    five('IRBO', 0x022349b4, 0x022349b4 + 0x7574, [0x022349b4 + 0x83fc]), five('IRAO', 0x022349d4, 0x022349d4 + 0x7574, [0x022349d4 + 0x83fc]),
    five('IREO', 0x02219728, 0x02219728 + 0x7456, [0x02219728 + 0x82fc]), five('IRDO', 0x02219728, 0x02219728 + 0x7456, [0x02219728 + 0x82fc])]
  for (const [i, [r, flags, badges]] of all.entries()) {
    r.num(flags + 125, 1, 4); badges.forEach((b) => r.num(b, 1, 7))
    const { flags: f } = JSON.parse(script('desmume', r).frames(60))
    assert.deepEqual([f.at, f.badges, parseInt(f.d.slice(250, 252), 16)], [0, 3 * badges.length, 4], `game ${i}`)
  }
  assert.deepEqual([good(script('desmume', pt).frames(60)).flags.badges, good(script('desmume', pt).frames(60)).flags.bytes[125]], [3, 4])
})
const SB = { trainer: 0x02008000, places: 0x02009000, boxes: 0x0200d000 }
const pointers = (r) => { r.num(0x03004000, 4, SB.places); r.num(0x03004004, 4, SB.trainer); r.num(0x03004008, 4, SB.boxes) }
test('mGBA: a rebuilt hack keeps everything somewhere else; party and boxes are found', () => {
  const r = cartridge(new Ram(), 'ZZZZ', { moves: 0x08300010 }); r.size = 0x1000000; pointers(r)
  r.put(0x02031234, mon3(ZIG)); r.put(SB.places + 0x238, mon3({ ...ZIG, nick: 'OLD' })); r.put(SB.boxes + 4 + 80 * 419, mon3({ ...ZIG, pid: 9, nick: 'LAST' }).slice(0, 80))
  const d = good(script('mgba', r).frames(600))
  assert.deepEqual(d.party.map((m) => [m.nickname, m.species, m.level]), [['ZIGGY', 'zigzagoon', 9]]); assert.deepEqual(d.boxes.map((m) => [m.nickname, m.slot, m.level]), [['LAST', 419, 9]])
})
/** Elite Redux since 2.5: numbers packed bit by bit. */
function bare({ pid, species, moves, ability = 1, nature = 3, nick = 'ZIGGY', level = 9, item = 200, box = false }) {
  const m = new Uint8Array(76), set = (bit, n, v) => { for (let i = 0; i < n; i++) if (Math.floor(v / 2 ** i) & 1) m[(bit + i) >> 3] |= 1 << ((bit + i) & 7) }
  w(m, 0, 4, pid); w(m, 4, 4, 0x12345678); set(64, 11, moves[0]); set(75, 21, 729); set(96, 11, moves[1]); set(107, 11, moves[2]); set(118, 8, 201); set(144, 11, moves[3]); w(m, 16, 2, species); set(160, 10, item); set(170, 5, nature); set(190, 2, ability); set(179, 7, 3)
  ;['hp', 'atk', 'def', 'spe', 'spa', 'spd'].forEach((k, i) => (m[24 + i] = EV[k])); m[30] = 16; [...nick].forEach((c, i) => (m[38 + i] = code(T.gen3.chars, c))); m[38 + nick.length] = 255
  if (box) return m.slice(0, 52)
  m[60] = level; m[61] = 255; [20, 25, 11, 12, 13, 14, 15].forEach((v, i) => w(m, 62 + i * 2, 2, v)); return m
}
test('mGBA: Elite Redux packs its Pokemon differently', () => {
  const r = cartridge(new Ram(), 'BPEE', { moves: 0x08300010 }); r.size = 0x1000000; pointers(r)
  const mine = { ...ZIG, moves: [33, 45, 15, 150] }; r.put(0x02031234, bare(mine)); r.put(0x02031234 + 76 * 6, bare({ ...mine, pid: 77, species: 4, nick: 'FOE' })); r.put(SB.boxes + 4 + 52 * 779, bare({ ...mine, pid: 9, nick: 'LAST', box: true }))
  const fight = (at, pid, species, nick, drop) => { const b = new Uint8Array(0x60); w(b, 0, 4, pid); w(b, 12, 4, 0x12345678); w(b, 16, 2, species); [11, 12, 13, 14, 15].forEach((v, i) => w(b, 18 + i * 2, 2, v)); w(b, 28, 2, 15); [53, 9, 66, 0].forEach((v, i) => w(b, 36 + i * 2, 2, v)); w(b, 44, 2, 17); w(b, 46, 2, 25); b.fill(6, 50, 58); b[51] = 6 - drop; b[58] = b[59] = b[60] = 0; b[65] = 9; [...nick].forEach((c, i) => (b[67 + i] = code(T.gen3.chars, c))); b[67 + nick.length] = 255; r.put(at, b) }
  fight(0x0201c000, ZIG.pid, 288, 'ZIGGY', 1); fight(0x0201c060, 77, 4, 'FOE', 0)
  const d = good(script('mgba', r).frames(600)), m = d.party[0], b = d.battle
  assert.deepEqual([m.species, m.nickname, m.nature, m.level, m.moves, m.item], ['zigzagoon', 'ZIGGY', 'Adamant', 9, ['tackle', 'growl', 'cut', 'splash'], 'leftovers']); assert.deepEqual(m.evs, EV)
  assert.deepEqual([b.player[0].boosts.atk, b.player[0].hp, b.player[0].abilities, b.foe[0].species], [-1, 17, ['pickup', 'static', 'blaze'], 'charmander'])
  assert.deepEqual([m.friendship, d.boxes[0].friendship], [201, 201])
  assert.deepEqual(d.boxes.map((x) => [x.nickname, x.slot, x.level]), [['LAST', 779, 9]])
})
test('mGBA: SuperMarioMon keeps its creatures behind a gap, renames places and puts the other team further on', () => {
  const r = cartridge(new Ram(), 'BPEE', { moves: 0x08300010 }); r.size = 0x1000000; pointers(r)
  const text = (at, s) => r.put(at, Uint8Array.from([...[...s].map((c) => code(T.gen3.chars, c)), 255]))
  const own = (n, s, type) => { text(0x08200000 + n * 11, s); r.put(0x08240000 + n * 28, Uint8Array.from([60, 75, 55, 40, 35, 35, type, type])) }
  own(906, 'PIRANHA P.', 12); for (let n = 907; n < 1016; n++) own(n, 'X', 0); for (let n = 1016; n < 1019; n++) own(n, 'VIRUS', 15)
  for (let i = 0; i < 213; i++) { r.put(0x08600000 + i * 8, Uint8Array.from(i === 212 ? [8, 4, 1, 1] : [0, 0, 1, 1])); r.num(0x08600004 + i * 8, 4, 0x08610000 + i * 24); text(0x08610000 + i * 24, i === 16 ? 'WORLD 1-1' : 'ROUTE 1') }
  const party = 0x02031234, foe = party + 1800, mine = mon3({ ...ZIG, species: 906 }), his = mon3({ ...ZIG, pid: 78, species: 1017, nick: 'FOE' })
  his[90] = 21
  const fight = (at, m, species) => { const b = new Uint8Array(0x60); w(b, 0, 2, species); b.set(m.slice(90, 100), 2); b.fill(6, 0x18, 0x20); b.set(m.slice(0, 4), 0x4c); r.put(at, b) }
  r.put(party, mine); r.put(foe, his); fight(0x0201c000, mine, 906); fight(0x0201c060, his, 1017)
  const file = script('mgba', r).frames(600), d = good(file)
  assert.deepEqual([d.party[0].species, d.party[0].metLocation], ['piranha-plant', 'World 1-1']); assert.deepEqual(d.gameSpecies['piranha-plant'].types, ['Grass'])
  assert.equal(d.gameSpecies['fever-virus'].types[0], 'Ice'); assert.equal(JSON.parse(file).battle.enemy.d.slice(0, 8), '4e000000', 'the other team, 1800 bytes on')
})
test('GBA names: Psyduck and Golduck written over each other are put right, HP moves are Hidden Power', () => {
  const r = cartridge(new Ram(), 'BPEE'), text = (at, s) => r.put(at, Uint8Array.from([...[...s].map((c) => code(T.gen3.chars, c)), 255]))
  r.num(0x020244e9, 1, 1); r.put(0x020244ec, mon3({ ...ZIG, species: 54, moves: [6, 33, 0, 0] })); text(0x08200000 + 54 * 11, 'Golduck'); text(0x08200000 + 55 * 11, 'Psyduck'); text(0x08210000 + 6 * 13, 'Hp Ice')
  const d = good(script('mgba', r).frames(240)); assert.equal(d.party[0].species, 'psyduck'); assert.equal(d.party[0].moves[0], 'hidden-power-ice'); assert.equal(d.gameSpecies.golduck.baseStats.hp, 80)
})
test('unsupported or moved games say so and never show wrong Pokemon', () => {
  const r = new Ram(); r.text(0x080000ac, 'BPEE'); assert.equal(decode(script('mgba', r).frames(30), T).problem, 'unsupported-game')
  const bad = mon4(BID); bad[20] ^= 1; assert.equal(decode(script('desmume', platinum([bad])).frames(30), T).problem, 'unreadable')
  const title = new Ram(); title.text(0x027ffe0c, 'CPUE'); assert.equal(decode(script('desmume', title).frames(30), T).problem, 'no-game')
})
test('experience curves', () => { assert.equal(levelFromExp(0, 14 ** 3 - 1), 13); assert.equal(levelFromExp(5, 1250000), 100); assert.equal(levelFromExp(3, 1059860), 100); assert.equal(levelFromExp(4, 799999), 99); assert.equal(levelFromExp(1, 600000), 100); assert.equal(levelFromExp(2, 1640000), 100) })
test('merge: places by route, keeps the dead dead, follows evolution, reports the rest', () => {
  const areas = [{ id: 'route-201', name: 'Route 201', pools: [] }, { id: 'lake', name: 'Lake Verity', pools: [] }]
  const [a] = good(script('desmume', platinum([mon4(BID)])).frames(30)).party
  let r = mergeLinked({}, [a], areas, newMon); assert.deepEqual(r.added, ['route-201']); assert.equal(r.mons['route-201'].source, 'link'); assert.deepEqual(r.mons['route-201'].abilities, ['simple'])
  assert.deepEqual(mergeLinked(r.mons, [a], areas, newMon).updated, [])
  r = mergeLinked(r.mons, [{ ...a, species: 'bibarel', hp: 0 }], areas, newMon); assert.equal(r.mons['route-201'].species, 'bibarel'); assert.deepEqual(r.fainted, ['route-201'])
  const dead = { 'route-201': { ...r.mons['route-201'], status: 'dead' } }; assert.deepEqual(mergeLinked(dead, [{ ...a, level: 50 }], areas, newMon).mons, dead)
  assert.equal(mergeLinked(r.mons, [{ ...a, personality: 1, nickname: 'Two' }], areas, newMon).unplaced.length, 1)
  const manual = { 'route-201': { ...newMon('route-201'), species: 'bidoof', status: 'captured' } }; assert.equal(mergeLinked(manual, [a], areas, newMon).mons['route-201'].personality, a.personality)
})
test('friendship: read in DS and GBA games, party and boxes, and kept up to date', () => {
  const ds = good(script('desmume', platinum([mon4(BID)], [[3, mon4({ ...BID, pid: 5, party: false })]])).frames(200))
  assert.deepEqual([ds.party[0].friendship, ds.boxes[0].friendship], [77, 77])
  const areas = [{ id: 'route-201', name: 'Route 201' }], [a] = ds.party
  let r = mergeLinked({}, [a], areas, newMon); assert.equal(r.mons['route-201'].friendship, 77)
  r = mergeLinked(r.mons, [{ ...a, friendship: 0 }], areas, newMon); assert.deepEqual([r.updated, r.mons['route-201'].friendship], [['route-201'], 0])
  // The encounter row writes without empty values; what the link then writes must be the same, or the two overwrite each other for ever
  const row = nonnull(toSave(r.mons['route-201'], 'route-201', { id: 1, alias: 'bidoof' })), saved = toMons({ 'route-201': row })
  const again = mergeLinked(saved, [{ ...a, friendship: 0 }], areas, newMon).mons['route-201']
  assert.deepEqual(nonnull(toSave(again, 'route-201', { old: row, alias: 'bidoof' })), toSave(again, 'route-201', { old: row, alias: 'bidoof' })); assert.equal(row.friendship, 0)
  const gba = new Ram(); cartridge(gba, 'BPEE'); gba.num(0x020244e9, 1, 1); gba.put(0x020244ec, mon3(ZIG))
  assert.equal(good(script('mgba', gba).frames(200)).party[0].friendship, 66)
  const { friendship: _, ...unknown } = a; assert.equal(mergeLinked(saved, [unknown], areas, newMon).mons['route-201'].friendship, 0, 'where a game does not say, the old number stays')
})
test('merge: the first partner goes to the starter row, not to the town it was given in', () => {
  const areas = [{ id: 'Starter', name: 'Starter' }, { id: 'Aspertia City', name: 'Aspertia City' }, { id: 'Route 20', name: 'Route 20' }]
  const [a] = good(script('desmume', platinum([mon4(BID)])).frames(30)).party
  const osha = { ...a, personality: 5, species: 'oshawott', nickname: 'Otto', metLocation: 'Aspertia City', metLevel: 5 }
  const starter = { id: 'Starter', rank: (l, at) => +(/oshawott|dewott/.test(l.species) && at !== 'Route 20'), same: (a, b) => a === b || /oshawott|dewott/.test(a) && /oshawott|dewott/.test(b) }
  const run = (mons, linked) => mergeLinked(mons, linked, areas, newMon, starter)
  let r = run({}, [osha]); assert.deepEqual(Object.keys(r.mons), ['Starter'])
  assert.deepEqual(run(r.mons, [osha]).mons, r.mons)
  const later = run(r.mons, [osha, { ...osha, personality: 6 }]); assert.equal(later.mons.Starter.personality, 5); assert.equal(later.mons['Aspertia City'].personality, 6)
  const old = mergeLinked({}, [osha], areas, newMon).mons; assert.deepEqual(Object.keys(run(old, [osha]).mons), ['Aspertia City'], 'a saved one stays')
  assert.deepEqual(Object.keys(run({}, [{ ...osha, metLocation: 'Route 20' }]).mons), ['Route 20'], 'caught where it lives')
  const own = { Starter: { ...newMon(), species: 'tepig', status: 'captured' } }; assert.equal(run(own, [osha]).mons.Starter.species, 'tepig', 'what the player wrote stays')
  const hand = run({ Starter: { ...newMon(), species: 'oshawott', status: 'captured' } }, [{ ...osha, species: 'dewott' }]).mons
  assert.deepEqual([Object.keys(hand), hand.Starter.species, hand.Starter.personality], [['Starter'], 'dewott', 5], 'chosen by hand first, then connected')
})
test('merge: a new catch is added, and level, moves, EVs and real stats follow the game', () => {
  const areas = [{ id: 'route-201', name: 'Route 201' }, { id: 'lake', name: 'Lake Verity' }]
  const [a] = good(script('desmume', platinum([mon4(BID)])).frames(30)).party
  const caught = { ...a, personality: 9, species: 'starly', nickname: 'Star', metLocation: 'Lake Verity', party: false, stats: undefined }
  let r = mergeLinked({}, [a], areas, newMon); assert.deepEqual(r.mons['route-201'].stats, a.stats)
  r = mergeLinked(r.mons, [a, caught], areas, newMon); assert.deepEqual(r.added, ['lake']); assert.equal(r.mons.lake.stats, undefined)
  const up = { ...a, level: 15, moves: ['tackle', 'rollout'], evs: { ...a.evs, hp: 6 }, stats: { ...a.stats, hp: 48 } }
  r = mergeLinked(r.mons, [up, caught], areas, newMon); const m = r.mons['route-201']
  assert.deepEqual([m.level, m.moves, m.evs.hp, m.stats.hp], [15, ['tackle', 'rollout'], 6, 48])
  const boxed = { ...up, party: false, stats: undefined }
  assert.equal(mergeLinked(r.mons, [boxed], areas, newMon).mons['route-201'].stats.hp, 48, 'put away unchanged')
  assert.equal(mergeLinked(r.mons, [{ ...boxed, level: 16 }], areas, newMon).mons['route-201'].stats, undefined, 'old numbers never stay')
})
test('watch: skips half-written files, reports live and waiting', async () => {
  const text = script('desmume', platinum([mon4(BID)])).frames(30); let body = text.slice(0, 50), mod = 1; const log = []
  const s = await watch({ getFile: async () => ({ lastModified: mod, text: async () => body }) }, { gameId: 'platinum-kaizo', onData: (d) => log.push(d.party[0].nickname), onStatus: (x) => log.push(x.state) }, 5)
  await new Promise((r) => setTimeout(r, 40)); assert(!log.includes('Bidoof')); body = text; mod = Date.now(); await new Promise((r) => setTimeout(r, 40)); s.stop()
  assert.deepEqual(log.slice(-2), ['Bidoof', 'live'])
})
test('a 58-byte boxed Pokemon: moves of 10 bits, then EVs, place and IVs', () => {
  const m = new Uint8Array(58), moves = [230, 16, 1005, 450]
  let bits = 0n; moves.forEach((v, i) => (bits |= BigInt(v) << BigInt(i * 10))); for (let i = 0; i < 5; i++) m[39 + i] = Number((bits >> BigInt(i * 8)) & 255n)
  w(m, 28, 2, 415); w(m, 32, 4, 923); m[37] = 70; [0, 0, 2, 1, 0, 1].forEach((v, i) => (m[44 + i] = v)); m[51] = 136; w(m, 54, 4, ivWord(IV) + 2 ** 31)
  const b = small(new DataView(m.buffer)), at = (o) => b.getUint16(o, true)
  assert.deepEqual([at(0), b.getUint32(4, true), b.getUint8(9)], [415, 923, 70])
  assert.deepEqual([12, 14, 16, 18].map(at), moves)
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((i) => b.getUint8(24 + i)), [0, 0, 2, 1, 0, 1])
  assert.equal(b.getUint8(37), 136); assert.equal(b.getUint32(40, true), ivWord(IV) + 2 ** 31)
})
