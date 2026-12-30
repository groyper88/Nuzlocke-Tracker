// Writes src/link/insurgence.json: which number means what in Pokemon Insurgence, for the live link and for reading its save files.
// Needs the same folders as scripts/collect/insurgence.mjs (INS). Run: node scripts/link-insurgence.mjs
import fs from 'node:fs'
if (!process.env.WIKI) { process.env.WIKI = '/tmp/no-wiki.json'; fs.writeFileSync(process.env.WIKI, '{"Mega Evolution":{"megas":[]}}') } // only their types and abilities come from there
const { idOf, moveName, rows, formId } = await import('./collect/insurgence/dex.mjs')
const { kebab, norm, Dex } = await import('./collect/lib.mjs')
const SRC = process.env.INS ?? process.env.HOME + '/src/ins'
const T = (f) => fs.readFileSync(`${SRC}/hebopaul_pok-insurgence-save-editor/gen_resources/${f}`, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(' | ').map((x) => x.replace(/^\|?\s*|\s*\|?$/g, '').trim()))
const list = (o) => { const out = []; for (const [k, v] of Object.entries(o)) out[+k] = v; return Array.from(out, (x) => x ?? null) }
const ability = (n) => { const a = Dex.abilities.get(norm(n)); return a.exists && a.gen <= 6 ? a.name : n }
const abil = Object.fromEntries(T('ability_data.txt').map(([i, n]) => [i, ability(n)])), number = Object.fromEntries(T('ability_data.txt').map(([i, n]) => [n, +i]))
// Forms a Pokemon keeps outside battle
const KEEP = { 386: ['attack', 'defense', 'speed'], 413: ['sandy', 'trash'], 479: ['heat', 'wash', 'frost', 'fan', 'mow'], 487: ['origin'], 492: ['sky'], 550: ['blue-striped'], 641: ['therian'], 642: ['therian'], 645: ['therian'], 646: ['white', 'black'], 647: ['resolute'], 720: ['unbound'] }
const forms = { ...formId }
for (const [i, names] of Object.entries(KEEP)) names.forEach((n, f) => (forms[`${i}_${f + 1}`] = `${idOf[i].replace(/-(altered|land|incarnate|ordinary|confined)$/, '')}-${n}`))
const out = {
  species: list(idOf), forms, moves: list(moveName), abilities: list(abil),
  items: list(Object.fromEntries(T('item_data.txt').flatMap(([, i, n]) => (i ? [[i, n === "D. Volcarona Armor" ? "d-volcarona-armor" : kebab(n.replace(/^D\. /, "Delta "))]] : [])))),
  // for save files, which hold neither the level nor the ability itself: growth rate and ability numbers (first, second, hidden)
  growth: list(Object.fromEntries(rows.map((r) => [r[0], r[12]]))), slots: list(Object.fromEntries(rows.map((r) => [r[0], [r[29], r[30], r[31]].map((a) => number[a] ?? 0)])))
}
fs.writeFileSync(new URL('../src/link/insurgence.json', import.meta.url), JSON.stringify(out) + '\n')
console.log(Object.entries(out).map(([k, v]) => `${k} ${Object.values(v).filter(Boolean).length}`).join(', '))
