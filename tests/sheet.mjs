// The box sheet in a hack without its own learnsets, in two games on the original lists, and on a phone. Usage: npm run build; node tests/sheet.mjs [screenshot dir]
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
const s = await preview({ preview: { port: 4181 } }), site = 'http://localhost:4181' + (process.env.BASE_PATH || ''), dir = process.argv[2]
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost' } : undefined
const b = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'], proxy })
const run = async ([title, mon, move, says, not, extra = {}]) => {
  const p = await (await b.newContext({ viewport: { width: 1400, height: 950 }, colorScheme: 'dark' })).newPage(), errs = []
  p.setDefaultTimeout(15000)
  p.on('pageerror', (e) => errs.push(e.message))
  await p.goto(site + '/new')
  await p.waitForLoadState('networkidle')
  await p.click(`button[title="Pokemon ${title}"]`)
  await p.click('text=Create game')
  await p.waitForURL('**/game')
  await p.evaluate(([m, extra]) => { const k = 'nuzlocke.' + localStorage.nuzlocke, d = JSON.parse(localStorage[k]); d['Test Place'] = { id: 1, pokemon: m, status: 1, location: 'Test Place', ...extra }; localStorage[k] = JSON.stringify(d) }, [mon, extra])
  await p.setViewportSize({ width: 390, height: 800 })
  await p.goto(site + '/box')
  await p.waitForSelector('text=Moves, IVs')
  await p.waitForTimeout(600)
  if (dir) await p.screenshot({ path: `${dir}/card-${title}.png` })
  await p.locator('button', { hasText: 'Moves, IVs, EVs and learnset' }).click().catch(async (e) => { if (dir) await p.screenshot({ path: `${dir}/sheet-failed-${title}.png` }); throw new Error(`${title}: ${e.message} ${errs} ${await p.evaluate(() => localStorage['nuzlocke.' + localStorage.nuzlocke])}`) })
  await p.locator('.learnset li', { hasText: move }).first().waitFor()
  const text = await p.locator('section', { hasText: 'Current moves' }).innerText()
  if (says) assert(text.includes(says), `${title} says: ${says}`)
  if (not) assert(!text.includes(not), `${title} does not say: ${not}`)
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'fits a phone')
  if (dir) { await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/sheet-${title}.png` }) }
  assert.deepEqual(errs, [])
}
try {
  await Promise.all([['Gaia', 'pidgey', 'Gust', "We don't have this list for Gaia", '', { ability: 'Keen Eye', nature: 'gentle' }], ['Elite Redux', 'pidgey', 'Gust', 'IVs', '', { ability: 'Keen Eye', nickname: 'Longnickname', nature: 'careful' }], ['Red', 'pidgey', 'Gust', 'DVs', "We don't have"], ['Scarlet', 'lechonk', 'Tackle', 'IVs', "We don't have"], ['Radical Red', 'pidgey', 'Gust', 'IVs', "We don't have", { nickname: 'Chuu' }]].map(run))
  console.log('sheet test passed')
} finally { await b.close(); s.httpServer.close() }
