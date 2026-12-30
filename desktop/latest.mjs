// Writes latest.json next to the downloads, which tells the app whether there is a newer version (update.cjs).
// Usage: node latest.mjs <download folder>. The Mac file can be older than the others, so its version comes with it, in Nuzlocke-Tracker-Mac.json.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url), { FILES } = require('./update.cjs'), dir = process.argv[2]
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return null } }
const latest = {}
for (const [platform, name] of Object.entries(FILES)) {
  const file = path.join(dir, name), version = platform === 'darwin' ? read(path.join(dir, 'Nuzlocke-Tracker-Mac.json'))?.version : require('./package.json').version
  if (!version || !fs.existsSync(file)) { console.log(`no ${platform}`); continue }
  const hash = crypto.createHash('sha256')
  for await (const part of fs.createReadStream(file)) hash.update(part)
  latest[platform] = { version, size: fs.statSync(file).size, sha256: hash.digest('hex') }
}
fs.writeFileSync(path.join(dir, 'latest.json'), JSON.stringify(latest, null, 2) + '\n')
console.log(latest)
