// Runs the real 3DS helper against a fake Azahar: a UDP server with a made-up game in memory, scrambled the way the games do it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import dgram from 'node:dgram'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { decode } from '../src/link/decode.ts'
import { GAMES, start } from '../static/3ds/nuzlocke-link-3ds.mjs'
const T = JSON.parse(fs.readFileSync('src/link/tables.json'))
const ORDER = 'ABCD ABDC ACBD ACDB ADBC ADCB BACD BADC BCAD BCDA BDAC BDCA CABD CADB CBAD CBDA CDAB CDBA DABC DACB DBAC DBCA DCAB DCBA'.split(' ')
const IV = { hp: 31, atk: 5, def: 12, spa: 30, spd: 7, spe: 19 }, EV = { hp: 4, atk: 252, def: 0, spa: 1, spd: 2, spe: 200 }
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
const scramble = (b, from, to, key) => { for (let i = from; i < to; i += 2) { key = (Math.imul(key, 0x41c64e6d) + 0x6073) >>> 0; b.writeUInt16LE(b.readUInt16LE(i) ^ (key >>> 16), i) } }

function mon({ key, pid = key ^ 0x5555, num, ability, nature = 3, form = 0, moves, item = 0, nick, level = 30, exp = 27000, hp = 80, max = 90, met = 18, sick = 0, egg = 0, traded = 0 }) {
  const p = Buffer.alloc(232), out = Buffer.alloc(484)
  p.writeUInt16LE(num, 8); p.writeUInt16LE(item, 0xa); p.writeUInt32LE(exp, 0x10); p[0x14] = ability; p.writeUInt32LE(pid >>> 0, 0x18); p[0x1c] = nature; p[0x1d] = form << 3
  ;['hp', 'atk', 'def', 'spe', 'spa', 'spd'].forEach((k, i) => (p[0x1e + i] = EV[k]))
  p.write(nick, 0x40, 'utf16le'); moves.forEach((m, i) => p.writeUInt16LE(m, 0x5a + i * 2))
  p.writeUInt32LE((IV.hp + IV.atk * 32 + IV.def * 1024 + IV.spe * 32768 + IV.spa * 2 ** 20 + IV.spd * 2 ** 25 + egg * 2 ** 30) >>> 0, 0x74)
  p.writeUInt16LE(met, 0xda); p[0xdd] = 5 | 128; p[0xca] = 91; p[0xa2] = 55; p[0x93] = traded
  let sum = 0
  for (let i = 8; i < 232; i += 2) sum = (sum + p.readUInt16LE(i)) & 0xffff
  p.copy(out, 0, 0, 8); out.writeUInt32LE(key, 0); out.writeUInt16LE(sum, 6)
  ;[...ORDER[((key >>> 13) & 31) % 24]].forEach((k, i) => p.copy(out, 8 + i * 56, 8 + 'ABCD'.indexOf(k) * 56, 64 + 'ABCD'.indexOf(k) * 56))
  scramble(out, 8, 232, key)
  out.writeUInt32LE(sick, 344); out[348] = level; [hp, max, 41, 42, 43, 44, 45].forEach((v, i) => out.writeUInt16LE(v, 352 + i * 2))
  scramble(out, 344, 372, key)
  return out
}
const LAYOUT = { 6: { len: 580, sick: 0x18, gap: 4, stats: 0xee, types: 0xf8, boosts: 0xfc, moves: 0x10e, ability: 0x146, form: 0x14b }, 7: { len: 816, sick: 0x20, gap: 8, stats: 0x1d2, types: 0x1dc, boosts: 0x1e2, moves: 0x1f4, ability: 0x22c, form: 0x231 } }
function fighter(gen, { num, slot, level = 30, hp = 80, max = 90, ability, moves, types, form = 0, boosts = [0, 0, 0, 0, 0, 0, 0], sick = 0, sent = 0, stats = [101, 102, 103, 104, 105] }) {
  const L = LAYOUT[gen], b = Buffer.alloc(L.len)
  b.writeUInt32LE(27000, 0); b.writeUInt16LE(num, 4); b.writeUInt16LE(max, 6); b.writeUInt16LE(hp, 8); b[0x10] = level; b[0x11] = slot
  for (let i = 0; i < 5; i++) b[L.sick + i * L.gap] = gen === 7 ? 248 : 0
  if (sick) b[L.sick + (sick - 1) * L.gap] = 1
  stats.forEach((v, i) => b.writeUInt16LE(v, L.stats + i * 2)); types.forEach((v, i) => (b[L.types + i] = v)); boosts.forEach((v, i) => (b[L.boosts + i] = v + 6))
  moves.forEach((m, i) => b.writeUInt16LE(m, L.moves + i * 14)); b[L.ability] = ability; b[L.form] = form
  if (gen === 6) b.writeUInt16LE(sent, 0x152)
  return b
}
async function azahar(title) {
  const pages = new Map(), sock = dgram.createSocket('udp4'), fake = { title, wrong: 0, chosen: 0 }
  const byte = (a) => pages.get(a >>> 12)?.[a & 4095] ?? 0
  fake.put = (at, b) => b.forEach((v, i) => { const k = (at + i) >>> 12; if (!pages.has(k)) pages.set(k, new Uint8Array(4096)); pages.get(k)[(at + i) & 4095] = v })
  sock.on('message', (m, from) => {
    const [ver, id, type, , a, n] = Array.from({ length: 6 }, (_, i) => m.readUInt32LE(i * 4))
    if (ver !== 2 || n > 32768 && type === 1) { fake.wrong++; return }
    let data = Buffer.alloc(0)
    if (type === 1) data = Buffer.from({ length: n }, 0).map((_, i) => byte(a + i))
    if (type === 3) {
      data = Buffer.alloc(44); data.writeUInt32LE(2, 0)
      data.writeUInt32LE(5, 4); data.writeBigUInt64LE(0x0004013000001502n, 8)
      data.writeUInt32LE(41, 24); data.writeBigUInt64LE(BigInt('0x' + fake.title), 28)
    }
    if (type === 4) fake.chosen = n
    const head = Buffer.alloc(16); [2, id, type, data.length].forEach((v, i) => head.writeUInt32LE(v, i * 4))
    sock.send(Buffer.concat([head, data]), from.port, from.address)
  })
  await new Promise((ok) => sock.bind(0, '127.0.0.1', ok))
  fake.port = sock.address().port; fake.close = () => sock.close()
  return fake
}
async function run(title, body) {
  const game = await azahar(title), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'link3ds-')), said = []
  const link = start({ dir, port: game.port, tick: 20, say: (s) => said.push(s) })
  /** Waits until the tracker sees what is expected; fails with what it saw last. */
  const until = async (ok) => {
    let r
    for (let i = 0; i < 200; i++) {
      await wait(25)
      try { r = decode(fs.readFileSync(link.file, 'utf8'), T) } catch { continue }
      if (ok(r)) return r
    }
    assert.fail('never came: ' + JSON.stringify(r, null, 1)?.slice(0, 3000))
  }
  try { await body(game, until, said); assert.equal(game.wrong, 0) } finally { link.stop(); game.close(); fs.rmSync(dir, { recursive: true }) }
}
const num = (g, s) => T[g].species.indexOf(s), mv = (g, s) => T[g].moves.indexOf(s), ab = (g, s) => T[g].abilities.indexOf(s)
const fill = (b, n) => Buffer.concat([b, ...Array(n).fill(0).map(() => Buffer.alloc(b.length))])

