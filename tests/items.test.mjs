// The list of missed items: which flag means which item, and what is left at each gym.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { isBought, itemKey, noteTaken, takenItems, tick, trackItems } from '../src/lib/utils/items.js'
import { readFlags } from '../src/lib/utils/gen3-save.js'
import { saveFile, stateFile } from './gen3-sav.mjs'

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), games = fs.readdirSync('data/item-flags').map((f) => f.slice(0, -5))
const set = (b, ...flags) => { for (const n of flags) b[n >> 3] |= 1 << (n & 7); return b }
// A table without `badges` is of a DS game: the link counts the badges itself
const flagsOf = (t, ...flags) => ({ at: t.at, ...(t.badges === undefined ? { badges: 0 } : {}), bytes: set(new Uint8Array(0x800), ...flags.filter((n) => !t.ext || n < t.ext)), more: t.ext ? set(new Uint8Array(0x200), ...flags.filter((n) => n >= t.ext).map((n) => n - t.ext)) : null })

test('every flag belongs to an item that is in the game list', () => {
  for (const id of games) {
    const t = read(`data/item-flags/${id}.json`), keys = new Set(read(`data/games/${id}.json`).items.map(itemKey))
    for (const k of [...Object.keys(t.items), ...(t.loose ?? [])]) assert(keys.has(k), `${id}: ${k} is no longer in the list; run scripts/collect/item_flags again`)
    assert.deepEqual(takenItems(t, flagsOf(t)), { got: [], badges: 0 }, id + ': nothing taken in a new game')
  }
})
test('each item is ticked by its own flag only', () => {
  for (const id of games) {
    const t = read(`data/item-flags/${id}.json`), by = Object.entries(t.items).filter(([, f]) => !Array.isArray(f))
    for (const [k, f] of by) assert.deepEqual(takenItems(t, flagsOf(t, f)).got.sort(), Object.keys(t.items).filter((x) => t.items[x] === f || (Array.isArray(t.items[x]) && t.items[x][0] === 1 && t.items[x].slice(1).includes(f))).sort(), `${id}: ${k}`)
  }
})
test('two things alike need two flags; badges are counted', () => {
  const t = { at: 100, badges: 0x40, items: { a: [1, 8, 9], b: [2, 8, 9], c: 30 } }
  assert.deepEqual(takenItems(t, flagsOf(t, 9, 0x40, 0x41)), { got: ['a'], badges: 2 })
  assert.deepEqual(takenItems(t, flagsOf(t, 8, 9)).got, ['a', 'b'])
  assert.equal(takenItems(t, { at: 101, bytes: new Uint8Array(99) }), null, 'flags that start too late')
  assert.equal(takenItems(t, { at: 100, bytes: new Uint8Array(3) }), null, 'and that end too early')
  assert.equal(takenItems({ ...t, ext: 0x900 }, { at: 100, bytes: new Uint8Array(99) }), null, 'and without the extra ones')
  assert.equal(takenItems(null, flagsOf(t)), null)
  const ds = { at: 0, items: { a: 9 } }
  assert.deepEqual(takenItems(ds, { ...flagsOf(ds, 9), badges: 3 }), { got: ['a'], badges: 3 }, 'DS games send the number of badges')
  assert.equal(takenItems(ds, { ...flagsOf(ds, 9), badges: undefined }), null, 'flags of another kind of game')
})
test('the game only writes news, and never overrules the player', () => {
  const taken = { got: ['a'], badges: 1 }, save = noteTaken({}, taken)
  assert.equal(noteTaken(save, taken), null)
  assert.equal(noteTaken(save, null), null)
  const undone = { ...save, ...tick(save, 'a') }, guide = { splits: [{ id: 'x', badge: true, items: [{ key: 'a' }, { key: 'b' }, { key: 'shop', loose: true }, { key: 'rumour', confidence: 'unverified' }] }, { id: 'y', items: [] }] }
  const at = (s, now) => trackItems(guide, s, now).map((x) => [x.state, x.items.length, x.left.map((i) => i.key)])
  assert.deepEqual(at(save), [['past', 2, ['b']], ['now', 0, []]], 'a badge closes the split')
  assert.deepEqual(at(undone)[0], ['past', 2, ['a', 'b']])
  assert.deepEqual(at({ ...undone, ...noteTaken(undone, { got: ['a', 'b'], badges: 1 }) })[0][2], ['a'])
  assert.deepEqual(tick(undone, 'a').__items.hand, {}, 'ticking again goes back to what the game says')
  assert.deepEqual(at({}), [['now', 2, ['a', 'b']], ['later', 0, []]])
  assert.equal(at({}, 1)[0][0], 'past', 'a boss marked as beaten does the same')
})
test('what shops sell is no missed item, what people give in them is', () => {
  for (const how of ['Department Store 2F', 'Game Corner', 'Prize', '2000 coins']) assert(isBought({ kind: 'item', how }), how)
  for (const how of ['Hidden', 'Given in the Poke Mart', 'On the ground']) assert(!isBought({ kind: 'item', how }), how)
  assert(isBought({ kind: 'mart', how: '' }))
})
test('every game with item flags has its gyms in the guide', () => {
  for (const id of games) assert.equal(read(`static/api/guide/${id}.json`).splits.filter((s) => s.badge).length, /gold|silver/.test(id) ? 16 : 8, id)
})
for (const kind of ['emerald', 'firered']) test(`a checkpoint and a save give the same flags (${kind})`, () => {
  const firered = kind === 'firered', at = firered ? 0xee0 : 0x1270, f = stateFile({ party: [], boxed: [], firered }), ew = 0x21000 + 0x5000
  f.writeUInt32LE(0x02005000, (firered ? 0x5008 : 0x5d8c) + 0x19000) // the pointer to the first save block
  const table = read(`data/item-flags/${kind}.json`), [key, flag] = Object.entries(table.items).find(([, n]) => !Array.isArray(n) && n > 1000)
  f[ew + at + (flag >> 3)] |= 1 << (flag & 7)
  assert.deepEqual(takenItems(table, readFlags(f, kind)).got, [key])
  const sav = saveFile({ party: [], boxed: [], firered, flags: [at, flag] })
  assert.deepEqual(takenItems(table, readFlags(sav, kind)).got, [key])
  assert.equal(readFlags(Buffer.alloc(131072, 0xff), kind), null)
})
