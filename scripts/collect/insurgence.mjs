// Pokemon Insurgence 1.2.7 / 2.0.1 (2.0.x changed the program, not the content). Three files: Easy, Normal and Hard differ in the big fights.
// Species, moves and learnsets: insurgence/dex.mjs. Encounters, items and teams: the game's own wiki, read by insurgence/wiki.py into wiki.json.
// The splits below follow the walkthroughs on the wiki's pages: SPLIT = where an area opens, GATE = what a spot in it still needs.
import fs from 'node:fs'
import { write, kebab, norm, problems, Dex, it as slug } from './lib.mjs'
const it = (n) => slug(n).replace(/[()]/g, '')
import * as I from './insurgence/dex.mjs'
for (const id of ['genedyr', 'thanarus', 'ascenadan', 'fendraugr']) delete I.species[id] // names left in the files, never in the game
const W = JSON.parse(fs.readFileSync(process.env.WIKI ?? '/tmp/wiki.json', 'utf8'))
const ids = ['orion', 'xavier', 'east', 'harmony', 'anastasia', 'diana', 'calreath', 'adam', 'reukra', 'postgame'], ix = (s) => ids.indexOf(s), late = (...a) => ids[Math.max(...a.map(ix))]
const PG = 'postgame'
const DURING = { orion: ['old-rod'], xavier: ['good-rod'], east: ['seed-flare', 'super-rod'], harmony: ['poke-flute'], anastasia: ['scuba-gear'], calreath: ['tesseract', 'emolga-taxi'], adam: ['heart-swap'], reukra: ['hyperspace-hole'], postgame: ['waterfall', 'rock-climb', 'relic-song'] }
const CLEAR = { orion: ['surf'] } // Nora hands over the Instant Lapras right after Orion
const FLAG = {}; ids.forEach((s, i) => { for (const f of DURING[s] ?? []) FLAG[f] = s; for (const f of [...(CLEAR[s] ?? []), ...(i < 8 ? ['badge-' + (i + 1)] : [])]) FLAG[f] = ids[i + 1] })
const NEED = { surf: 'surf', 'seed flare': 'seed-flare', dive: 'scuba-gear', tesseract: 'tesseract', 'heart swap': 'heart-swap', 'hyperspace hole': 'hyperspace-hole', waterfall: 'waterfall', 'rock climb': 'rock-climb', 'relic song': 'relic-song', strength: 'badge-1' }
const needs = (t) => { const o = new Set(); for (const m of String(t).matchAll(/requires?s?\b([^).]*)/gi)) for (const [k, f] of Object.entries(NEED)) if (new RegExp(`\\b${k}\\b`, 'i').test(m[1])) o.add(f); return [...o] }

// ---- where each area opens, in the order the story visits them
const ORDER = {
  orion: 'Telnor Town;Cult of Darkrai (Location);Shade Forest;Telnor Cave;Route 1;Dark Cave;Midna Garden;Midna Town;Midna Mine;Route 2;Ancient Ruins;Cyan Cavern;Suntouched City;Broadcast Tower;Suntouched Gym',
  xavier: 'Suntouched Exitway;Route 3;Metchi Town;Secret Base;Friend Safari;Route 4;Vipik City;Vipik Gym',
  east: 'Vipik Dump;Crossroads;Misty Way;Mist Island;Route 5;Samsara Cave;Koril Town;Scientists Club;Koril Cave;Rezzai Desert;Rezzai Cavern;Roggan Town;Torren Game Corner;Route 6;Route 7;Helios City;Helios Department Store;Helios Sewers;Black Market;Perfection Base;Jade Tower',
  harmony: 'Cave of Steam;Utira Town;Utira Library;Route 8;Miara Town;Miara Archaeological Site;Trade Outpost;Stormy Seas;Whirl Islands;Route 9;Sonata City;Sonata Tracks;Sonata Gym',
  anastasia: 'Sonata Hills;Route 10;Maelstrom 9;Kepler City;Lush Island;Abyssal Base;Kepler Gym',
  diana: 'Route 11;Nasca Town;Safari Zone;Power Farm;Nasca Cave;Murk Forest;Hekate Town;Fiery Caverns;Route 12;Selene City;Mysterious Hideaway;Selene Gym',
  calreath: 'Route 13;Dragon Ruins;Ancient Tower;Route 14;Oranos Town;Route 15;Satellite Corps;Amphitrite City;Crystal Caves;Soaring;Slither Forest;Mysterious Spire;Amphitrite Gym',
  adam: 'Mt. Rose Base;Mount Rose;Deyraan Town;Rose Crater;Infernal Base;Deyraan Cave;Route 16;Narra Town;Narra Border;Prion Site;Prion Town;Cortisol Road;Cerebrum Town;REM Ocean;Erebus City;Erebus Gym',
  reukra: 'Void Gauntlet;Throne of the Hegemon;Nexa Border;Nexa Town;Victory Road;Pokémon League',
  postgame: "Home of the Timeless;Settlement Foxtrot;Holon Grasslands;Settlement Oscar;Holon Marsh;Holon Desert;Holon Pyramid;Settlement Alfa;Holon Lake;Holon Jungle;Holon Mountain;Settlement Juliet;Holon Volcano;Gaea Core;Route 17;Gaea Town;No Man's Land;Alpha Temple;Nightmare Badlands;Rem Village;Perfection Laboratory;Upper Mantle;Deep Cavern;Dev Island;Battle Frontier;Coatlicue Gardens;Thanatos Cliffs;Cloud Bottle (Location);Lost Pond;Mimry Gardens;Oort Cloud Object;NO DATA",
}
const SPLIT = {}, SEQ = []; for (const [s, l] of Object.entries(ORDER)) for (const a of l.split(';')) { SPLIT[a] = s; SEQ.push(a) }
const SKIP = new Set(['Hidden Grotto', 'Dive Locations', 'HM Replacements', 'Heart Swap Locations', 'Item Locations', 'Mega Evolution'])
const area = (t) => t.replace(' (Location)', ''), aid = (t) => kebab(area(t).replace('é', 'e'))
for (const t of Object.keys(W)) if (!SPLIT[t] && !SKIP.has(t) && (W[t].enc.length || W[t].items.length)) problems.push('no split for area ' + t)

