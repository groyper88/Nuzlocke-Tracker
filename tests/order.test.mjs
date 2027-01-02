// Who goes first and which moves have priority, on the built game files
import assert from 'node:assert/strict'
import { test } from 'node:test'
import fs from 'node:fs'
import { priorityOf, turnOrder } from '../src/calc/order.ts'
const G = (id) => JSON.parse(fs.readFileSync(`static/games/${id}.json`, 'utf8'))
const hg = G('heartgold'), er = G('elite-redux'), N = ['A', 'B'], IV = (spe) => ({ hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe })
const mon = (species, x = {}) => ({ species, level: 50, nature: 'Hardy', ivs: IV(31), evs: { spe: 0 }, ...x })
const prio = (g, move, abilities = [], target = null, x = {}) => priorityOf(g, { species: 'pidgey', level: 20, abilities, ...x }, target, move)

test('the faster Pokemon goes first, and equal Speed is a coin flip', () => {
  const o = turnOrder(hg, [mon('chikorita'), mon('pidgeotto')], N)
  assert.deepEqual([o.first, o.sure, o.speeds], [1, true, [65, 91]])
  const t = turnOrder(hg, [mon('chikorita'), mon('chikorita')], N); assert.deepEqual([t.first, t.sure], [null, true])
})
test('unknown IVs are not guessed away', () => {
  const both = turnOrder(hg, [{ species: 'chikorita', level: 15 }, { species: 'pidgeotto', level: 15, nature: 'Brave' }], N)
  assert.deepEqual([both.first, both.sure, both.ranges, both.need], [1, false, [[18, 23], [23, 27]], null])
  const one = turnOrder(hg, [mon('pidgey', { level: 15, ivs: IV(20) }), { species: 'chikorita', level: 17 }], N)
  assert.deepEqual(one.need, { who: 1, iv: 28 })
  // Seen in the running game: the stats are exact even when the IVs are not known
  assert.equal(turnOrder(hg, [mon('chikorita'), { species: 'pidgey', level: 9, ivs: null, stats: { hp: 20, atk: 9, def: 9, spa: 9, spd: 9, spe: 200 } }], N).sure, true)
})
test('weather, items, paralysis, boosts and tailwind change the order', () => {
  const s = (x, f, g = hg) => turnOrder(g, [mon('bellsprout', x), mon('pidgey')], N, f).speeds[0], plain = s({})
  assert.equal(s({ abilities: ['Chlorophyll'] }, { weather: 'Sun' }), plain * 2); assert.equal(s({ abilities: ['Chlorophyll'] }), plain)
  assert.equal(s({ abilities: ['Chlorophyll'] }, { weather: 'Sun' }, er), Math.floor(s({}, {}, er) * 1.5), 'Elite Redux has its own number')
  assert.equal(s({ item: 'choice-scarf' }), Math.floor(plain * 1.5)); assert.equal(s({ status: 'par' }), Math.floor(plain / 4))
  assert.equal(s({ boosts: { spe: 1 } }), Math.floor(plain * 1.5)); assert.equal(s({}, { sides: [{ tailwind: true }] }), plain * 2)
  assert.equal(turnOrder(hg, [mon('pidgeotto', { item: 'lagging-tail' }), mon('chikorita')], N).first, 1)
})
test('each game has its own priorities', () => {
  const p = (id, m) => prio(G(id), m).value
  assert.deepEqual(['firered', 'platinum', 'black-version', 'platinum-kaizo', 'elite-redux'].map((id) => p(id, 'extreme-speed')), [1, 1, 2, 2, 2])
  assert.deepEqual(['emerald', 'platinum', 'black-version'].map((id) => p(id, 'endure')), [3, 3, 4])
  assert.deepEqual(['quick-attack', 'mach-punch', 'protect', 'trick-room', 'roar'].map((m) => p('elite-redux', m)), [2, 1, 4, -7, -6], 'read from its cartridge')
  assert.equal(p('platinum-kaizo', 'trick-room'), 7); assert.equal(p('platinum', 'trick-room'), -7)
})
test('abilities change a move\'s priority', () => {
  const rr = G('radical-red')
  assert.equal(prio(rr, 'growl', ['Prankster']).value, 1); assert.equal(prio(rr, 'tackle', ['Prankster']).value, 0)
  assert.equal(prio(rr, 'gust', ['Gale Wings'], null, { hp: 3 }).value, /full HP/.test(rr.dex.abilities.galewings.desc) ? 0 : 1); assert.equal(prio(rr, 'gust', ['Gale Wings']).value, 1)
  assert.equal(prio(rr, 'giga-drain', ['Triage']).value, 3); assert.equal(prio(er, 'giga-drain', ['Triage']).value, prio(er, 'giga-drain').value + 1)
  assert.match(prio(rr, 'quick-attack', [], { species: 'tsareena', level: 9, abilities: ['Queenly Majesty'] }).notes[0], /blocked by Queenly Majesty/)
})
