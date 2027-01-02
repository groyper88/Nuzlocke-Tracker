// Drives the built site in Chrome with Platinum Kaizo. Usage: npm run build; node tests/browser.mjs [screenshot dir]
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const s = await preview({ preview: { port: 4179 } })
const site = 'http://localhost:4179' + (process.env.BASE_PATH || '')
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost' } : undefined
const b = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'], proxy })
const p = await b.newPage({ viewport: { width: 1400, height: 950 }, colorScheme: 'dark' })
p.setDefaultTimeout(8000)
p.on('dialog', (d) => d.accept())
const errs = []
p.on('pageerror', (e) => errs.push(e.message))
p.on('response', (r) => r.url().includes('localhost') && r.status() >= 400 && errs.push(`${r.status()} ${r.url()}`))
const dir = process.argv[2]
const shot = async (n) => { if (dir) { await p.waitForTimeout(600); await p.screenshot({ path: `${dir}/${n}.png` }) } }
const save = () => p.evaluate(() => JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke]))
const field = (loc, f) => p.locator(`input[name="${loc} ${f}"], input[id="${loc} ${f}"]`)
const pick = async (loc, f, text, option = text) => {
  await field(loc, f).click()
  await field(loc, f).fill(text)
  await p.waitForTimeout(300) // the list is redrawn shortly after typing
  await p.locator('.results li', { hasText: option }).first().click()
}
const route = JSON.parse(fs.readFileSync('static/api/route/platinum-kaizo.json', 'utf8'))

/** The first click can come before the page is ready */
const create = async (title) => {
  const go = async (timeout) => { await p.click(`button[title="${title}"]`); await p.click('text=Create game', { timeout }) }
  await go(3000).catch(() => go(8000))
}

