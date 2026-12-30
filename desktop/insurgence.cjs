// Pokemon Insurgence runs by itself, without an emulator. Insurgence 2 reads settings from its own folder in the player's
// files, and one of them names a script to load at the start. That is where the link goes, so no file of the game is changed.
// Without it (or with Insurgence 1.2) the player's save files are read instead. Those are never written.
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const SCRIPT = 'nuzlocke-link.rb', DATA = 'nuzlocke-link.json', CONFIG = 'mkxp.json', NAME = 'Pokemon Insurgence', STALE = 15000
/** two: where Insurgence 2 keeps saves and settings. one: where 1.2 keeps saves (Windows only). */
const folders = (home = os.homedir(), env = process.env, platform = process.platform) => ({
  two: path.join(platform === 'win32' ? env.APPDATA || path.join(home, 'AppData', 'Roaming') : platform === 'darwin' ? path.join(home, 'Library', 'Application Support') : env.XDG_DATA_HOME || path.join(home, '.local', 'share'), NAME),
  one: path.join(home, 'Saved Games', NAME)
})
const isDir = (d) => { try { return fs.statSync(d).isDirectory() } catch { return false } }
/** The player has the game, as far as its folders say */
const present = (f = folders()) => isDir(f.two) || isDir(f.one)

const entry = (f) => path.join(f.two, SCRIPT).replace(/\\/g, '/')
function config(f) {
  let text
  try { text = fs.readFileSync(path.join(f.two, CONFIG), 'utf8') } catch (e) { if (e.code === 'ENOENT') return {}; throw e }
  if (!text.trim()) return {}
  let c
  try { c = JSON.parse(text.replace(/^\ufeff/, '')) } catch {}
  if (!c || typeof c !== 'object' || Array.isArray(c)) throw new Error(`You have your own ${CONFIG} in ${f.two}, and this app cannot read it. It was left as it is.`)
  return c
}
const scripts = (c) => [].concat(c.preloadScript ?? [])
const save = (f, c) => fs.writeFileSync(path.join(f.two, CONFIG), JSON.stringify(c, null, 2) + '\n')
const isLinked = (f = folders()) => { try { return scripts(config(f)).includes(entry(f)) && fs.existsSync(path.join(f.two, SCRIPT)) } catch { return false } }
/** Also brings the script up to date. `later`: the game makes its folder at its first start (and moves older saves there then), so it is not made here. */
function link(script, f = folders()) {
  if (!isDir(f.two)) return { later: true }
  const c = config(f), file = path.join(f.two, SCRIPT)
  let old = null
  try { old = fs.readFileSync(file, 'utf8') } catch {}
  if (old !== script) fs.writeFileSync(file, script) // first the script: the game complains about a missing one
  if (!scripts(c).includes(entry(f))) save(f, { ...c, preloadScript: [...scripts(c), entry(f)] })
  return { later: false }
}
function unlink(f = folders()) {
  if (!isDir(f.two)) return
  const c = config(f), rest = scripts(c).filter((s) => s !== entry(f))
  if (rest.length) c.preloadScript = rest; else delete c.preloadScript
  if (Object.keys(c).length) save(f, c); else fs.rmSync(path.join(f.two, CONFIG), { force: true })
  for (const n of [SCRIPT, DATA, DATA.replace('.json', '-error.txt')]) fs.rmSync(path.join(f.two, n), { force: true })
}

let last = {}
/** What the running game writes, or else the newest save. The game's own backups are left out. */
function current(f = folders(), now = Date.now()) {
  const live = path.join(f.two, DATA)
  try { const { mtimeMs } = fs.statSync(live); if (now - mtimeMs <= STALE) return { time: mtimeMs, text: fs.readFileSync(live, 'utf8') } } catch {}
  let best = null
  for (const dir of [f.two, f.one]) {
    let names = []
    try { names = fs.readdirSync(dir).filter((n) => /^Game(_\d+)?\.rxdata$/i.test(n)) } catch {}
    for (const n of names) try {
      const file = path.join(dir, n), s = fs.lstatSync(file)
      if (s.isFile() && s.size < 2e7 && (!best || s.mtimeMs > best.time)) best = { file, time: s.mtimeMs, size: s.size }
    } catch {}
  }
  if (!best) return null
  const key = [best.file, best.time, best.size].join('|')
  if (last.key !== key) try { last = { key, text: JSON.stringify({ v: 1, family: 'insurgence', save: fs.readFileSync(best.file).toString('base64') }) } } catch { return null }
  return { time: best.time, text: last.text }
}
module.exports = { folders, present, isLinked, link, unlink, current }