// ---- encounters
// numbers on the wiki -> ids
const FORM = { '068_1': 'machamp', '150_4': 'mewtwo-shadow', '282_2': 'gardevoir', '448_2': 'lucario', '487_2': 'giratina', '493_19': 'arceus', '585_1': 'deerling', '586_1': 'sawsbuck', '550B': 'basculin-blue-striped', '412S': 'burmy', '479_1': 'rotom-heat', '479_2': 'rotom-wash', '479_3': 'rotom-frost', '492_1': 'shaymin-sky', '386_1': 'deoxys-attack', '386_2': 'deoxys-defense', '646_1': 'kyurem-white', '646_2': 'kyurem-black', '718_1': 'zygarde-10', '248_2': 'tyranitar-armor', '382_1': 'kyogre-primal', '383_1': 'groudon-primal', '542_1': 'leavanny-armor', '644_1': 'zekrom-armor', '914_1': 'delta-volcarona-armor' }
const spec = (n, name) => { const m = n.match(/^(\d+)[a-z]*(_\d+)?$/), k = FORM[n] ?? (m && FORM[m[1] + (m[2] ?? '')]); if (k) return k; if (!m || m[2]) problems.push(`form? ${n} ${name}`)
  const id = I.idOf[+(m?.[1] ?? 0)]; if (!id) { problems.push(`species? ${n} ${name}`); return kebab(name) }
  if (!norm(name).includes(norm(I.label[+m[1]] ?? id).replace(/[mf]$/, '').slice(0, 9)) && norm(I.label[+m[1]]) !== norm(name)) problems.push(`name? ${n} ${name} ${id}`)
  return id }
