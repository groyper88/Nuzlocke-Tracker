// Which PokeAPI picture shows each form: writes data/pokemon-images.json. Usage: node scripts/collect/pokemon_images.mjs <PokeAPI pokemon.csv>
import fs from 'node:fs'
import { Dex } from '@pkmn/dex'
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const ids = new Map(fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').slice(1).map((l) => l.split(',')).map(([id, name]) => [norm(name), +id]))
const tries = (n) => [n, n.replace(/f$/, 'female'), `${n}mask`, `${n}breed`, n.replace('duskmane', 'dusk').replace('dawnwings', 'dawn'), n.replace('miniormeteor', 'miniorredmeteor')]
const out = {}
for (const s of Dex.species.all()) {
  if (s.num < 1 || s.isNonstandard === 'CAP' || s.isNonstandard === 'Custom' || s.name === s.baseSpecies) continue
  const id = tries(norm(s.name)).map((t) => ids.get(t)).find(Boolean)
  if (id && id !== s.num) out[s.id] = id
}
fs.writeFileSync('data/pokemon-images.json', JSON.stringify(out, null, 1) + '\n')
console.log(Object.keys(out).length, 'forms')
