/**
 * Joins the item list of a game with the flags spots.py found: data/item-flags/<game>.json says which flags of the game mean that an item was taken.
 * Usage: node match.mjs <work folder> [game to explain]
 * The work folder holds <file>.spots.json (spots.py), <file>.fresh.json (the flags that are set in a new game), <file>.names.json (item and place names, as the live link script reads them)
 * and maps-<fr|em|rs>.json (names of the official maps by group and number, from pret's map_groups.json) or maps-<pl|hg>.json (one list, from pret's map headers).
 */
import fs from 'node:fs'
import { itemKey, isBought } from '../../../src/lib/utils/items.js'
const [dir, explain] = process.argv.slice(2)
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
// at: where the flags are in the first save block. badges: the first of eight flags. ext: Complete Fire Red Upgrade keeps flags from 0x900 on elsewhere.
const FR = { at: 0xee0, badges: 0x820 }
const BACK = new Set([782, 783, 784, 785, 788, 789, 949, 950, 951, 952])
const DS4 = { at: 0, ds: 'gen4' }
const DS5 = { at: 0, ds: 'gen5' }
// Black and White: the places the game names apart from the town or route our lists put them in
const NEAR = { pwt: ['coldstorage', 'pokemonworldtournament'], guidancechamber: ['mistraltoncave'], bridgegate: ['skyarrowbridge', 'marinetube', 'tubelinebridge'], nimbasagate: ['nimbasacity'], musicaltheater: ['nimbasacity'], shoppingmall: ['route9'], casteliagate: ['casteliacity'], gearstation: ['nimbasacity'] }
// Maps the game names after the town or route around them, and what the item lists call that place
const PARTS = [
  [/ROUTE_209_LOST_TOWER/, 'losttower'], [/ROUTE_210_NORTH/, 'clamberclawcliffs'], [/GALACTIC_ETERNA/, 'galacticeternabuilding', 'eternagalacticbuilding', 'eternagalacticbldg', 'eternacity'],
  [/POKETCH_CO/, 'poketchcompany', 'jubilifecity'], [/POKETCH_CO|TRAINERS_SCHOOL|JUBILIFE_TV/, 'jubilifecity'], [/CYCLE_SHOP|ROUTE_206_.*GATE/, 'eternacity'],
  [/AMITY_SQUARE/, 'amitysquare', 'hearthomecity'], [/POFFIN_HOUSE|CONTEST_HALL|FOREIGN_BUILDING/, 'hearthomecity'], [/GAME_CORNER/, 'casino', 'veilstonecity', 'goldenrodcity', 'celadoncity'], [/VEILSTONE_STORE/, 'veilstonecitydeptstore', 'veilstonecity'], [/GALACTIC_WAREHOUSE|VEILSTONE_CITY_.*WAREHOUSE/, 'galacticwarehouse', 'veilstonecity'], [/GALACTIC_HQ/, 'veilstonegalactichq', 'galactichq'],
  [/VISTA_LIGHTHOUSE/, 'sunyshorecity'], [/GRAND_LAKE_VALOR/, 'valorlakefront'], [/GRAND_LAKE/, 'hotelgrandlake', 'grandlakerestaurant', 'route213'], [/_CAFE$/, 'moomoocafe', 'route210'], [/FLOWER_SHOP/, 'floaromatown'],
  [/OBSERVATORY/, 'greatmarsh', 'pastoriacity'], [/DAY_CARE/, 'solaceontown'], [/MANSION|TROPHY/, 'pokemonmansion', 'trophygarden', 'route212'], [/RUIN_MANIAC/, 'route214'], [/LIBRARY/, 'canalavelibrary', 'canalavecity'], [/MUSEUM/, 'oreburghmuseum', 'oreburghcity'],
  [/SPEAR_PILLAR/, 'spearpillar', 'mtcoronet'], [/SNOWPOINT_TEMPLE/, 'snowpointtemple', 'snowpointcity'], [/RADIO_TOWER/, 'goldenrodradiotower', 'goldenrodcity'], [/LIGHTHOUSE/, 'olivinelighthouse', 'olivinecity'],
  [/FRONTIER/, 'battlefrontier'], [/POWER_PLANT/, 'route10']
]
const tables = read('src/link/tables.json')
const GAMES = [
  { file: 'firered', games: ['firered', 'leafgreen'], ...FR, maps: 'fr' },
  { file: 'radical-red', games: ['radical-red', 'radical-red-hardcore'], ...FR, ext: 0x900, maps: 'fr' },
  { file: 'unbound', games: ['unbound-vanilla', 'unbound-difficult', 'unbound-expert', 'unbound-insane'], ...FR, ext: 0x900 },
  { file: 'new-generations', ...FR, maps: 'fr' },
  { file: 'fire-red-omega', ...FR, maps: 'fr' },
  { file: 'gaia', ...FR },
  { file: 'ruby', games: ['ruby-version'], at: 0x1220, badges: 0x807, maps: 'rs' },
  { file: 'sapphire', games: ['sapphire-version'], at: 0x1220, badges: 0x807, maps: 'rs' },
  { file: 'emerald', at: 0x1270, badges: 0x867, maps: 'em' },
  { file: 'emerald-kaizo', at: 0x1270, badges: 0x867, maps: 'em' },
  { file: 'inclement-emerald', at: 0x18f8, badges: 0x867, maps: 'em' },
  { file: 'run-and-bun', at: 0x1614, badges: 0x867, maps: 'em' },
  { file: 'emerald-seaglass', at: 0x13c0, badges: 0x867, maps: 'em' },
  { file: 'super-mariomon', at: 0x1468, badges: 0x867 },
  // DS games: the link script reads the flags and the badges by itself, so the flags start at 0
  { file: 'platinum', ...DS4, maps: 'pl' },
  { file: 'platinum-kaizo', ...DS4, maps: 'pl' },
  { file: 'renegade-platinum', ...DS4, maps: 'pl' },
  { file: 'heartgold', ...DS4, maps: 'hg' },
  { file: 'soulsilver', ...DS4, maps: 'hg' },
  { file: 'storm-silver', games: ['sacred-gold-storm-silver'], ...DS4, maps: 'hg' },
  { file: 'black', games: ['black-version'], ...DS5 },
  { file: 'white', games: ['white-version'], ...DS5 },
  { file: 'black-2', games: ['black-2-version', 'black-2-version-challenge'], ...DS5 },
  { file: 'white-2', games: ['white-2-version', 'white-2-version-challenge'], ...DS5 },
  { file: 'blaze-black', games: ['blaze-black-volt-white'], ...DS5 },
  // No Redux file at hand: it puts other items in the official spots, and its list says what was there ("Was X Speed")
  { file: 'black-2', games: ['blaze-black-2-volt-white-2-redux', 'blaze-black-2-volt-white-2-redux-challenge'], ...DS5, was: true }
]
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
const ALT_PLACE = { thundercapmt: 'thundercapmountain' }
const ALT = { parlyzheal: 'paralyzeheal', paralyzheal: 'paralyzeheal', thunderston: 'thunderstone', xdefend: 'xdefense', xspecial: 'xspatk', brightpowder: 'brightpowder' }
const same = (a, b) => a === b || (!/^[th]m\d/.test(a) && ((a.length >= 9 && b.startsWith(a)) || (a.length >= 10 && a.slice(0, 10) === b.slice(0, 10) && Math.abs(a.length - b.length) <= 3)))
const floor = (s) => s.match(/\b(B?\d+F)\b/)?.[1] ?? s.match(/_(B?\d+F)/)?.[1] ?? null

