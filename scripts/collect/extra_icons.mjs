// Which small icons the app's own sheets lack, and where Pokemon Showdown's sheets have them.
// Usage: npm run data; node scripts/collect/extra_icons.mjs <folder of the npm package @pkmn/img> <out.json>
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { Dex } from '@pkmn/dex'
const { Icons } = createRequire(import.meta.url)(process.argv[2])
const css = (f, re) => [...fs.readFileSync(`src/styles/${f}`, 'utf8').matchAll(re)].map((m) => m[1])
const own = JSON.parse(fs.readFileSync('data/own-sprites.json', 'utf8'))
const have = new Set(css('_pokemon.css', /\.pkm-([a-z0-9-]+)/g)), items = new Set(css('items.css', /\.pkitem-([a-z0-9-]+)/g))
const later = new Set(['_pokemon-radicalred.css', '_pokemon-blazingem.css'].flatMap((f) => css(f, /\.pkm-([a-z0-9-]+)/g)))
const out = { pokemon: {}, items: {}, none: [] }
const spelled = (id) => [id, id.replace(/-(incarnate|50|baile|midday|amped|ice|male|full-belly|zero|single-strike|red-meteor|average|ordinary|aria|altered|land|shield|disguised|solo|normal|standard|red-striped|two-segment|curly|green-plumage|family-of-four)$/, ''), id.replace(/^(.*)-(mega|gmax)-?([xy])?$/, '$1-$2$3'), id.replace('-female', 'f'), id.replace('dusk', 'dusk-mane'), id.replace('dawn', 'dawn-wings'), id.split('-')[0]]
for (const f of fs.readdirSync('static/api/pokemon')) for (const p of JSON.parse(fs.readFileSync(`static/api/pokemon/${f}`))) {
  const key = p.sprite === 'unknown-pokemon2' ? p.alias : p.sprite
  if (own[f.replace('.json', '')]?.[p.alias] || have.has(key) || later.has(key) || key in out.pokemon) continue
  const s = spelled(key).map((n) => Dex.species.get(n)).find((x) => x.exists)
  if (!s) { out.none.push(`${f} ${key}`); continue }
  const i = Icons.getPokemon(s.name); out.pokemon[key] = [i.left, i.top, s.name]
}
const ITEM = { kangaskhite: 'kangaskhanite', kangaskanite: 'kangaskhanite', houndoomite: 'houndoominite', houndoomnite: 'houndoominite', blastoisnite: 'blastoisinite', 'leek-stick': 'leek', 'rusty-sword': 'rustedsword', 'rusty-shield': 'rustedshield', 'necrozium-z': 'ultranecroziumz', 'tactical-vest': 'assaultvest', 'swirly-glasses': 'wiseglasses', 'charzardite-x': 'charizarditex', 'charzardite-y': 'charizarditey', aerodactite: 'aerodactylite' }
// Mega stones that only a hack has: the nearest official stone, or a plain one
const stone = (key) => { const k = key.replace(/-.*/, ''); return /ite$/.test(k) && Dex.items.get(k).exists ? k : /ite$/.test(k) ? 'abomasite' : key }
for (const f of fs.readdirSync('static/api/league')) for (const b of Object.values(JSON.parse(fs.readFileSync(`static/api/league/${f}`)))) for (const m of b?.pokemon ?? []) {
  const key = m?.held?.sprite
  if (!key || items.has(key) || key in out.items) continue
  const tried = Dex.items.get(ITEM[key] ?? key.replace(/-held$/, '')), s = tried.exists ? tried : Dex.items.get(stone(key))
  if (!s.exists) { if (!out.none.includes(`item ${key}`)) out.none.push(`item ${key}`); continue }
  const i = Icons.getItem(s.name); out.items[key] = [i.left, i.top, s.name]
}
fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1))
console.log(Object.keys(out.pokemon).length, 'Pokemon,', Object.keys(out.items).length, 'items; nothing for', out.none.join(', '))
