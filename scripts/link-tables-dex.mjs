// Adds the reference list of every official Pokemon, move, ability and item to src/link/tables.json. Run it after link-tables-extra.mjs.
// The decoder uses it to recognise names, types and forms in Game Boy Advance hacks, and to learn how a hack lays out its own tables.
// Source: @pkmn/dex (MIT). Usage: node scripts/link-tables-dex.mjs src/link
import { Dex } from '@pkmn/dex'; import fs from 'node:fs'
const file = `${process.argv[2]}/tables.json`, T = JSON.parse(fs.readFileSync(file, 'utf8'))
const kebab = (s) => s.toLowerCase().replace(/♀/g, '-f').replace(/♂/g, '-m').replace(/é/g, 'e').replace(/['’.:,%]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const all = (kind) => Object.keys(Dex.data[kind]).map((k) => Dex[kind === 'Species' ? 'species' : kind.toLowerCase()].get(k)).filter((e) => e.exists && e.num > 0 && !/^(CAP|Custom)$/.test(e.isNonstandard ?? ''))
const growth = Object.fromEntries(T.gen7.species.map((s, i) => [s, T.gen7.growth[i]]))
T.dex = {
  // slug, base slug, types, base stats (hp atk def spe spa spd), abilities, growth rate
  species: all('Species').filter((s) => !/Gmax|Totem|Starter/.test(s.forme)).map((s) => [kebab(s.name), kebab(s.baseSpecies), s.types.join('/'), ['hp', 'atk', 'def', 'spe', 'spa', 'spd'].map((k) => s.baseStats[k]), Object.entries(s.abilities).map(([k, v]) => (k === 'H' ? '*' : '') + kebab(v)), growth[kebab(s.baseSpecies)] ?? null]),
  moves: all('Moves').filter((m) => !m.isMax && !m.isZ && !m.realMove).map((m) => [kebab(m.name), m.type, m.basePower, m.accuracy === true ? 0 : m.accuracy, m.pp, m.category, m.priority]),
  abilities: all('Abilities').map((a) => kebab(a.name)),
  items: all('Items').map((i) => kebab(i.name))
}
fs.writeFileSync(file, JSON.stringify(T) + '\n')
console.log(Object.entries(T.dex).map(([k, v]) => `${k}:${v.length}`).join(' '), fs.statSync(file).size)