const METHOD = { Grass: 'walk', Cave: 'walk', Sand: 'walk', Surf: 'surf', 'Fish Old': 'old-rod', 'Fish Good': 'good-rod', 'Fish Super': 'super-rod', 'Rock Smash': 'rock-smash', Special: 'static', Interact: 'static', Gift: 'gift', Egg: 'egg', Trade: 'trade', Grotto: 'other', Seaweed: 'other', Starter: 'starter' }
const ROD = { 'old-rod': 'old-rod', 'good-rod': 'good-rod', 'super-rod': 'super-rod', surf: 'surf' }
const NOTE = { Grotto: 'Hidden Grotto', Seaweed: 'In the seaweed under water' }
/** what one Pokemon of an area still needs: [split or flags, how it is met] */
const G = {
  'Ancient Ruins|Delta Geodude': ['tesseract'], 'Ancient Tower|Ho-Oh': [PG, 'On the roof in the past, with the three legendary beasts in the party'], 'Ancient Tower|Delta Noibat': ['calreath', 'Egg on the top floor; the way up needs the Bicycle and Tesseract'],
  'Broadcast Tower|Axew': ['orion', 'First mission'], 'Broadcast Tower|Delta Grimer': ['xavier', 'Second mission. The call comes a long walk after the first'], 'Broadcast Tower|Delta Solosis': ['badge-6', 'Fourth mission, a walk after Diana'],
  'Broadcast Tower|Deino': ['adam', 'Fifth mission. The call comes a walk after Taen at the Dragon Ruins, so it is listed one split later'], 'Broadcast Tower|Latios': [PG, 'Seventh mission'],
  'Cave of Steam|Volcanion': [PG, 'Only if it was knocked out in the Infernal Base'], 'Crystal Caves|Mew': ['hyperspace-hole', 'After Adam'], 'Crystal Caves|Victini': [PG, 'After the Elite Four rematches'], 'Crystal Caves|Diancie': [PG],
  'Dragon Ruins|Reshiram': [PG, "After Taen's last battle"], 'Dragon Ruins|Zekrom': [PG, "After Taen's last battle"], 'Dragon Ruins|Zygarde': [PG, "After Taen's last battle"], 'Dragon Ruins|Delta Bergmite': ['tesseract'],
  'Erebus City|Shaymin': [PG, "From Damian after the Elite Four rematches"], 'Erebus City|Delta Bulbasaur': [PG, "Egg of Damian's starter"], 'Erebus City|Delta Charmander': [PG, "Egg of Damian's starter"], 'Erebus City|Delta Squirtle': [PG, "Egg of Damian's starter"],
  'Fiery Caverns|Delta Snorunt': ['tesseract'], 'Fiery Caverns|Heatran': [PG, 'Only if it was knocked out in the Infernal Base'], 'Helios Sewers|Delta Heatmor': ['heart-swap'], 'Jade Tower|Rayquaza': [PG, 'With Kyogre and Groudon in the party'], 'Koril Cave|Terrakion': [PG, 'Up a ladder that needs Rock Climb'],
  'Lush Island|Delta Dunsparce': ['scuba-gear', 'In the tree at the top'], 'Metchi Town|Delta Ditto': [PG, 'End of the Delta Ditto quest'], 'Midna Garden|Cobalion': [PG, 'Needs Heart Swap and Waterfall'], 'Mist Island|Latias': [PG, 'After the last Broadcast Tower mission'],
  'Mount Rose|Registeel': ['relic-song'], 'Mount Rose|Jirachi': ['relic-song'], 'Murk Forest|Ariados': ['diana', "Six of them, for the Hiker in Hekate Town"], 'Murk Forest|Delta Metang (Spider)': ['heart-swap', 'After all six Ariados; the last one needs Heart Swap'], 'Murk Forest|Keldeo': [PG, 'With Cobalion, Terrakion and Virizion in the party'], 'Murk Forest|Delta Shinx': ['badge-1', 'Behind the shop in the inner area'],
  'Nasca Town|Bulbasaur': ['badge-1', 'One of three, for the Old Photo from the Safari Zone'], 'Nasca Town|Charmander': ['badge-1', 'One of three, for the Old Photo from the Safari Zone'], 'Nasca Town|Squirtle': ['badge-1', 'One of three, for the Old Photo from the Safari Zone'],
  'Power Farm|Delta Pawniard': ['scuba-gear'], 'Rezzai Cavern|Regirock': ['relic-song'], 'Rezzai Desert|Landorus': [PG, 'With Thundurus and Tornadus in the party'], 'Roggan Town|Delta Emolga': ['badge-7', 'After the seventh badge'],
  'Route 4|Delta Ralts': ['surf', 'In the house by the river'], 'Route 4|Fearow': ['surf'], 'Route 8|Snorlax': ['poke-flute'], 'Route 14|Hypno': ['calreath', 'After talking to the woman in Amphitrite City'], 'Safari Zone|Thundurus': [['tesseract', 'surf', 'scuba-gear'], 'In the hidden area'],
  'Samsara Cave|Delta Pidgey': ['east', 'Behind the button on a Delta Pidgeot statue'], 'Samsara Cave|Meloetta': [PG, 'With all eight Mysterious Scrolls'], 'Satellite Corps|Genesect': [PG, 'End of the item trade quest'], 'Satellite Corps|Delta Cyndaquil': ['calreath', 'On the fourth floor'],
  'Selene City|Manaphy': [PG, "From Diana, for bringing her Parcel to Persephone"], 'Selene City|Delta Liepard': ['diana', 'At night, after talking to the people it haunts'], 'Slither Forest|Delta Deino': ['heart-swap'], 'Sonata Hills|Delta Litwick': ['anastasia', 'In the hidden room of the hospital'], 'Sonata Tracks|Zebstrika': ['harmony', 'After ten races with a sponsorship value of 80'],
  'Suntouched City|Zapdos': ['relic-song', 'Needs Tesseract and Relic Song'], 'Suntouched City|Delta Aipom': ['surf', 'For the Honey on Route 3'], 'Suntouched City|Machop': ['orion', 'In the house next to the Suntouched Exitway'], 'Telnor Cave|Delta Diglett': ['relic-song'], 'Throne of the Hegemon|Giratina': ['hyperspace-hole', 'After Nyx'], 'Throne of the Hegemon|Arceus': [PG, 'After Reukra'],
  'Trade Outpost|Delta Axew': ['harmony', 'After Bossman Derrick'], 'Utira Library|Delta Budew': ['harmony', 'In the secret room of the Far West Wing'], 'Victory Road|Delta Petilil (Water)': ['reukra'], 'Victory Road|Regice': ['relic-song'], 'Victory Road|Kyurem': [PG, "After Taen's last battle"], 'Victory Road|Virizion': ['rock-climb'], 'Victory Road|Tornadus': [PG, 'End of the chase that starts in the Safari Zone'],
  'Vipik City|Delta Wooper': ['xavier', 'Between midnight and 6 AM, for a treat such as a Lava Cookie'], 'Void Gauntlet|Moltres': ['relic-song'], 'Void Gauntlet|Dialga': [PG, 'After the Elite Four rematches'], 'Void Gauntlet|Palkia': [PG, 'After the Elite Four rematches'], 'Void Gauntlet|Zygarde': [PG, 'After the one at the Dragon Ruins'],
  'Whirl Islands|Delta Clamperl': ['scuba-gear'], 'Whirl Islands|Lugia': [PG, 'After the Deep Cavern'], 'Perfection Base|Mewtwo': [PG], 'Infernal Base|*': [PG, 'During the Magma Stone quest'], 'Scientists Club|*': ['east', 'First mission'], 'Soaring|Xerneas': [PG], 'Soaring|Yveltal': [PG], 'Miara Town|Sunkern': ['harmony', 'In the flowerbeds on the garden island'],
  'Helios City|Bonsly': ['east', 'From a boy in a house'], 'Stormy Seas|*': ['harmony'], 'Deyraan Town|Delta Misdreavus': ['adam', 'Among the snowmen'], 'Pokémon League|*': [PG, 'For winning the League without a single Pokémon fainting'], 'Settlement Foxtrot|Delta Meloetta': ['relic-song'], 'Suntouched City|Natu': ['orion'],
}
const lev = (s) => { const m = String(s ?? '').match(/^(\d+)(?:\s*[-–]\s*(\d+))?/); return m ? { min: +m[1], max: +(m[2] ?? m[1]) } : { min: null, max: null } }
const gate = (g) => Array.isArray(g) ? g : ids.includes(g) ? { split: g } : [g]
const areas = {}
const put = (a, p) => { (areas[a] ??= []).push(p) }
const seenPool = new Map()
for (const t of SEQ) {
  if (t === 'Friend Safari') continue
  for (const e of W[t]?.enc ?? []) {
    let m = e.method; if (/^(?:Surfing)$/.test(e.div) && m === 'Cave') m = 'Surf'
    const kind = METHOD[m] ?? (/Mission/.test(m) ? 'other' : null); if (!kind) { problems.push(`method? ${t} ${e.name} ${m}`); continue }
    const name = t === 'Soaring' && e.head.some((h) => /Holon/.test(h)) ? 'Soaring (Holon)' : t === 'Soaring' ? 'Soaring (Torren)' : t
    const g = ['static', 'gift', 'egg', 'trade', 'starter'].includes(kind) || /Mission/.test(m) || G[`${t}|*`] ? G[`${t}|${e.name}`] ?? G[`${t}|*`] : null
    let from = name === 'Soaring (Holon)' ? PG : SPLIT[t], requires = [], note = g?.[1] ?? NOTE[m] ?? ''
    const add = (f) => { requires.push(f); from = late(from, FLAG[f]) }
    if (g) { const x = gate(g[0]); if (x.split) from = x.split === 'orion' ? 'orion' : late(from, x.split); else x.forEach(add) }
    if (ROD[kind]) add(ROD[kind])
    if (m === 'Seaweed') add('scuba-gear')
    if (t === 'Dark Cave' && e.head.at(-1) === '2F') add('scuba-gear')
    if (t === 'Samsara Cave' && /^[23]F$/.test(e.head.at(-1)) && !g) { from = PG; note = 'Upper floors' }
    if (t === 'Soaring') note = 'In the sky'
    if (t === 'Maelstrom 9' && m === 'Interact') { add('scuba-gear'); note = 'Under water' }
    if (kind === 'rock-smash') note = 'Any Pokémon with a Fighting move that does damage can break the rocks'
    const rotom = e.name === 'Rotom'; if (rotom) note = 'By chance, from a TV'
    if (kind === 'trade') { const w = e.n.tradename; note = `For ${/^Any/.test(w) ? w.replace(/^Any/, 'any').replace(/^any Pokémon$/, 'any Pokémon') : 'a ' + w}` }
    const fl = e.head.length > 1 && !/^(?:Pok[eé]mon|Torren|Holon)$/.test(e.head.at(-1)) && kind !== 'static' ? e.head.at(-1) : ''
    const fl2 = ['Holon Desert', 'Upper Mantle'].includes(t) && kind === 'walk' ? [t === 'Upper Mantle' && e.head.at(-1) === 'Deep Mantle' ? 'Deep Mantle' : '', e.div].filter(Boolean).join(', ') : fl
    const mon = { species: spec(e.a[0], e.name), rate: /^[\d.]+%$/.test(e.n.all) && !['static', 'gift', 'egg', 'trade'].includes(kind) ? +e.n.all.slice(0, -1) : null, ...lev([...e.a].slice(4).find((v) => /^\d/.test(v))) }
    if (rotom && !mon.min) mon.min = null
    const n = [fl2, note].filter(Boolean).join('. '), single = ['static', 'gift', 'egg', 'trade'].includes(kind) || /Mission/.test(m), key = [name, kind, from, requires, n, single && !['Nasca Town', 'Scientists Club'].includes(t) ? e.name : ''].join('|')
    if (!seenPool.has(key)) { const p = { method: kind, from, requires, mons: [], confidence: 'verified', ...(n ? { note: n } : {}) }; seenPool.set(key, p); put(name, p) }
    const p = seenPool.get(key), old = p.mons.find((x) => x.species === mon.species); if (!old) p.mons.push(mon); else if (old.rate !== null && mon.rate !== null && m !== 'Grotto') old.rate = Math.round((old.rate + mon.rate) * 10) / 10
  }
}
areas['Telnor Town'] = (areas['Telnor Town'] ?? []).filter((p) => p.method !== 'starter' && !p.mons.some((m) => /^delta-(bulbasaur|charmander|squirtle)$|^eevee$/.test(m.species)))
areas['Telnor Town'].unshift({ method: 'starter', from: 'orion', requires: [], mons: ['delta-bulbasaur', 'delta-charmander', 'delta-squirtle', 'eevee'].map((species) => ({ species, rate: null, min: 5, max: 5 })), confidence: 'verified' })
put('Miara Town', { method: 'fossil', from: 'harmony', requires: [], mons: ['omanyte', 'kabuto', 'aerodactyl', 'lileep', 'anorith', 'cranidos', 'shieldon', 'tirtouga', 'archen', 'tyrunt', 'amaura'].map((species) => ({ species, rate: null, min: null, max: null })), confidence: 'verified', note: 'Fossils are revived in the museum' })
for (const [n, s, req] of [[1, 'xavier', []], [2, 'calreath', ['badge-6']], [3, 'reukra', ['badge-8']]]) {
  const mons = new Map(); for (const e of W['Friend Safari'].enc.filter((e) => e.div === `Slot ${n}`)) mons.set(spec(e.a[0], e.name), { species: spec(e.a[0], e.name), rate: null, ...lev(e.a[5]) })
  put('Friend Safari', { method: 'other', from: s, requires: req, mons: [...mons.values()], confidence: 'verified', note: `Slot ${n}. Your Secret Base gets one type at random, so only some of these can appear` }) }
{ const m = new Map(); for (const p of JSON.parse(fs.readFileSync(process.env.CORNER ?? '/tmp/corner.json', 'utf8'))) m.set(p[1], { species: spec(p[1], p[0]), rate: null, min: +p[2], max: +p[2] })
  put('Torren Game Corner', { method: 'game-corner', from: 'east', requires: [], mons: [...m.values()], confidence: 'verified', note: 'The prizes change with the day of the week' }) }

