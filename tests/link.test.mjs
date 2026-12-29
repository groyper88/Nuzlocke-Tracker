// Runs the real Lua script against a fake game: a memory image built here with the games' own scrambling, then read back through the decoder.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import fs from 'node:fs'
import fengari from 'fengari'
import { decode, levelFromExp } from '../src/link/decode.ts'
import { HACK_SLOTS } from '../src/link/hacks.ts'
import { mergeLinked } from '../src/link/merge.ts'
import { watch } from '../src/link/connect.ts'
import { newMon } from '../src/lib/utils/live-save.js'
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
  w(blk.A, 0, 2, species); w(blk.A, 2, 2, item); w(blk.A, 8, 4, exp); blk.A[13] = ability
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
  w(blk.A, 0, 2, species); w(blk.A, 2, 2, 200); w(blk.A, 4, 4, 729); moves.forEach((v, i) => w(blk.B, i * 2, 2, v))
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
       emu={read8=function(_,a) return math.floor(_r(a,1)) end,read16=function(_,a) return math.floor(_r(a,2)) end,read32=function(_,a) return math.floor(_r(a,4)) end,readRange=function(_,a,n) return _s(a,n) end}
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
  const other = new Ram(); other.text(0x027ffe0c, 'IRBO'); assert.equal(decode(script('desmume', other).frames(30), T).problem, 'unsupported-game')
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
test('mGBA: Emerald party, with the ability looked up in the game\'s own species table', () => {
  const r = new Ram(); r.text(0x080000ac, 'BPEE'); r.num(0x020244e9, 1, 1); r.put(0x020244ec, mon3({ pid: 12345, species: 288, moves: [33, 45, 0, 0], alt: 1 }))
  for (let n = 1; n < 355; n++) { const at = 0x0831c898 + n * 12; r.num(at + 1, 1, 40); r.num(at + 2, 1, n === 15 ? 12 : 0); r.num(at + 3, 1, 100); r.num(at + 4, 1, 35) }
  const sp = 0x083203cc + 288 * 28; [38, 30, 41, 60, 30, 41, 0, 0].forEach((v, i) => r.num(sp + i, 1, v)); r.num(sp + 22, 1, 53); r.num(sp + 23, 1, 82 - 5)
  const d = good(script('mgba', r).frames(30)), m = d.party[0]
  assert.deepEqual([m.species, m.nickname, m.abilities, m.item, m.level, m.metLocation], ['zigzagoon', 'ZIGGY', [T.gen3.abilities[77]], 'leftovers', 9, 'Route 101']); assert.deepEqual(m.ivs, IV); assert.deepEqual(m.evs, EV)
  assert.equal(d.gameMoves.cut.type, 'Grass'); assert.equal(d.gameSpecies.zigzagoon.baseStats.spe, 60)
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
test('watch: skips half-written files, reports live and waiting', async () => {
  const text = script('desmume', platinum([mon4(BID)])).frames(30); let body = text.slice(0, 50), mod = 1; const log = []
  const s = await watch({ getFile: async () => ({ lastModified: mod, text: async () => body }) }, { gameId: 'platinum-kaizo', onData: (d) => log.push(d.party[0].nickname), onStatus: (x) => log.push(x.state) }, 5)
  await new Promise((r) => setTimeout(r, 40)); assert(!log.includes('Bidoof')); body = text; mod = Date.now(); await new Promise((r) => setTimeout(r, 40)); s.stop()
  assert.deepEqual(log.slice(-2), ['Bidoof', 'live'])
})
