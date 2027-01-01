import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { applyFeed, deaths, fromShare, isSameRun, norm, noteDeaths, pairState, partnerBox, shortened, toShare, undoDeath } from '../src/lib/utils/soul.js'

// Answer of Tetherwalk's own feed server (0.1.0-alpha.5) for two made-up Emerald games
const feed = () => JSON.parse(fs.readFileSync(new URL('tetherwalk-feed.json', import.meta.url)))
const own = JSON.parse(fs.readFileSync(new URL('../src/link/tables.json', import.meta.url))).gen3.species
const lines = [['treecko', 'grovyle', 'sceptile'], ['torchic', 'combusken'], ['mudkip'], ['ralts', 'kirlia'], ['poochyena'], ['zigzagoon'], ['nidoran-f'], ['nidoran-m']]
const dex = Object.fromEntries(lines.flatMap((l, i) => l.map((alias) => [norm(alias), { alias, evoline: i }])))
const find = (m) => (m && (dex[norm(own[m.species] || '')] || dex[norm(m.name || '')])) || null
const rows = [{ id: 0, name: 'Starter', encounters: ['treecko', 'torchic', 'mudkip'] }, { id: 1, name: 'Route 101' }, { id: 2, name: 'Route 102' }, { id: 3, name: 'Route 104' }]
const run = (save = {}, f = feed(), own) => ({ ...save, ...applyFeed({ feed: f, save, rows, find, own }) })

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
test('when one falls, the other is marked dead, and that can be undone', () => {
  const s = run({ __team: ['Route 102', 'Starter'] })
  assert.deepEqual(s.__soul.pairs.map((p) => pairState(p, s, true)), ['alive', 'lost', 'waiting'])
  assert.deepEqual([s['Route 102'].status, s.Starter.status, s.__team], [5, 1, ['Starter']])
  assert.deepEqual(deaths(s).map((d) => [d.key, d.fell, d.seen, d.pair.partner.name]), [['Route 102', 'partner', false, 'Zigzagoon']])
  assert.deepEqual(applyFeed({ feed: feed(), save: s, rows, find }), {}, 'told once')
  assert.equal(deaths({ ...s, ...noteDeaths(s) })[0].seen, true)
  const back = { ...s, ...undoDeath(s, 'Route 102') }
  assert.deepEqual([back['Route 102'].status, back.__team, deaths(back)], [1, ['Starter', 'Route 102'], []])
  assert.equal(run(back)['Route 102'].status, 1, 'stays taken back')
  const well = feed(); well.links[1].partner.fallen = false
  assert.equal(run(run(back, well))['Route 102'].status, 5, 'a later fall counts again')
})
test('the player\'s own fall is marked too, but never on another Pokémon they wrote there', () => {
  const f = feed(); f.links[2].me.fallen = true
  assert.deepEqual(deaths(run({}, f)).map((d) => [d.key, d.fell]), [['Route 102', 'partner'], ['Route 104', 'me']])
  assert.equal(run({ 'Route 104': { id: 3, pokemon: 'zigzagoon', status: 1 } }, f)['Route 104'].status, 1)
})
test('the save file adds what the feed leaves out, by where each was met', () => {
  const mine = { pid: 4000000000, species: 'ralts', nickname: 'RALTS', nature: 'Adamant', abilitySlot: 1, ivs: { hp: 31 }, evs: { hp: 4 }, moves: ['growl'], item: 'oran-berry', metLocation: 'Route 102', metLevel: 4, level: null }
  const s = { ...applyFeed({ feed: feed(), save: {}, rows, find: (m) => { const p = find(m); return p?.alias === 'ralts' ? { ...p, name: 'Ralts', abilities: [['Synchronize', 'Trace']] } : p }, own: [mine, { ...mine, pid: 9, metLocation: 'Route 110' }] }) }
  const { ability, ivs, moves, personality, nickname, level } = s['Route 102']
  assert.deepEqual([ability, ivs, moves, personality, nickname, level], ['Trace', { hp: 31 }, ['growl'], 4000000000, undefined, 15])
})
test('what is shared: only the Pokémon, and only clean fields arrive', () => {
  const s = run({ __notes: 'secret' }), sent = toShare(s)
  assert.ok(!sent.includes('secret') && !sent.includes('torchic'))
  const got = fromShare(sent, find)
  assert.deepEqual(got.map((p) => [p.area, p.pokemon, p.dead]), [['Starter', 'treecko', false], ['Route 102', 'ralts', true], ['Route 104', 'poochyena', false]])
  assert.equal(fromShare('{', find), null)
  assert.equal(fromShare('{"a":1}', find), null)
  const odd = fromShare(JSON.stringify([{ pokemon: 'nope' }, null, 7, { pokemon: 'ralts', nickname: { a: 1 }, level: 900, ivs: { hp: 99, atk: 3, x: 1 }, moves: 'abc', extra: 1, area: 'y'.repeat(99) }]), find)
  assert.equal(odd.length, 1)
  assert.deepEqual([odd[0].nickname, odd[0].level, odd[0].ivs, odd[0].moves, odd[0].extra, odd[0].area.length], ['', null, { atk: 3 }, [], undefined, 40])
})
test('the partner\'s box falls back to the feed', () => {
  const s = run()
  assert.deepEqual(partnerBox(s.__soul).map((p) => [p.area, p.pokemon, p.nickname, p.dead]), [['Route 101', 'torchic', 'Blaze', false], ['Route 102', 'zigzagoon', '', true]])
  assert.equal(partnerBox({ ...s.__soul, box: fromShare(toShare(s), find) }).length, 3)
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

test('nothing empty is written, so the page and the feed never overwrite each other in turns', () => {
  const mine = { pid: 5, species: 'ralts', nickname: 'RALTS', nature: 'Adamant', abilitySlot: 0, ivs: { hp: 0 }, evs: { hp: 0 }, moves: ['growl'], item: null, metLocation: 'Route 102', metLevel: 4, level: null }
  const once = run({}, feed(), [mine])
  for (const k of ['Starter', 'Route 102', 'Route 104']) assert.ok(Object.values(once[k]).every(Boolean), k + JSON.stringify(once[k]))
  assert.deepEqual(applyFeed({ feed: feed(), save: once, rows, find, own: [mine] }), {})
  const odd = feed(); odd.me.party[0].nature = 'Hart' // a game in another language
  assert.equal(run({}, odd).Starter.nature, undefined)
})

test('Radical Red: no natures and cut names in the feed', () => {
  const f = feed(); f.me.party[0].nature = ''; f.me.party[0].pid = 53 // 53 % 25 = 3
  const s = run({}, f)
  assert.deepEqual([s.Starter.nature, s.__soul.me.party[0].nature], ['adamant', 'Adamant'])
  assert.equal(shortened('Crabominbl', ['crabominable', 'crabrawler', 'corviknight']), 'crabominable')
  assert.equal(shortened('Fletchindr', ['fletchinder', 'fletchling']), 'fletchinder')
  assert.equal(shortened('Pidgey', ['pidgeyotto']), null)
})

test("Radical Red: the starter from Oak's lab goes to the starter's row", () => {
  const f = feed(); f.links = [{ ...f.links[0], area: 'Oaks Lab' }]
  const s = run({}, f)
  assert.ok(s.Starter?.pokemon); assert.equal(s.__soul.pairs[0].key, 'Starter')
})
