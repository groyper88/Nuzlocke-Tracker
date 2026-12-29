// Drives the built app in Chrome with the test game. Usage: node scripts/build-data.mjs <fixture dir>; vite build; node tests/browser.mjs [screenshot dir]
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
const s=await preview({preview:{port:4179}}),b=await chromium.launch({channel:'chrome',args:['--no-sandbox']}),p=await b.newPage({viewport:{width:1100,height:900}})
const errs=[];p.on('pageerror',e=>errs.push(e.message))
const shot=n=>process.argv[2]?p.screenshot({path:`${process.argv[2]}/${n}.png`,fullPage:true}):null
try{
  await p.goto('http://localhost:4179');await p.getByLabel('Game').selectOption('test-emerald');await p.getByLabel('Run name').fill('Test');await p.getByText('Start run').click()
  const order=await p.locator('[data-slot],[data-boss]').evaluateAll(e=>e.map(x=>x.dataset.slot??x.dataset.boss))
  assert(order.findIndex(x=>x.startsWith('rustboro'))>order.indexOf('flannery'),'Rustboro is after Flannery')
  const row=p.locator('[data-slot="route-102"]')
  await row.getByLabel(/^Encounter/).click();await shot('menu');await row.getByRole('button',{name:/Ralts/}).click()
  assert(!(await row.innerText()).includes('Fairy'))
  await row.getByLabel('Ability').selectOption('Trace');await row.getByLabel('Nickname').fill('Momo');await row.getByLabel('Nickname').blur()
  await row.getByLabel('More about').click();await p.getByRole('button',{name:/Evolve to Kirlia/}).click()
  assert.equal(await row.getByLabel('Ability').inputValue(),'Trace','ability survives evolution')
  await p.getByLabel('In party').check()
  await p.locator('[data-boss=roxanne]').getByText('Mark defeated').click();await shot('tracker')
  await p.reload();await p.getByText('Open',{exact:true}).click()
  assert.equal(await p.locator('[data-slot="route-102"]').getByLabel('Nickname').inputValue(),'Momo')
  await p.getByRole('tab',{name:'Before each gym'}).click();await shot('guide')
  await p.getByRole('tab',{name:'Team'}).click();assert((await p.locator('main').innerText()).includes('Momo'));await shot('team')
  await p.getByRole('tab',{name:'Pokédex'}).click();await p.getByLabel('List').selectOption('moves');await p.getByPlaceholder('Search by name').fill('cut');await shot('moves')
  await p.setViewportSize({width:390,height:800});await p.getByRole('tab',{name:'Tracker'}).click();await shot('phone')
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'no sideways scroll on a phone')
  assert.deepEqual(errs,[]);console.log('browser test passed')
}finally{await b.close();await new Promise(r=>s.httpServer.close(r))}
