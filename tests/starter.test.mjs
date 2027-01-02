// The starter of every game the tracker fills in by itself, wherever that game says it was met. Uses the files of `npm run data`.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { mergeLinked } from '../src/link/merge.ts'
import { newMon } from '../src/lib/utils/live-save.js'
import { applyFeed, norm } from '../src/lib/utils/soul.js'
import { starterRow, starterRule } from '../src/lib/utils/starter.js'

const read = (f) => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)))
const source = (f) => fs.readFileSync(new URL('../src/lib/' + f, import.meta.url), 'utf8')
const linkable = [...source('live.js').matchAll(/linkable\('\w+', \w+, '([^']+)'/g)].flatMap((m) => m[1].split(' '))
const soul = source('soul.js').match(/SOUL_GAMES = '([^']+)'/)[1].split(' ')
const games = read('src/lib/data/games.json')
// A game with difficulties has one key for each, as in src/lib/data/games.js
const pids = Object.fromEntries(Object.entries(games).flatMap(([k, g]) => (g.difficulty ? g.difficulty.map((d) => d.split(':')[1]).map((i) => [k + i, g.pid + i]) : [[k, g.pid]])))
const load = (key) => {
  const rows = read(`static/api/route/${pids[key]}.json`).filter((r) => r.type === 'route').map((r, id) => ({ ...r, id })), dex = new Map()
  const all = read(`static/api/pokemon/${key}.json`)
  for (const p of all) if (!dex.has(norm(p.name))) dex.set(norm(p.name), p)
  for (const p of all) dex.set(norm(p.alias), p)
  return { rows, find: (s) => dex.get(norm(s)), all }
}
// The places the games name, a renamed one, and none at all
const PLACES = ['Route 101', 'Littleroot Town', 'Pallet Town', 'Oak‘s Lab', 'New Bark Town', 'Route 201', 'Lake Verity', 'Nuvema Town', 'Aspertia City', 'Aquacorde Town', 'Iki Town', 'A New Name', null]
const mon = (species, place, more = {}) => ({ personality: 7, species, nickname: '', nature: 'Hardy', abilities: [], level: 5, ivs: null, evs: null, moves: [], item: null, isEgg: false, party: true, hp: 20, metLocation: place, metLevel: 5, ...more })

for (const key of linkable)
  test(`starter of ${key}, emulator`, () => {
    const { rows, find, all } = load(key), areas = rows.map((r) => ({ id: r.name, name: r.name })), id = starterRow(rows)?.name
    assert.ok(id, 'has a row for the starter')
    const run = (linked, mons = {}) => mergeLinked(mons, linked, areas, newMon, starterRule({ rows, family: (s) => find(s)?.evoline, alone: linked.length === 1 && !Object.values(mons).some((m) => m.personality !== undefined) })).mons
    const list = starterRow(rows).encounters
    for (const s of list) {
      assert.ok(find(s), s + ' is known')
      for (const place of PLACES) {
        assert.deepEqual(Object.keys(run([mon(s, place)])), [id], `${s} from ${place}`)
        // Connected later, with something caught at a lower level in the box
        const wild = all.find((p) => !list.some((e) => find(e).evoline === p.evoline)).alias
        assert.equal(run([mon(wild, 'Elsewhere', { personality: 8, metLevel: 2 }), mon(s, place)])[id]?.personality, 7, `${s} from ${place}, not alone`)
      }
      assert.equal(run([mon(s, null)], { [id]: { ...newMon(), species: s, status: 'captured' } })[id].personality, 7, s + ' was chosen by hand before')
    }
    // Randomised, or changed in a newer version: the only Pokémon of a new game
    assert.deepEqual(Object.keys(run([mon(all[all.length - 1].alias, null)])), [id])
    // The same family caught in the wild later is no starter
    for (const r of rows) for (const e of r.name === id ? [] : r.encounters || [])
      if (!PLACES.includes(r.name) && list.some((s) => find(s).evoline === find(e)?.evoline)) assert.equal(run([mon(e, r.name, { metLevel: 30 })])[id], undefined, `${e} on ${r.name}`)
  })

for (const key of soul)
  test(`starter of ${key}, Tetherwalk`, () => {
    const { rows, find } = load(key), lookup = (m) => (m && find(m.name || '')) || null
    for (const s of starterRow(rows).encounters)
      for (const area of ['Route 101', 'Littleroot Town', 'Pallet Town', 'Oaks Lab', 'A New Name']) {
        const half = { name: find(s).name, species: 1, level: 5, fallen: false }
        const feed = { live: true, me: { party: [{ ...half, pid: 7, nick: '', egg: false }] }, partner: {}, links: [{ area, me: half, partner: {} }] }
        const save = applyFeed({ feed, save: {}, rows, find: lookup })
        assert.equal(save.Starter?.pokemon && find(save.Starter.pokemon).evoline, find(s).evoline, `${s} from ${area}`)
        feed.links.push({ area: 'Route 1', me: { ...half, name: 'Rattata' }, partner: {} })
        assert.equal(applyFeed({ feed, save, rows, find: lookup }).__soul.pairs[0].key, 'Starter')
      }
  })
