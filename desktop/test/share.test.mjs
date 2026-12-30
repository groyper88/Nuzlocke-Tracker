import assert from 'node:assert/strict'
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url), { createShare, parse, encode, isLocal } = require('../share.cjs'), { readSaves } = require('../tether-saves.cjs')

const here = Object.values(os.networkInterfaces()).flat().find((i) => !i.internal && i.family === 'IPv4').address
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nuz-share-'))
let n = 0
const make = (port, file = path.join(dir, `${n++}.json`)) => ({ ...createShare({ file, port, ok: (ip) => ip === here, retry: 100 }), file })
const until = async (f, ms = 4000) => { for (let i = 0; i < ms / 20; i++) { if (f()) return; await new Promise((r) => setTimeout(r, 20)) } assert.fail('waited too long: ' + f) }
const listening = (port) => new Promise((ok) => { const s = net.connect(port, here, () => { s.destroy(); ok(true) }); s.on('error', () => ok(false)) })

test('two players share after one gives the other a code, find each other again, and either can stop', async () => {
  let a = make(41001), b = make(41001)
  try {
    assert.equal(await listening(41001), false, 'nothing listens before a code is asked for')
    const code = a.create('run-a')
    assert.match(code, /^NUZ-/)
    a.send('run-a', '["mine"]')
    assert.equal(b.join('run-b', 'NUZ-nonsense'), false)
    assert.equal(b.join('run-b', ` ${code}\n`), true)
    await until(() => b.state('run-b').data === '["mine"]')
    b.send('run-b', '["yours"]')
    await until(() => a.state('run-a').data === '["yours"]')
    assert.deepEqual([a.state('run-a').state, a.state('run-a').code, a.state('other').state], ['connected', null, 'off'])
    assert.equal(a.state('run-a', a.state('run-a').seq).data, null, 'nothing new')
    assert.equal(await listening(41001), false, 'nobody else can knock while they are connected')

    // The code works once
    const c = make(41001); c.join('run-c', code); await new Promise((r) => setTimeout(r, 400)); assert.equal(c.state('run-c').state, 'waiting'); c.close()
    // Both apps restart
    a.close(); b.close()
    a = make(41001, a.file); b = make(41001, b.file)
    b.open('run-b'); a.open('run-a'); a.send('run-a', '["later"]')
    await until(() => b.state('run-b').data === '["later"]')
    const d = make(41001); a.close(); a.open('run-a'); d.join('run-d', code); await new Promise((r) => setTimeout(r, 400)); assert.equal(d.state('run-d').state, 'waiting', 'the old code opens nothing'); d.close()
    await until(() => b.state('run-b').state === 'connected' && a.state('run-a').state === 'connected')

    b.stop('run-b')
    await until(() => a.state('run-a').state === 'off')
    assert.equal(a.state('run-a').problem, 'stopped')
    assert.deepEqual([fs.readFileSync(a.file, 'utf8'), fs.readFileSync(b.file, 'utf8')], ['{}', '{}'])
    assert.equal(await listening(41001), false)
  } finally { a.close(); b.close() }
})
test('strangers get one random number and nothing else', async () => {
  const a = make(41011)
  try {
    a.create('run'); a.send('run', '["private"]')
    await until(() => a.state('run').code)
    const got = await new Promise((ok) => { let d = Buffer.alloc(0); const s = net.connect(41011, here); s.on('data', (x) => { d = Buffer.concat([d, x]) }); s.on('close', () => ok(d)); s.on('error', () => {}); s.write(Buffer.concat([Buffer.alloc(16), Buffer.from([0, 0, 0, 40]), Buffer.alloc(40)])) })
    assert.equal(got.length, 16)
    const big = await new Promise((ok) => { const s = net.connect(41011, here); s.resume(); s.on('close', () => ok(true)); s.on('error', () => {}); s.write(Buffer.concat([Buffer.alloc(16), Buffer.from([255, 0, 0, 0])])) })
    assert.ok(big)
    assert.equal(a.state('run').state, 'waiting')
  } finally { a.close() }
})
test('only home and virtual networks count', () => {
  for (const ip of ['192.168.1.5', '10.0.0.2', '172.20.1.1', '100.101.1.1', '25.3.3.3', '26.1.1.1']) assert.ok(isLocal(ip), ip)
  for (const ip of ['8.8.8.8', '127.0.0.1', '169.254.1.1', '172.32.0.1', '100.128.0.1', '::1', 'example.com']) assert.ok(!isLocal(ip), ip)
  const secret = Buffer.alloc(16, 3)
  assert.deepEqual(parse(encode({ port: 38126, secret, ips: ['192.168.1.5', '8.8.8.8'] })).ips, ['192.168.1.5'])
  assert.equal(parse(encode({ port: 38126, secret, ips: ['8.8.8.8'] })), null)
  assert.equal(parse(encode({ port: 80, secret, ips: ['192.168.1.5'] })), null)
})
test('save files: only the ones Tetherwalk names, each sent once, and read again only when it changed', () => {
  const d = fs.mkdtempSync(path.join(dir, 'tw-')), name = 'a'.repeat(40), put = (f, size, fill) => { const p = path.join(d, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, Buffer.alloc(size, fill)); return p }
  put(`saves/${name}.sav`, 131072, 1); put(`saves/${name}.s3.sav`, 131072, 2); put('saves/notes.sav', 131072, 3); put(`saves/${name}.solo.sav`, 9, 4)
  const point = put(`checkpoints/${name}/0a1b2c3d-12.ss`, 0x61000, 5)
  put(`checkpoints/${name}/0a1b2c3d-13.ss.tmp`, 0x61000, 6); put(`checkpoints/${name}/index.json`, 20, 7); put('checkpoints/other/solo-1.ss', 0x61000, 8)
  const first = readSaves([], d), ids = first.map((f) => f.id)
  assert.deepEqual(first.map((f) => Buffer.from(f.data, 'base64').length).sort(), [131072, 131072, 0x61000])
  assert.ok(first.every((f) => f.at > 1e12))
  const read = fs.readFileSync; let reads = 0
  fs.readFileSync = (...a) => { reads++; return read(...a) }
  try {
    assert.deepEqual(readSaves(ids, d).map((f) => f.data), [undefined, undefined, undefined]); assert.equal(reads, 0)
    fs.writeFileSync(point, Buffer.alloc(0x61000, 9)); fs.utimesSync(point, new Date(), new Date(Date.now() + 5000))
    assert.equal(readSaves(ids, d).filter((f) => f.data).length, 1); assert.equal(reads, 1)
  } finally { fs.readFileSync = read }
  assert.equal(readSaves([], d).filter((f) => f.data).length, 3, 'a page that starts again gets everything')
  assert.deepEqual(readSaves([], path.join(d, 'none')), [])
})