for (const g of GAMES) {
  if (!fs.existsSync(`${dir}/${g.file}.spots.json`)) continue
  const { spots } = read(`${dir}/${g.file}.spots.json`), names = g.ds ? { items: tables[g.ds].items, places: tables[g.ds].locations } : read(`${dir}/${g.file}.names.json`), maps = g.maps && read(`${dir}/maps-${g.maps}.json`)
  const wordOf = (i) => { const n = norm((g.was && /\. Was (?:TM\d+|HM\d+|[^.]*?)(?= x\d+$|$)/.exec(i.how)?.[0].slice(6).replace(/^([TH]M\d+).*/, '$1')) || i.item); return ALT[n] ?? n }
  // The game forgets these flags every day
  const daily = (f) => !!g.ds && f >= 2720 && f < (g.file.endsWith('-2') ? 2820 : 2912)
  const word = (i) => { const n = norm(names.items[i]); return ALT[n] ?? n }
  const mapOf = (s) => (g.ds ? maps?.[s.n] : maps?.[s.g]?.[s.n]) ?? ''
  const spot = (p) => ALT_PLACE[p] ?? p
  const place = (s) => { const m = norm(mapOf(s)); if (g.maps === 'rs') { const u = m.match(/^underwater([1-4])$/); if (u) return 'underwaterroute' + (123 + +u[1]); if (/^(magma|aqua)hideout/.test(m)) return 'teamaquahideout' } return m.startsWith('underwaterroute') ? m : spot(norm(names.places?.[s.sec - (g.at === FR.at ? 88 : 0)])) }
  const lone = new Map(); for (const s of spots) lone.set(s.flag, (lone.get(s.flag) ?? new Set()).add(`${s.item} ${s.sec}`))
  // A gift counts only when its own script also asks for the flag, when the person is hidden by it, or when nothing else in the game goes with it
  const clear = (s) => ['ball', 'hidden'].includes(s.how) || s.asked || (s.own && s.own === s.flag) || s.how === 'event' || s.how === 'tile' || (s.flag && lone.get(s.flag).size === 1)
  // FireRed's engine marks some hidden items as taken in a new game and makes them appear now and then while walking: those come back too
  const fresh = new Set(fs.existsSync(`${dir}/${g.file}.fresh.json`) ? read(`${dir}/${g.file}.fresh.json`) : [])
  // What comes back every time the place is entered, such as the finds under Inclement's rocks: its flag is one of the 32 the game forgets
  const drops = spots.filter((s) => s.flag !== null && s.flag < 0x20 && s.own === s.flag).map((s) => ({ word: word(s.item), place: place(s) }))
  // Platinum: Iron Island's four hidden Star Pieces and the Honey in Floaroma Meadow come back by themselves (FieldSystem_ClearDailyHiddenItemFlags in pret/pokeplatinum)
  if (g.maps === 'pl') for (const s of spots) if (BACK.has(s.flag)) { drops.push({ word: word(s.item), place: place(s) }); fresh.add(s.flag) }
  if (!g.ds) for (const s of spots) if (fresh.has(s.flag)) drops.push({ word: word(s.item), place: place(s) })
  const all = spots.filter((s) => s.flag >= 0x20 && !daily(s.flag) && !fresh.has(s.flag) && (s.flag < 0x1900 || (g.ds && s.flag < 0x4000)) && (s.flag < 0x960 || g.ext || g.ds) && clear(s)).map((s) => ({ ...s, word: word(s.item), place: place(s), map: mapOf(s) }))
  // A flag that stands for many different items is not about taking one
  const per = new Map(); for (const s of all) per.set(s.flag, (per.get(s.flag) ?? new Set()).add(s.word))
  const good = all.filter((s) => per.get(s.flag).size <= 4)
  for (const id of g.games ?? [g.file]) {
    const game = read(`data/games/${id}.json`), order = game.splits.map((s) => s.id), area = Object.fromEntries(game.areas.map((a) => [a.id, norm(a.name)]))
    // One part of a place can be an area of its own in one game's list and not in another's
    const areas = new Set([...game.areas.map((a) => norm(a.name)), ...game.items.map((i) => area[i.area] ?? norm(i.area))])
    const at = (s, where) => { const own = g.ds && PARTS.filter(([r]) => r.test(s.map)).flatMap((p) => p.slice(1)).concat(norm(s.map.match(/HEADER_(\w+?)_(?:CITY|TOWN)_GYM/)?.[1]) + 'gym').find((a) => areas.has(a)); return own ? own === where : s.place === where }
    const list = game.items.filter((i) => !isBought(i)), pools = new Map(), items = {}, missing = [], loose = []
    for (const i of list) {
      const hidden = /hidden/i.test(i.how), f = floor(i.how), w = wordOf(i)
      const here = good.filter((s) => same(s.word, w) && at(s, area[i.area] ?? norm(i.area)))
      let c = here.filter((s) => (s.how === 'hidden') === hidden)
      if (!c.length && (g.ds || /on the ground/i.test(i.how))) c = here
      if (!here.length && drops.some((s) => same(s.word, w) && s.place === (area[i.area] ?? norm(i.area)))) { loose.push(itemKey(i)); continue }
      const exact = f ? c.filter((s) => floor(s.map) === f) : []
      if (exact.length) c = exact
      const flags = [...new Set(c.map((s) => s.flag))].sort((a, b) => a - b)
      if (!flags.length) { missing.push(i); continue }
      const k = flags.join()
      if (!pools.has(k)) pools.set(k, [])
      pools.get(k).push(i)
    }
    // Lists do not always name the same part of a place: what is left over on both sides and is in the same town or route belongs together
    if (g.ds) {
      const taken = new Set([...pools.keys()].flatMap((k) => k.split(',').map(Number)))
      for (const i of missing.splice(0)) {
        const w = wordOf(i), names = [area[i.area] ?? norm(i.area)]
        const k = [...new Set(good.filter((s) => !taken.has(s.flag) && same(s.word, w) && (names.includes(s.place) || (g.ds === 'gen5' && NEAR[s.place]?.some((p) => names.includes(p))))).map((s) => s.flag))].sort((a, b) => a - b).join()
        if (!k) { missing.push(i); continue }
        if (!pools.has(k)) pools.set(k, [])
        pools.get(k).push(i)
      }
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
    fs.writeFileSync(`data/item-flags/${id}.json`, JSON.stringify({ at: g.at, ...(g.ds ? {} : { badges: g.badges }), ...(g.ext ? { ext: g.ext } : {}), items, ...(loose.length ? { loose } : {}) }))
    console.log(id, `${Object.keys(items).length} of ${list.length - loose.length} items, ${shared} of them share flags, ${loose.length} come back`)
    if (explain === id) for (const i of missing) console.log('  no flag:', i.item, '|', i.area, '|', i.how, '|', i.from)
  }
}
