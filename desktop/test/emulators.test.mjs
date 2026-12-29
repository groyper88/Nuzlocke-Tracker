import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
const E = createRequire(import.meta.url)('../emulators.cjs')
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'nuz-'))
const put = (f, t = '') => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t) }

test('ini: changes one key and keeps the rest', () => {
  const ini = '[General]\r\nLanguage=1\r\n\r\n[Scripting]\r\nRecent Lua Script 1=C:\\a.lua\r\n\r\n[Video]\r\nx=2\r\n'
  const out = E.setKey(ini, 'Scripting', 'AutoLoad', '1')
  assert.equal(out, ini.replace('a.lua\r\n', 'a.lua\r\nAutoLoad=1\r\n'))
  assert.equal(E.setKey(out, 'Scripting', 'AutoLoad', '0'), out.replace('AutoLoad=1', 'AutoLoad=0'))
  assert.equal(E.getKey(E.setKey(null, 'Scripting', 'AutoLoad', '1'), 'scripting', 'autoload'), '1')
})

test('DeSmuME: every known game gets a starter, and the player\'s own scripts stay', () => {
  const d = tmp(), exe = path.join(d, 'emu', 'DeSmuME_0.9.13_x64.exe'), roms = path.join(d, 'roms')
  put(exe, Buffer.alloc(4096)); put(path.join(d, 'emu', 'lua51.dll'))
  for (const f of ['Platinum Kaizo.nds', 'Storm v1.0.nds', 'mine.nds']) put(path.join(roms, f))
  put(path.join(d, 'emu', 'desmume.ini'), `[General]\r\nRecent Rom 0=${path.join(roms, 'Platinum Kaizo.nds')}\r\nRecent Rom 1=\r\n`)
  put(path.join(d, 'emu', 'Lua', 'mine.lua'), 'print(1)')
  const r = E.linkDesmume(exe, 'C:\\link\\nuzlocke-link.lua')
  assert.deepEqual([r.lua, r.restart, r.added.sort(), r.kept], [true, true, ['Platinum Kaizo', 'Storm v1.0'], ['mine']])
  assert.match(fs.readFileSync(path.join(d, 'emu', 'Lua', 'Storm v1.0.lua'), 'utf8'), /dofile\(\[==\[C:\\link\\nuzlocke-link\.lua\]==\]\)/)
  assert.equal(E.isDesmumeLinked(exe), true)
  assert.equal(E.linkDesmume(exe, 'C:\\link\\nuzlocke-link.lua').restart, false)
  E.unlinkDesmume(exe)
  assert.deepEqual(fs.readdirSync(path.join(d, 'emu', 'Lua')), ['mine.lua'])
  assert.equal(E.isDesmumeLinked(exe), false)
})

test('mGBA: adds itself to the startup scripts next to the player\'s own', () => {
  const d = tmp(), exe = path.join(d, 'mGBA.exe'), ini = path.join(d, 'qt.ini')
  put(exe, 'xx autorunSettings xx'); put(path.join(d, 'portable.ini'))
  const theirs = E.autorunEntry('C:/scripts/other.lua')
  put(ini, `[autorunSettings]\n0=${theirs}\n\n[ports.qt]\nwidth=3\n`)
  assert.equal(E.linkMgba(exe, 'C:\\link\\nuzlocke-link.lua', d).restart, true)
  const list = E.autorunList(fs.readFileSync(ini, 'latin1'))
  assert.equal(list[0], theirs)
  assert.ok(E.unescape(list[1]).includes('C:/link/nuzlocke-link.lua'))
  assert.equal(E.linkMgba(exe, 'C:\\link\\nuzlocke-link.lua', d).restart, false)
  E.unlinkMgba(exe, d)
  const after = fs.readFileSync(ini, 'latin1')
  assert.deepEqual(E.autorunList(after), [theirs])
  assert.equal(E.getKey(after, 'ports.qt', 'width'), '3')
  put(exe, 'an older mGBA')
  assert.deepEqual(E.linkMgba(exe, 'x', d), { old: true })
})

test('the link file: newest one wins, old ones are ignored', () => {
  const d = tmp(), now = Date.now()
  assert.equal(E.current(d), null)
  put(path.join(d, 'desmume', 'nuzlocke-link.json'), 'ds'); put(path.join(d, 'mgba', 'nuzlocke-link.json'), 'gba')
  fs.utimesSync(path.join(d, 'desmume', 'nuzlocke-link.json'), new Date(now), new Date(now - 3000))
  assert.equal(E.current(d, now).text, 'gba')
  assert.equal(E.current(d, now + 60000), null)
  assert.equal(E.linkHome('C:\\Users\\José\\x', 'C:\\ProgramData').includes('ProgramData'), true)
})

test('finds the emulators', () => {
  const d = tmp()
  put(path.join(d, 'desmume-0.9.13-win64', 'DeSmuME_0.9.13_x64.exe')); put(path.join(d, 'a', 'mGBA.exe')); put(path.join(d, 'a', 'mgba-sdl.exe'))
  assert.deepEqual(E.find([d]).map((p) => E.kindOf(path.basename(p))).sort(), ['desmume', 'mgba'])
})

test('Azahar: turns its memory server on and off, and keeps the other settings', () => {
  const d = tmp(), exe = path.join(d, 'azahar.exe'), ini = path.join(d, 'Azahar', 'config', 'qt-config.ini')
  put(exe); put(ini, '[Core]\nuse_cpu_jit=true\n\n[Debugging]\nenable_rpc_server\\default=true\nenable_rpc_server=false\n')
  assert.equal(E.isAzaharLinked(exe, d), false)
  E.setAzahar(exe, d, true)
  assert.equal(E.isAzaharLinked(exe, d), true)
  assert.equal(fs.readFileSync(ini, 'utf8'), '[Core]\nuse_cpu_jit=true\n\n[Debugging]\nenable_rpc_server\\default=false\nenable_rpc_server=true\n')
  E.setAzahar(exe, d, false)
  assert.equal(E.isAzaharLinked(exe, d), false)
})