// ---- items
const TMT = JSON.parse(fs.readFileSync(process.env.TMS ?? '/tmp/tms.json', 'utf8')) // [number, name, place, price, HM?]
const tmMove = Object.fromEntries(TMT.map(([n, m, , , hm]) => [(hm ? 'hm' : 'tm') + n, m]))
const mvId = (n) => { const k = kebab(n); if (I.moves[k]) return k; const m = Dex.moves.get(norm(n)); if (!m.exists) problems.push('move? ' + n); return kebab(m.exists ? m.name : n) }
const tidy = (s) => { const h = /\(\s*'*\(?hidden\)?'*\s*\)|\(hidden\)/i.test(s); let t = clean(s.replace(/\(?\s*'*\s*\(?hidden\)?\s*'*\)?/gi, ' ')).replace(/\s*\((?:requires|accessible|only|appears)[^)]*\)/gi, '').replace(/^\*\s*/, '').replace(/\s+([,.;])/g, '$1').trim(); if (t.length > 150) t = t.slice(0, 147).replace(/[\s,;]+\S*$/, '') + '...'; t = t[0]?.toUpperCase() + t.slice(1); return h ? 'Hidden: ' + (t[0]?.toLowerCase() ?? '') + t.slice(1) : t }
const clean = (s) => s.replace(/<ref.*?<\/ref>|<!--.*?-->/gs, '').replace(/<br\s*\/?>/g, ' ').replace(/\{\{(?:p|m|a|i|dl|t|tt|bl(?:ink)?|bm|ba|bag|item|badge)\|(?:[^{}|]*\|)*([^{}|]*)\}\}/gi, '$1').replace(/\{\{pdollar\}\}|\{\{pokedollar\}\}/gi, '$').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/'{2,}|<[^>]+>|\{\{[^{}]*\}\}/g, '').replace(/\s+/g, ' ').trim()
/** spots whose text does not name their gate: [area, item or text, split, words to add] */
const FIX = [
  [/^Ancient Tower/, /In the past/, PG, 'With the three legendary beasts in the party'], [/^Amphitrite City/, /^(Prison|Cloud) Bottle/, PG], [/./, /^(Sinnoh Visa|Alders Autograph|Witchs Moss|Earth Badge|Basement Key|Broken Master Ball|Red Paperclip|Parcel|Shiny Charm)/, PG], [/^Telnor Town/, /Professor Sylvan/, PG],
  [/^Cult of Darkrai/, /locked cell|2F/, 'adam', 'On the second visit'], [/^Deyraan Town/, /Magma Stone Quest/, PG], [/^Dragon Ruins/, /^Zygarde Cube/, PG], [/^Infernal Base/, /Magma Stone Quest/, PG], [/^Helios City/, /^Pidgeotite/, 'harmony'], [/^Helios City/, /Surfing east from the beach below Route 17/, PG],
  [/^Koril Town/, /^Altarianite/, 'harmony'], [/^Metchi Town/, /Delta Ditto/, PG], [/^Metchi Town/, /Perfection Laboratory/, 'xavier'], [/^Narra Town/, /Hiking Boots/, PG], [/^Nexa Town/, /^Reuniclite/, PG], [/^Perfection Base/, /^(Hiking Boots|Laboratory Key|D\. Volcarona Armor|Crystal Fragment)/, PG], [/^Roggan Town/, /^Diancite/, 'calreath'],
  [/^Route 6/, /^Delta Scizorite/, 'adam'], [/^Suntouched City/, /Togepi/, 'xavier'], [/^Suntouched City/, /Jigglypuff/, 'harmony'], [/^Suntouched Gym/, /^Instant Lapras/, 'xavier'], [/^Samsara Cave/, /^[^|]*\|\s*\*?\s*[23]F/, PG], [/^Gaea Core/, /./, PG],
  [/^Route 14/, /Hidden Grotto/, 'calreath'], [/^Jade Tower/, /Reward for defeating/, 'harmony'], [/Gym$/, /Reward for defeating/, 'next'], [/^Cortisol Road/, /./, 'adam'],
]
const HOWGYM = { 'Suntouched Gym': 'Orion', 'Vipik Gym': 'Xavier', 'Jade Tower': 'East', 'Sonata Gym': 'Harmony', 'Kepler Gym': 'Anastasia', 'Selene Gym': 'Diana', 'Amphitrite Gym': 'Calreath', 'Erebus Gym': 'Adam' }
const KEY = /^(Quartz Flute|Pokédex|DexNav|Old Rod|Good Rod|Super Rod|Instant Lapras|Witchs Moss|Alders Autograph|Broken Master Ball|Red Paperclip|Sinnoh Visa|Earth Badge|Basement Key|Bicycle|Coin Case|Flashlight|Poké Flute|Scuba Gear|Hiking Boots|Magic Carpet|Laboratory Key|Mega Ring|Mysterious Scroll|Tablet|Family Heirloom|Parcel|Old Photo|Old Parchment|Taxi Machine Piece|Embarrassing Stuff|Zygarde Cube|Crystal Piece|Reveal Glass|Gracidea|DNA Splicers|Prison Bottle|Cloud Bottle|Tube Pass|Shiny Charm|Oval Charm|East's Will|Book of Leaves|(?:Autumn|Winter|Sakura) Leaf)$/
const items = [], smash = new Set()
const item = (o) => { const { requires, from, ...r } = o; items.push({ ...r, from, requires, confidence: o.confidence ?? 'verified' }) }
for (const t of SEQ) for (const x of W[t]?.items ?? []) {
  if (/Randomly found by smashing/.test(x.where)) { if (!smash.has(x.name)) { smash.add(x.name); item({ item: it(x.name), kind: 'item', area: aid(t), from: SPLIT[t], requires: [], how: 'By chance from any breakable rock' }) } continue }
  const disp = clean(x.display), tm = /tm$/i.test(x.name) && !/item/i.test(x.name), no = disp.match(/(TM|HM)\s*(\d+)/)
  if (tm && !no) { problems.push(`tm? ${t} ${x.name} ${x.display}`); continue }
  const name = tm ? (no[1] + no[2].padStart(2, '0')).toLowerCase() : x.name.replace(/\}\}$/, '').trim(), key = tm ? '' : name
  const parts = x.where.trim().startsWith('*') ? x.where.split(/\n?\s*\*\s*/).filter((s) => s.trim()) : [x.where]
  const q = +(disp.match(/[×x]\s?(\d+)$/)?.[1] ?? 1)
  const spots = parts.map((w) => {
    let req = needs(w), from = late(SPLIT[t], ...req.map((f) => FLAG[f])), how = tidy(w), conf = 'verified'
    if (/subjugation of Arceus/.test(w)) from = PG
    for (const [a, r, s, words] of FIX) if (a.test(t) && r.test(`${key}|${w}`)) { from = late(from, s === 'next' ? ids[ix(SPLIT[t]) + 1] : s); if (words) how += '. ' + words }
    if (HOWGYM[t] && /Reward for defeating/.test(w)) how = `Gym leader ${HOWGYM[t]}`
    if (t === 'Secret Base') { how = `Flag Guy, for ${w.toLowerCase()} from other players' Secret Bases`; conf = 'unverified' }
    return { req, from, how, conf } })
  // spots that open together are one line
  const by = new Map(); for (const s of spots) { const k = s.from + s.req; by.has(k) ? by.get(k).push(s) : by.set(k, [s]) }
  for (const g of by.values()) {
    const s = g[0], n = by.size === 1 ? Math.max(q, g.length) : g.length
    item({ item: tm ? name : it(x.name), kind: tm ? name.slice(0, 2) : /Berry$/.test(name) ? 'berry' : KEY.test(name) ? 'key' : 'item', ...(tm ? { move: mvId(tmMove[name.replace(/m0(\d\d)$/, 'm$1')] ?? tmMove[name] ?? disp.replace(/.*?\d+\s*/, '')) } : {}), area: aid(t), from: s.from, requires: s.req, ...(n > 1 ? { qty: n } : {}), how: g.length > 1 ? `${g.length} spots. ${s.how}` : s.how, confidence: s.conf })
  }
}
// shops worth a line: [area, split, what, words]
const SHOP = JSON.parse(fs.readFileSync(process.env.SHOPS ?? '/tmp/shops.json', 'utf8'))
for (const [t, list] of Object.entries(SHOP)) for (const [name, price] of list) {
  if (!SPLIT[t]) { problems.push('shop area ' + t); continue }
  const n = name.match(/^([TH]M)(\d+)$/), from = t === 'Kepler City' ? 'diana' : t === 'Battle Frontier' ? PG : SPLIT[t]
  if (!items.some((i) => i.area === aid(t) && i.item === (n ? name.toLowerCase() : it(name)) && i.kind === 'mart')) item({ item: n ? name.toLowerCase() : it(name), kind: n ? n[1].toLowerCase() : 'mart', ...(n ? { move: mvId(tmMove[name.toLowerCase()]) } : {}), area: aid(t), from, requires: [], how: t === 'Torren Game Corner' ? `Prize, ${Number(price).toLocaleString('en')} coins` : t === 'Kepler City' ? `Sold by Anastasia, $${price}` : `Shop, $${price}` })
}
item({ item: 'taxi-machine-piece', kind: 'key', area: 'black-market', from: 'calreath', requires: ['badge-6'], how: 'Shop, $5000, after the sixth badge' })
item({ item: 'zebstrikite', kind: 'item', area: 'sonata-hills', from: 'adam', requires: ['heart-swap'], how: 'At the right of the map, with Heart Swap' })
for (const [n, m, place, price, hm] of TMT) { const k = (hm ? 'hm' : 'tm') + n; if (!items.some((i) => i.item === k)) { const t = place.split(',')[0].trim().replace('Mount Rose Base', 'Mt. Rose Base'), from = SPLIT[t]; if (!from) { problems.push(`tm place? ${k} ${place}`); continue }
  item({ item: k, kind: k.slice(0, 2), move: mvId(m), area: aid(t), from, requires: [], how: price ? `Shop, ${price}` : 'Listed there by the wiki, exact spot not given', confidence: price ? 'verified' : 'unverified' }) } }
