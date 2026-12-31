// Finds DeSmuME, mGBA and Azahar and makes them load the link script by themselves. No Electron in here, so it can be tested alone.
//
// DeSmuME 0.9.13: with [Scripting] AutoLoad=1 in desmume.ini it runs <Lua folder>/<game file name>.lua when a game opens.
//   So every game gets a one-line file there that runs our script.
// mGBA 0.11+: runs the scripts listed under [autorunSettings] in qt.ini at startup. Older versions cannot.
// Azahar: has no scripts, but shares the game's memory on this computer with [Debugging] enable_rpc_server=true in qt-config.ini.
//   The app runs static/3ds/nuzlocke-link-3ds.mjs, which reads it and writes the same link file.
// On Mac and Linux mGBA and Azahar work the same way. DeSmuME has no scripts there at all (its Lua is Windows only), but the Windows
// DeSmuME inside Wine does, so that one is accepted. An "exe" below is a program, a Mac .app folder, or a Flatpak's launcher.
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

/** Where we are. Tests change it. */
const sys = { platform: process.platform, home: os.homedir(), env: process.env }
const windows = () => sys.platform === 'win32'

const MARK = '-- Nuzlocke Tracker desktop app: starts the live link for this game. Safe to delete.'
const SCRIPT = 'nuzlocke-link.lua', DATA = 'nuzlocke-link.json'
const read = (f) => { try { return fs.readFileSync(f, 'latin1') } catch { return null } }
const write = (f, text) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text, 'latin1') }

