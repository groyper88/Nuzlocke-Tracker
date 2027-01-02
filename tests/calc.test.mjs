import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { calculate, Generations, Pokemon, Move } from '@smogon/calc'
import { resolve } from '../scripts/build-data.mjs'
import { damage, compareWithGame } from '../src/calc/damage.ts'
import { openVariants, variantIndex } from '../src/calc/variants.js'
import fx from './fixture.mjs'
const game = async (over) => { const g = structuredClone(fx); Object.assign(g, { baseGen: 4, id: 'test' }, over?.top); g.mechanics = { ...g.mechanics, fairy: false, physicalSpecialSplit: true, typeChart: undefined, ...over?.mechanics }; g.changes = { species: {}, moves: {}, abilities: {}, ...over?.changes }; return resolve(g) }
const mon = (species, o = {}) => ({ species, level: 50, nature: 'Hardy', abilities: ['pressure'], ivs: {}, evs: {}, ...o })
const sum = (r) => [r.min, r.max]

test('matches @smogon/calc when nothing is changed', async () => {
  const g = await game(), gen = Generations.get(4)
  for (const [a, d, m] of [['garchomp', 'tyranitar', 'earthquake'], ['gengar', 'machamp', 'shadow-ball'], ['pikachu', 'gyarados', 'thunderbolt'], ['scizor', 'clefable', 'bullet-punch'], ['heatran', 'skarmory', 'fire-blast']]) {
    const want = calculate(gen, new Pokemon(gen, a, { level: 50, nature: 'Hardy', ability: 'Pressure' }), new Pokemon(gen, d, { level: 50, nature: 'Hardy', ability: 'Pressure' }), new Move(gen, m)).damage
    assert.deepEqual(damage(g, mon(a), mon(d), m).rolls, [...want].sort((x, y) => x - y), `${a} ${m}`)
  }
})
test('no Fairy before gen 6: Dragon hits Clefable, Clefable is Normal', async () => {
  const r = damage(await game(), mon('garchomp'), mon('clefable'), 'dragon-claw'); assert.equal(r.effectiveness, 1); assert(r.min > 0)
})
test('a hack\'s move type and power are used: Cut as Grass', async () => {
  const g = await game({ changes: { moves: { cut: { type: 'Grass', power: 60 } }, species: {}, abilities: {} } }), r = damage(g, mon('bulbasaur'), mon('geodude'), 'cut')
  assert.deepEqual([r.type, r.power, r.effectiveness], ['Grass', 60, 4])
  const plain = damage(await game(), mon('bulbasaur'), mon('geodude'), 'cut'); assert.equal(plain.effectiveness, 0.5)
})
test('a new move in an old slot works: Water Ball', async () => {
  const g = await game({ changes: { moves: { 'water-ball': { name: 'Water Ball', type: 'Water', category: 'Special', power: 100 } }, species: {}, abilities: {} } })
  const a = damage(g, mon('squirtle'), mon('geodude'), 'water-ball'), b = damage(await game(), mon('squirtle'), mon('geodude'), 'surf'); assert.equal(a.effectiveness, 4); assert(a.max > b.max)
})
test('changed species types, base stats and type chart are used', async () => {
  const g = await game({ changes: { moves: {}, abilities: {}, species: { charizard: { types: ['Fire', 'Dragon'], baseStats: { atk: 130 } } } }, mechanics: { typeChart: { Ghost: { Steel: 1 } } } })
  assert.equal(damage(g, mon('garchomp'), mon('charizard'), 'earthquake').effectiveness, 2); assert.equal(damage(await game(), mon('garchomp'), mon('charizard'), 'earthquake').effectiveness, 0)
  assert(damage(g, mon('charizard'), mon('mew'), 'slash').min > damage(await game(), mon('charizard'), mon('mew'), 'slash').min)
  const s = [g, await game()].map((x) => damage(x, mon('gengar'), mon('steelix'), 'shadow-ball').max); assert(s[0] > s[1] * 1.8)
})
test('live types with one type replace two', async () => { const g = await game(); assert.equal(damage(g, mon('garchomp'), mon('charizard', { types: ['Fire'] }), 'earthquake').effectiveness, 2); assert(damage(g, mon('garchomp'), mon('charizard', { types: ['Fire'] }), 'earthquake').min > 0) })
test('before the split, a type change moves the category', async () => {
  const g = await game({ top: { baseGen: 3 }, mechanics: { physicalSpecialSplit: false }, changes: { species: {}, abilities: {}, moves: { cut: { type: 'Grass' } } } })
  assert.equal(damage(g, mon('treecko'), mon('mudkip'), 'cut').category, 'Special'); assert.equal(damage(g, mon('treecko'), mon('mudkip'), 'pound').category, 'Physical')
})
test('running game wins over the file, and the disagreement is reported', async () => {
  const g = await game(), live = { cut: { type: 'Grass', power: 50, accuracy: 95, pp: 30, priority: 0, category: 'Physical' } }
  const r = damage(g, mon('bulbasaur'), mon('geodude'), 'cut', { gameMoves: live }); assert.equal(r.type, 'Grass'); assert(r.notes.some((n) => n.includes('Cut')))
  assert.deepEqual(compareWithGame(g, live), [{ move: 'cut', field: 'type', game: 'Grass', file: 'Normal' }])
})
test('abilities, items, HP, KO chance and notes', async () => {
  const g = await game()
  assert.equal(damage(g, mon('garchomp'), mon('gengar', { abilities: ['levitate'] }), 'earthquake').max, 0)
  assert(damage(g, mon('scizor', { abilities: ['technician'] }), mon('mew'), 'bullet-punch').min > damage(g, mon('scizor'), mon('mew'), 'bullet-punch').min)
  const r = damage(g, mon('garchomp'), mon('pikachu', { hp: 1 }), 'earthquake'); assert.equal(r.ko[0], 1)
  const n = damage(g, { species: 'garchomp', level: 50 }, mon('mew'), 'earthquake').notes.join(); assert.match(n, /IVs unknown/); assert.match(n, /no ability/)
  assert.match(damage(g, mon('garchomp', { stats: { hp: 1, atk: 1, def: 1, spa: 1, spd: 1, spe: 1 } }), mon('mew'), 'earthquake').notes.join(), /does not match/)
  const k = damage(g, mon('mew'), mon('blissey'), 'double-kick'); assert.equal(k.rolls[0], k.min)
})
test('Platinum Kaizo rules: plates 1.5x, fixed Eruption, Wring Out doubles, three-hit moves grow', async () => {
  const g = await game({ top: { id: 'platinum-kaizo' }, changes: { species: {}, abilities: {}, moves: { eruption: { power: 150 }, 'wring-out': { power: 75 }, 'triple-kick': { power: 20 } } } }), plain = await game()
  const plate = mon('lapras', { item: 'splash-plate' }); assert(damage(g, plate, mon('mew'), 'surf').max > damage(plain, plate, mon('mew'), 'surf').max)
  assert.equal(damage(g, mon('typhlosion', { hp: 1 }), mon('mew'), 'eruption').max, damage(g, mon('typhlosion'), mon('mew'), 'eruption').max)
  const w = [150, 20].map((hp) => damage(g, mon('mew'), mon('mew', { hp }), 'wring-out').max); assert(w[1] > w[0] * 1.8)
  const t = damage(g, mon('hitmontop'), mon('mew'), 'triple-kick'), one = damage(g, mon('hitmontop'), mon('mew'), 'triple-kick', { hits: 1 }); assert(t.max > one.max * 5)
})
test('several abilities at once: the strongest one counts and it says so', async () => {
  const r = damage(await game(), mon('scizor', { abilities: ['pressure', 'technician'] }), mon('mew'), 'bullet-punch'); assert.equal(r.max, damage(await game(), mon('scizor', { abilities: ['technician'] }), mon('mew'), 'bullet-punch').max); assert.match(r.notes.join(), /Several abilities/)
})

