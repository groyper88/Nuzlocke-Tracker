// The tips of every game: nothing crashes, nothing is suggested before it can be had, and no note says what is not true there
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { contextOf, heldFor, norm, startOf, tipsFor } from '../src/lib/tips/engine.js'
import { fightText, howText, moveWhy, noteFor, roleText, sourceOf, whenText } from '../src/lib/tips/words.js'
import { NOTES, mentions } from '../scripts/tips.mjs'

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const ids = fs.readdirSync('static/api/tips').map((f) => f.slice(0, -5))
const load = (id) => [read(`static/games/${id}.json`), read(`static/api/tips/${id}.json`)]

test('every game with boss teams has tips', () => {
  const missing = fs.readdirSync('static/games').map((f) => f.slice(0, -5)).filter((id) => !ids.includes(id))
  assert.deepEqual(missing, ['emerald-rogue']) // made up anew each run
})

for (const id of ids) test(id, () => {
  const [game, tips] = load(id), ctx = contextOf(game), all = Object.keys(tips.ratings)
  for (const s of Object.values(game.dex.species)) for (const e of s.evos || []) assert(!/undefined|null|NaN/.test(howText(e)), `${s.name}: ${e.how}`)
  assert(all.length > 50, 'ratings')
  for (let n = 0; n < 8; n++) {
    const mon = all[Math.floor((n * all.length) / 8)], from = startOf(ctx, mon)
    for (const split of new Set([from, ctx.last])) {
      const t = tipsFor(game, { pokemon: mon, moves: [], level: 5 }, { split, starter: 'water', tips })
      const text = [whenText(t), roleText(t), ...noteFor(t, tips).text, ...t.moves.map((m) => `${moveWhy(t, m)} ${sourceOf(m)}`), ...t.held.concat(t.laterItems).map((h) => `${h.name} ${h.why} ${h.area}`), ...t.laterTms.map(sourceOf), ...t.evos.map(howText), ...t.fights.map((f) => fightText(t, f))].join('\n')
      assert(!/undefined|NaN|null|Infinity|\[object/.test(text), `${mon}: ${text}`)
      assert(t.moves.length <= 4)
      for (const m of t.moves) {
        assert(game.dex.moves[m.id], m.id)
        if (m.by === 'tm') assert(ctx.tms.get(m.id).split <= split && ctx.tms.get(m.id).sure, `${mon}: ${m.id} is not there yet`)
        if (m.by === 'level') assert(m.level <= t.level, `${mon}: ${m.id} comes at ${m.level}`)
      }
      for (const h of t.held) assert(ctx.items.get(h.item).split <= split, `${mon}: ${h.item} is not there yet`)
      if (game.baseGen < 2) assert.equal(t.held.length, 0)
      for (const f of t.fights) assert(f.boss.no >= split)
    }
  }
})

test('the held items for a team: one each, and never more than the game gives', () => {
  const [game, tips] = load('radical-red'), ctx = contextOf(game), boss = game.bosses.find((b) => b.name === 'Misty')
  const got = heldFor(game, ['ferroseed', 'onix', 'growlithe', 'staryu', 'pidgey', 'machop'].map((pokemon) => ({ pokemon })), boss.id, { tips })
  const count = {}
  for (const h of got) if (h) { count[h.item] = (count[h.item] || 0) + 1; assert(h.split <= ctx.no[boss.split]) }
  for (const [item, n] of Object.entries(count)) { const w = ctx.items.get(item); assert(w.shop || n <= w.count, item) }
  assert(got.filter(Boolean).length >= 4)
})

test('notes follow the game: no Fairy, abilities or later moves where there are none', () => {
  const [, red] = load('red-version'), [kaizo, pk] = load('platinum-kaizo')
  for (const n of Object.values(red.notes)) for (const s of n) { assert(!/Fairy/.test(s), s); assert(!mentions(s).some(([kind]) => kind === 'ability'), s) }
  assert(!kaizo.dex.types.includes('Fairy'))
  for (const n of Object.values(pk.notes)) for (const s of n) assert(!/\bFairy\b/.test(s), s)
  // Every key is a real Pokémon somewhere
  const known = new Set(ids.flatMap((id) => Object.keys(read(`static/games/${id}.json`).dex.species)))
  assert.deepEqual([...NOTES.keys()].filter((k) => !known.has(norm(k))), [])
})