// ini files ------------------------------------------------------------------
const sectionOf = (lines, name) => {
  const start = lines.findIndex((l) => l.trim().toLowerCase() === `[${name.toLowerCase()}]`)
  if (start < 0) return null
  let end = lines.findIndex((l, i) => i > start && /^\s*\[/.test(l))
  if (end < 0) end = lines.length
  while (end > start + 1 && !lines[end - 1].trim()) end--
  return { start, end }
}
const keyOf = (line) => { const i = line.indexOf('='); return i < 0 ? null : line.slice(0, i).trim().toLowerCase() }
function getKey(text, section, key) {
  const lines = (text || '').split(/\r?\n/), s = sectionOf(lines, section)
  if (!s) return null
  const line = lines.slice(s.start + 1, s.end).find((l) => keyOf(l) === key.toLowerCase())
  return line === undefined ? null : line.slice(line.indexOf('=') + 1).trim()
}
/** Changes one key and leaves every other byte of the file alone. */
function setKey(text, section, key, value) {
  const eol = !text || text.includes('\r\n') ? '\r\n' : '\n'
  const lines = (text || '').split(/\r?\n/), s = sectionOf(lines, section)
  if (!s) {
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop()
    return lines.concat(`[${section}]`, `${key}=${value}`, '').join(eol)
  }
  const at = lines.findIndex((l, i) => i > s.start && i < s.end && keyOf(l) === key.toLowerCase())
  if (at < 0) lines.splice(s.end, 0, `${key}=${value}`)
  else lines[at] = `${key}=${value}`
  return lines.join(eol)
}

// Finding them ---------------------------------------------------------------
const NAMES = {
  win32: [/^desmume.*\.exe$/i, /^mgba(-qt)?\.exe$/i, /^azahar\.exe$/i],
  darwin: [/^desmume.*\.exe$/i, /^mgba.*\.app$/i, /^azahar.*\.app$/i],
  linux: [/^desmume.*\.exe$/i, /^(mgba-qt|mgba.*\.appimage|io\.mgba\.mGBA)$/i, /^(azahar|azahar.*\.appimage|org\.azahar_emu\.Azahar)$/i]
}
const kindOf = (file) => ['desmume', 'mgba', 'azahar'][(NAMES[sys.platform] || NAMES.linux).findIndex((r) => r.test(file))] || null
function find(dirs, depth = 3) {
  const found = new Map()
  const walk = (dir, left) => {
    let list
    try { list = fs.readdirSync(dir, { withFileTypes: true }) } catch { return }
    for (const e of list) {
      const p = path.join(dir, e.name)
      // Programs from a package manager, and Flatpak's, are links
      const mac = /\.app$/i.test(e.name)
      if (kindOf(e.name) && (mac ? e.isDirectory() : e.isFile() || (e.isSymbolicLink() && fs.existsSync(p)))) found.set(p.toLowerCase(), p)
      else if (mac) continue
      else if (e.isDirectory() && left > 0 && !/^(node_modules|\..*|\$.*)$/i.test(e.name)) walk(p, left - 1)
    }
  }
  for (const d of dirs) if (d) walk(d, depth)
  return [...found.values()]
}

/** "x64" or "x86", from the program's own header. */
function machine(exe) {
  const fd = fs.openSync(exe, 'r')
  try {
    const b = Buffer.alloc(4096)
    fs.readSync(fd, b, 0, 4096, 0)
    const at = b.readUInt32LE(0x3c)
    return at < 4090 && b.readUInt16LE(at + 4) === 0x8664 ? 'x64' : 'x86'
  } finally { fs.closeSync(fd) }
}

// DeSmuME --------------------------------------------------------------------
/** Under Wine the ini and the scripts hold Windows paths. Z: is the whole computer, C: is a folder of Wine's. */
const toWine = (p) => (windows() ? p : 'Z:' + p.replace(/\//g, '\\'))
const driveC = (exe) => /^.*\/drive_c(?=\/)/.exec(exe)?.[0] || path.join(sys.env.WINEPREFIX || path.join(sys.home, '.wine'), 'drive_c')
function fromIni(exe, p) {
  if (windows()) return path.resolve(path.dirname(exe), p.replace(/[\\/]/g, path.sep))
  const drive = /^([a-z]):/i.exec(p), rest = p.slice(drive ? 2 : 0).replace(/\\/g, '/')
  return !drive ? path.resolve(path.dirname(exe), rest) : drive[1].toLowerCase() === 'c' ? path.join(driveC(exe), rest) : path.join('/', rest)
}
const desmumeIni = (exe) => path.join(path.dirname(exe), 'desmume.ini')
function luaFolder(exe, ini) {
  return fromIni(exe, getKey(ini, 'PathSettings', 'Lua') || '.\\Lua')
}
/** Every DS game the player opened before, and the games lying next to those. */
function games(exe, ini) {
  const out = new Set(), dirs = new Set()
  for (let i = 0; i < 10; i++) {
    const rom = getKey(ini, 'General', `Recent Rom ${i}`)
    if (!rom) continue
    const full = fromIni(exe, rom)
    out.add(path.basename(full).replace(/\.[^.]*$/, ''))
    dirs.add(path.dirname(full))
  }
  for (const d of dirs) {
    let list = []
    try { list = fs.readdirSync(d) } catch {}
    for (const f of list.filter((f) => /\.nds$/i.test(f)).slice(0, 500)) out.add(f.replace(/\.[^.]*$/, ''))
  }
  return [...out]
}
const starter = (script) => `${MARK}\r\ndofile([==[${toWine(script)}]==])\r\n`

function linkDesmume(exe, script, dll) {
  const iniFile = desmumeIni(exe), before = read(iniFile)
  if (before === null || getKey(before, 'Scripting', 'AutoLoad') !== '1') write(iniFile, setKey(before, 'Scripting', 'AutoLoad', '1'))
  const ownDll = path.join(path.dirname(exe), 'lua51.dll')
  let lua = fs.existsSync(ownDll)
  if (!lua && dll && machine(exe) === 'x64') { fs.copyFileSync(dll, ownDll); lua = true }
  return { ...refreshDesmume(exe, script), lua, restart: getKey(before, 'Scripting', 'AutoLoad') !== '1' }
}
/** Gives newly opened games their one-line file. Never touches a file the player made. */
function refreshDesmume(exe, script) {
  const ini = read(desmumeIni(exe)), dir = luaFolder(exe, ini), names = games(exe, ini), added = [], kept = []
  for (const n of names) {
    const f = path.join(dir, n + '.lua'), old = read(f)
    if (old !== null && !old.startsWith(MARK)) { kept.push(n); continue }
    if (old !== starter(script)) { write(f, starter(script)); added.push(n) }
  }
  return { games: names, added, kept }
}
function unlinkDesmume(exe) {
  const iniFile = desmumeIni(exe), ini = read(iniFile)
  if (ini !== null) write(iniFile, setKey(ini, 'Scripting', 'AutoLoad', '0'))
  const dir = luaFolder(exe, ini)
  let list = []
  try { list = fs.readdirSync(dir) } catch {}
  for (const f of list) if (/\.lua$/i.test(f) && read(path.join(dir, f))?.startsWith(MARK)) fs.unlinkSync(path.join(dir, f))
}
const isDesmumeLinked = (exe) => getKey(read(desmumeIni(exe)), 'Scripting', 'AutoLoad') === '1'

// mGBA -----------------------------------------------------------------------
/** Mac and Linux: ~/.config, or a Flatpak's own */
const configHome = (exe) => {
  const id = /^(io\.mgba\.mGBA|org\.azahar_emu\.Azahar)$/i.exec(path.basename(exe))?.[0]
  return id ? path.join(sys.home, '.var', 'app', id, 'config') : sys.env.XDG_CONFIG_HOME || path.join(sys.home, '.config')
}
const mgbaIni = (exe, appData) => {
  const dir = path.dirname(exe)
  if (!windows()) return path.join(fs.existsSync(path.join(dir, 'portable.ini')) ? dir : path.join(configHome(exe), 'mgba'), 'qt.ini')
  return path.join(fs.existsSync(path.join(dir, 'portable.ini')) ? dir : path.join(appData, 'mGBA'), 'qt.ini')
}
/** Newer versions hold the name of the setting. An AppImage is compressed, so there the version decides. */
const versions = new Map()
function canAutorun(exe) {
  if (/\.app$/i.test(exe)) {
    const dir = path.join(exe, 'Contents', 'MacOS')
    return fs.readdirSync(dir).some((f) => fs.readFileSync(path.join(dir, f)).includes('autorunSettings'))
  }
  if (/\.appimage$/i.test(exe)) {
    if (!versions.has(exe)) {
      let v = /(\d+)\.(\d+)/.exec(path.basename(exe))
      try { v ??= /(\d+)\.(\d+)/.exec(execFileSync(exe, ['--version'], { timeout: 5000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) } catch {}
      versions.set(exe, !v || Number(v[1]) > 0 || Number(v[2]) >= 11)
    }
    return versions.get(exe)
  }
  if (path.basename(exe) === 'io.mgba.mGBA') {
    const app = path.join(path.dirname(exe), '..', '..', 'app', 'io.mgba.mGBA', 'current', 'active', 'files', 'bin')
    return ['mgba-qt', 'mgba'].some((f) => { try { return fs.readFileSync(path.join(app, f)).includes('autorunSettings') } catch { return false } })
  }
  return fs.readFileSync(exe).includes('autorunSettings')
}

/** One startup script the way Qt's QSettings stores mGBA's own ScriptInfo type. Every byte is escaped, so no quoting rules apply. */
function autorunEntry(script) {
  const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b }
  const type = Buffer.from('QGBA::AutorunScriptModel::ScriptInfo\0', 'latin1'), file = Buffer.from(script.replace(/\\/g, '/'), 'utf8')
  const bytes = Buffer.concat([u32(127), u32(type.length), type, Buffer.from([0, 1]), u32(file.length), file, Buffer.from([1])])
  return `@Variant(${[...bytes].map((b) => '\\x' + b.toString(16)).join('')})`
}
/** Undoes QSettings' escaping, to recognise our entry after mGBA has rewritten it in its own style. */
function unescape(value) {
  const names = { a: '\x07', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v' }
  return value.replace(/^"|"$/g, '').replace(/\\(?:x([0-9a-fA-F]+)|([0-7]{1,3})|(.))/g, (_, hex, oct, c) =>
    hex ? String.fromCharCode(parseInt(hex, 16) & 255) : oct ? String.fromCharCode(parseInt(oct, 8) & 255) : names[c] ?? c)
}
function autorunList(ini) {
  const list = []
  for (let i = 0; ; i++) { const v = getKey(ini, 'autorunSettings', String(i)); if (v === null) return list; list.push(v) }
}
// An older mGBA uses the same settings file but does not know this kind of entry, and saves it as "@Invalid()". The newer one then
// stops reading the list there, so no script behind it runs.
const isBroken = (entry) => /^"?@Invalid\(\)"?$/.test(entry)
const isOurs = (entry) => unescape(entry).includes(SCRIPT)
function writeAutorun(iniFile, list) {
  const text = read(iniFile) || '', lines = text.split(/\r?\n/), s = sectionOf(lines, 'autorunSettings')
  if (s) lines.splice(s.start, s.end - s.start)
  let out = lines.join(text.includes('\r\n') ? '\r\n' : '\n')
  list.forEach((v, i) => { out = setKey(out, 'autorunSettings', String(i), v) })
  write(iniFile, out)
}
function linkMgba(exe, script, appData) {
  if (!canAutorun(exe)) return { old: true }
  const iniFile = mgbaIni(exe, appData), list = autorunList(read(iniFile)), want = autorunEntry(script)
  const right = list.filter(isOurs)
  if (!list.some(isBroken) && right.length === 1 && unescape(right[0]) === unescape(want)) return { restart: false }
  writeAutorun(iniFile, [...list.filter((e) => !isOurs(e) && !isBroken(e)), want])
  return { restart: true }
}
function unlinkMgba(exe, appData) {
  const iniFile = mgbaIni(exe, appData), list = autorunList(read(iniFile))
  if (list.some(isOurs)) writeAutorun(iniFile, list.filter((e) => !isOurs(e)))
}
const isMgbaLinked = (exe, appData) => {
  const list = autorunList(read(mgbaIni(exe, appData))), broken = list.findIndex(isBroken)
  return (broken < 0 ? list : list.slice(0, broken)).some(isOurs)
}
/** Puts our entry back after an older mGBA broke the list. True if it did. A list the player emptied stays empty. */
function repairMgba(exe, script, appData) {
  return autorunList(read(mgbaIni(exe, appData))).some(isBroken) && !!linkMgba(exe, script, appData).restart
}

// Azahar ---------------------------------------------------------------------
const azaharIni = (exe, appData) => {
  const config = path.join(configHome(exe), 'azahar-emu', 'qt-config.ini')
  if (sys.platform === 'darwin') { // Azahar prefers the Linux folders there if any of them exists
    const old = [path.dirname(config), path.join(sys.env.XDG_DATA_HOME || path.join(sys.home, '.local', 'share'), 'azahar-emu'), path.join(sys.env.XDG_CACHE_HOME || path.join(sys.home, '.cache'), 'azahar-emu')]
    return old.some((d) => fs.existsSync(d)) ? config : path.join(sys.home, 'Library', 'Application Support', 'Azahar', 'config', 'qt-config.ini')
  }
  if (!windows()) return config
  const own = path.join(path.dirname(exe), 'user')
  return path.join(fs.existsSync(own) ? own : path.join(appData, 'Azahar'), 'config', 'qt-config.ini')
}
const RPC = 'enable_rpc_server'
const isAzaharLinked = (exe, appData) => {
  const ini = read(azaharIni(exe, appData))
  return getKey(ini, 'Debugging', RPC) === 'true' && getKey(ini, 'Debugging', RPC + '\\default') !== 'true'
}
/** Windows does not let anyone write to a program that is running. */
const isRunning = (exe) => {
  if (!windows()) try { return execFileSync('ps', ['-A', '-o', 'comm='], { encoding: 'utf8' }).split('\n').some((l) => /^azahar/i.test(path.basename(l.trim()))) } catch { return false }
  try { fs.closeSync(fs.openSync(exe, 'r+')); return false } catch (e) { return e.code === 'EBUSY' } }
/** Azahar writes all its settings when it closes, so a change made while it is open would be lost. */
function setAzahar(exe, appData, on) {
  if (isRunning(exe)) return { running: true }
  const f = azaharIni(exe, appData)
  write(f, setKey(setKey(read(f), 'Debugging', RPC + '\\default', on ? 'false' : 'true'), 'Debugging', RPC, String(on)))
  return { restart: false }
}

// The file the script writes --------------------------------------------------
/** The emulators open files with old Windows calls, so the folder must have a plain ASCII path. */
const linkHome = (userData, programData) => /^[\x20-\x7e]*$/.test(userData) ? path.join(userData, 'link') : path.join(programData, 'Nuzlocke Tracker', 'link')
const STALE = 15000
/** The newest link file any emulator is writing right now, or null. An old file belongs to an earlier game, so it is never used. */
function current(home, now = Date.now()) {
  let best = null
  for (const kind of ['desmume', 'mgba', 'azahar']) {
    const file = path.join(home, kind, DATA)
    try { const { mtimeMs } = fs.statSync(file); if (now - mtimeMs <= STALE && (!best || mtimeMs > best.mtimeMs)) best = { file, mtimeMs } } catch {}
  }
  return best && { time: best.mtimeMs, text: fs.readFileSync(best.file, 'utf8') }
}
/** Puts the script in place, one copy per emulator so that they never write to the same file. */
function installScript(home, text) {
  for (const kind of ['desmume', 'mgba']) {
    const f = path.join(home, kind, SCRIPT)
    let old = null
    try { old = fs.readFileSync(f, 'utf8') } catch {}
    if (old !== text) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text) }
  }
}
const scriptFor = (home, kind) => path.join(home, kind, SCRIPT)

/** How to open it: program and arguments */
const opener = (exe) => /\.app$/i.test(exe) ? ['open', [exe]] : !windows() && /\.exe$/i.test(exe) ? ['wine', [exe]] : [exe, []]

module.exports = {
  MARK, sys, toWine, opener, isRunning, find, kindOf, machine, getKey, setKey, unescape, autorunEntry, autorunList, canAutorun, mgbaIni,
  linkDesmume, refreshDesmume, unlinkDesmume, isDesmumeLinked, linkMgba, unlinkMgba, isMgbaLinked, repairMgba, setAzahar, isAzaharLinked,
  linkHome, current, installScript, scriptFor
}
