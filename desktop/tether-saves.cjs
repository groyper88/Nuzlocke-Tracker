// The player's own Tetherwalk save files, for what its feed leaves out: abilities, IVs, EVs and moves. Reads one fixed folder, never writes.
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const folder = () => process.platform === 'win32'
  ? path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Godot', 'app_userdata', 'Tetherwalk', 'saves')
  : process.platform === 'darwin' && !process.env.XDG_DATA_HOME ? path.join(os.homedir(), 'Library', 'Application Support', 'Godot', 'app_userdata', 'Tetherwalk', 'saves')
  : path.join(process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share'), 'godot', 'app_userdata', 'Tetherwalk', 'saves')

/** [{ id, data }]: the newest saves, data as base64. `have` lists the ids the page holds already; those come without data. */
function readSaves(have = [], dir = folder()) {
  const known = new Set(Array.isArray(have) ? have : [])
  let files
  try {
    files = fs.readdirSync(dir, { withFileTypes: true }).filter((f) => f.isFile() && /^[0-9a-f]{40}(\.solo|\.s[3-6])?\.sav$/.test(f.name))
      .map((f) => ({ file: path.join(dir, f.name), s: fs.statSync(path.join(dir, f.name)) }))
      .filter((f) => f.s.size >= 131072 && f.s.size <= 131072 + 64)
  } catch { return [] }
  return files.sort((a, b) => b.s.mtimeMs - a.s.mtimeMs).slice(0, 24).flatMap(({ file }) => {
    // The game may be writing right now; the next look gets it
    try {
      const data = fs.readFileSync(file), id = crypto.createHash('sha1').update(data).digest('hex')
      return [known.has(id) ? { id } : { id, data: data.toString('base64') }]
    } catch { return [] }
  })
}
module.exports = { readSaves }