// move tutors: [area, split, words]
const TUTOR = { 'Suntouched City': ['orion'], 'Rezzai Cavern': ['harmony', 'After the first battle with Jaern'], 'Helios City': ['east', 'Only for Eevee'], 'Helios Sewers': ['east'], 'Black Market': ['east'], 'Jade Tower': ['diana', 'After the fifth badge'], 'Utira Library': ['harmony'], 'Sonata City': ['harmony'], 'Maelstrom 9': ['anastasia'], 'Kepler City': ['diana', 'In the workshop'], 'Nasca Town': ['diana', 'Only for official starters'], 'Murk Forest': ['adam', 'After clearing out the spiders'], 'Hekate Town': ['diana'], 'Selene City': ['diana'], 'Mysterious Hideaway': ['diana'], 'Dragon Ruins': ['adam', "After Taen's fourth battle"], 'Erebus City': ['reukra', 'After Adam'], 'Nexa Town': ['reukra'], 'Gaea Town': [PG], 'Alpha Temple': [PG] }
for (const [t, moves] of Object.entries(JSON.parse(fs.readFileSync(process.env.TUTORS ?? '/tmp/tutors.json', 'utf8')))) { const g = TUTOR[t]; if (!g) { problems.push('tutor? ' + t); continue }
  for (const m of new Set(moves)) if (m !== 'Custom Move') item({ item: kebab(m), kind: 'tutor', move: mvId(m), area: aid(t), from: m === 'Defog' ? 'anastasia' : g[0], requires: [], how: ['Move tutor', m === 'Defog' ? '' : g[1]].filter(Boolean).join('. ') }) }

