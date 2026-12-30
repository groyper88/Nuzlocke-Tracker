// The player's own Tetherwalk save files, for what its feed leaves out: abilities, IVs, EVs and moves. Reads two fixed folders, never writes.
// saves: the games' own save files, written when the player saves. checkpoints: Tetherwalk's own, every five minutes and at story moments.
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const folder = () => process.platform === 'win32'
  ? path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Godot', 'app_userdata', 'Tetherwalk')
  : process.platform === 'darwin' && !process.env.XDG_DATA_HOME ? path.join(os.homedir(), 'Library', 'Application Support', 'Godot', 'app_userdata', 'Tetherwalk')
  : path.join(process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share'), 'godot', 'app_userdata', 'Tetherwalk')

const SAVE = /^[0-9a-f]{40}(\.solo|\.s[3-6])?\.sav$/, PLACE = /^[0-9a-f]{40}(\.solo|\.s[3-6])?$/, STATE = /^([0-9a-f]{8}|solo)-\d{1,9}\.ss$/
/** Files in dir with such a name and size, with their time. Links are left out. */
const look = (dir, name, min, max) => {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).filter((f) => f.isFile() && name.test(f.name)).flatMap((f) => {
      const file = path.join(dir, f.name)
      try { const s = fs.statSync(file); return s.size >= min && s.size <= max ? [{ file, at: s.mtimeMs, size: s.size }] : [] } catch { return [] }
    })
  } catch { return [] }
}
const latest = (list, n) => list.sort((a, b) => b.at - a.at).slice(0, n)
let ids = new Map() // file, time and size > id, so that a file is read only when it changed

/** [{ id, at, data }]: the newest files, at = when they were written, data as base64. `have` lists the ids the page holds already; those come without data. */
function readSaves(have = [], dir = folder()) {
  const known = new Set(Array.isArray(have) ? have : [])
  let places = []
  try { places = fs.readdirSync(path.join(dir, 'checkpoints'), { withFileTypes: true }).filter((f) => f.isDirectory() && PLACE.test(f.name)) } catch {}
  const files = latest(look(path.join(dir, 'saves'), SAVE, 131072, 131072 + 64), 24)
    .concat(latest(places.flatMap((p) => look(path.join(dir, 'checkpoints', p.name), STATE, 0x61000, 0x61000 + 262144)), 4))
  const now = new Map(), out = []
  for (const { file, at, size } of files) {
    const key = [file, at, size].join('|'), id = ids.get(key)
    if (id && known.has(id)) { now.set(key, id); out.push({ id, at }); continue }
    // The game may be writing right now; the next look gets it
    try {
      const data = fs.readFileSync(file), fresh = crypto.createHash('sha1').update(data).digest('hex')
      now.set(key, fresh)
      out.push(known.has(fresh) ? { id: fresh, at } : { id: fresh, at, data: data.toString('base64') })
    } catch {}
  }
  ids = now
  return out
}
module.exports = { readSaves }
