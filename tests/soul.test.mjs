import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { applyFeed, isSameRun, norm, pairState, toBury } from '../src/lib/utils/soul.js'

// Answer of Tetherwalk's own feed server (0.1.0-alpha.5) for two made-up Emerald games
const feed = () => JSON.parse(fs.readFileSync(new URL('tetherwalk-feed.json', import.meta.url)))
const own = JSON.parse(fs.readFileSync(new URL('../src/link/tables.json', import.meta.url))).gen3.species
const lines = [['treecko', 'grovyle', 'sceptile'], ['torchic', 'combusken'], ['mudkip'], ['ralts', 'kirlia'], ['poochyena'], ['zigzagoon'], ['nidoran-f'], ['nidoran-m']]
const dex = Object.fromEntries(lines.flatMap((l, i) => l.map((alias) => [norm(alias), { alias, evoline: i }])))
const find = (m) => (m && (dex[norm(own[m.species] || '')] || dex[norm(m.name || '')])) || null
const rows = [{ id: 0, name: 'Starter', encounters: ['treecko', 'torchic', 'mudkip'] }, { id: 1, name: 'Route 101' }, { id: 2, name: 'Route 102' }, { id: 3, name: 'Route 104' }]
const run = (save = {}, f = feed()) => ({ ...save, ...applyFeed({ feed: f, save, rows, find }) })

test('both sides are paired by area and the player\'s own encounters are filled in', () => {
  const s = run()
  assert.deepEqual(s.__soul.pairs.map((p) => [p.area, p.key, p.me?.pokemon, p.partner?.pokemon]), [
    ['Route 101', 'Starter', 'treecko', 'torchic'], ['Route 102', 'Route 102', 'ralts', 'zigzagoon'], ['Route 104', 'Route 104', 'poochyena', undefined]])
  assert.deepEqual([s.Starter.pokemon, s.Starter.nickname, s.Starter.nature, s.Starter.level, s.Starter.personality, s.Starter.status], ['treecko', 'Leafy', 'adamant', 20, 123456, 1])
  assert.equal(s['Route 101'], undefined, 'Route 101 stays free for a wild encounter')
  assert.equal(s['Route 102'].nickname, undefined, 'no nickname when it is only the species')
  assert.deepEqual(Object.keys(s).sort(), ['Route 102', 'Route 104', 'Starter', '__soul'], 'nothing of the partner becomes an encounter')
  assert.equal(s.__soul.partner.party[0].nickname, 'Blaze')
  assert.deepEqual(applyFeed({ feed: feed(), save: s, rows, find }), {}, 'the same answer changes nothing')
})
test('a partner\'s loss takes the pair, and nobody is marked dead without the player', () => {
  const s = run()
  assert.deepEqual(s.__soul.pairs.map((p) => pairState(p, s, true)), ['alive', 'lost', 'waiting'])
  assert.equal(pairState(s.__soul.pairs[1], s, false), 'down', 'without death rules it may only have fainted')
  assert.equal(s['Route 102'].status, 1)
  assert.deepEqual(toBury(s).map((p) => p.key), ['Route 102'])
  s['Route 102'].status = 5
  assert.deepEqual(toBury(s), [])
  assert.equal(run(s)['Route 102'].status, 5)
  assert.equal(pairState(s.__soul.pairs[1], s, false), 'lost')
})
test('what the player wrote stays', () => {
  const save = { 'Route 102': { id: 2, pokemon: 'zigzagoon', status: 1, location: 'Route 102' }, Starter: { id: 0, pokemon: 'treecko', status: 6, ability: 'Overgrow', location: 'Starter' } }
  const s = run(save)
  assert.deepEqual(s['Route 102'], save['Route 102'])
  assert.deepEqual([s.Starter.status, s.Starter.ability, s.Starter.nickname], [6, 'Overgrow', 'Leafy'])
})
test('evolving updates the encounter; an offline partner keeps what was last seen', () => {
  const s = run(), f = feed()
  f.links[0].me = { species: 278, name: 'Grovyle', level: 5, fallen: false }
  Object.assign(f.me.party[0], { species: 278, name: 'Grovyle' })
  f.partner = {}
  for (const l of f.links) l.partner = {}
  const t = run(s, f)
  assert.equal(t.Starter.pokemon, 'grovyle')
  assert.equal(t.__soul.pairs[0].partner.pokemon, 'torchic')
  assert.equal(t.__soul.partner.party.length, 1)
})
test('runs are told apart by the Pokémon they share', () => {
  assert.equal(isSameRun({}, feed()), false)
  assert.equal(isSameRun(run(), feed()), true)
  assert.equal(isSameRun({ Starter: { personality: 123456 } }, feed()), true)
})
test('two of a species: no nickname or nature is guessed', () => {
  const f = feed()
  f.me.party.push({ ...f.me.party[1], pid: 5, nick: 'Other' })
  assert.deepEqual([run({}, f)['Route 102'].pokemon, run({}, f)['Route 102'].personality], ['ralts', undefined])
})
test('the two Nidoran are told apart by name', () => assert.deepEqual(['Nidoran♀', 'Nidoran♂'].map((name) => find({ name }).alias), ['nidoran-f', 'nidoran-m']))