// ---- fights: [id, wiki page, heading, area, split, title, group, more]
const FIGHT = [
  ['damian-1', 'Damian/Pokémon', /^First battle/, 'Telnor Town', 'orion', 'Rival', 'rival'], ['damian-2', 'Damian/Pokémon', /^Second battle/, 'Midna Town', 'orion', 'Rival', 'rival'], ['nora-1', 'Nora', /^First battle/, 'Midna Town', 'orion', 'Rival', 'rival'], ['abyssal-cultist', 'Ancient Ruins', /./, 'Ancient Ruins', 'orion', 'Abyssal Cultist', 'evil-team'], ['orion', 'Orion', /./, 'Suntouched City', 'orion', 'Gym Leader', 'gym-leader'],
  ['nora-2', 'Nora', /^Second battle/, 'Metchi Town', 'xavier', 'Rival', 'rival'], ['xavier', 'Xavier', /./, 'Vipik City', 'xavier', 'Gym Leader', 'gym-leader'],
  ['damian-3', 'Damian/Pokémon', /^Third battle/, 'Rezzai Cavern', 'east', 'Rival', 'rival'], ['taen-1', 'Taen', /^First battle/, 'Perfection Base', 'east', 'Perfection', 'evil-team'], ['east', 'East', /./, 'Jade Tower', 'east', 'Gym Leader', 'gym-leader'],
  ['jaern-1', 'Jaern', /^First battle/, 'Jade Tower', 'harmony', 'Augur, right after East', 'mini-boss'], ['damian-4', 'Damian/Pokémon', /^Fourth battle/, 'Utira Town', 'harmony', 'Rival, if you side against him', 'rival', { optional: true }], ['nora-3', 'Nora', /^Third Battle/, 'Utira Town', 'harmony', 'Rival, if you side against her', 'rival', { optional: true }], ['ancient-oracle', 'Utira Library', /./, 'Utira Library', 'harmony', 'Ancient Oracle', 'mini-boss'], ['audrey-1', 'Audrey', /^First battle/, 'Whirl Islands', 'harmony', 'Abyssal Cult leader', 'evil-team'], ['harmony', 'Harmony', /./, 'Sonata City', 'harmony', 'Gym Leader', 'gym-leader'],
  ['audrey-2', 'Audrey', /^Second battle/, 'Abyssal Base', 'anastasia', 'Abyssal Cult leader', 'evil-team'], ['anastasia', 'Anastasia', /./, 'Kepler City', 'anastasia', 'Gym Leader', 'gym-leader'],
  ['taen-2', 'Taen', /^Second battle/, 'Kepler City', 'diana', 'Perfection', 'evil-team'], ['zenith-1', 'Zenith', /^First battle/, 'Fiery Caverns', 'diana', 'Infernal Cult leader', 'evil-team'], ['persephone-1', 'Persephone', /^First battle/, 'Selene City', 'diana', 'Cult of Darkrai leader', 'evil-team'], ['diana', 'Diana', /./, 'Selene City', 'diana', 'Gym Leader', 'gym-leader'],
  ['taen-3', 'Taen', /^Third battle/, 'Dragon Ruins', 'calreath', 'Perfection', 'evil-team'], ['williams', 'Oranos Town', /./, 'Oranos Town', 'calreath', 'Medium', 'mini-boss'], ['calreath', 'Calreath', /./, 'Amphitrite City', 'calreath', 'Gym Leader', 'gym-leader'],
  ['taen-4', 'Taen', /^Fourth battle/, 'Perfection Base', 'adam', 'Perfection', 'evil-team'], ['zenith-2', 'Zenith', /^Second battle/, 'Infernal Base', 'adam', 'Infernal Cult leader', 'evil-team'], ['persephone-2', 'Persephone', /^Second battle/, 'Prion Town', 'adam', 'Cult of Darkrai leader', 'evil-team'], ['damian-5', 'Damian/Pokémon', /^Fifth Battle/, 'Cortisol Road', 'adam', 'Rival', 'rival'], ['adam', 'Adam', /./, 'Erebus City', 'adam', 'Gym Leader', 'gym-leader'],
  ['jaern-2', 'Jaern', /^Second battle/, 'Crystal Caves', 'reukra', 'Augur', 'mini-boss'], ['nyx', 'Nyx', /./, 'Throne of the Hegemon', 'reukra', 'The Forgotten One', 'mini-boss'], ['kayla', 'Kayla', /^First battle/, 'Pokémon League', 'reukra', 'Elite Four', 'elite-four'], ['eduard', 'Eduard', /^First battle/, 'Pokémon League', 'reukra', 'Elite Four', 'elite-four'], ['yuki', 'Yuki', /^First battle/, 'Pokémon League', 'reukra', 'Elite Four', 'elite-four'], ['london', 'London', /^First battle/, 'Pokémon League', 'reukra', 'Elite Four', 'elite-four'], ['reukra', 'Reukra', /^First battle/, 'Pokémon League', 'reukra', 'Champion', 'elite-four'],
  ...['Steven', 'Cynthia', 'Suzerain', 'N', 'Dawn', 'Alain', 'Vesryn', 'Red'].map((n) => ['timeless-' + n.toLowerCase(), 'Home of the Timeless', n, 'Home of the Timeless', PG, n === 'Vesryn' ? 'King of the Timeless' : 'Timeless Trainer', 'mini-boss']),
  ['nora-4', 'Nora', /^Fourth Battle/, 'Holon Pyramid', PG, 'Rival', 'rival'], ['nora-5', 'Nora', /^Fifth Battle/, 'Holon Mountain', PG, 'Rival', 'rival'], ['maple', 'Professor Maple', /./, 'Gaea Core', PG, 'Mad Professor', 'mini-boss'], ['gail', 'Gail', /^First battle/, 'Perfection Base', PG, 'Environmentalist', 'mini-boss'], ['taen-5', 'Taen', /^Fifth Battle/, 'Alpha Temple', PG, 'Perfection', 'evil-team'], ['taen-6', 'Taen', /^Sixth Battle/, 'Dragon Ruins', PG, 'Perfection', 'evil-team'], ['persephone-3', 'Persephone', /^Third battle/, 'Rem Village', PG, 'Cult of Darkrai leader', 'evil-team'], ['sylvan', 'Professor Sylvan', /./, 'Telnor Town', PG, 'Professor', 'mini-boss'], ['reukra-2', 'Reukra', /^Second Battle/, 'Throne of the Hegemon', PG, 'Perfection', 'mini-boss'],
  ...['Kayla', 'Eduard', 'Yuki', 'London'].map((n) => [n.toLowerCase() + '-rematch', n, /^Rematches/, 'Pokémon League', PG, 'Elite Four rematch', 'elite-four']),
  ...['Deukhoofd', 'EchoTheThird', 'DankRabbit', 'LunarDusk', 'Demonknight', 'Sleepymon12', 'Zero_Breaker', '1ofthe4rocketbros', 'MrSinger', 'Suzerain'].map((n) => [`dev-${kebab(n)}`, 'Dev Island', n, 'Dev Island', PG, n === 'Suzerain' ? 'Timeless Trainer, Dev Tower' : 'Developer', 'mini-boss', { optional: true }]),
]
const SLOT = { 'Delta Bulbasaur': 'grass', 'Delta Charmander': 'fire', 'Delta Squirtle': 'water' }
export const sprites = {}
const mon = (m) => { const level = +(m.level.match(/above (\d+)/)?.[1] ?? m.level.match(/\d+/)[0])
  const a = m.ability.replace('Ancient Prescence', 'Ancient Presence'), A = Dex.abilities.get(norm(a)), held = m.held && m.held !== 'None' ? it(m.held.replace('Metagronite', 'Metagrossite')) : null
  if (!A.exists && !I.abilities[kebab(a)]) problems.push('ability? ' + a)
  return { species: spec(m.ndex, m.pokemon), level, abilities: [A.exists && !I.abilities[kebab(a)] ? A.name : a], ...(held ? { item: held } : {}), ...(m.nature ? { nature: m.nature.toLowerCase() } : {}), moves: [1, 2, 3, 4].map((n) => m['move' + n]).filter((x) => x && !/^(None|-+|—)$/.test(x)).map(mvId) } }
