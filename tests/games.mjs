// Opens every split-aware game in the built site: run page, guide, bosses, calculator. Usage: npm run build; node tests/games.mjs [screenshot dir] [game ids, comma separated]
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const s = await preview({ preview: { port: +process.env.PORT || 4180 } })
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost' } : undefined
const b = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'], proxy })
const dir = process.argv[2], site = 'http://localhost:' + (process.env.PORT || 4180) + (process.env.BASE_PATH || '')

// A game that draws its map per run: add a route, catch something there, meet and beat a leader
const run = async (p, g, shot) => {
  const save = () => p.evaluate(() => JSON.parse(localStorage['nuzlocke.' + localStorage.nuzlocke]))
  await p.click('text=This run')
  const stage = p.locator('#guide-gym-1')
  await stage.locator('select[name=place]').selectOption('forest0')
  await stage.locator('li strong', { hasText: 'Forest' }).waitFor()
  await stage.locator('select[name=place]').selectOption('cave0')
  await stage.locator('select[name=boss]').selectOption('Misty')
  await stage.locator('text=Weak to').waitFor()
  await shot('guide')
  const added = (await save()).__custom, legal = ['bug', 'ghost', 'poison'].flatMap((t) => g.pools[`wild:gym-1:${t}`])
  assert.equal(added.length, 2)
  assert.equal(added[0].encounters.length, new Set(legal).size, 'a route offers its three types only')

  await p.locator('label').filter({ hasText: /^\s*Nuzlocke\s*$/ }).first().click()
  const row = p.locator('.results li'), field = p.locator(`input[name="${added[0].id} Encounter"], input[id="${added[0].id} Encounter"]`).first()
  await field.click()
  await p.waitForTimeout(400)
  const names = await row.allInnerTexts()
  assert(names.some((n) => /Gastly/.test(n)) && !names.some((n) => /Garchomp|Gardevoir/.test(n)), 'suggestions fit the route: ' + names)
  await row.filter({ hasText: 'Gastly' }).first().click()
  await p.waitForTimeout(400)
  assert.equal((await save())[added[0].id].pokemon, 'gastly')
  const order = await p.locator('main ul > li').evaluateAll((l) => l.filter((x) => x.offsetParent).map((x) => x.id))
  assert(order.findIndex((x) => x.startsWith('custom')) < order.findIndex((x) => x.startsWith('boss')), 'the route sits before its boss')
  assert.equal((await p.locator('li.boss h1, li.boss h2, li.boss h3, li.boss h4').filter({ visible: true }).first().innerText()).trim(), 'Gym 1')
  await p.click('button[title="Capture Gastly"]')
  await shot('game')

  await p.click('text=This run')
  await stage.locator('text=Mark as beaten').click()
  await p.locator('#guide-gym-2 select[name=place]').waitFor()
  assert.equal((await save()).__teams[0].type, 'water')
  await p.goto(site + '/calc')
  await p.fill('input[name=Opponent]', 'garchomp')
  await p.waitForTimeout(400)
  await row.first().click()
  await p.locator('text=attacking').first().waitFor()
  assert(!/NaN|undefined/.test(await p.locator('main').innerText()), 'no broken numbers')
  await shot('calc')
}

