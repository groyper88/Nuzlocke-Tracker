// The tips pop-up in the Box and the held items in the boss window, on a desktop and a phone. Usage: npm run build; node tests/tips.mjs [screenshot dir]
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
const s = await preview({ preview: { port: 4183 } }), site = 'http://localhost:4183' + (process.env.BASE_PATH || ''), dir = process.argv[2]
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] })
const BOX = ['chikorita', 'gyarados', 'growlithe', 'zubat', 'mareep', 'swinub']
const run = async ([title, phone, box = BOX, held = true]) => {
  const p = await (await b.newContext({ viewport: { width: 1400, height: 950 }, deviceScaleFactor: dir ? 2 : 1, colorScheme: phone ? 'light' : 'dark' })).newPage(), errs = [], name = `${title.replace(/\W+/g, '-')}${phone ? '-phone' : ''}`
  const shot = async (n) => { if (dir) { await p.waitForTimeout(600); await p.screenshot({ path: `${dir}/${n}-${name}.png` }) } }
  p.setDefaultTimeout(15000)
  p.on('pageerror', (e) => errs.push(e.message))
  await p.goto(site + '/new')
  await p.waitForLoadState('networkidle')
  const go = async (timeout) => { await p.click(`button[title="Pokemon ${title}"]`); await p.click('text=Create game', { timeout }) }
  await go(3000).catch(() => go(8000)) // the first click can come before the page is ready
  await p.waitForURL('**/game')
  await p.evaluate((box) => { const k = 'nuzlocke.' + localStorage.nuzlocke, d = JSON.parse(localStorage[k]); box.forEach((m, i) => (d['Place ' + i] = { id: i + 1, pokemon: m, status: 1, location: 'Place ' + i, nature: 'docile' })); d.__team = box.map((_, i) => 'Place ' + i); localStorage[k] = JSON.stringify(d) }, box)
  if (phone) await p.setViewportSize({ width: 390, height: 800 })
  await p.goto(site + '/box')
  await p.waitForSelector('button.tips')
  assert.equal(await p.locator('button.tips').count(), box.length, `${title}: a bulb on every card`)
  await shot('box')
  await p.locator('button.tips').first().click()
  await p.waitForSelector('[data-part=fights] li')
  const text = await p.locator('[data-tips]').innerText()
  assert(!/undefined|NaN|null|Infinity/.test(text), `${title}: ${text}`)
  assert.equal(text.includes('Held items'), held)
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'fits')
  await shot('tips')
  if (dir) { await p.locator('[data-tips]').screenshot({ path: `${dir}/whole-${name}.png` }) }
  await p.locator('[data-tips] button[title=Close]').click()
  // off, and still off after a reload
  await p.locator('label.switch', { has: p.locator('#tips') }).click()
  await p.waitForFunction(() => !document.querySelector('button.tips'))
  await p.reload()
  await p.waitForSelector('text=Moves, IVs')
  await p.waitForSelector('#tips', { state: 'attached' })
  assert.equal(await p.locator('button.tips').count(), 0, 'the switch is kept')
  await p.locator('label.switch', { has: p.locator('#tips') }).click()
  await p.waitForSelector('button.tips')
  if (!phone) {
    await p.goto(site + '/game')
    const boss = p.locator('li.boss', { hasText: title === 'Red' ? 'Brock' : title === 'Radical Red' ? 'Misty' : 'Gardenia' }).first()
    await boss.scrollIntoViewIfNeeded()
    await boss.locator('button[title]').last().click()
    await p.locator('h2', { hasText: 'Recommendations' }).click()
    if (held) await p.waitForSelector('[data-held-items] li')
    else assert.equal(await p.locator('[data-held-items]').count(), 0)
    await shot('boss')
  }
  assert.deepEqual(errs, [])
}
try {
  const all = [['Radical Red', false], ['Radical Red', true], ['Red', false, ['pidgey', 'abra'], false], ['Platinum Kaizo', false]]
  await Promise.all(all.map((x) => run(x).catch((e) => { throw new Error(`${x[0]}${x[1] ? ' on a phone' : ''}: ${e.message}`) })))
  console.log('tips test passed')
} finally { await b.close(); s.httpServer.close() }
