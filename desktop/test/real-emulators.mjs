// Proves that the real emulators load the link by themselves after one Connect. On Linux DeSmuME runs in Wine; on a Mac there is only mGBA.
// Usage: node test/real-emulators.mjs <folder with the unpacked emulators> [screenshot dir]
// The two games are made here: an endless loop with a valid header, no Nintendo code.
// mGBA asks about games in a temporary folder, so on Mac and Linux they lie in the home folder.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
const E = createRequire(import.meta.url)('../emulators.cjs')
const [emus, dir] = process.argv.slice(2).map((d) => path.resolve(d)), root = path.join(import.meta.dirname, '..')
const work = fs.mkdtempSync(path.join(process.platform === 'win32' ? os.tmpdir() : os.homedir(), 'nuz-emu-')), home = path.join(work, 'link'), roms = path.join(work, 'my games')
fs.mkdirSync(roms)

const LOOP = 0xeafffffe
const gba = Buffer.alloc(0x1000)
gba.writeUInt32LE(0xea00002e, 0); gba.write('NUZLINKTEST\0BNZE00', 0xa0, 'latin1'); gba[0xb2] = 0x96
gba[0xbd] = -(gba.subarray(0xa0, 0xbd).reduce((a, b) => a + b, 0) + 0x19) & 255; gba.writeUInt32LE(LOOP, 0xc0)
fs.writeFileSync(path.join(roms, 'Test Game v1.0.gba'), gba)
const nds = Buffer.alloc(0x8000)
nds.write('NUZLINKTEST\0CNZE00', 0, 'latin1')
;[[0x20, 0x4000, 0x2000000, 0x2000000, 0x200], [0x30, 0x4200, 0x2380000, 0x2380000, 0x200], [0x80, 0x8000, 0x4000], [0x4000, LOOP], [0x4200, LOOP]]
  .forEach(([at, ...v]) => v.forEach((x, i) => nds.writeUInt32LE(x, at + i * 4)))
fs.writeFileSync(path.join(roms, 'Test Game v1.0.nds'), nds)

E.installScript(home, fs.readFileSync(path.join(root, '..', 'static', 'lua', 'nuzlocke-link.lua'), 'utf8'))
// Saved for the run's page, and printed small, because the log is easier to reach than the pictures
const shot = (name) => {
  if (!dir) return
  if (process.platform === 'darwin') { try { execFileSync('screencapture', ['-x', path.join(dir, name + '.png')]) } catch {} return }
  if (process.platform === 'linux') { try { execFileSync('import', ['-window', 'root', path.join(dir, name + '.png')], { stdio: 'ignore' }) } catch {} return }
  const file = path.join(dir, name), ps = `Add-Type -A System.Windows.Forms,System.Drawing; $b=[Windows.Forms.SystemInformation]::VirtualScreen; $i=New-Object Drawing.Bitmap $b.Width,$b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size); $i.Save('${file}.png'); (New-Object Drawing.Bitmap $i,([int]($b.Width*0.7)),([int]($b.Height*0.7))).Save('${file}.jpg',[Drawing.Imaging.ImageFormat]::Jpeg)`
  try { execFileSync('powershell', ['-NoProfile', '-Command', ps]); console.log(`picture ${name} ${fs.readFileSync(file + '.jpg').toString('base64')}`) } catch (e) { console.log('no picture', e.message) }
}
// What the program really is: inside a Mac's .app, or behind Wine
const start = (exe, args) => {
  const real = /\.app$/.test(exe) ? path.join(exe, 'Contents', 'MacOS', 'mGBA') : exe, wine = process.platform === 'linux' && /\.exe$/.test(exe), [program, first] = wine ? E.opener(exe) : [real, []]
  return spawn(program, [...first, ...(wine ? args.map(E.toWine) : args)], { cwd: path.dirname(exe), stdio: 'ignore', detached: process.platform === 'linux' })
}
const stop = (p) => { try { if (process.platform === 'linux') process.kill(-p.pid, 'SIGKILL'); else p.kill() } catch {} }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
async function play(name, exe, args, kind, code) {
  const file = path.join(home, kind, 'nuzlocke-link.json')
  fs.rmSync(file, { force: true })
  const p = start(exe, args)
  let got = null
  for (let i = 0; !got && i < 60; i++) { await wait(500); try { got = JSON.parse(fs.readFileSync(file, 'utf8')) } catch {} }
  shot(name)
  stop(p); await wait(1500)
  if (kind === 'mgba') console.log('own script:', fs.existsSync(ownOut) && fs.readFileSync(ownOut, 'utf8'))
  if (!got && kind === 'mgba') console.log(fs.readFileSync(E.mgbaIni(exe, process.env.APPDATA), 'latin1').slice(0, 3000), 'exit code', p.exitCode)
  console.log(name, got ? `loaded the link by itself: ${JSON.stringify(got)}` : 'did NOT load the link')
  assert.equal(got?.code, code, name)
}