const bosses = (d) => FIGHT.map(([id, page, head, place, split, title, group, more]) => {
  const all = W[page].teams.filter((x) => (head instanceof RegExp ? x.head.some((h) => head.test(h)) : x.n.name.replace(/^King /, '') === head) && !/tag battle/i.test(x.head.join())), hasD = all.some((x) => /difficulty/i.test(x.head.at(-1)))
  let list = hasD ? all.filter((x) => new RegExp(`On ${d} difficulty`, 'i').test(x.head.at(-1))) : all
  if (id === 'williams') list = list.filter((x) => /Williams/.test(x.n.name)); if (page === 'Home of the Timeless') list = list.slice(0, 1)
  if (id === 'abyssal-cultist' && d !== 'Hard') return null
  if (!list.length) { problems.push(`no team ${id} ${d}`); return null }
  const name = { williams: 'Medium A. Williams', 'ancient-oracle': 'Ancient Oracle', maple: 'Professor Maple', sylvan: 'Professor Sylvan', 'abyssal-cultist': 'Abyssal Cultist', 'timeless-vesryn': 'King Vesryn' }[id] ?? (list[0].n.name.trim() || head)
  sprites[id] = list[0].n.sprite
  let variants = list.map((x) => ({ ...(x.chose ? { when: `You chose ${x.chose}`, ...(SLOT[x.chose] ? { starter: SLOT[x.chose] } : {}) } : {}), team: x.team.map(mon) }))
  if (id === 'adam') variants = variants.slice(0, 1) // on Hard the two lists hold the same team in another order
  if (variants.length > 1 && variants.some((v) => !v.when)) problems.push(`versions? ${id} ${d} ${variants.length}`)
  return { id, name, title, group, area: aid(place), split, endsSplit: ids.includes(id), ...(more ?? {}), variants, confidence: 'verified' }
}).filter(Boolean)
const TYPEOF = { orion: 'Fire', xavier: 'Poison', east: 'Flying', harmony: 'Fairy', anastasia: null, diana: 'Psychic', calreath: null, adam: 'Dark' }
const HARD = { orion: 25, xavier: 35, east: 49, harmony: 55, anastasia: 60, diana: 68, calreath: 79, adam: 87, reukra: 98 }

