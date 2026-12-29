import assert from 'node:assert/strict'
import { test } from 'node:test'
import fs from 'node:fs'
import { validate } from '../scripts/validate.mjs'
import { resolve } from '../scripts/build-data.mjs'
import { slots, currentSplit, guide, choices, effectiveness } from '../src/lib/progress.ts'
import fx from './fixture.mjs'
const copy=()=>structuredClone(fx)
test('fixture is valid',()=>assert.deepEqual(validate(fx).err,[]))
test('a fossil listed before its key item is rejected',()=>{const g=copy();g.areas[2].pools[0].from='roxanne';assert.match(validate(g).err.join(),/rustboro-city\/fossil.*needs "go-goggles"/)})
test('a badge reward is not usable in the split that earns it',()=>{const g=copy();g.items[0].from='roxanne';assert.match(validate(g).err.join(),/badge-1/)})
test('Rustboro shows only in the Norman split',()=>{for(const sep of [true,false]){const s=slots(fx,sep).find(x=>x.id.startsWith('rustboro'));assert.equal(s.split,2)}})
test('later pools are marked closed',()=>{const s=slots(fx,true).find(x=>x.id==='route-102');assert.equal(s.split,0);assert.equal(choices(s,0).find(c=>c.mon.species==='goldeen').open,false);assert.equal(choices(s,1).find(c=>c.mon.species==='goldeen').open,true)})
test('guide lists only what opens in the split',()=>{const g=guide(fx,0);assert.deepEqual(g.items.map(i=>i.item),['HM01']);assert(!g.pools.some(p=>p.area.id==='rustboro-city'))})
test('current split follows defeated bosses',()=>{assert.equal(currentSplit(fx,[]),0);assert.equal(currentSplit(fx,['roxanne']),1);assert.equal(currentSplit(fx,['roxanne','flannery','norman']),3)})
test('old generations have no Fairy, and hack moves apply',async()=>{const r=await resolve(fx);assert.deepEqual(r.dex.species.ralts.types,['Psychic']);assert.deepEqual(r.dex.species.clefable.types,['Normal']);assert(!r.dex.types.includes('Fairy'));assert.equal(r.dex.moves.cut.type,'Grass');assert.equal(effectiveness(r.dex.chart,'Ghost',['Steel']),0.5)})
test('Elite Redux style slots resolve',async()=>{const g=copy();g.mechanics.activeAbilities=4;g.changes.species.ralts={abilitySlots:[['Trace','Synchronize'],['Levitate'],['Pressure'],['Intimidate']]};assert.deepEqual(validate(g).err,[]);assert.equal((await resolve(g)).dex.species.ralts.slots.length,4)})
for(const f of fs.readdirSync('data/games'))test(`game file ${f}`,()=>assert.deepEqual(validate(JSON.parse(fs.readFileSync('data/games/'+f))).err,[]))
