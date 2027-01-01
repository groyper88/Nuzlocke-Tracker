import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { newest, readRed, readSave, readState } from '../src/lib/utils/gen3-save.js'
import { pokemon, redPokemon, redState, saveFile, stateFile } from './gen3-sav.mjs'
const t = JSON.parse(fs.readFileSync(new URL('../src/link/tables.json', import.meta.url))).gen3
const leafy = { pid: 123456, species: 'treecko', nick: 'Leafy', item: 1, moves: ['pound', 'absorb'], evs: [1, 2, 3, 4, 5, 6], ivs: [31, 30, 29, 28, 27, 26], place: 'Route 101', met: 5, level: 20 }
// In box 2, across the border between two sectors: every order of the four blocks is used
const many = Array.from({ length: 24 }, (_, i) => [38 + i, pokemon(t, { ...leafy, pid: 4000000000 + i, species: 'ralts', nick: 'R' + i, slot: i % 2, place: 'Route 102', met: 4 })])

for (const firered of [false, true])
  test(`reads party and boxes (${firered ? 'FireRed' : 'Emerald'})`, () => {
    const mons = readSave(saveFile({ firered, party: [pokemon(t, leafy), pokemon(t, { ...leafy, pid: 8, egg: 1 })], boxed: many }), t)
    assert.equal(mons.length, 25)
    const { exp, ...first } = mons[0]
    assert.deepEqual(first, { pid: 123456, species: 'treecko', nickname: 'Leafy', nature: first.nature, abilitySlot: 0, egg: false, ivs: { hp: 31, atk: 30, def: 29, spe: 28, spa: 27, spd: 26 }, evs: { hp: 1, atk: 2, def: 3, spe: 4, spa: 5, spd: 6 }, moves: ['pound', 'absorb'], item: 'master-ball', friendship: 120, metLocation: 'Route 101', metLevel: 5, level: 20, party: true })
    assert.equal(first.nature, ['Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty', 'Bold', 'Docile'][123456 % 25])
    assert.ok(mons.slice(1).every((m, i) => m.pid === 4000000000 + i && m.nickname === 'R' + i && m.abilitySlot === i % 2 && m.ivs.spd === 26 && m.metLocation === 'Route 102'))
  })
test('takes the newer half, and the older one when the newer is damaged', () => {
  const old = saveFile({ party: [pokemon(t, leafy)], boxed: [], counter: 8 }), now = saveFile({ party: [pokemon(t, { ...leafy, level: 21 })], boxed: [], counter: 9 })
  const both = Buffer.concat([old.subarray(0, 14 * 4096), now.subarray(14 * 4096)])
  assert.equal(readSave(both, t)[0].level, 21)
  both[(14 + 6) * 4096 + 20] ^= 255
  assert.equal(readSave(both, t)[0].level, 20)
})
test('an empty or foreign file is no save', () => {
  assert.equal(readSave(Buffer.alloc(131072, 0xff), t), null)
  assert.equal(readSave(Buffer.alloc(50), t), null)
})

for (const firered of [false, true])
  test(`a checkpoint says the same as a save (${firered ? 'FireRed' : 'Emerald'})`, () => {
    const game = { firered, party: [pokemon(t, leafy), pokemon(t, { ...leafy, pid: 8, egg: 1 })], boxed: many }
    assert.deepEqual(readState(stateFile(game), t), readSave(saveFile(game), t))
    assert.equal(readSave(stateFile(game), t), null)
  })
test('a checkpoint we cannot read gives nothing', () => {
  const f = stateFile({ party: [pokemon(t, leafy)], boxed: [] })
  assert.equal(readState(Buffer.alloc(0x61000), t), null)
  assert.equal(readState(f.subarray(0, 0x60000), t), null)
  f[0x21000 + 0x244ec + 40] ^= 1
  assert.equal(readState(f, t), null)
})
test('the newest file decides, one Pokémon at a time', () => {
  const at = (n, ...mons) => ({ at: n, mons: mons.map(([pid, level]) => ({ pid, level })) })
  assert.deepEqual(newest([at(30, [1, 12]), at(10, [1, 10], [2, 5])]), [{ pid: 1, level: 12 }, { pid: 2, level: 5 }])
})

test('Radical Red from a checkpoint: party and boxes, with its own numbers and three abilities', () => {
  const r = { ...t, ...JSON.parse(fs.readFileSync(new URL('../src/link/radicalred.json', import.meta.url))) }
  const a = { pid: 53, species: 'charmander', nick: 'Ember', moves: ['scratch', 'dragon-dance'], evs: [1, 2, 3, 4, 5, 6], ivs: [31, 30, 29, 28, 27, 26], hidden: 1, level: 5, item: 13 }
  const state = redState({ party: [redPokemon(r, a)], boxed: [[32, redPokemon(r, { ...a, pid: 1001, species: 'pidgey', hidden: 0, moves: ['tackle', 'brave-bird', 'roost', 'u-turn'], boxed: true })]] })
  const [x, y] = readRed(state, r), stats = { ivs: { hp: 31, atk: 30, def: 29, spe: 28, spa: 27, spd: 26 }, evs: { hp: 1, atk: 2, def: 3, spe: 4, spa: 5, spd: 6 } }
  assert.deepEqual([x.species, x.nickname, x.nature, x.ability, x.item, x.level, x.moves], ['charmander', 'Ember', 'Adamant', 'solar-power', 'potion', 5, ['scratch', 'dragon-dance']])
  assert.deepEqual([y.species, y.moves, y.level, y.friendship, y.metLocation, y.metLevel], ['pidgey', ['tackle', 'brave-bird', 'roost', 'u-turn'], null, 120, 'Pallet Town', 5])
  for (const m of [x, y]) assert.deepEqual({ ivs: m.ivs, evs: m.evs }, stats)
  assert.equal(readRed(redState({ party: [] }), r), null)
  assert.equal(readRed(redState({ party: [Buffer.alloc(100, 0xee)] }), r), null)
})
