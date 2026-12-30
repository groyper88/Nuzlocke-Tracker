// Installs a newer version when the player says yes. No Electron in here, so it can be tested alone.
//
// The site has download/latest.json: { win32: { version, size, sha256 }, linux: ..., darwin: ... }, made by the workflow that publishes the downloads.
// 1. The download goes into a folder of our own (stage), is checked against latest.json and unpacked there.
// 2. The app closes. The new copy in stage starts swap.cjs, which puts the new files in place of the old and opens the app again.
// Everything comes from the tracker's own address over HTTPS. It is trusted as much as the download a player gets there by hand: the checksum
// finds broken or mixed-up files, but the app has no developer's signature that could be checked.
// Only files that belong to the app are touched: what else lies in its folder stays. If anything fails, the old files come back.
const { execFile, spawn } = require('node:child_process')
const crypto = require('node:crypto')
const path = require('node:path')
const { promisify } = require('node:util')
const run = promisify(execFile)
// Electron's own fs looks into app.asar as if it were a folder
let fs
try { fs = require('original-fs') } catch { fs = require('node:fs') }

const FILES = { win32: 'Nuzlocke-Tracker-Windows.zip', linux: 'Nuzlocke-Tracker-Linux.tar.xz', darwin: 'Nuzlocke-Tracker-Mac.dmg' }
const NAME = 'Nuzlocke Tracker'

const isNewer = (a, b) => {
  const [x, y] = [a, b].map((v) => (/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(v) ? v.split('.').map(Number) : null))
  if (!x || !y) return false
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]
  return false
}

/** { version, size, sha256 } of the newest version for this system if it is newer than ours, or null */
async function newest(site, ours, get, platform = process.platform) {
  const r = await get(`${site}/download/latest.json?t=${Date.now()}`, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000) })
  const l = r.ok && (await r.json())?.[platform]
  return l && isNewer(l.version, ours) && /^[0-9a-f]{64}$/.test(l.sha256) && l.size > 0 && l.size < 1e9 ? { version: l.version, size: l.size, sha256: l.sha256 } : null
}

/** What gets replaced, and where the work is done. On a Mac that is the .app; elsewhere the files inside the app's folder. */
function places(exe, userData, platform = process.platform) {
  if (platform !== 'darwin') { const target = path.dirname(exe); return { target, stage: path.join(target, '.update') } }
  return { target: path.resolve(exe, '..', '..', '..'), stage: path.join(userData, 'update') }
}
/** Whether the player's account may change the app. False in Program Files, or when a Mac runs it from the disk image. */
function canReplace({ target }, platform = process.platform) {
  const dir = platform === 'darwin' ? path.dirname(target) : target
  if (platform === 'darwin' && (/\/AppTranslocation\//.test(target) || target.startsWith('/Volumes/'))) return false
  try { const t = path.join(dir, '.nuzlocke-update-test'); fs.writeFileSync(t, ''); fs.unlinkSync(t); return true } catch { return false }
}
/** Removes what an update left behind. */
const clean = ({ stage }) => { try { fs.rmSync(stage, { recursive: true, force: true, maxRetries: 3 }); return !fs.existsSync(stage) } catch { return false } }

/** Downloads, checks and unpacks. Returns the new copy: its folder (or .app) and its program. progress gets 0 to 1. */
async function prepare(site, latest, { stage }, get, progress = () => {}, platform = process.platform) {
  clean({ stage })
  const fresh = path.join(stage, 'new'), file = path.join(stage, FILES[platform])
  fs.mkdirSync(fresh, { recursive: true })
  const r = await get(`${site}/download/${FILES[platform]}?v=${latest.sha256.slice(0, 16)}`, { cache: 'no-store', redirect: 'error' })
  if (!r.ok) throw new Error(`The download answered ${r.status}.`)
  const hash = crypto.createHash('sha256'), out = fs.openSync(file, 'w')
  let size = 0
  try {
    for await (const part of r.body) {
      size += part.length
      if (size > latest.size) break
      hash.update(part); fs.writeSync(out, part); progress(size / latest.size)
    }
  } finally { fs.closeSync(out) }
  if (size !== latest.size || hash.digest('hex') !== latest.sha256) throw new Error('The download is not complete, or a newer one is being published right now. Try again in a few minutes.')

  if (platform === 'darwin') {
    const mount = path.join(stage, 'disk')
    await run('/usr/bin/hdiutil', ['attach', '-quiet', '-nobrowse', '-readonly', '-mountpoint', mount, file])
    try { await run('/usr/bin/ditto', [path.join(mount, NAME + '.app'), path.join(fresh, NAME + '.app')]) } finally { await run('/usr/bin/hdiutil', ['detach', '-force', mount]).catch(() => {}) }
  } else {
    // Windows 10 and newer have a tar that also opens zips. Short names and cwd, because it is bad with accents in a path.
    const tar = platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'tar'
    await run(tar, ['-xf', FILES[platform], '-C', 'new'], { cwd: stage, windowsHide: true })
  }
  fs.unlinkSync(file)
  const root = path.join(fresh, platform === 'win32' ? NAME : platform === 'darwin' ? NAME + '.app' : 'nuzlocke-tracker')
  const exe = path.join(root, ...(platform === 'win32' ? [NAME + '.exe'] : platform === 'darwin' ? ['Contents', 'MacOS', NAME] : ['nuzlocke-tracker-app']))
  const asar = path.join(root, ...(platform === 'darwin' ? ['Contents', 'Resources'] : ['resources']), 'app.asar')
  if (!fs.existsSync(exe) || !fs.existsSync(asar)) throw new Error('The download does not hold the app.')
  return { root, exe, script: path.join(asar, 'swap.cjs') }
}

/** Starts swap.cjs with the new copy's own program. The app has to quit right after. args: what to open the app with again. */
function handOver(fresh, { target, stage }, args = [], pid = process.pid) {
  const job = { target, stage, root: fresh.root, pid, args }
  spawn(fresh.exe, [fresh.script, JSON.stringify(job)], { cwd: stage, detached: true, stdio: 'ignore', windowsHide: true, env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } }).unref()
}

module.exports = { FILES, isNewer, newest, places, canReplace, clean, prepare, handOver }