const seqName = (t) => t.startsWith('Soaring') ? 'Soaring' : t
const areaList = Object.entries(areas).sort(([a], [b]) => SEQ.indexOf(seqName(a)) - SEQ.indexOf(seqName(b))).map(([t, pools]) => ({ id: aid(t), name: area(t).replace('NO DATA', 'No Data'), pools: pools.sort((a, b) => ix(a.from) - ix(b.from)) }))
for (const [id, d] of [['insurgence-easy', 'Easy'], ['insurgence-normal', 'Normal'], ['insurgence-hard', 'Hard']]) {
  const B = bosses(d); for (const b of B) if (TYPEOF[b.id]) b.specialty = TYPEOF[b.id]
  const top = (s) => Math.max(...B.find((b) => b.id === s).variants.flatMap((v) => v.team.map((m) => m.level)))
  write({ format: 1, id, title: `Insurgence (${d})`, region: 'Torren', platform: 'pc', baseGen: 6, gameVersion: '2.0.1', mechanics: { fairy: true, physicalSpecialSplit: true, activeAbilities: 1, hiddenAbilities: true }, run: 'fixed',
    splits: ids.map((s, i) => ({ id: s, name: s === PG ? 'After the League' : s === 'reukra' ? 'Champion Reukra' : s[0].toUpperCase() + s.slice(1), boss: s === PG ? null : s, levelCap: s === PG ? null : d === 'Hard' ? HARD[s] : top(s), grantsOnClear: [...(i < 8 ? ['badge-' + (i + 1)] : []), ...(CLEAR[s] ?? [])], grantsDuring: DURING[s] ?? [] })),
    areas: structuredClone(areaList), items: structuredClone(items), bosses: B, changes: { species: I.species, moves: I.moves, abilities: I.abilities },
    sources: [{ label: 'Pokémon Insurgence Wiki', url: 'https://wiki.p-insurgence.com/', note: 'Encounters, items, TMs, tutors and trainer teams. The splits follow its walkthroughs' }, { label: 'pok-insurgence-save-editor', url: 'https://github.com/hebopaul/pok-insurgence-save-editor', note: "Stats, types, abilities, moves and learnsets, read out of the game's own files" }, { label: 'PokeDex by infinitel8p', url: 'https://github.com/infinitel8p/PokeDex', note: 'How the Delta Pokémon evolve' }] })
}
fs.writeFileSync('/tmp/ins-sprites.json', JSON.stringify(sprites))
console.log(problems.length); console.log([...new Set(problems)].join('\n'))