try {
  await p.goto(site + '/new')
  await create('Pokemon Platinum Kaizo')
  await p.waitForURL('**/game')
  await field('Route 201', 'Encounter').waitFor()

  // Only what the first split really offers is suggested
  await field('Route 201', 'Encounter').click()
  await p.locator('.results li').first().waitFor()
  const offered = await p.locator('.results li').count()
  assert.equal(offered, route.find((r) => r.name === 'Route 201').encounters.length)
  await shot('suggestions')
  await p.locator('.results li', { hasText: 'Starly' }).click()
  await p.click('button[title="Capture Starly"]')
  await field('Route 201', 'Nickname').fill('Momo')
  await pick('Route 201', 'Nature', 'Jolly')

  // Abilities: only the ones this species has, and evolving keeps the slot
  await field('Route 201', 'Ability').click()
  await p.locator('.results li').first().waitFor()
  await shot('abilities')
  const own = await p.locator('.results li').count()
  const starly = JSON.parse(fs.readFileSync('static/games/platinum-kaizo.json', 'utf8')).dex.species
  assert.equal(own, starly.starly.slots[0].length)
  await p.locator('.results li').first().click()
  assert.equal((await save())['Route 201'].ability, starly.starly.slots[0][0])
  await p.click('button[title="Evolve Starly"]')
  await shot('evolve')
  await p.click('button[title="Evolve Starly into Staravia"]')
  await p.waitForFunction(() => JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke])['Route 201'].pokemon === 'staravia')
  assert.equal((await save())['Route 201'].ability, starly.staravia.slots[0][0])
  await pick('Route 202', 'Encounter', route.find((r) => r.name === 'Route 202').encounters[0].slice(0, 5), '')
  await p.locator('button[title^="Capture"]').first().click()
  await p.locator('button[title*="to your team"]').first().click()
  await shot('game')

  // Survives a reload
  await p.reload()
  await field('Route 201', 'Nickname').waitFor()
  assert.equal(await field('Route 201', 'Nickname').inputValue(), 'Momo')
  await p.waitForFunction(() => document.querySelector('input[name="Route 201 Ability"]').value)

  // Compare against a boss, then mark it beaten: the next split opens
  const later = route.find((r) => r.split === 0 && r.unlocks?.[0]?.split === 1), all = later.encounters.concat(...later.unlocks.map((u) => u.encounters)).length
  assert(!route.some((r) => / \((static|gift|egg|trade|fossil)\)/.test(r.name)), 'one encounter per area')
  await field(later.name, 'Encounter').click()
  await p.waitForFunction((n) => document.querySelectorAll('.results li').length === n, all)
  assert.equal(await p.locator('.results li', { hasText: 'after Roark' }).count(), later.unlocks[0].encounters.length, 'says when a Pokemon opens')
  assert(!/after|Tree/i.test(await p.locator('.results li').first().innerText()) && /after/.test(await p.locator('.results li').last().innerText()), 'open ones first')
  await shot('later')
  await p.keyboard.press('Escape')
  const still = route.find((r) => r.how && r.encounters.length > 1 && r.encounters.some((e) => r.how[e] === 'static'))
  await field(still.name, 'Encounter').click()
  await p.locator('.results li', { hasText: 'Static' }).first().waitFor()
  await shot('static')
  await p.keyboard.press('Escape')
  const boss = p.locator('li.boss', { hasText: 'Roark' })
  await boss.scrollIntoViewIfNeeded()
  await shot('boss')
  await boss.locator('button[title*="Roark"]').last().click()
  await p.locator('text=Compare').last().click()
  await p.waitForTimeout(1500)
  await p.locator('button[aria-label="Open accordion"]', { hasText: 'Info' }).last().dispatchEvent('click')
  await shot('compare')
  await p.keyboard.press('Escape')

  await p.goto(site + '/calc')
  await p.locator('text=attacking').first().waitFor()
  assert((await p.locator('main').innerText()).match(/\d+ to \d+/), 'damage is shown')
  assert.equal(await p.locator('main input[name=Ability]').nth(1).inputValue(), 'Rock Head', "the boss's ability is filled in")
  await shot('calc')

  await p.goto(site + '/box')
  await p.locator('text=Staravia').first().waitFor()
  assert(!(await p.content()).includes('type:fairy'), 'no Fairy filter in a gen 4 game')
  const card = await p.locator('.card', { hasText: 'Staravia' }).innerText()
  assert(/Momo the jolly\s+Staravia\s+Reckless/.test(card), 'nickname and nature above the name, ability below: ' + card.slice(0, 80))

  // Moves, IVs and EVs can be typed in without the emulator link, and the learnset is the game's own
  await p.locator('button', { hasText: 'Moves, IVs, EVs and learnset' }).first().click()
  await p.locator('.learnset li').first().waitFor()
  await p.locator('input[name=level]').fill('50')
  await p.locator('input[name=friendship]').fill('0')
  for (const [s, iv, ev] of [['HP', 10, 4], ['Atk', 31, 252]]) { await p.fill(`input[aria-label="${s} IV"]`, `${iv}`); await p.fill(`input[aria-label="${s} EV"]`, `${ev}`) }
  await p.click('input[name="Move 1"]')
  await p.fill('input[name="Move 1"]', 'Wing Att')
  await p.locator('.results li', { hasText: 'Wing Attack' }).first().click()
  await p.locator('section button', { hasText: 'Clear' }).waitFor()
  const base = JSON.parse(fs.readFileSync('static/api/pokemon/platinum-kaizo.json', 'utf8')).find((x) => x.alias === 'staravia').baseStats
  assert.equal(await p.locator('b[data-stat=hp]').innerText(), `${Math.floor(((2 * base.hp + 10 + 1) * 50) / 100) + 60}`)
  const kept = (await save())['Route 201']
  assert.equal(kept.friendship, 0)
  assert.deepEqual([kept.level, kept.ivs, kept.evs, kept.moves, kept.nickname], [50, { hp: 10, atk: 31 }, { hp: 4, atk: 252 }, ['wingattack'], 'Momo'])
  await shot('sheet')
  await p.keyboard.press('Escape')
  await p.locator('.sheet', { hasText: 'Wing Attack' }).waitFor()
  await p.locator('.sheet', { hasText: 'Friendship 0 of 255' }).waitFor()
  await shot('box')
  // Cards drawn before the game's moves have loaded get their names and types afterwards
  await p.route('**/games/platinum-kaizo.json', async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue() })
  await p.reload()
  await p.locator('.sheet', { hasText: 'wingattack' }).waitFor()
  await p.locator('.sheet', { hasText: 'Wing Attack' }).waitFor()
  await p.unroute('**/games/platinum-kaizo.json')

  await p.goto(site + '/game')
  await p.click('text=Before each split')
  await p.locator('#guide-roark h5').first().waitFor()
  await shot('guide')

  // Setting: the Missed list stops at the next gym
  const inMissed = async () => { await p.click('text=Routes'); await p.click('text="Missed"'); await p.waitForTimeout(400); return p.locator('li.location:visible').evaluateAll((l) => l.map((x) => x.id.slice(6))) }
  const setting = async (id) => { await p.click('button[title="Open game settings"]'); await p.locator(`label.switch:has(#${id})`).click(); await shot('settings'); await p.keyboard.press('Escape'); await p.waitForTimeout(400) }
  const bySplit = (n) => route.filter((r) => r.type === 'route' && r.split <= n && !['Starter', 'Route 201', 'Route 202'].includes(r.name)).map((r) => r.name)
  assert.deepEqual(await inMissed(), bySplit(99), 'off: every route without a catch')
  // A run saved by an older version has "NaN" where the new settings are kept
  await p.evaluate(() => { localStorage['nuzlocke.saves'] = localStorage['nuzlocke.saves'].replace(/\|01110100[^|]*\|/, '|01110100NaN|') })
  await p.reload()
  await setting('missed-reachable')
  assert.deepEqual(await inMissed(), bySplit(0))
  await p.locator('text=Later routes are hidden until Roark is marked as beaten').waitFor()
  await shot('missed')
  assert.equal(await p.evaluate(() => localStorage['nuzlocke.saves'].match(/\|(\d+)\|\d+$/)[1]), '01110100111')

  // Beating Roark opens what the second split adds
  await p.evaluate((old) => { const k = 'nuzlocke.' + localStorage.nuzlocke, d = JSON.parse(localStorage[k]); d[old] = { id: 1, pokemon: 'drifloon', status: 1, location: old }; d.__teams = [{ id: 'leader-roark', name: 'Roark', group: 'gym-leader', type: 'rock', team: [] }]; localStorage[k] = JSON.stringify(d) }, later.name + ' (static)')
  await p.reload()
  assert.deepEqual(await inMissed(), bySplit(1).filter((n) => n !== later.name + ' (static)'))
  await p.reload()
  await field(later.name, 'Encounter').click()
  await p.waitForFunction((n) => document.querySelectorAll('.results li').length === n, all)
  assert.equal(await p.locator('.results li', { hasText: 'after Roark' }).count(), 0, 'open now')
  assert.equal(await field(later.name + ' (static)', 'Encounter').inputValue(), 'Drifloon', 'a catch from an old extra row is still there')

  await p.setViewportSize({ width: 390, height: 800 })
  await p.reload()
  await field('Route 201', 'Nickname').waitFor()
  await shot('phone')
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'no sideways scroll on a phone')

  // Missed items: ticked by hand in a game whose flags are not known
  await p.setViewportSize({ width: 1400, height: 950 })
  await p.locator('label', { hasText: /^\s*Missed items/ }).click()
  const item = p.locator('[data-testid=items] [role=checkbox]').first(), name = await item.getAttribute('aria-label')
  await item.click()
  await p.waitForFunction(() => Object.values(JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke]).__items?.hand || {})[0] === true)
  await p.locator('label', { hasText: 'Everything' }).click()
  assert.equal(await p.locator(`[data-testid=items] [role=checkbox][aria-label="${name}"][aria-checked=true]`).count() > 0, true, 'a ticked item stays in the whole list')
  await shot('items')

  // The emulator link, fed a file the real script wrote from a fake game
  const file = fs.readFileSync('tests/link-file.json', 'utf8')
  await p.addInitScript((text) => { window.showOpenFilePicker = async () => [{ getFile: async () => new File([text], 'nuzlocke-link.json', { lastModified: Date.now() }) }] }, file)
  await p.setViewportSize({ width: 1400, height: 950 })
  await p.goto(site + '/new')
  await create('Pokemon Platinum Kaizo')
  await p.click('button[title^="Connect your emulator"]')
  await p.locator('section button', { hasText: /^\s*Connect\s*$/ }).click()
  await p.locator('text=Connected to your game').waitFor()
  await p.locator('aside >> text=attacking').first().waitFor()
  await shot('link')
  await setting('live-calc')
  assert.equal(await p.locator('aside >> text=attacking').count(), 0, 'the live calculator can be turned off')
  assert(await p.locator('text=Connected to your game').count(), 'and the link stays')
  await setting('live-calc')
  await p.locator('aside >> text=attacking').first().waitFor()
  // The first partner finds its own row, although the game names a town
  await p.waitForFunction(() => JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke]).Starter?.pokemon === 'turtwig')
  const linked = (await save())['Route 201']
  assert.deepEqual([linked.pokemon, linked.ability, linked.level, linked.ivs.atk, linked.evs.atk, linked.status], ['bidoof', 'Simple', 14, 5, 252, 1])
  await field('Route 201', 'Nickname').fill('Chief')
  await p.waitForTimeout(400)
  assert.equal((await save())['Route 201'].ivs.atk, 5, 'editing by hand keeps what the game reported')

  // A game where the script cannot read weather and screens: the player sets them
  await p.addInitScript((text) => { window.showOpenFilePicker = async () => [{ getFile: async () => new File([text], 'nuzlocke-link.json', { lastModified: Date.now() }) }] }, fs.readFileSync('tests/link-file-gba.json', 'utf8'))
  await p.goto(site + '/new')
  await create('Pokemon Elite Redux')
  await p.click('button[title^="Connect your emulator"]')
  await p.locator('section button', { hasText: /^\s*Connect\s*$/ }).click()
  const hit = p.locator('aside li', { hasText: 'Cut' }).first().locator('b')
  const open = +(await hit.innerText()).split(' to ')[1]
  await p.locator('aside input[name=foe-reflect]').check()
  await p.waitForFunction((n) => +document.querySelector('aside li b').innerText.split(' to ')[1] < n, open)
  await shot('link-gba')

  // A run saved before its game had split data still works
  await p.setViewportSize({ width: 1400, height: 950 })
  await p.goto(site + '/new')
  await create('Pokemon Blazing Emerald')
  await field('Route 102', 'Encounter').waitFor()
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (localStorage[k].includes('blazing-emerald')) localStorage[k] = localStorage[k].replaceAll('blazing-emerald', 'blazingem') })
  await p.reload()
  await field('Route 102', 'Encounter').waitFor()
  await p.click('text=Before each split')
  await p.locator('text=Before Roxanne').waitFor()
  assert(await p.locator('#guide-1').count(), 'an older game lists its encounters by gym')
  await shot('emerald')
  assert.deepEqual(errs, [])
  console.log('browser test passed')
} catch (e) {
  if (dir) await p.screenshot({ path: `${dir}/failed.png` })
  console.error([...new Set(errs)])
  throw e
} finally {
  await b.close()
  await new Promise((r) => s.httpServer.close(r))
}
