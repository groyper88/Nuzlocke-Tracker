// Clicks through the desktop app. Usage: node test/app.mjs <electron or packaged program> [screenshot dir]
// Uses the site copy inside the app (--offline), so desktop/site must hold a fresh build.
import assert from 'node:assert/strict'
import dgram from 'node:dgram'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { _electron } from '../../node_modules/playwright-core/index.mjs'
const E = createRequire(import.meta.url)('../emulators.cjs')

const [exe, dir] = process.argv.slice(2)
const root = path.join(import.meta.dirname, '..'), data = fs.mkdtempSync(path.join(os.tmpdir(), 'nuz-app-'))
const packaged = !/electron(\.exe)?$/i.test(exe)
const env = { ...process.env }; delete env.NODE_OPTIONS
const launch = (more = ['--offline']) => _electron.launch({ executablePath: exe, args: [...(packaged ? [] : [root]), ...more, '--no-sandbox', '--user-data-dir=' + data], env })
const site = 'https://groyper88.github.io/Nuzlocke-Tracker'
const link = path.join(E.linkHome(data, process.env.ProgramData || data), 'desmume', 'nuzlocke-link.json')
let feeding
const feed = (name) => {
  clearInterval(feeding)
  const file = JSON.parse(fs.readFileSync(path.join(root, '..', 'tests', name), 'utf8'))
  const write = () => { file.seq++; fs.writeFileSync(link, JSON.stringify(file)) }
  write(); feeding = setInterval(write, 1000)
}

let app = await launch(), p
const ready = async () => {
  p = null
  for (let i = 0; !p && i < 100; i++) { p = app.windows().find((w) => w.url().startsWith(site)); if (!p) await new Promise((r) => setTimeout(r, 200)) }
  p.setDefaultTimeout(15000)
}
const newRun = async () => { await p.goto(site + '/new'); await p.click('button[title="Pokemon Platinum Kaizo"]'); await p.click('text=Create game'); await p.waitForURL('**/game') }
const save = () => p.evaluate(() => JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke]))
try {
  await ready()
  // The setup window opens on the first start and never sees more than its own few calls
  let setup
  for (let i = 0; !setup && i < 60; i++) { setup = app.windows().find((w) => w.url().includes('setup.html')); if (!setup) await p.waitForTimeout(250) }
  await setup.locator('text=Looking for').waitFor({ state: 'detached' })
  if (dir) await setup.screenshot({ path: path.join(dir, 'setup.png') })
  assert.deepEqual(await setup.evaluate(() => [typeof require, Object.keys(window.setup).length]), ['undefined', 5])
  assert.equal(await setup.evaluate(() => window.setup.connect('C:\\Windows\\notepad.exe').then(() => 'ok', () => 'refused')), 'refused')
  await setup.close()
  assert.ok(fs.readFileSync(path.join(path.dirname(link), 'nuzlocke-link.lua'), 'utf8').startsWith('-- Nuzlocke Tracker live link'))

  // The 3DS helper runs inside the app: a stand-in Azahar gets asked for its game
  const azahar = dgram.createSocket('udp4')
  const asked = await new Promise((ok) => { azahar.on('message', () => ok(true)); azahar.bind(45987, '127.0.0.1'); setTimeout(() => ok(false), 5000) })
  azahar.close()
  assert.ok(asked, 'the 3DS helper is running')

  // Nothing is filled in until the player says this game belongs to this run
  feed('link-file.json')
  await newRun()
  const use = p.locator('text=Use this game for this run')
  await use.waitFor()
  assert.equal((await save())?.['Route 201'], undefined)
  if (dir) await p.screenshot({ path: path.join(dir, 'ask.png') })
  await use.click()
  await p.locator('text=Connected to your game').waitFor()
  await p.locator('aside button', { hasText: 'Add' }).click()
  await p.waitForFunction(() => JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke]).Starter?.pokemon === 'turtwig')
  assert.deepEqual([(await save())['Route 201'].pokemon, (await save())['Route 201'].ability], ['bidoof', 'Simple'])
  if (dir) await p.screenshot({ path: path.join(dir, 'connected.png') })

  // Closing and opening the app: the run is still there and connects with no click
  clearInterval(feeding)
  await app.close()
  app = await launch(); await ready()
  feed('link-file.json')
  await p.goto(site + '/game')
  await p.locator('text=Connected to your game').waitFor()
  assert.equal(await p.locator('text=Use this game for this run').count(), 0)
  await p.reload(); await p.locator('text=Connected to your game').waitFor()

  // The emulator closes: the page waits, and an old file is not used
  clearInterval(feeding)
  await p.locator('text=Waiting for the game').waitFor({ timeout: 25000 })

  // Moving runs: download here, import into an empty tracker (what the website does), and the other way round
  await p.goto(site + '/saves')
  const file = path.join(data, 'run.nzsav')
  await app.evaluate(({ session }, file) => session.defaultSession.once('will-download', (_e, item) => item.setSavePath(file)), file)
  await p.locator('button[title="Download save"]').first().click()
  for (let i = 0; !fs.existsSync(file) && i < 40; i++) await p.waitForTimeout(250)
  const nzsav = fs.readFileSync(file, 'utf8')
  assert.ok(nzsav && JSON.parse(nzsav)['Route 201'].pokemon === 'bidoof', 'the run can be downloaded')
  await p.evaluate(() => localStorage.clear())
  await p.goto(site + '/saves')
  await p.locator('text=Import saved game').click()
  await p.setInputFiles('input#file', file)
  await p.waitForFunction(() => Object.keys(localStorage).some((k) => localStorage[k].includes('bidoof')))

  // Other sites never open inside the app, and pages cannot reach Node
  assert.equal(await p.evaluate(() => typeof require), 'undefined')
  await app.close()

  // With internet the window shows the published site itself (skipped where the network blocks it)
  if (process.env.CI) {
    app = await launch([]); await ready()
    await p.goto(site + '/new')
    await p.locator('button[title="Pokemon Platinum Kaizo"]').waitFor()
    const from = await p.evaluate(async (u) => { const r = await fetch(u, { cache: 'no-store' }); return [r.status, r.headers.get('server')] }, site + '/new')
    assert.deepEqual(from, [200, 'GitHub.com'])
    assert.equal(await p.evaluate(() => typeof window.nuzlockeDesktop.read), 'function')
  }
  console.log('desktop app test passed')
} catch (e) {
  if (dir && p) await p.screenshot({ path: path.join(dir, 'failed.png') }).catch(() => {})
  throw e
} finally {
  clearInterval(feeding)
  await app.close().catch(() => {})
}
