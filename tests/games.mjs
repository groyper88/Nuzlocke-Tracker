// Opens every split-aware game in the built site: run page, guide, bosses, calculator. Usage: npm run build; node tests/games.mjs [screenshot dir]
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const s = await preview({ preview: { port: 4180 } })
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost' } : undefined
const b = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'], proxy })
const dir = process.argv[2], site = 'http://localhost:4180'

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
    if (['platinum-kaizo', 'renegade-platinum', 'emerald', 'emerald-kaizo'].includes(id)) await p.locator('button[title^="Connect your emulator"]').waitFor()
    if (dir) { await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${id}-game.png` }) }
    await p.click('text=Bosses')
    await p.waitForTimeout(500)
    if (dir) await p.screenshot({ path: `${dir}/${id}-bosses.png` })
    await p.click('text=Before each gym')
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
    if (dir) { await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${id}-calc.png` }) }
    assert.deepEqual([...new Set(errs)], [])
    return `ok    ${id}`
  } catch (e) {
    return `FAIL  ${id}: ${e.message.split('\n').slice(0, 3).join(' ')} ${[...new Set(errs)].slice(0, 5).join(' | ')}`
  } finally { await c.close() }
}

const todo = fs.readdirSync('static/games').map((f) => f.replace('.json', '')), out = []
await Promise.all([1, 2, 3, 4, 5].map(async () => { while (todo.length) out.push(await check(todo.shift())) }))
console.log(out.join('\n'))
await b.close()
await new Promise((r) => s.httpServer.close(r))
process.exitCode = out.some((x) => x.startsWith('FAIL')) ? 1 : 0
