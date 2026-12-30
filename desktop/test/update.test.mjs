import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url), U = require('../update.cjs'), { swap } = require('../swap.cjs')
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'nuz-up-'))
const put = (f, t = '') => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t) }
const read = (...f) => fs.readFileSync(path.join(...f), 'utf8')

test('which version is newer', () => {
  for (const [a, b] of [['0.5.1', '0.5.0'], ['0.10.0', '0.9.9'], ['1.0.0', '0.99.0']]) assert.deepEqual([U.isNewer(a, b), U.isNewer(b, a)], [true, false])
  for (const [a, b] of [['0.5.0', '0.5.0'], ['abc', '0.5.0'], ['1.0', '0.5.0'], [undefined, '0.5.0'], ['1.0.0-x', '0.5.0']]) assert.equal(U.isNewer(a, b), false)
})

const app = (dir, v) => { put(path.join(dir, 'program'), v); put(path.join(dir, 'resources', 'app.asar'), v); if (v === 'new') put(path.join(dir, 'added'), v) }
test('replaces the app\'s files and leaves the player\'s own', async () => {
  const d = tmp(), target = path.join(d, 'app'), stage = path.join(target, '.update'), root = path.join(stage, 'new', 'x')
  app(target, 'old'); put(path.join(target, 'my emulator', 'game.sav'), 'mine'); app(root, 'new')
  await swap({ target, stage, root }, 'linux')
  assert.deepEqual([read(target, 'program'), read(target, 'resources', 'app.asar'), read(target, 'added'), read(target, 'my emulator', 'game.sav')], ['new', 'new', 'new', 'mine'])
  assert.ok(U.clean({ stage }))
  assert.equal(fs.existsSync(stage), false)
})
test('puts the old version back when something goes wrong half way', { skip: process.platform === 'win32' || process.getuid?.() === 0 && !fs.existsSync('/dev/full') }, async () => {
  const d = tmp(), target = path.join(d, 'app'), stage = path.join(target, '.update'), root = path.join(stage, 'new', 'x')
  app(target, 'old'); app(root, 'new')
  // A pipe cannot be copied, so the copying breaks off after some files
  execFileSync('mkfifo', [path.join(root, 'zz')])
  await assert.rejects(swap({ target, stage, root }, 'linux', 2))
  assert.deepEqual([read(target, 'program'), read(target, 'resources', 'app.asar'), fs.existsSync(path.join(target, 'added')), fs.existsSync(path.join(target, 'zz'))], ['old', 'old', false, false])
})

test('downloads, checks and unpacks; refuses anything that is not what the site announced', { skip: process.platform !== 'linux' }, async () => {
  const d = tmp(), src = path.join(d, 'src'), stage = path.join(d, 'stage')
  put(path.join(src, 'nuzlocke-tracker', 'nuzlocke-tracker-app'), 'x'); put(path.join(src, 'nuzlocke-tracker', 'resources', 'app.asar'), 'x')
  execFileSync('tar', ['-cJf', path.join(d, U.FILES.linux), '-C', src, 'nuzlocke-tracker'])
  const file = fs.readFileSync(path.join(d, U.FILES.linux)), entry = { version: '9.0.0', size: file.length, sha256: crypto.createHash('sha256').update(file).digest('hex') }
  let latest = { linux: entry }
  const server = http.createServer((q, r) => r.end(q.url.startsWith('/download/latest.json') ? JSON.stringify(latest) : q.url.startsWith('/download/' + U.FILES.linux) ? file : ''))
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  const site = 'http://127.0.0.1:' + server.address().port
  try {
    assert.deepEqual(await U.newest(site, '0.5.0', fetch, 'linux'), entry)
    assert.equal(await U.newest(site, '9.0.0', fetch, 'linux'), null)
    assert.equal(await U.newest(site, '0.5.0', fetch, 'darwin'), null)
    const parts = []
    const fresh = await U.prepare(site, entry, { stage }, fetch, (p) => parts.push(p), 'linux')
    assert.ok(fs.existsSync(fresh.exe)); assert.equal(parts.at(-1), 1)
    for (const wrong of [{ ...entry, sha256: '0'.repeat(64) }, { ...entry, size: entry.size - 1 }, { ...entry, size: entry.size + 1 }]) await assert.rejects(U.prepare(site, wrong, { stage }, fetch, undefined, 'linux'), /not complete/)
  } finally { server.close() }
})
test('knows where it may not write', () => {
  assert.equal(U.canReplace({ target: '/private/var/folders/x/AppTranslocation/y/d/Nuzlocke Tracker.app' }, 'darwin'), false)
  assert.equal(U.canReplace({ target: '/Volumes/Nuzlocke Tracker/Nuzlocke Tracker.app' }, 'darwin'), false)
  assert.equal(U.canReplace({ target: tmp() }, 'linux'), true)
  assert.equal(U.canReplace({ target: path.join(tmp(), 'missing') }, 'linux'), false)
})