const all = E.find([emus]), desmume = all.find((f) => /desmume/i.test(path.basename(f))), mgbas = all.filter((f) => /mgba/i.test(path.basename(f)))
assert.ok(mgbas.length >= 2 && (desmume || process.platform === 'darwin'), 'found: ' + all)
const failures = [], check = (f) => f().catch((e) => { console.error(e); failures.push(e) })

// Test machines have no sound card or graphics card, and both emulators stop on a message about it
if (desmume) fs.writeFileSync(path.join(path.dirname(desmume), 'desmume.ini'), '[Sound]\r\nSoundCore2=0\r\n')
for (const exe of mgbas) fs.mkdirSync(path.dirname(E.mgbaIni(exe, process.env.APPDATA)), { recursive: true })
for (const exe of mgbas) fs.writeFileSync(path.join(path.dirname(E.mgbaIni(exe, process.env.APPDATA)), 'config.ini'), '[ports.qt]\naudioSync=0\nvideoSync=0\n') // or it waits for sound forever
for (const exe of mgbas) fs.writeFileSync(E.mgbaIni(exe, process.env.APPDATA), `[General]\ndisplayDriver=0\n\n[autorunSettings]\n0=${E.autorunEntry(path.join(work, 'own.lua'))}\n`)
// A script of the player's own must keep running next to ours. It also tells apart "no script ran" and "the game stands still".
const own = path.join(work, 'own.lua'), ownOut = path.join(work, 'own.txt')
fs.writeFileSync(own, `local n = 0
local function out(s) local f = io.open([[${ownOut}]], "a"); f:write(s .. "\\n"); f:close() end
out("loaded " .. type(emu) .. " " .. type(callbacks) .. " " .. type(console))
callbacks:add("start", function() out("start " .. type(emu)) end)
callbacks:add("frame", function() n = n + 1; if n == 1 or n == 60 then out("frame " .. n .. " " .. type(emu)) end end)`)

if (desmume) await check(async () => {
  const rom = path.join(roms, 'Test Game v1.0.nds')
  assert.equal(E.isDesmumeLinked(desmume), false)
  // Opened once before connecting, as a player would have
  const p = start(desmume, [rom]); await wait(10000); for (let i = 0; i < 40 && !/Recent Rom 0=./.test(fs.readFileSync(path.join(path.dirname(desmume), 'desmume.ini'), 'latin1')); i++) await wait(1000); shot('desmume-first'); stop(p); await wait(1000)
  const r = E.linkDesmume(desmume, E.scriptFor(home, 'desmume'), path.join(root, 'lua', 'lua51.dll'))
  console.log('DeSmuME', r)
  await play('desmume', desmume, [rom], 'desmume', 'CNZE')
})
for (const exe of mgbas) await check(async () => {
  const rom = path.join(roms, 'Test Game v1.0.gba'), r = E.linkMgba(exe, E.scriptFor(home, 'mgba'), process.env.APPDATA)
  console.log(exe, r)
  if (/0\.10|old/.test(exe)) return assert.deepEqual(r, { old: true })
  await play('mgba', exe, [rom], 'mgba', 'BNZE')
  await play('mgba-again', exe, [rom], 'mgba', 'BNZE') // mGBA has rewritten its settings by now
  assert.equal(E.isMgbaLinked(exe, process.env.APPDATA), true)
  // An older mGBA on the same computer breaks the list when it saves its settings
  const older = mgbas.find((f) => /0\.10|old/.test(f)), ini = E.mgbaIni(exe, process.env.APPDATA)
  if (older && E.mgbaIni(older, process.env.APPDATA) === ini) {
    const p = start(older, [rom]); await wait(8000); stop(p); await wait(1500)
    const broke = !E.isMgbaLinked(exe, process.env.APPDATA)
    if (!broke) fs.writeFileSync(ini, E.setKey(fs.readFileSync(ini, 'latin1'), 'autorunSettings', '0', '@Invalid()'), 'latin1')
    console.log('older mGBA broke the list by itself:', broke, E.autorunList(fs.readFileSync(ini, 'latin1')).map((e) => e.slice(0, 12)))
    assert.equal(E.isMgbaLinked(exe, process.env.APPDATA), false)
    assert.equal(E.repairMgba(exe, E.scriptFor(home, 'mgba'), process.env.APPDATA), true)
    await play('mgba-repaired', exe, [rom], 'mgba', 'BNZE')
  }
  E.unlinkMgba(exe, process.env.APPDATA)
  assert.equal(E.isMgbaLinked(exe, process.env.APPDATA), false)
})
process.exit(failures.length ? 1 : 0)