const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const check = async (id) => {
  const g = JSON.parse(fs.readFileSync(`static/games/${id}.json`, 'utf8')), errs = []
  const c = await b.newContext({ viewport: { width: 1400, height: 950 }, colorScheme: 'dark' }), p = await c.newPage()
  p.setDefaultTimeout(15000)
  p.on('pageerror', (e) => errs.push(e.message))
  p.on('response', (r) => r.url().includes('localhost') && r.status() >= 400 && errs.push(`${r.status()} ${r.url()}`))
  try {
    await p.goto(site + '/new')
    await p.click(`button[title="Pokemon ${g.title}"]`)
    await p.click('text=Create game', { timeout: 3000 }).catch(async () => { await p.click(`button[title="Pokemon ${g.title}"]`); await p.click('text=Create game') }) // clicked before the page was ready
    await p.waitForURL('**/game')
    await p.locator('input[name$=" Encounter"], input[id$=" Encounter"]').first().waitFor()
    if (!['gb', 'gbc', 'switch'].includes(g.platform)) await p.locator('button[title^="Connect your"]').waitFor()
    if (dir) { await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${id}-game.png` }) }
    if (g.run === 'generated') {
      await run(p, g, async (n) => { if (dir) { await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${id}-${n}.png` }) } })
      assert.deepEqual([...new Set(errs)], [])
      return `ok    ${id}`
    }
    await p.click('text=Bosses')
    await p.waitForTimeout(500)
    if (dir) await p.screenshot({ path: `${dir}/${id}-bosses.png` })
    await p.click('text=Before each split')
    await p.locator(`#guide-${g.splits[0].id} h5`).first().waitFor()
    const bosses = JSON.parse(fs.readFileSync(`static/api/route/${id}.json`, 'utf8')).filter((r) => r.type === 'gym')
    assert(bosses.filter((r) => r.group === 'gym-leader').length >= 8, 'gym leaders are grouped as such')
    assert(fs.readdirSync('build/guides').some((f) => f.replace('.html', '') === slug(g.title)), 'the guide page was built')
    const unsure = [...g.items, ...g.areas.flatMap((a) => a.pools)].filter((x) => x.confidence !== 'verified').length
    assert.equal(await p.locator('#guide-unconfirmed').count(), unsure ? 1 : 0, 'unconfirmed things have their own list')
    const first = g.splits[0], sure = g.items.filter((i) => i.from === first.id && i.confidence === 'verified')
    const heading = await p.locator(`#guide-${first.id} button`).first().innerText()
    const n = heading.match(/(\d+) TMs and moves, (\d+) items/)
    assert.equal(+n[1] + +n[2], sure.length, 'a gym lists confirmed items only')
    assert(!(await p.locator(`#guide-${first.id}`).innerText()).includes('Probably before'))
    if (unsure) { await p.locator('#guide-unconfirmed button').first().click(); await p.locator('#guide-unconfirmed >> text=Probably').first().waitFor() }
    if (dir) { await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${id}-guide.png`, fullPage: id === 'platinum-kaizo' }) }

    // Give the box one Pokemon and put it against every boss and every team
    const mon = g.areas.flatMap((a) => a.pools).find((x) => x.mons.length).mons[0].species
    await p.evaluate((m) => { const k = 'nuzlocke.' + localStorage.nuzlocke, d = JSON.parse(localStorage[k]); d.Starter = { id: 1, pokemon: m, status: 1, nature: 'Hardy', location: 'Starter' }; localStorage[k] = JSON.stringify(d) }, mon)
    await p.goto(site + '/calc')
    await p.locator('text=attacking').first().waitFor()
    await p.locator('[data-turn-order]').waitFor()
    const fight = p.locator('main select').first()
    for (const boss of g.bosses) {
      await fight.selectOption(boss.id)
      // The sheet shows the boss's ability; where the data has none the calculator says so instead
      const known = boss.variants.map((v) => !!v.team[0].abilities?.[0]), shown = await p.locator('main input[name=Ability]').nth(1).inputValue()
      if (known.every(Boolean)) assert(shown, `${boss.id} has an ability`)
      const teams = p.locator('select[name=team]')
      const n = (await teams.count()) ? await teams.locator('option').count() : 0
      for (let i = 0; i < n; i++) await teams.selectOption(String(i))
    }
    assert(!/NaN|undefined/.test(await p.locator('main').innerText()), 'no broken numbers')
    // A team member with the same move twice once left its rows behind
    assert((await p.locator('main ul li span.w-28').count()) <= 8, 'no moves left over from another Pokemon')
    if (dir) { await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${id}-calc.png` }) }
    assert.deepEqual([...new Set(errs)], [])
    return `ok    ${id}`
  } catch (e) {
    if (dir) await p.screenshot({ path: `${dir}/${id}-failed.png` }).catch(() => {})
    return `FAIL  ${id}: ${e.message.split('\n').slice(0, 3).join(' ')} ${[...new Set(errs)].slice(0, 5).join(' | ')}`
  } finally { await c.close() }
}

const only = process.argv[3]?.split(','), todo = only || fs.readdirSync('static/games').map((f) => f.replace('.json', '')), out = []
await Promise.all([1, 2, 3, 4, 5].map(async () => { while (todo.length) out.push(await check(todo.shift())) }))
console.log(out.join('\n'))
await b.close()
await new Promise((r) => s.httpServer.close(r))
process.exitCode = out.some((x) => x.startsWith('FAIL')) ? 1 : 0
