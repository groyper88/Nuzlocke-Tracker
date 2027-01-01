// Clicks through the desktop app. Usage: node test/app.mjs <electron or packaged program> [screenshot dir]
// Uses the site copy inside the app (--offline), so desktop/site must hold a fresh build.
import assert from 'node:assert/strict'
import dgram from 'node:dgram'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { _electron } from '../../node_modules/playwright-core/index.mjs'
import { pokemon, redPokemon, redState, saveFile, stateFile } from '../../tests/gen3-sav.mjs'
const E = createRequire(import.meta.url)('../emulators.cjs'), { isLocal } = createRequire(import.meta.url)('../share.cjs')

const [exe, dir] = process.argv.slice(2)
const root = path.join(import.meta.dirname, '..'), data = fs.mkdtempSync(path.join(os.tmpdir(), 'nuz-app-'))
const packaged = !/electron(\.exe)?$/i.test(exe)
const env = { ...process.env }; delete env.NODE_OPTIONS
env.APPDATA = env.XDG_DATA_HOME = path.join(data, 'home')
const address = Object.values(os.networkInterfaces()).flat().find((i) => !i.internal && i.family === 'IPv4')?.address
env.TEST_ADDRESS = address
const launch = (more = ['--offline'], data = main, extra = {}) => _electron.launch({ executablePath: exe, args: [...(packaged ? [] : [root]), ...more, '--no-sandbox', '--user-data-dir=' + data], env: { ...env, ...extra } })
const main = data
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
  assert.deepEqual(await setup.evaluate(() => [typeof require, Object.keys(window.setup).length]), ['undefined', 6])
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
  await p.waitForFunction(() => JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke]).Starter?.pokemon === 'turtwig')
  assert.deepEqual([(await save())['Route 201'].pokemon, (await save())['Route 201'].ability], ['bidoof', 'Simple'])
  if (dir) await p.screenshot({ path: path.join(dir, 'connected.png') })

  // Playing on with the Box open: Bidoof levels up, evolves and learns a move, and a new catch appears. Nothing is clicked.
  await p.goto(site + '/box')
  await p.locator('text=Connected to your game').waitFor()
  await p.locator('button', { hasText: 'Moves, IVs, EVs and learnset' }).last().click()
  await p.locator('b[data-stat=hp]', { hasText: '45' }).waitFor()
  const changed = Date.now()
  feed('link-file-later.json')
  await p.waitForFunction(() => { const s = JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke]); return s['Route 201'].pokemon === 'bibarel' && s['Route 202']?.pokemon === 'starly' })
  console.log(`change logged after ${Date.now() - changed} ms`)
  const now = await save(), grown = now['Route 201']
  assert.deepEqual([grown.level, grown.stats.hp, grown.evs.hp, grown.ivs.atk, grown.moves], [15, 52, 10, 5, ['tackle', 'growl', 'cut', 'water-gun']])
  assert.deepEqual([now['Route 202'].nickname, now['Route 202'].level, now['Route 202'].ability, now['Route 202'].moves.length], ['Star', 5, 'Keen Eye', 2])
  assert.equal(now.__team.length, 3)
  await p.locator('b[data-stat=hp]', { hasText: '52' }).waitFor()
  if (dir) await p.screenshot({ path: path.join(dir, 'sheet.png') })
  assert.match(await p.locator('.learnset li', { hasText: 'Ice Fang' }).innerText(), /ICE/, 'after evolving, every move shows its own type')
  await p.locator('button[title=Close]').click()
  await p.locator('.sheet', { hasText: 'Water Gun' }).waitFor()
  await p.locator('text=Keen Eye').first().waitFor()
  await p.waitForTimeout(500)
  if (dir) await p.screenshot({ path: path.join(dir, 'box.png') })
  // Changing pages inside the app keeps the connection
  await p.locator('nav a, header a, a', { hasText: 'Game' }).first().click()
  await p.waitForURL('**/game'); await p.locator('text=Connected to your game').waitFor(); await p.waitForTimeout(1500)
  assert.equal(await p.locator('text=Connected to your game').count(), 1)
  assert.ok(await p.locator('text=Before each split').isVisible())

  // Closing and opening the app: the run is still there and connects with no click
  clearInterval(feeding)
  await app.close()
  app = await launch(); await ready()
  feed('link-file-later.json')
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
  assert.ok(nzsav && JSON.parse(nzsav)['Route 201'].pokemon === 'bibarel', 'the run can be downloaded')
  await p.evaluate(() => localStorage.clear())
  await p.goto(site + '/saves')
  await p.locator('text=Import saved game').click()
  await p.setInputFiles('input#file', file)
  await p.waitForFunction(() => Object.keys(localStorage).some((k) => localStorage[k].includes('bibarel')))

  // Tetherwalk: both players' Pokémon, only after the player says which run it is
  assert.equal(await p.locator('text=Soul link').count(), 0)
  const answer = JSON.parse(fs.readFileSync(path.join(root, '..', 'tests', 'tetherwalk-feed.json'), 'utf8'))
  const tether = process.env.TETHERWALK_PORT ? null : http.createServer((_q, r) => r.end(JSON.stringify(answer)))
  if (tether) await new Promise((ok) => tether.listen(0, '127.0.0.1', ok))
  const port = Number(process.env.TETHERWALK_PORT) || tether.address().port
  await p.evaluate((n) => localStorage.setItem('nuzlocke.tetherwalk.port', n), port)
  await p.goto(site + '/new'); await p.click('button[title="Pokemon Emerald"]'); await p.click('text=Create game'); await p.waitForURL('**/game')
  const mine = p.locator('text=Use this game for this run')
  await mine.waitFor()
  assert.equal((await save()).__soul, undefined)
  await mine.click()
  await p.locator('label', { hasText: 'Soul link' }).click()
  await p.locator('text=Connected to Tetherwalk').waitFor()
  const pair = p.locator('[data-area="Route 102"]')
  assert.match(await pair.innerText(), /Lost[^]*Ralts[^]*Zigzagoon/)
  assert.match(await p.locator('[data-side="Partner"]').innerText(), /Blaze/)
  // The partner's half fell, so Ralts is dead too, until the player takes that back
  const status = (area, n) => p.waitForFunction(([a, n]) => JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke])[a]?.status === n, [area, n])
  await status('Route 102', 5)
  if (dir) { await p.waitForTimeout(600); await p.screenshot({ path: path.join(dir, 'soul-link.png'), fullPage: true }) }
  await p.locator('button', { hasText: 'Undo' }).first().click()
  await status('Route 102', 1)
  await p.waitForTimeout(2500)
  await status('Route 102', 1)

  // What the feed leaves out comes from the player's own save file
  const t = JSON.parse(fs.readFileSync(path.join(root, '..', 'src', 'link', 'tables.json'), 'utf8')).gen3
  const writeSave = (home, mons) => { const d = path.join(home, ...(process.platform === 'win32' ? ['Godot'] : ['godot']), 'app_userdata', 'Tetherwalk', 'saves'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'a'.repeat(40) + '.sav'), saveFile({ party: mons.map((m) => pokemon(t, m)), boxed: [] })) }
  const base = { evs: [4, 252, 0, 252, 0, 0], ivs: [31, 30, 29, 28, 27, 26], met: 5, level: 20 } // no held item
  writeSave(env.APPDATA, [{ ...base, pid: 123456, species: 'treecko', nick: 'Leafy', moves: ['pound', 'absorb'], place: 'Route 101' }])
  await p.waitForFunction(() => { const s = JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke]).Starter; return s?.ability === 'Overgrow' && s.ivs?.spd === 26 && s.moves?.[1] === 'absorb' }, null, { timeout: 20000 })

  // Tetherwalk's own checkpoint is newer than the last save in the game, so it wins
  const points = path.join(env.APPDATA, process.platform === 'win32' ? 'Godot' : 'godot', 'app_userdata', 'Tetherwalk', 'checkpoints', 'a'.repeat(40))
  fs.mkdirSync(points, { recursive: true })
  fs.writeFileSync(path.join(points, '0a1b2c3d-12.ss'), stateFile({ party: [pokemon(t, { ...base, pid: 123456, species: 'treecko', nick: 'Leafy', moves: ['pound', 'absorb', 'quick-attack'], evs: [5, 252, 0, 252, 0, 0], place: 'Route 101' })], boxed: [] }))
  await p.waitForFunction(() => { const s = JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke]).Starter; return s.evs?.hp === 5 && s.moves?.[2] === 'quick-attack' }, null, { timeout: 20000 })

  // With nothing new in the game nothing is written. The page and the feed once overwrote each other every second, which made it lag.
  await p.goto(site + '/game'); await p.locator('text=Connected to Tetherwalk').or(p.locator('label', { hasText: 'Soul link' })).first().waitFor(); await p.waitForTimeout(3000)
  assert.equal(await p.evaluate(async () => {
    const own = Storage.prototype.setItem, key = 'nuzlocke.' + localStorage.nuzlocke; let n = 0
    Storage.prototype.setItem = function (k, v) { if (k === key) n++; return own.call(this, k, v) }
    await new Promise((ok) => setTimeout(ok, 3500)); Storage.prototype.setItem = own
    return n
  }), 0, 'the run is not rewritten for nothing')

  // The Box: one tab each, the partner's from the feed until both trackers are connected
  const other = p.locator('#partner-box')
  const boxes = async (page) => { await page.goto(site + '/box'); await page.locator('label', { hasText: 'My box' }).waitFor() }
  await boxes(p); await p.locator('text=Leafy').first().waitFor()
  assert.equal(await p.locator('main', { hasText: 'Blaze' }).count(), 0, "the partner's Pokémon are not in the player's box")
  await p.locator('text=Live from Tetherwalk').waitFor()
  assert.equal(await p.locator('text=Waiting for the game').count(), 0)
  if (dir) { await p.waitForTimeout(600); await p.screenshot({ path: path.join(dir, 'box-mine.png'), fullPage: true }) }
  // The cards stand still while another window is in front
  const moving = (event) => p.evaluate((e) => { window.dispatchEvent(new Event(e)); return document.getAnimations().filter((a) => a.playState === 'running').length }, event)
  assert.ok(await moving('focus') > 0); assert.equal(await moving('blur'), 0); assert.ok(await moving('focus') > 0)
  await p.locator('label', { hasText: "'s box" }).click()
  await other.locator('text=Blaze').waitFor()
  assert.equal(await other.locator('text=Treecko').count(), 0)

  // Two trackers: the partner's app on the same computer, with its own feed, save file and runs
  const swapped = JSON.parse(JSON.stringify(answer).replace(/"(me|partner)":/g, (_, k) => (k === 'me' ? '"partner":' : '"me":')).replace(/"side":"partner"/g, '"side":"me"'))
  swapped.me.label = 'You'; swapped.partner.label = 'Friend'
  const reachable = packaged ? isLocal(address) : !!address
  if (tether && reachable) {
    const two = fs.mkdtempSync(path.join(os.tmpdir(), 'nuz-app-')), home = path.join(two, 'home'), feed2 = http.createServer((_q, r) => r.end(JSON.stringify(swapped)))
    await new Promise((ok) => feed2.listen(0, '127.0.0.1', ok))
    writeSave(home, [{ ...base, pid: swapped.me.party[0].pid, species: 'torchic', nick: 'Blaze', moves: ['scratch', 'ember'], place: 'Route 101' }])
    const app1 = app, p1 = p
    const app2 = app = await launch(['--offline'], two, { APPDATA: home, XDG_DATA_HOME: home })
    try {
      await ready(); const p2 = p; p = p1
      await p2.waitForTimeout(1500)
      await p2.evaluate((n) => localStorage.setItem('nuzlocke.tetherwalk.port', n), feed2.address().port)
      await p2.goto(site + '/new'); await p2.click('button[title="Pokemon Emerald"]'); await p2.click('text=Create game'); await p2.waitForURL('**/game')
      await p2.locator('text=Use this game for this run').click()
      await p2.locator('label', { hasText: 'Soul link' }).click()
      await p2.waitForFunction(() => JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke]).Starter?.ability === 'Blaze', null, { timeout: 20000 })
      await p.goto(site + '/game'); await p.locator('label', { hasText: 'Soul link' }).click()
      await p.locator('button', { hasText: 'Make a code' }).click()
      const code = await p.locator('code', { hasText: 'NUZ-' }).innerText()
      if (dir) await p.screenshot({ path: path.join(dir, 'share-code.png'), fullPage: true })
      await p2.locator('input[name=share-code]').fill('hello'); await p2.locator('button', { hasText: /^\s*Connect\s*$/ }).last().click()
      await p2.locator("text=That isn't a code").waitFor()
      await p2.locator('input[name=share-code]').fill(code); await p2.locator('button', { hasText: /^\s*Connect\s*$/ }).last().click()
      for (const q of [p, p2]) await q.locator('text=Connected. You both see').waitFor()
      if (dir) await p.screenshot({ path: path.join(dir, 'share-on.png'), fullPage: true })
      for (const [q, ability, move, nick] of [[p, 'Blaze', 'Ember', 'Blaze'], [p2, 'Overgrow', 'Absorb', 'Leafy']]) {
        await boxes(q); await q.locator('label', { hasText: "'s box" }).click()
        const box = q.locator('#partner-box')
        await box.locator('text=' + move).waitFor()
        const text = await box.innerText()
        assert.ok(text.includes(ability) && text.includes(nick) && /252/.test(text) && /31/.test(text), text)
        assert.equal(await box.locator('button', { hasText: /evolve|dead|edit/i }).count(), 0, 'view only')
      }
      if (dir) { await p.waitForTimeout(600); await p.screenshot({ path: path.join(dir, 'box-partner.png'), fullPage: true }) }
      await p2.goto(site + '/game'); await p2.locator('label', { hasText: 'Soul link' }).click(); await p2.locator('button', { hasText: 'Stop sharing' }).click()
      await p.goto(site + '/game'); await p.locator('label', { hasText: 'Soul link' }).click(); await p.locator('text=Your partner stopped sharing').waitFor()
      console.log('two trackers shared')
    } finally { await app2.close(); app = app1; p = p1; feed2.close(); feed2.closeAllConnections() }
  } else console.log('sharing between two trackers skipped: no local network address')

  // Radical Red, from a game that has just begun to the first partner. Its feed has no natures, and its own species numbers.
  if (tether) {
    const before = JSON.stringify(answer), emerald = await p.evaluate(() => localStorage.nuzlocke), blank = { area: '', badges: 0, badge_mask: 0, deaths: 0, label: 'You', minutes: 0, party: [] }
    Object.assign(answer, { me: blank, partner: { ...blank, label: 'Partner' }, links: [], graveyard: [] })
    await p.goto(site + '/new'); await p.click('button[title="Pokemon Radical Red"]'); await p.click('text=Create game'); await p.waitForURL('**/game')
    await p.locator('text=your party is empty so far').first().waitFor()
    await p.locator('text=Waiting for the game').waitFor({ state: 'detached', timeout: 3000 })
    if (dir) await p.screenshot({ path: path.join(dir, 'radical-red-empty.png') })
    const mon = (species, name, pid) => ({ egg: false, gender: 'male', held_item: 0, hp: 20, item_name: '', level: 5, max: 20, name, nature: '', nature_id: -1, nick: name.toUpperCase(), pid, shiny: false, species, status: [], type_ids: [], types: [] })
    answer.me = { ...blank, area: 'Route 1', party: [mon(4, 'Charmander', 53), mon(19, 'Rattata', 1000)] }
    answer.partner = { ...blank, label: 'Partner', party: [mon(1, 'Bulbasaur', 77)] }
    answer.links = [{ area: 'Pallet Town', me: { species: 4, name: 'Charmander', level: 5, fallen: false }, partner: { species: 1, name: 'Bulbasaur', level: 5, fallen: false } }, { area: 'Route 1', me: { species: 19, name: 'Rattata', level: 3, fallen: false }, partner: {} }]
    await p.locator('text=Use this game for this run').click()
    await p.waitForFunction(() => { const s = JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke]); return s.Starter?.pokemon === 'charmander' && s.Starter.nature === 'adamant' && s['Route 1']?.pokemon === 'rattata' && s.__soul?.partner?.party?.[0]?.pokemon === 'bulbasaur' })
    await boxes(p); await p.locator('text=Live from Tetherwalk').waitFor(); await p.locator('main >> text=Charmander').first().waitFor()
    if (dir) { await p.waitForTimeout(600); await p.screenshot({ path: path.join(dir, 'radical-red.png') }) }
    const red = { ...t, ...JSON.parse(fs.readFileSync(path.join(root, '..', 'src', 'link', 'radicalred.json'), 'utf8')) }, spots = path.join(points, '..', 'c'.repeat(40))
    fs.mkdirSync(spots, { recursive: true })
    fs.writeFileSync(path.join(spots, '0a1b2c3d-13.ss'), redState({ party: [redPokemon(red, { ...base, pid: 53, species: 'charmander', nick: 'Ember', moves: ['scratch', 'dragon-dance'], hidden: 1, level: 5 }), redPokemon(red, { ...base, pid: 1000, species: 'rattata', nick: 'Rat', moves: ['tackle'], level: 3 })] }))
    await p.waitForFunction(() => { const s = JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke]).Starter; return s?.ability === 'Solar Power' && s.ivs?.spd === 26 && s.evs?.atk === 252 && s.moves?.[1] === 'dragon-dance' }, null, { timeout: 20000 })
    await p.locator('text=Abilities, moves, IVs and EVs are from').waitFor()
    if (dir) await p.screenshot({ path: path.join(dir, 'radical-red-details.png') })
    Object.assign(answer, JSON.parse(before)); await p.evaluate((id) => localStorage.setItem('nuzlocke', id), emerald)
  }
  // Without Tetherwalk the last known pairs stay
  if (tether) {
    tether.close(); tether.closeAllConnections()
    await p.goto(site + '/box'); await p.locator('text=Nothing updates, because').waitFor()
    assert.equal(await p.locator('text=Waiting for the game').count(), 0)
    if (dir) await p.screenshot({ path: path.join(dir, 'box-off.png') })
    await p.goto(site + '/game'); await p.locator('label', { hasText: 'Soul link' }).click()
    await p.locator("text=Tetherwalk isn't answering, so").waitFor(); await pair.waitFor()
  }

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
