// A real update: the packaged app finds a newer version on a local server, asks, installs it, and opens again.
// Usage: node test/update.mjs <folder made by package.mjs>. The newer version is the same app with a few files changed.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { _electron } from '../../node_modules/playwright-core/index.mjs'
const require = createRequire(import.meta.url), { FILES } = require('../update.cjs'), { copyAll } = require('../swap.cjs')
const dist = path.resolve(process.argv[2]), mac = process.platform === 'darwin', win = process.platform === 'win32', NAME = 'Nuzlocke Tracker'
const work = fs.mkdtempSync(path.join(os.homedir(), 'nuz-up-')), data = path.join(work, 'data'), downloads = path.join(work, 'download')
fs.mkdirSync(downloads)
const cp = (from, to) => (mac ? execFileSync('ditto', [from, to]) : (fs.mkdirSync(path.dirname(to), { recursive: true }), copyAll(from, to)))

// The newer version, packed the way pages.yml and mac.yml do it
const folder = path.basename(dist), src = path.join(work, 'src', folder)
cp(dist, src)
const inside = (root) => (mac ? path.join(root, NAME + '.app', 'Contents', 'Resources') : root)
fs.writeFileSync(path.join(inside(src), 'marker.txt'), 'new')
if (mac) {
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', path.join(src, NAME + '.app')], { stdio: 'ignore' })
  execFileSync('hdiutil', ['create', '-quiet', '-volname', NAME, '-srcfolder', src, '-format', 'UDZO', path.join(downloads, FILES.darwin)])
} else if (win) execFileSync(path.join(process.env.SystemRoot, 'System32', 'tar.exe'), ['-a', '-cf', path.join(downloads, FILES.win32), folder], { cwd: path.dirname(src) })
else execFileSync('tar', ['-cJf', path.join(downloads, FILES.linux), folder], { cwd: path.dirname(src), env: { ...process.env, XZ_OPT: '-0 -T0' } })
fs.writeFileSync(path.join(downloads, 'Nuzlocke-Tracker-Mac.json'), '{"version":"99.0.0"}')
execFileSync(process.execPath, [path.join(import.meta.dirname, '..', 'latest.mjs'), downloads], { stdio: 'inherit' })
const latest = JSON.parse(fs.readFileSync(path.join(downloads, 'latest.json'))); latest[process.platform].version = '99.0.0'

let asked = 0
const server = http.createServer((q, r) => {
  const name = path.basename(q.url.split('?')[0])
  if (name === 'latest.json') { asked++; r.end(JSON.stringify(latest)) } else fs.createReadStream(path.join(downloads, name)).pipe(r)
})
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))

// The installed one, with something of the player's in its folder, and an accent in the path
const home = mac ? '/Applications' : path.join(work, 'Jos\u00e9', folder)
const target = mac ? path.join(home, NAME + '.app') : home
if (mac) cp(path.join(dist, NAME + '.app'), target); else { cp(dist, target); fs.writeFileSync(path.join(target, 'my save.nzsav'), 'mine') }
// On Ubuntu the player has allowed the sandbox once, as root, and that must last
if (process.env.CI && process.platform === 'linux') for (const c of [['chown', 'root:root'], ['chmod', '4755']]) execFileSync('sudo', [...c, path.join(target, 'chrome-sandbox')])
const exe = path.join(target, ...(mac ? ['Contents', 'MacOS', NAME] : win ? [NAME + '.exe'] : ['nuzlocke-tracker-app']))
const marker = path.join(inside(mac ? home : target), 'marker.txt')
const wait = async (what, f, s = 180) => { for (let i = 0; i < s * 2; i++) { if (f()) return; await new Promise((r) => setTimeout(r, 500)) } assert.fail('waited too long for: ' + what) }
const env = { ...process.env, NUZLOCKE_TEST_UPDATES: 'http://127.0.0.1:' + server.address().port }; delete env.NODE_OPTIONS
let app
try {
  app = await _electron.launch({ executablePath: exe, args: ['--offline', '--no-sandbox', '--user-data-dir=' + data], env })
  // The player first says Later, then finds it in the menu and says yes
  await app.evaluate(({ dialog }) => { globalThis.said = []; dialog.showMessageBox = async (_w, o) => { globalThis.said.push(o); return { response: globalThis.said.length === 1 ? 1 : 0 } } })
  await wait('the first question', () => asked > 0, 60)
  await new Promise((r) => setTimeout(r, 1000))
  const said = await app.evaluate(() => globalThis.said)
  assert.equal(said.length, 1); assert.match(said[0].message, /99\.0\.0 is out/); assert.deepEqual(said[0].buttons, ['Install now', 'Later'])
  assert.equal(fs.existsSync(marker), false)
  const proc = app.process(), closed = new Promise((ok) => proc.on('exit', ok)), before = Date.now()
  await app.evaluate(({ Menu }) => Menu.getApplicationMenu().items[0].submenu.items.find((i) => /updates/.test(i.label)).click())
  let quit = false; closed.then(() => { quit = true })
  await wait('the app to close', () => quit).catch(async (e) => {
    console.log(await Promise.race([app.evaluate(() => globalThis.said).catch((x) => x.message.split('\n')[0]), new Promise((ok) => setTimeout(() => ok('no answer'), 5000))]))
    throw e
  })
  console.log(`downloaded and unpacked in ${Math.round((Date.now() - before) / 1000)} s`)
  const known = asked
  await wait('the new files', () => fs.existsSync(marker))
  await wait('the new app to open and look for updates', () => asked > known)
  console.log(`open again after ${Math.round((Date.now() - before) / 1000)} s`)
  const stage = mac ? path.join(data, 'update') : path.join(target, '.update')
  await wait('the cleaning up', () => !fs.existsSync(stage), 60)
  if (!mac) assert.equal(fs.readFileSync(path.join(target, 'my save.nzsav'), 'utf8'), 'mine')
  if (mac) execFileSync('codesign', ['--verify', '--deep', '--strict', target], { stdio: 'inherit' })
  console.log('update test passed')
} catch (e) {
  const look = (d, n) => { try { return fs.readdirSync(d).slice(0, 40).map((f) => (n && fs.statSync(path.join(d, f)).isDirectory() ? { [f]: look(path.join(d, f), n - 1) } : f)) } catch (x) { return x.code } }
  console.log('stage:', JSON.stringify(look(mac ? path.join(data, 'update') : path.join(target, '.update'), 1)))
  if (win) console.log(execFileSync('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name like 'Nuzlocke%'\" | ForEach-Object { \"$($_.ProcessId) $($_.ParentProcessId) $($_.CommandLine)\" }"], { encoding: 'utf8' }))
  console.error(e); process.exitCode = 1 } finally {
  try { win ? execFileSync('taskkill', ['/F', '/T', '/IM', NAME + '.exe']) : execFileSync('pkill', ['-f', '--', '--user-data-dir=' + data]) } catch {}
  server.close(); server.closeAllConnections()
  await new Promise((r) => setTimeout(r, 2000))
  try { fs.rmSync(work, { recursive: true, force: true, maxRetries: 5 }); if (mac) fs.rmSync(target, { recursive: true, force: true }) } catch {}
  process.exit()
}
