// Runs the real link script inside a made-up Insurgence (insurgence-game.rb), and reads what it writes and a save file.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { test } from 'node:test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { decodeInsurgence, decodeSave, isInsurgence } from '../src/link/insurgence.ts'
import { watch } from '../src/link/connect.ts'
const T = JSON.parse(fs.readFileSync('src/link/insurgence.json')), skip = spawnSync('ruby', ['-v']).error ? 'needs Ruby' : false
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ins-'))
if (!skip) { fs.copyFileSync('static/rgss/nuzlocke-link.rb', path.join(dir, 'nuzlocke-link.rb')); execFileSync('ruby', ['tests/insurgence-game.rb', path.join(dir, 'nuzlocke-link.rb'), dir], { stdio: 'inherit' }) }
const file = (n) => JSON.parse(fs.readFileSync(path.join(dir, `nuzlocke-link-${n}.json`))), read = (n) => decodeInsurgence(file(n), T)

test('script: title screen, map, boxes', { skip }, () => {
  assert.equal(fs.existsSync(path.join(dir, 'nuzlocke-link-error.txt')), false)
  assert.equal(read('title').problem, 'no-game')
  const { party, boxes, battle } = read('map').data, [m, egg, fresh] = party
  assert.deepEqual(m, {
    personality: 2515062957, species: 'delta-scizor', nickname: 'Cl"eaver é', nature: 'Relaxed', abilities: ['Tough Claws'], level: 101,
    ivs: { hp: 0, atk: 3, def: 17, spe: 10, spa: 12, spd: 13 }, evs: { hp: 91, atk: 100, def: 56, spe: 52, spa: 63, spd: 51 }, moves: ['permafrost', 'close-combat'], item: 'delta-scizorite',
    friendship: 230, isEgg: false, metLocation: 'Route 3', metLocationId: 140, metLevel: 17, party: true, slot: 0, hp: 270, status: 'psn', stats: { hp: 274, atk: 295, def: 261, spe: 143, spa: 144, spd: 191 }
  })
  assert.equal(egg.isEgg, true)
  assert.deepEqual([fresh.moves, fresh.metLocation], [['brand-new-move'], 'Victory Road'], 'a move our table lacks, and a part of a place')
  assert.deepEqual(boxes.map((b) => [b.species, b.slot, b.metLocation, b.stats]), [['rotom-heat', 1, 'Hekate Town', undefined]])
  assert.equal(battle, null)
})
test('script: a battle, and its end', { skip }, () => {
  const b = read('battle').data.battle
  assert.deepEqual([b.player[0].species, b.foe[0].species, b.foeParty.length], ['delta-scizor-mega', 'pikachu', 1])
  assert.deepEqual([b.player[0].hp, b.player[0].status, b.player[0].types], [200, 'tox', ['Ice', 'Fighting']])
  assert.deepEqual(b.player[0].boosts, { atk: 2, def: -1, spe: 0, spa: 0, spd: 0, accuracy: 0, evasion: 1 })
  assert.deepEqual([b.weather, b.sides.player.reflect, b.sides.foe.spikes, b.sides.foe.stealthRock, b.sides.foe.reflect], ['Rain', true, true, true, false])
  assert.equal(read('after').data.battle, null, 'also after a battle that broke off')
  assert(file('after').seq > file('battle').seq)
})
test('save file: the same Pokemon as the script', { skip }, () => {
  const bytes = fs.readFileSync(path.join(dir, 'Game.rxdata')), a = read('map').data, b = decodeSave(bytes, 5, T).data
  const known = (l) => l.map(({ metLocation, abilities, level, ...m }) => ({ ...m, moves: m.moves.filter((x) => x !== 'brand-new-move') }))
  assert.deepEqual(known(b.party), known(a.party)); assert.deepEqual(known(b.boxes), known(a.boxes))
  assert.deepEqual([b.party[0].level, b.party[1].level], [101, 99], 'levels come from the experience')
  assert.deepEqual([b.party[0].abilities, b.boxes[0].metLocation, b.seq], [['Ice Cleats'], 'Hekate Town', 5], 'the ability comes from the species here')
  assert.throws(() => decodeSave(bytes.subarray(0, bytes.length - 40), 1, T))
  assert.throws(() => decodeSave(new TextEncoder().encode('hello'), 1, T))
})
test('page: script file, save file and the wrong file', { skip }, async () => {
  const see = async (gameId, bytes, time = Date.now()) => {
    const got = [], states = [], f = new File([bytes], 'x', { lastModified: time })
    const w = await watch({ getFile: async () => f }, { gameId, onData: (d) => got.push(d), onStatus: (s) => states.push(s) }, 5)
    for (let i = 0; i < 100 && !states.length; i++) await new Promise((r) => setTimeout(r, 10))
    w.stop(); return { got, states }
  }
  const live = fs.readFileSync(path.join(dir, 'nuzlocke-link-map.json')), save = fs.readFileSync(path.join(dir, 'Game.rxdata'))
  assert.deepEqual((await see('insurgence-hard', live)).states, [{ state: 'live' }])
  const old = Date.now() - 1e7
  for (const bytes of [save, JSON.stringify({ v: 1, family: 'insurgence', save: save.toString('base64') })]) {
    const r = await see('insurgence-normal', bytes, old)
    assert.deepEqual([r.states, r.got[0].party.length], [[{ state: 'saved', time: old }], 3], 'an old save still counts')
  }
  const other = fs.readFileSync('tests/link-file.json')
  assert.deepEqual((await see('insurgence-easy', other)).got, [])
  assert.deepEqual((await see('platinum-kaizo', live)).states[0].problem, 'unsupported-game')
  assert.equal(isInsurgence('emerald'), false)
})
test('every number in the table is known to the tracker', () => {
  const { dex } = JSON.parse(fs.readFileSync('static/games/insurgence-normal.json')), strange = (l, k) => [...new Set(l.filter((x) => x && !dex[k][x.replace(/[^a-z0-9]/g, '')]))]
  assert.deepEqual(strange(T.species, 'species'), ['genedyr', 'thanarus', 'ascenadan', 'fendraugr'], 'leftovers in the game files that nobody can get')
  assert.deepEqual(strange(Object.values(T.forms), 'species'), [])
  assert.deepEqual(strange(T.moves, 'moves').filter((m) => !/^(shadow-|hidden-power|custom-move|thousand-|core-enforcer|light-of-ruin)/.test(m)), [])
})