for (const [title, g] of Object.entries(GAMES)) {
  const gen = ['xy', 'oras'].includes(g.family) ? 6 : 7, k = 'gen' + gen
  const absol = { num: num(k, 'absol'), ability: ab(k, 'pressure'), moves: ['bite', 'swords-dance'].map((m) => mv(k, m)) }
  const aggron = { num: num(k, 'aggron'), ability: ab(k, 'sturdy'), moves: ['iron-head'].map((m) => mv(k, m)) }
  assert.ok(absol.num > 0 && absol.ability > 0 && absol.moves.every((m) => m > 0) && aggron.moves[0] > 0)
  for (const at of g.party) test(`3DS ${g.code} (party at ${at.toString(16)}): party, boxes, a battle and its end`, () => run(title, async (game, until) => {
    game.put(at, mon({ key: 0x12345678, ...absol, nick: 'Doom♂', sick: 4 })); game.put(at + 484, mon({ key: 0x9abcdef1, ...aggron, nick: 'Tank', traded: 1 }))
    for (let i = 2; i < 6; i++) game.put(at + i * 484, Buffer.alloc(484))
    const box = g.boxesAt ?? at + g.boxes
    game.put(box + 31 * 232, mon({ key: 0x77777777, ...aggron, nick: 'Boxed' }).subarray(0, 232))
    let r = await until((r) => r.ok && r.data.boxes?.length === 1)
    assert.equal(game.chosen, 41)
    const m = r.data.party[0]
    assert.equal(r.data.party.length, 2)
    assert.deepEqual([m.species, m.nickname, m.nature, m.abilities, m.moves, m.level, m.hp, m.status, m.metLevel], ['absol', 'Doom♂', 'Adamant', ['pressure'], ['bite', 'swords-dance'], 30, 80, 'brn', 5])
    assert.deepEqual(r.data.party.map((x) => x.friendship), [91, 55], 'a traded one has its own number')
    assert.deepEqual(m.ivs, IV); assert.deepEqual(m.evs, EV); assert.deepEqual(m.stats, { hp: 90, atk: 41, def: 42, spe: 43, spa: 44, spd: 45 })
    assert.deepEqual([r.data.boxes[0].nickname, r.data.boxes[0].slot, r.data.boxes[0].level], ['Boxed', 31, r.data.boxes[0].level]); assert.equal(r.data.battle, null)

    // A trainer with two Pokemon; you have sent out your second one, boosted
    const mine = [fighter(gen, { ...absol, slot: 0, types: [16, 16], sent: 0 }), fighter(gen, { ...aggron, slot: 1, types: [8, 5], boosts: [2, -1, 0, 0, 0, 0, 0], sick: 1, sent: 2 })]
    const foe = { num: num(k, 'gardevoir'), ability: ab(k, 'trace'), moves: [mv(k, 'moonblast')], max: 77, hp: 50, level: 31 }
    const theirs = [fighter(gen, { ...foe, slot: 12, types: [13, 17], sent: 0 }), fighter(gen, { ...absol, slot: 13, types: [16, 16], sent: 10000 })]
    const blocks = gen === 6 ? Buffer.concat([...mine, ...theirs, ...mine, ...theirs]) : Buffer.concat([...mine, Buffer.alloc(816 * 10), ...theirs])
    game.put(g.battle.at(gen === 6 ? 1 : 0), fill(blocks, 0))
    game.put(g.on.at, Buffer.from([aggron.num & 255, aggron.num >> 8])); game.put(g.on.at + g.on.step, Buffer.from([foe.num & 255, foe.num >> 8]))
    game.put(g.foes.at(-1) + 0x120, mon({ key: 0x31415926, ...foe, nick: 'Gardevoir' })) // not quite at the usual place
    if (g.flag) game.put(g.flag, Buffer.from([1]))
    r = await until((r) => r.ok && r.data.battle?.foe[0]?.personality)
    const [a] = r.data.battle.player, [f] = r.data.battle.foe
    assert.equal(r.data.battle.player.length + r.data.battle.foe.length, 2)
    assert.deepEqual([a.species, a.nickname, a.types, a.boosts.atk, a.boosts.def, a.status, a.stats.atk], ['aggron', 'Tank', ['Steel', 'Rock'], 2, -1, 'par', 101])
    assert.deepEqual([f.species, f.types, f.abilities, f.moves, f.hp, f.level, f.status, f.ivs], ['gardevoir', ['Psychic', 'Fairy'], ['trace'], ['moonblast'], 50, 31, '', IV])
    assert.deepEqual(f.stats, { hp: 77, atk: 101, def: 102, spa: 103, spd: 104, spe: 105 })
    assert.equal(r.data.battle.manualField, true)

    // It mega evolves, then the battle ends. The older games leave everything in memory and only update the party.
    const slot = g.battle.at(gen === 6 ? 1 : 0) + LAYOUT[gen].len
    game.put(slot, fighter(gen, { ...aggron, slot: 1, types: [8, 8], form: 1, sent: 2 }))
    r = await until((r) => r.data.battle?.player[0].species === 'aggron-mega')
    assert.deepEqual(r.data.battle.player[0].types, ['Steel'])
    await wait(200)
    if (g.flag) game.put(g.flag, Buffer.from([0]))
    else game.put(at, mon({ key: 0x12345678, ...absol, nick: 'Doom♂', hp: 12 }))
    await until((r) => r.ok && !r.data.battle)
  }))
}
test('3DS: another game and a game with no save loaded yet are handled', async () => {
  await run('0004000000030800', async (game, until, said) => {
    assert.deepEqual(await until((r) => !r.ok), { ok: false, problem: 'unsupported-game', code: '0004000000030800' })
    assert.ok(said.some((s) => s.includes('not supported')))
    game.title = '0004000000164800'
    assert.equal((await until((r) => r.problem === 'no-game')).code, 'BND')
  })
})
