import assert from 'node:assert/strict'
import { test } from 'node:test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import I from '../insurgence.cjs'
const fresh = () => { const h = fs.mkdtempSync(path.join(os.tmpdir(), 'ins-')); return { one: path.join(h, 'one'), two: path.join(h, 'two') } }
const read = (f, n) => fs.readFileSync(path.join(f.two, n), 'utf8'), age = (file, s) => fs.utimesSync(file, Date.now() / 1000 - s, Date.now() / 1000 - s)

test('folders per system', () => {
  assert.deepEqual(I.folders('/h', { APPDATA: '/h/roam' }, 'win32').two, path.join('/h/roam', 'Pokemon Insurgence'))
  assert.deepEqual(I.folders('/h', {}, 'linux').two, path.join('/h', '.local', 'share', 'Pokemon Insurgence'))
  assert.deepEqual(I.folders('/h', {}, 'darwin').two, path.join('/h', 'Library', 'Application Support', 'Pokemon Insurgence'))
})
test('connect, update the script, disconnect', () => {
  const f = fresh()
  assert.equal(I.present(f), false)
  assert.deepEqual(I.link('A', f), { later: true }); assert.equal(fs.existsSync(f.two), false, 'the game makes its own folder')
  fs.mkdirSync(f.two)
  assert.equal(I.isLinked(f), false)
  assert.deepEqual(I.link('A', f), { later: false }); I.link('B', f)
  const script = path.join(f.two, 'nuzlocke-link.rb')
  assert.deepEqual(JSON.parse(read(f, 'mkxp.json')), { preloadScript: [script.replace(/\\/g, '/')] })
  assert.equal(read(f, 'nuzlocke-link.rb'), 'B'); assert.equal(I.isLinked(f), true)
  I.unlink(f)
  assert.deepEqual(fs.readdirSync(f.two), []); assert.equal(I.isLinked(f), false)
})
test("the player's own settings stay", () => {
  const f = fresh(); fs.mkdirSync(f.two)
  const own = path.join(f.two, 'mkxp.json')
  fs.writeFileSync(own, '{"smoothScaling":1,"preloadScript":"mine.rb"}')
  I.link('A', f)
  assert.deepEqual(JSON.parse(read(f, 'mkxp.json')).preloadScript.length, 2)
  I.unlink(f)
  assert.deepEqual(JSON.parse(read(f, 'mkxp.json')), { smoothScaling: 1, preloadScript: ['mine.rb'] })
  fs.writeFileSync(own, '{ // mine\n}')
  assert.throws(() => I.link('A', f), /left as it is/); assert.equal(read(f, 'mkxp.json'), '{ // mine\n}'); assert.equal(I.isLinked(f), false)
})
test('the running game first, then the newest save', () => {
  const f = fresh()
  assert.equal(I.current(f), null)
  fs.mkdirSync(f.one); fs.mkdirSync(f.two)
  const put = (dir, n, text, s) => { const p = path.join(dir, n); fs.writeFileSync(p, text); age(p, s) }
  put(f.one, 'Game.rxdata', 'old', 9000); put(f.one, 'Game_2.rxdata', 'new', 8000); put(f.one, 'Save_0_Backup_1.rxdata', 'backup', 10)
  const save = () => Buffer.from(JSON.parse(I.current(f).text).save, 'base64').toString()
  assert.equal(save(), 'new')
  put(f.two, 'Game.rxdata', 'two', 100); assert.equal(save(), 'two')
  put(f.two, 'nuzlocke-link.json', '{"v":1}', 3); assert.equal(I.current(f).text, '{"v":1}')
  put(f.two, 'nuzlocke-link.json', '{"v":1}', 60); assert.equal(save(), 'two', 'the game was closed')
})
