// The desktop app with Pokemon Insurgence. Usage: node test/insurgence-app.mjs <electron or packaged program> [screenshot dir]
// Needs Ruby: a made-up game (tests/insurgence-game.rb) stands in for the real one, and runs the script the app installed.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { _electron } from '../../node_modules/playwright-core/index.mjs'
const [exe, dir] = process.argv.slice(2)
const root = path.join(import.meta.dirname, '..'), data = fs.mkdtempSync(path.join(os.tmpdir(), 'nuz-ins-')), packaged = !/electron(\.exe)?$/i.test(exe)
const env = { ...process.env, USERPROFILE: data, HOME: data, APPDATA: path.join(data, 'home'), XDG_DATA_HOME: path.join(data, 'home') }; delete env.NODE_OPTIONS
const site = 'https://groyper88.github.io/Nuzlocke-Tracker', two = path.join(data, 'home', 'Pokemon Insurgence'), one = path.join(data, 'Saved Games', 'Pokemon Insurgence')
if (process.platform === 'darwin') { console.log('skipped: the Mac app looks in one fixed folder'); process.exit(0) }
const game = path.join(root, '..', 'tests', 'insurgence-game.rb'), made = path.join(data, 'made'); fs.mkdirSync(made)
const script = path.join(two, 'nuzlocke-link.rb')
const play = (file) => execFileSync('ruby', [game, file, made], { stdio: 'inherit' })
fs.copyFileSync(path.join(root, 'site', 'rgss', 'nuzlocke-link.rb'), path.join(made, 'nuzlocke-link.rb')); play(path.join(made, 'nuzlocke-link.rb'))
fs.mkdirSync(one, { recursive: true }); fs.copyFileSync(path.join(made, 'Game.rxdata'), path.join(one, 'Game.rxdata'))

const app = await _electron.launch({ executablePath: exe, args: [...(packaged ? [] : [root]), '--offline', '--no-sandbox', '--user-data-dir=' + path.join(data, 'app')], env })
const windowAt = async (part) => { for (let i = 0; i < 100; i++) { const w = app.windows().find((w) => w.url().includes(part)); if (w) { w.setDefaultTimeout(15000); return w } await new Promise((r) => setTimeout(r, 200)) } throw new Error('no window ' + part) }
let p, feeding
const shot = async (w, n) => { if (dir) { await w.waitForTimeout(500); await w.screenshot({ path: path.join(dir, n + '.png') }) } }
try {
  p = await windowAt(site)
  // Only the save of an older version: one press of Connect works before version 2 has ever run
  const setup = await windowAt('setup.html'), row = setup.locator('li', { hasText: 'Pokémon Insurgence' })
  await row.locator('button', { hasText: 'Connect' }).click()
  await row.locator('text=Ready.').waitFor(); await row.locator('text=Connected').waitFor()
  await shot(setup, 'insurgence-setup'); assert.equal(fs.existsSync(two), false)
  await setup.close()

  await p.goto(site + '/new'); await p.click('button[title="Pokemon Insurgence (Normal)"]'); await p.click('text=Create game'); await p.waitForURL('**/game')
  await p.locator('text=Use this game for this run').click()
  await p.locator('text=Read from your save file of').waitFor()
  const mon = (area) => p.waitForFunction((a) => JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke])[a], area).then((h) => h.jsonValue())
  const first = await mon('Hekate Town')
  assert.deepEqual([first.pokemon, first.nickname, first.ability, first.level], ['rotom-heat', 'Oven', 'Levitate', 101])
  await shot(p, 'insurgence-save')

  // Version 2 starts for the first time and makes its folder: the link moves in by itself
  fs.mkdirSync(two, { recursive: true })
  for (let i = 0; !fs.existsSync(path.join(two, 'mkxp.json')) && i < 60; i++) await p.waitForTimeout(250)
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(two, 'mkxp.json'), 'utf8')).preloadScript, [script.replace(/\\/g, '/')])
  play(script) // the second start, with the installed script
  feeding = setInterval(() => fs.writeFileSync(path.join(two, 'nuzlocke-link.json'), fs.readFileSync(path.join(made, 'nuzlocke-link-battle.json'))), 1000) // not a copy: on Windows that keeps the old date, and the app ignores old files
  await p.locator('text=Connected to your game').waitFor()
  const scizor = await mon('Route 3')
  assert.deepEqual([scizor.pokemon, scizor.ability, scizor.level, scizor.stats.atk, scizor.ivs.spd, scizor.evs.hp, scizor.friendship], ['delta-scizor', 'Tough Claws', 101, 295, 13, 91, 230])
  await p.locator('text=attacking Pika').first().waitFor()
  await shot(p, 'insurgence-live')

  // An emulator's run does not take Insurgence's Pokemon
  await p.goto(site + '/new'); await p.click('button[title="Pokemon Platinum Kaizo"]'); await p.click('text=Create game'); await p.waitForURL('**/game')
  await p.waitForTimeout(2500)
  assert.equal(await p.locator('text=Use this game for this run').count(), 0)
  console.log('Insurgence in the desktop app: passed')
} catch (e) {
  if (dir && p) await p.screenshot({ path: path.join(dir, 'insurgence-failed.png') }).catch(() => {})
  throw e
} finally { clearInterval(feeding); await app.close().catch(() => {}) }
