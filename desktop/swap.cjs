// The last step of an update (update.cjs). Runs in the new copy's program, as plain Node, after the old app has closed.
process.noAsar = true
const { execFileSync, spawn } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const gone = (pid) => { try { process.kill(pid, 0); return false } catch (e) { return e.code === 'ESRCH' } }
/** Windows keeps files locked for a moment after a program closes. */
async function patient(f, tries = 60) { for (let i = 1; ; i++) try { return f() } catch (e) { if (i >= tries) throw e; await wait(500) } }
/** Not fs.cpSync, which writes to the wrong place on Windows when the path has an accent in it (Node 22). */
function copyAll(from, to) {
  const s = fs.lstatSync(from)
  if (s.isSymbolicLink()) fs.symlinkSync(fs.readlinkSync(from), to)
  else if (s.isDirectory()) { fs.mkdirSync(to, { recursive: true }); for (const n of fs.readdirSync(from)) copyAll(path.join(from, n), path.join(to, n)) }
  else if (s.isFile()) fs.copyFileSync(from, to) // keeps the mode
  else throw new Error('unexpected file')
}
const copy = (from, to, platform) => platform === 'darwin' ? execFileSync('/usr/bin/ditto', [from, to]) : copyAll(from, to)
/** On Linux the player may have allowed this file once, as root. It is the same in every version, so it stays. */
const allowed = (f) => { try { const s = fs.statSync(f); return s.uid === 0 && (s.mode & 0o4000) !== 0 } catch { return false } }

/** Puts root's files in place of target's. Returns after everything is in place, or puts the old ones back and throws. */
async function swap({ target, stage, root }, platform = process.platform, tries) {
  const old = path.join(stage, 'old')
  fs.mkdirSync(old, { recursive: true })
  const pairs = platform === 'darwin' ? [[root, target, path.join(old, path.basename(target))]]
    : fs.readdirSync(root).filter((n) => !(platform === 'linux' && n === 'chrome-sandbox' && allowed(path.join(target, n)))).map((n) => [path.join(root, n), path.join(target, n), path.join(old, n)])
  const done = [], copied = new Set()
  try {
    for (const [, now, before] of pairs) if (fs.existsSync(now)) { await patient(() => fs.renameSync(now, before), tries); done.push([now, before]) }
    for (const [from, now] of pairs) { copied.add(now); copy(from, now, platform) }
  } catch (e) {
    // Copies of files the old version did not have go away, everything else comes back
    for (const [, now, before] of pairs) {
      const moved = done.some(([n]) => n === now)
      if (moved || copied.has(now)) await patient(() => fs.rmSync(now, { recursive: true, force: true }), 10)
      if (moved) await patient(() => fs.renameSync(before, now), 10)
    }
    throw e
  }
}
const opener = (target, platform = process.platform) => platform === 'darwin' ? path.join(target, 'Contents', 'MacOS', 'Nuzlocke Tracker') : path.join(target, platform === 'win32' ? 'Nuzlocke Tracker.exe' : 'nuzlocke-tracker')

async function main(job) {
  for (let i = 0; i < 120 && !gone(job.pid); i++) await wait(500)
  const args = [...job.args]
  try { await swap(job) } catch (e) { args.push('--update-failed=' + String(e.code || e.message).replace(/[^\w .-]/g, '').slice(0, 60)) }
  const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE
  spawn(opener(job.target), args, { cwd: path.dirname(opener(job.target)), detached: true, stdio: 'ignore', env }).unref()
}
module.exports = { swap, copyAll }
if (process.env.ELECTRON_RUN_AS_NODE && process.argv[2]) main(JSON.parse(process.argv[2]))