test('the boss team follows the starter, and random teams are offered', () => {
  const game = { dex: { species: { chimchar: { types: ['Fire'] } } } }
  const byStarter = { variants: [{ when: 'x', starter: 'water' }, { when: 'chimchar' }] }, random = { variants: [{ when: 'Random team 1 of 2' }, { when: 'Random team 2 of 2' }] }
  assert.deepEqual([variantIndex(game, byStarter, 'fire'), variantIndex(game, byStarter, 'water'), variantIndex(game, random, 'fire')], [1, 0, 0])
  assert.deepEqual([openVariants(game, byStarter).length, openVariants(game, random).length], [0, 2])
})
test('an opponent with unknown IVs, EVs and nature uses the stats read from the game', async () => {
  for (const baseGen of [4, 6, 7]) {
    const g = await game({ top: { baseGen } }), me = mon('garchomp'), foe = mon('tyranitar', { nature: 'Adamant', ivs: { hp: 3, atk: 9, def: 2, spa: 0, spd: 4, spe: 1 }, evs: { hp: 100, atk: 252 } })
    const stats = new Pokemon(Generations.get(baseGen), 'tyranitar', { level: 50, nature: 'Adamant', ivs: foe.ivs, evs: foe.evs }).rawStats
    const seen = { ...foe, ivs: null, evs: null, nature: '', stats, boosts: { atk: 1 } }, full = { ...foe, boosts: { atk: 1 } }
    for (const [a, b, c, d] of [[me, seen, me, full], [seen, me, full, me]]) {
      const got = damage(g, a, b, 'earthquake'), want = damage(g, c, d, 'earthquake')
      assert.deepEqual([got.rolls, got.maxPercent, got.ko], [want.rolls, want.maxPercent, want.ko], `gen ${baseGen}`)
    }
    assert(damage(g, me, seen, 'earthquake').notes.some((n) => /stats read from the game/.test(n)))
  }
})

