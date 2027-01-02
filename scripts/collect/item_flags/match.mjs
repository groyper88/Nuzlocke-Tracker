/**
 * Joins the item list of a game with the flags spots.py found: data/item-flags/<game>.json says which flags of the game mean that an item was taken.
 * Usage: node match.mjs <work folder> [game to explain]
 * The work folder holds <file>.spots.json (spots.py), <file>.fresh.json (the flags that are set in a new game), <file>.names.json (item and place names, as the live link script reads them)
 * and maps-fr.json / maps-em.json (names of the official maps by group and number, from pret's map_groups.json).
 */
import fs from 'node:fs'
import { itemKey, isBought } from '../../../src/lib/utils/items.js'
const [dir, explain] = process.argv.slice(2)
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
// at: where the flags are in the first save block. badges: the first of eight flags. ext: Complete Fire Red Upgrade keeps flags from 0x900 on elsewhere.
const FR = { at: 0xee0, badges: 0x820 }
const GAMES = [
  { file: 'firered', games: ['firered', 'leafgreen'], ...FR, maps: 'fr' },
  { file: 'radical-red', games: ['radical-red', 'radical-red-hardcore'], ...FR, ext: 0x900, maps: 'fr' },
  { file: 'new-generations', ...FR, maps: 'fr' },
  { file: 'gaia', ...FR },
  { file: 'emerald', at: 0x1270, badges: 0x867, maps: 'em' },
  { file: 'emerald-kaizo', at: 0x1270, badges: 0x867, maps: 'em' },
  { file: 'inclement-emerald', at: 0x18f8, badges: 0x867, maps: 'em' },
  { file: 'run-and-bun', at: 0x1614, badges: 0x867, maps: 'em' },
  { file: 'emerald-seaglass', at: 0x13c0, badges: 0x867, maps: 'em' },
  { file: 'super-mariomon', at: 0x1468, badges: 0x867 }
]
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
const ALT = { parlyzheal: 'paralyzeheal', paralyzheal: 'paralyzeheal', thunderston: 'thunderstone', xdefend: 'xdefense', xspecial: 'xspatk', brightpowder: 'brightpowder' }
const same = (a, b) => a === b || (!/^[th]m\d/.test(a) && ((a.length >= 9 && b.startsWith(a)) || (a.length >= 10 && a.slice(0, 10) === b.slice(0, 10) && Math.abs(a.length - b.length) <= 3)))
const floor = (s) => s.match(/\b(B?\d+F)\b/)?.[1] ?? s.match(/_(B?\d+F)/)?.[1] ?? null

for (const g of GAMES) {
  const { spots } = read(`${dir}/${g.file}.spots.json`), names = read(`${dir}/${g.file}.names.json`), maps = g.maps && read(`${dir}/maps-${g.maps}.json`)
  const word = (i) => { const n = norm(names.items[i]); return ALT[n] ?? n }
  const mapOf = (s) => maps?.[s.g]?.[s.n] ?? ''
  const place = (s) => { const m = norm(mapOf(s)); return m.startsWith('underwaterroute') ? m : norm(names.places?.[s.sec - (g.at === FR.at ? 88 : 0)]) }
  const lone = new Map(); for (const s of spots) lone.set(s.flag, (lone.get(s.flag) ?? new Set()).add(`${s.item} ${s.sec}`))
  // A gift counts only when its own script also asks for the flag, when the person is hidden by it, or when nothing else in the game goes with it
  const clear = (s) => ['ball', 'hidden'].includes(s.how) || s.asked || (s.own && s.own === s.flag) || s.how === 'event' || s.how === 'tile' || (s.flag && lone.get(s.flag).size === 1)
  // FireRed's engine marks some hidden items as taken in a new game and makes them appear now and then while walking: those come back too
  const fresh = new Set(fs.existsSync(`${dir}/${g.file}.fresh.json`) ? read(`${dir}/${g.file}.fresh.json`) : [])
  const all = spots.filter((s) => s.flag >= 0x20 && !fresh.has(s.flag) && s.flag < 0x1900 && (s.flag < 0x960 || g.ext) && clear(s)).map((s) => ({ ...s, word: word(s.item), place: place(s), map: mapOf(s) }))
  // What comes back every time the place is entered, such as the finds under Inclement's rocks: its flag is one of the 32 the game forgets
  const drops = spots.filter((s) => s.flag !== null && s.flag < 0x20 && s.own === s.flag).map((s) => ({ word: word(s.item), place: place(s) }))
  for (const s of spots) if (fresh.has(s.flag)) drops.push({ word: word(s.item), place: place(s) })
  // A flag that stands for many different items is not about taking one
  const per = new Map(); for (const s of all) per.set(s.flag, (per.get(s.flag) ?? new Set()).add(s.word))
  const good = all.filter((s) => per.get(s.flag).size <= 4)
  for (const id of g.games ?? [g.file]) {
    const game = read(`data/games/${id}.json`), order = game.splits.map((s) => s.id), area = Object.fromEntries(game.areas.map((a) => [a.id, norm(a.name)]))
    const list = game.items.filter((i) => !isBought(i)), pools = new Map(), items = {}, missing = [], loose = []
    for (const i of list) {
      const hidden = /hidden/i.test(i.how), f = floor(i.how), w = ALT[norm(i.item)] ?? norm(i.item)
      const here = good.filter((s) => same(s.word, w) && s.place === (area[i.area] ?? norm(i.area)))
      let c = here.filter((s) => (s.how === 'hidden') === hidden)
      if (!c.length && /on the ground/i.test(i.how)) c = here
      if (!here.length && drops.some((s) => same(s.word, w) && s.place === (area[i.area] ?? norm(i.area)))) { loose.push(itemKey(i)); continue }
      const exact = f ? c.filter((s) => floor(s.map) === f) : []
      if (exact.length) c = exact
      const flags = [...new Set(c.map((s) => s.flag))].sort((a, b) => a - b)
      if (!flags.length) { missing.push(i); continue }
      const k = flags.join()
      if (!pools.has(k)) pools.set(k, [])
      pools.get(k).push(i)
    }
    // Items the list cannot tell apart (two Potions in one forest) share their flags: the first is taken when one flag is set, the second when two are
    let shared = 0
    for (const [k, group] of pools) {
      const flags = k.split(',').map(Number)
      let n = 0
      for (const i of group.sort((a, b) => order.indexOf(a.from) - order.indexOf(b.from))) {
        n = Math.min(flags.length, n + (id.startsWith('radical-red') ? i.qty ?? 1 : 1))
        items[itemKey(i)] = flags.length === 1 ? flags[0] : [n, ...flags]
        if (flags.length > 1) shared++
      }
    }
    fs.writeFileSync(`data/item-flags/${id}.json`, JSON.stringify({ at: g.at, badges: g.badges, ...(g.ext ? { ext: g.ext } : {}), items, ...(loose.length ? { loose } : {}) }))
    console.log(id, `${Object.keys(items).length} of ${list.length - loose.length} items, ${shared} of them share flags, ${loose.length} come back`)
    if (explain === id) for (const i of missing) console.log('  no flag:', i.item, '|', i.area, '|', i.how, '|', i.from)
  }
}