test('SuperMarioMon: its own creatures and moves that hit several times', async () => {
  const g = await game({ top: { baseGen: 9 } }), hit = { name: 'x', type: 'Normal', category: 'Physical', power: 25, priority: 0 }
  Object.assign(g.dex.species, { chainchomp: { name: 'Chain Chomp', types: ['Steel'], stats: { hp: 90, atk: 130, def: 110, spa: 45, spd: 70, spe: 35 } } })
  Object.assign(g.dex.moves, { hammerthrow: { ...hit, name: 'Hammer Throw' }, boomerang: { ...hit, name: 'Boomerang' }, fireball: { ...hit, name: 'Fire Ball' } })
  const of = (m, o) => damage(g, mon('chain-chomp'), mon('mew'), m, o), one = of('hammer-throw', { hits: 1 }).max
  assert(one > 0); assert.equal(of('boomerang').max, one * 2); assert.equal(of('fire-ball').max, one * 3); assert.equal(of('hammer-throw', { hits: 5 }).max, one * 5)
  assert.match(of('boomerang').notes.join(), /twice/)
})

test('moves that ignore power do their real damage', () => {
  const load = (id) => JSON.parse(readFileSync(new URL(`../static/games/${id}.json`, import.meta.url)))
  const g = load('heartgold'), foe = { species: 'machop', level: 30 }, me = { species: 'rattata', level: 30 }
  const full = damage(g, me, { ...foe, hp: 999 }, 'seismic-toss')
  assert.equal(full.min, 30)
  const half = damage(g, me, { ...foe, hp: 41 }, 'super-fang')
  assert.deepEqual([half.min, half.max], [20, 20])
  assert.deepEqual(half.ko, [0, 0, 0, 0]) // 41, 21, 11, 6, 3
  assert.equal(damage(g, me, { ...foe, hp: 1 }, 'super-fang').ko[0], 1)
  assert.equal(damage(g, me, { species: 'gastly', level: 30 }, 'super-fang').max, 0)
  assert.ok(damage(load('red-version'), me, { species: 'gastly', level: 30 }, 'super-fang').max > 0) // Gen 1 hits Ghosts
  const wave = damage(g, me, foe, 'psywave')
  assert.deepEqual([wave.min, wave.max], [15, 45])
  assert.equal(damage(g, me, { species: 'umbreon', level: 30 }, 'psywave').max, 0)
  assert.equal(damage(g, { ...me, hp: 10 }, { ...foe, hp: 50 }, 'endeavor').max, 40)
  assert.equal(damage(g, { ...me, hp: 50 }, { ...foe, hp: 10 }, 'endeavor').max, 0)
  assert.equal(damage(g, me, foe, 'fissure').varies, 'Knocks out if it hits')
  assert.ok(damage(g, me, foe, 'counter').varies)
  assert.equal(damage(g, me, { species: 'gastly', level: 30 }, 'tackle').varies, undefined)
  const weak = (level) => damage(load('elite-redux'), { ...me, level }, foe, 'dragon-rage').max
  assert.ok(weak(60) > weak(10)) // an ordinary attack there
  assert.equal(damage(g, me, foe, 'dragon-rage').max, 40)
})
