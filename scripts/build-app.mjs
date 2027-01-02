// Writes everything the app fetches (static/api, static/games, static/assets/css, src/lib/data/games.json)
// from data/games (split-aware format) and data/original (the games that came with nuzlocke.app).
import fs from 'node:fs'
import path from 'node:path'
import CleanCSS from 'clean-css'
import { Dex } from '@pkmn/dex'
import { Generations } from '@pkmn/data'
import { validate } from './validate.mjs'
import { norm, resolve } from './build-data.mjs'
import { isBought, itemKey } from '../src/lib/utils/items.js'
import { writeTips } from './tips.mjs'

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const write = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof d === 'string' ? d : JSON.stringify(d)) }
const gens = new Generations(Dex)
const lc = (s) => s.toLowerCase()
const kebab = (s) => s.toLowerCase().replace(/é/g, 'e').replace(/['’.,:]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0)
const STARTERS = ['fire', 'water', 'grass']

for (const d of ['static/api', 'static/games', 'static/assets/css']) fs.rmSync(d, { recursive: true, force: true })

const O = 'data/original'
const originalGames = read(`${O}/games.json`), typing = read(`${O}/typing.json`), patches = read(`${O}/patches.json`), routes = read(`${O}/routes.json`)

// ---------- base Pokemon list
const label = ({ name, alias }) => {
  for (const [s, n] of [['-galar', 'Galarian'], ['-alola', 'Alolan'], ['-hisui', 'Hisuian'], ['-paldea', 'Paldean']]) if (alias.endsWith(s)) return `${n} ${name}`
  return name
}
const base = read(`${O}/pokemon.json`).map((p) => ({
  evos: p.evos.map(lc), evoline: p.evoline, types: p.types.map(lc), name: p.name, sprite: p.sprite, label: label(p), alias: p.alias,
  imgId: p.imgId, baseStats: p.baseStats, total: p.total, num: p.num, canEncounter: p.canEncounter
}))
const deoxys = base.find((p) => p.alias === 'deoxys')
base.push({ ...deoxys, name: 'Deoxys-Defense', label: 'Deoxys-Defense', alias: 'deoxys-defense', sprite: 'deoxys-defense', imgId: 10002, baseStats: { hp: 50, atk: 70, def: 160, spa: 70, spd: 160, spe: 90 } })
const ALIAS = { shaymin: 'shaymin-land', nidoranf: 'nidoran-f', nidoranm: 'nidoran-m' }
const byNorm = new Map(base.map((p) => [norm(p.alias), p]))
const find = (s) => byNorm.get(norm(ALIAS[norm(s)] ?? s))
const dexId = (p) => ({ shayminland: 'shaymin', deoxysnormal: 'deoxys' })[norm(p.alias)] ?? norm(p.alias)
const slotsOf = (s, hidden) => { const a = [s.abilities[0], s.abilities[1], hidden ? s.abilities.H : null].filter((x) => x && x !== 'No Ability'); return a.length ? [a] : [] }

// ---------- Pokemon and forms the original list lacks (base forms such as Thundurus or Lycanroc, gen 9, megas): only where a game uses them
const formImages = read('data/pokemon-images.json')
const ownSprites = read('data/own-sprites.json') // Pokemon only one hack has: game -> id -> picture
const blazingIcons = fs.readFileSync('src/styles/_pokemon-blazingem.css', 'utf8') // only loaded in Blazing Emerald
const iconSet = new Set([...(fs.readFileSync('src/styles/_pokemon.css', 'utf8') + fs.readFileSync('src/styles/_pokemon-extra.css', 'utf8')).matchAll(/\.pkm-([a-z0-9-]+)/g)].map((m) => m[1]))
const formOf = (id) => { const s = Dex.species.get(id); return s.exists ? s : null }
/** Adds what `ids` names and the list lacks; answers with the alias under which the list has a Pokemon */
const complete = (list, ids, stats, evoAlias) => {
  const have = new Map(list.map((p) => [norm(p.alias), p.alias]))
  for (const id of new Set(ids)) {
    if (have.has(norm(id)) || find(id)) continue
    const x = formOf(id), s = stats(norm(id)) ?? (x && { types: x.types, stats: x.baseStats, slots: slotsOf(x, true), evos: x.evos })
    if (!x || !s) continue
    let root = x
    while (root.prevo) root = Dex.species.get(root.prevo)
    const alias = kebab(x.name), sprite = [alias, kebab(x.baseSpecies)].find((i) => iconSet.has(i)) ?? 'unknown-pokemon2'
    list.push({ evos: s.evos.map(evoAlias), evoline: find(root.name)?.evoline ?? kebab(root.baseSpecies), types: s.types.map(lc), name: x.name, sprite, label: x.name.replace(/-/g, ' '), alias, imgId: formImages[x.id] ?? x.num,
      baseStats: s.stats, total: sum(s.stats), num: x.num, abilities: s.slots, canEncounter: !x.isMega })
    have.set(norm(id), alias).set(norm(alias), alias)
  }
  return (id) => find(id)?.alias ?? have.get(norm(id))
}

// ---------- type charts: gens 1, 2-5 and 6+
const chartOf = (gen, fairy) => {
  const g = gens.get(fairy ? Math.max(gen, 6) : Math.min(gen, 5)), out = {}
  const types = [...g.types].map((t) => t.name).filter((t) => !['???', 'Stellar'].includes(t))
  for (const a of types) { out[lc(a)] = {}; for (const d of types) { const x = g.types.get(a).effectiveness[d]; if (x !== 1) out[lc(a)][lc(d)] = x } }
  return out
}

// The Hoenn fossils need the desert, so they cannot be revived in Rustboro until the Go-Goggles come after the 4th gym.
const placeFossils = (g, list) => {
  const isFossil = (e) => ['lileep', 'anorith'].includes(e), at = list.findIndex((r) => r.name === 'Rustboro City' && r.encounters?.some(isFossil))
  const gym = list.findIndex((r) => r.type === 'gym' && r.group === 'gym-leader' && r.value === '4')
  if (g.region !== 'hoenn' || at < 0 || gym < at) return list
  const out = list.map((r, i) => (i === at ? { ...r, encounters: r.encounters.filter((e) => !isFossil(e)) } : r))
  out.splice(gym + 1, 0, { type: 'route', name: 'Rustboro City (fossil)', encounters: list[at].encounters.filter(isFossil) })
  log.fossils.push(g.pid)
  return out.filter((r) => r.type !== 'route' || r.name !== 'Rustboro City' || r.encounters.length)
}

const games = {}, log = { types: 0, moves: 0, stats: 0, fossils: [] }
const trainerMeta = (k, g) => {
  const root = Object.keys(typing.hacks).find((h) => k === h || k.startsWith(h + '_'))
  if (g.gen === 'romhack') return { ...typing.hacks[root ?? k], official: false }
  const gen = typing.official[g.gen]
  return { gen, fairy: gen >= 6, official: true }
}

// ---------- pictures of bosses: data/boss-pictures.json (made by scripts/collect/boss_pictures.py) comes first, by game and boss
const pictures = read('data/boss-pictures.json')
const leaders = new Set(fs.readdirSync('static/assets/img/leaders').map((f) => f.replace(/\.\w+$/, '')))
const pictured = (x) => x && (x.src ? { ...x, src: `/leaders/${x.src}` } : `/leaders/${x}`)
const PREFIX = { sinnoh: ['dp'], hoenn: ['rs', 'em'], kanto: ['frlg', 'rb', 'yel'], johto: ['gs'], unova: ['blwh', 'blazevolt'], kalos: ['xy'], alola: ['sm'], galar: ['swsh'], paldea: ['sv'] }
const IMAGE = { n: 'n-2', 'liza-tate': 'tate-liza', cilan: 'ccc', chili: 'ccc', cress: 'ccc' }

const TYPO = { kanghaskan: 'kangaskhan', nidoran: 'nidoran-m' }

// ---------- games that came with nuzlocke.app
/** The original data misses some pictures and names some files that do not exist */
const repairImage = (key, g, id, b) => {
  const src = b.img?.src ?? b.img
  if (src && (!src.startsWith('/leaders/') || leaders.has(src.split('/').pop()))) return
  const found = pictured(pictures[key]?.[id] ?? pictures[key]?.[b.name] ?? pictures['*'][src?.split('/').pop()] ?? pictures['*'][b.name]) ?? imageOf({ id: key, region: g.region ?? '' }, b)
  if (found) b.img = found
  else delete b.img
}
const own = fs.readdirSync('data/games').filter((f) => f.endsWith('.json')).sort().map((f) => read(`data/games/${f}`))
  .concat(fs.readdirSync('data/generated').filter((f) => f.endsWith('.json')).map((f) => read(`data/generated/${f}`)))
// @pkmn/dex only knows Sword and Shield's move lists for gen 8; these are Brilliant Diamond and Shining Pearl's own (Pokemon Showdown's gen8bdsp, MIT)
for (const g of own.filter((g) => /^(brilliant-diamond|shining-pearl)-version$/.test(g.id)))
  for (const [id, l] of Object.entries(read('data/bdsp-learnsets.json')))
    g.changes.species[id] = { learnset: l.learnset.map(([level, move]) => ({ level, move })), tms: l.tms, ...g.changes.species[id] }
// Runs saved under an original key must keep the data they were started with
for (const g of own) if (originalGames[g.id]) throw new Error(`data/games/${g.id}.json needs another id: the original app already uses it`)
const replaced = Object.fromEntries(own.flatMap((g) => [g.replaces ?? []].flat().map((k) => [k, g.id])))
for (const [key, g] of Object.entries(originalGames)) {
  const variants = (g.difficulty ?? [':']).map((d) => key + (d.split(':')[1] ?? ''))
  const t = trainerMeta(key, g)
  if (!t.gen) throw new Error(`data/original/typing.json has no entry for ${key}`)
  games[key] = { ...g, typing: { gen: t.gen, fairy: t.fairy, chart: `${t.fairy ? 6 : Math.min(t.gen, 5)}` }, ...(replaced[key] ? { supported: false } : {}) }
  const dex = gens.get(t.gen)
  const fixTypes = (id, types) => {
    const s = dex.species.get(id) ?? gens.get(5).species.get(id)
    if (t.official && s) return s.types.map(lc)
    if (!t.fairy && types.includes('fairy')) return s ? s.types.map(lc) : types.filter((x) => x !== 'fairy').concat(types.length === 1 ? 'normal' : [])
    return types
  }
  const patch = patches[g.patchId] ?? {}
  const list = base.map((p) => {
    const x = patch.pokemon?.[p.alias] ?? patch.pokemon?.[p.sprite] ?? {}, s = dex.species.get(dexId(p))
    const baseStats = { ...p.baseStats, ...(t.official && s ? s.baseStats : {}), ...x.stats }
    return { ...p, types: x.types ?? fixTypes(dexId(p), p.types), evos: x.evos ?? p.evos, evoline: x.evoline ?? p.evoline, baseStats, total: sum(baseStats),
      abilities: s ? slotsOf(s, t.gen >= 5) : slotsOf(Dex.species.get(dexId(p)), true) }
  }).concat(Object.values(patch.fakemon ?? {}))
  for (const v of variants) {
    // Its places name some Pokemon differently from its own list, or not on it at all: those never showed up
    const named = STARTERS.map((st) => `${O}/league/${v}.${st}.json`).filter((f) => fs.existsSync(f)).flatMap((f) => Object.values(read(f)).flatMap((b) => b.pokemon ?? []).filter(Boolean).map((m) => m.name))
    const met = (routes[v] ?? []).flatMap((r) => r.encounters ?? []), all = [...list], listed = new Set(list.flatMap((p) => [p.alias, p.sprite]))
    const alias = complete(all, [...met, ...named].map((id) => TYPO[id] ?? id).filter((id) => !listed.has(id)), (id) => { const s = dex.species.get(id); return s && { types: s.types, stats: s.baseStats, slots: slotsOf(s, t.gen >= 5), evos: [] } }, (id) => id)
    const right = (id) => (list.some((p) => p.alias === id) ? id : alias(TYPO[id] ?? id) ?? id)
    for (const [i, p] of all.entries()) if (ownSprites[v]?.[p.alias]) all[i] = { ...p, imgUrl: `/assets/img/pokemon/${ownSprites[v][p.alias]}` }
    write(`static/api/pokemon/${v}.json`, all)
    if (routes[v]) write(`static/api/route/${v}.json`, placeFossils(g, routes[v].map((r) => (r.encounters ? { ...r, encounters: [...new Set(r.encounters.map(right))] } : r))))
    for (const st of STARTERS) {
      const f = `${O}/league/${v}.${st}.json`
      if (!fs.existsSync(f)) continue
      const league = read(f)
      for (const [id, b] of Object.entries(league)) if (b?.name) repairImage(v, g, id, b)
      for (const b of Object.values(league)) for (const m of b.pokemon ?? []) if (m && !listed.has(m.name)) m.name = right(m.name)
      for (const b of Object.values(league)) for (const m of b.pokemon ?? []) {
        if (!m) continue
        const s = dex.species.get(norm(m.name))
        if (!m.types?.length && s) Object.assign(m, { types: s.types.map(lc), stats: { ...s.baseStats }, sprite: m.sprite ?? String(s.num) }) // a misspelt name was never looked up
        if (m.types) { const n = fixTypes(norm(m.name), m.types); if (n.join() !== m.types.join()) log.types++; m.types = n }
        if (t.official && s && m.stats) { const n = { ...s.baseStats }; if (Object.keys(n).some((k) => n[k] !== m.stats[k])) log.stats++; m.stats = n }
        for (const mv of m.moves ?? []) {
          if (!mv?.type) continue
          const id = norm(mv.name ?? ''), d = dex.moves.get(id)
          if (id.startsWith('hiddenpower')) continue
          if (t.official && d) {
            const n = { type: lc(d.type), damage_class: lc(d.category), power: d.basePower > 1 ? d.basePower : mv.power }
            if (d.type !== '???' && (n.type !== mv.type || n.damage_class !== mv.damage_class || n.power !== mv.power)) { log.moves++; Object.assign(mv, n) }
          } else if (!t.fairy && lc(mv.type) === 'fairy') { mv.type = lc((d ?? gens.get(5).moves.get(id))?.type ?? 'normal'); log.moves++ }
        }
      }
      write(`static/api/league/${v}.${st}.json`, league)
    }
  }
}

// ---------- split-aware games
const icons = fs.readFileSync('src/styles/_pokemon.css', 'utf8').match(/\.pkm-[a-z0-9-]+/g)
function imageOf(g, b) {
  const set = pictured(pictures[g.id]?.[b.id])
  if (set) return set
  if (b.image) return `/leaders/${b.image}`
  // 'Brendan or May' takes the first picture found; a name from another region uses that region's picture
  const names = b.name.replace(/\(.*\)/, '').split(/ or |, /).map((n) => kebab(n.replace(/ and a Grunt$/, '').replace(/^(Professor|Commander|Crasher|Leader|Champion|Admin|Rival|Subway Bosses|Lt\.) /, '').replace(/ (and|&) /, ' ')))
    .flatMap((n) => [IMAGE[n] ?? n, `${n}-1`, `${n}2`])
  const own = PREFIX[lc(g.region)] ?? [], all = [...own, 'rs', 'frlg', 'gs', 'dp', 'blwh', 'blazevolt']
  for (const p of all) for (const n of names) {
    if (/^(rising|omega|alpha)/.test(g.id) && leaders.has(`${p}-${n}-oras`)) return `/leaders/${p}-${n}-oras`
    if (leaders.has(`${p}-${n}`)) return `/leaders/${p}-${n}`
  }
  const mon = formOf(b.name) // the Titans of Paldea are Pokemon
  return pictured(pictures['*'][b.name]) ?? (mon ? `/sprite/${formImages[mon.id] ?? mon.num}` : undefined)
}
const groupOf = (b, g) => {
  if (b.group) return b.group
  const t = b.title ?? '', id = b.id, league = g.splits.find((s) => s.id === b.split)?.boss
  if (/^leader-/.test(id) || /^Leaders?\b/.test(t)) return 'gym-leader'
  if (/^(elite-four|champion)\b/.test(id) || /^Champion/.test(t) || (/^Elite Four/.test(t) && /champion|cynthia|ghetsis|iris|lance|elite/.test(league ?? 'elite'))) return 'elite-four'
  if (/^Rival/.test(t) || /^(rival|barry|may|brendan|wally|silver|gary|blue)(-|$)/.test(id)) return 'rival'
  if (/^Team |Commander|Admin|Executive|Boss$|^Team leader/.test(t) || /^(commander|cyrus|archie|maxie|admin|giovanni|executive)(-|$)/.test(id)) return 'evil-team'
  return 'mini-boss'
}
const itemIcons = new Set([...(fs.readFileSync('src/styles/items.css', 'utf8') + fs.readFileSync('src/styles/_items-extra.css', 'utf8')).matchAll(/\.pkitem-([a-z0-9-]+)/g)].map((m) => m[1]))
const itemIcon = (i, type) => (/^[th]m\d/i.test(i.item) ? type && `${type}-tm` : [kebab(i.item), kebab(itemName(i.item))].find((n) => itemIcons.has(n))) || 'poke-ball'
const itemName = (id) => { const x = Dex.items.get(id); return x.exists ? x.name : /^[th]m\d+$/.test(id) ? id.toUpperCase() : id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ').replace(/^Hp Up$/, 'HP Up').replace(/^Pp /, 'PP ').replace(/ Tv$/, ' TV') }
const tidy = (s) => s.replace(/\bHq\b/, 'HQ')

// A game whose map is drawn per run: what each stage can hold, for the player to narrow down as they go
const runGuide = (g, { aliasOf, mv }) => {
  const P = g.pools, tm = Object.fromEntries(P.tm.map((t) => t.split(':'))), move = (t) => ({ item: t.toUpperCase(), kind: 'tm', move: mv(tm[t]) })
  const REGION = /^(kanto|johto|sinnoh)-/, cap = (w) => w[0].toUpperCase() + w.slice(1)
  const place = (id) => {
    const region = id.match(REGION)?.[1], x = id.replace(REGION, ''), name = region === 'sinnoh' ? x : x.replace(/\d+$/, '')
    return `${region ? cap(region) + ' ' : ''}${/^\d+$/.test(name) ? `Route ${name}` : name.split('-').map(cap).join(' ').replace('Mt ', 'Mt. ')}`
  }
  const person = (s) => { const [name, type, region] = s.split('|'); return { name, type: type === 'any' ? '' : type, region, img: pictured(pictures[g.id]?.[name]) } }
  return {
    generated: true,
    maps: Object.entries(P).filter(([k]) => k.startsWith('route:')).map(([k, v]) => ({ id: k.slice(6), name: place(k.slice(6)), types: v.filter((t) => !t.startsWith('drops-')), drops: +v.find((t) => t.startsWith('drops-')).slice(6) })),
    splits: g.splits.map((s, i) => ({
      id: s.id, name: s.name, boss: s.boss, levelCap: s.levelCap, wildLevel: [i ? s.levelCap - 7 : 4, s.levelCap - 7],
      who: s.id.startsWith('gym') ? 'leaders' : s.id.startsWith('elite') ? 'elite' : 'champions',
      wild: Object.fromEntries(Object.entries(P).filter(([k]) => k.startsWith(`wild:${s.id}:`)).map(([k, v]) => [k.split(':')[2], v.map(aliasOf)])),
      tms: P[`tm-ground:${s.id}`].map(move), held: P[`held-ground:${s.id}`].map(itemName)
    })),
    tms: P.tm.map((t) => move(t.split(':')[0])), shop: P['held-shop'].map(itemName), legendary: P.legendary.map(aliasOf),
    leaders: P['gym-leaders'].map(person), elite: P['elite-four'].map(person).filter((p, i, l) => l.findIndex((x) => x.name === p.name) === i), champions: P.champions.map(person), rivals: P.rivals.map(person)
  }
}

for (const g of own) {
  const { err } = validate(g)
  if (err.length) { console.error(g.id, err.join('\n')); process.exit(1) }
  const full = await resolve(g), { dex } = full
  write(`static/games/${g.id}.json`, full)
  games[g.id] = {
    pid: g.id, lid: g.id, logo: g.logo ?? 'platinum-logo', title: g.title, gen: originalGames[[g.replaces].flat()[0]]?.gen ?? 'romhack', supported: true, region: lc(g.region), splitData: true, ...(g.run === 'generated' ? { generated: true } : {}),
    typing: { gen: g.baseGen, fairy: g.mechanics.fairy, chart: g.id, abilitySlots: g.mechanics.activeAbilities }
  }

  // Pokemon
  const known = new Set(), list = []
  // A form that only looks different counts as the Pokemon the app already lists
  const looks = (id) => { const s = Dex.species.get(id), b = s.exists && find(s.baseSpecies), d = b && Dex.species.get(s.baseSpecies)
    return b && s.id !== d.id && s.types.join() === d.types.join() && sum(s.baseStats) === sum(d.baseStats) && JSON.stringify(s.baseStats) === JSON.stringify(d.baseStats) && s.abilities[0] === d.abilities[0] ? b.alias : null }
  const changed = new Map(Object.entries(g.changes.species).filter(([id, s]) => s.name && !find(id) && (dex.species[id] ?? dex.species[norm(id)])).map(([id]) => [norm(id), id])) // the hack's own Pokemon
  const aliasOf = (id) => find(id)?.alias ?? changed.get(norm(id)) ?? looks(id) ?? kebab(formOf(id)?.name ?? id)
  for (const p of base) {
    const s = dex.species[dexId(p)] ?? dex.species[norm(p.alias)]
    if (!s) continue
    known.add(dexId(p))
    list.push({ ...p, types: s.types.map(lc), baseStats: s.stats, total: sum(s.stats), abilities: s.slots, evos: s.evos.map((e) => aliasOf(e.to)) })
  }
  for (const [key, id] of changed) { const s = dex.species[id] ?? dex.species[key]; if (!known.has(key)) list.push({ evos: s.evos.map((e) => aliasOf(e.to)), evoline: id, types: s.types.map(lc), name: s.name, sprite: id, label: s.name, alias: id, imgId: s.num, baseStats: s.stats, total: sum(s.stats), num: s.num, abilities: s.slots, canEncounter: true }) }
  // One line per family, for the dupes clause and the starter: down to the first stage, and a Mega counts as its Pokemon
  {
    const own = new Set(changed.values()), by = new Map(list.map((p) => [p.alias, p])), before = new Map(list.flatMap((p) => p.evos.map((e) => [e, p])))
    const root = (p, seen = new Set()) => {
      const from = before.get(p.alias) ?? by.get(p.alias.replace(/(-shadow)?-(mega(-\w+)?|armor|primal|shadow)$/, ''))
      return !own.has(p.alias) || !from || from === p || seen.has(p) ? p.evoline : root(from, seen.add(p))
    }
    for (const p of list) if (own.has(p.alias)) p.evoline = root(p)
  }
  // Whatever the areas, teams and pools name must be on the list, or the app cannot show it
  const used = [...g.areas.flatMap((a) => a.pools.flatMap((p) => p.mons.map((m) => m.species))), ...g.bosses.flatMap((b) => b.variants.flatMap((v) => v.team.map((m) => m.species))),
    ...Object.entries(g.pools ?? {}).filter(([k]) => /^(wild:|legendary$)/.test(k)).flatMap(([, v]) => v)]
  const needed = [...new Set(used)].filter((id) => !changed.has(norm(id)) && !looks(id))
  complete(list, needed.concat(needed.flatMap((id) => dex.species[norm(id)]?.evos.map((e) => e.to) ?? [])).filter((id) => !changed.has(norm(id)) && !looks(id)),
    (id) => dex.species[id] && { ...dex.species[id], evos: dex.species[id].evos.map((e) => e.to) }, aliasOf)
  for (const p of list) {
    const pic = ownSprites[g.id]?.[p.alias]
    if (pic) Object.assign(p, { imgUrl: `/assets/img/pokemon/${pic}`, sprite: g.id === 'blazing-emerald' && blazingIcons.includes(`.pkm-${p.alias} `) ? p.alias : pic.replace('/', '-') })
    else if (p.sprite === 'unknown-pokemon2' && iconSet.has(p.alias)) p.sprite = p.alias
  }
  const picOf = new Map(list.map((p) => [norm(p.alias), p.imgUrl]))
  write(`static/api/pokemon/${g.id}.json`, list)

  // Route rows: one encounter per area, whatever the method. Pokemon that a later split adds stay in the same row, marked with when they open.
  const splitNo = Object.fromEntries(g.splits.map((s, i) => [s.id, i])), rows = g.splits.map(() => [])
  const opens = (i) => /^after/i.test(g.splits[i].name) ? lc(g.splits[i].name[0]) + g.splits[i].name.slice(1) : `after ${g.splits[i - 1].name.replace(/^Before /, '')}`
  const names = new Map()
  const addRow = (name, pools) => {
    if (!pools.length) return
    while (names.has(name)) name += ' 2'
    names.set(name, 1)
    const by = new Map()
    for (const p of pools) for (const m of p.mons) {
      const i = splitNo[p.from], al = aliasOf(m.species), old = by.get(al)
      if (!old || old.split > i || (old.split === i && p.method === 'walk')) by.set(al, { split: i, method: p.method })
    }
    const at = (i) => [...by].filter(([, x]) => x.split === i).map(([k]) => k)
    const first = Math.min(...[...by.values()].map((x) => x.split))
    const row = { type: 'route', name, split: first, encounters: at(first), unlocks: [], how: Object.fromEntries([...by].filter(([, x]) => !['walk', 'starter'].includes(x.method)).map(([k, x]) => [k, x.method])) }
    for (let i = first + 1; i < g.splits.length; i++) if (at(i).length) row.unlocks.push({ split: i, opens: opens(i), encounters: at(i) })
    if (pools.every((p) => p.method === 'starter')) rows[first].unshift(row)
    else rows[first].push(row)
  }
  for (const a of g.areas) {
    addRow('Starter', a.pools.filter((p) => p.method === 'starter'))
    addRow(a.name, a.pools.filter((p) => p.method !== 'starter'))
  }
  const gym = (b) => ({ type: 'gym', name: tidy(b.title), value: b.id, group: groupOf(b, g), boss: b.name, split: splitNo[b.split], ends: b.endsSplit })
  write(`static/api/route/${g.id}.json`, g.splits.flatMap((s, i) => {
    const bosses = g.bosses.filter((b) => b.split === s.id)
    // The first partner is the only catch every generated run shares; the player adds the rest
    const first = g.run === 'generated' && i === 0 ? [{ type: 'route', name: 'First partner', split: 0, encounters: [], unlocks: [] }] : []
    return [...first, ...rows[i], ...bosses.filter((b) => !b.endsSplit), ...bosses.filter((b) => b.endsSplit)].map((x) => x.type ? x : gym(x))
  }))

  // Boss teams
  const nameOf = (al) => dex.species[norm(al)]?.name ?? al
  const mv = (m) => { const x = dex.moves[norm(m)]; if (!x) throw new Error(`${g.id}: unknown move ${m}`); return { ...(x.power > 1 ? { power: x.power } : {}), type: lc(x.type), damage_class: lc(x.category), name: x.name, effect: x.desc ?? '', ...(x.priority ? { priority: x.priority } : {}) } }
  const itemDesc = (i) => { const x = gens.get(g.baseGen).items.get(i) ?? Dex.items.get(i); return x?.shortDesc || x?.desc || '' }
  for (const st of STARTERS) {
    write(`static/api/league/${g.id}.${st}.json`, Object.fromEntries(g.bosses.map((b) => {
      const v = b.variants.find((v) => (v.starter ?? (v.when && dex.species[norm(v.when)] ? lc(dex.species[norm(v.when)].types[0]) : null)) === st) ?? b.variants[0] ?? { team: [] }
      // Versions that do not follow the starter (game version, random teams): show the first and name the others
      const other = v.when && !v.starter && !dex.species[norm(v.when)] ? b.variants.filter((x) => x !== v && !x.starter) : []
      const info = [b.confidence === 'unverified' ? g.bossNote ?? 'This team has not been confirmed by a second source.' : '',
        ...(other.length ? [`Shown: ${v.when}.`, ...other.map((x) => `${x.when}: ${x.team.map((m) => `${dex.species[norm(m.species)]?.name ?? m.species} ${m.level}`).join(', ')}.`)] : [])].filter(Boolean).join(' ')
      return [b.id, {
        name: b.name, speciality: b.specialty ? lc(b.specialty) : '', ...(imageOf(g, b) ? { img: imageOf(g, b) } : {}), ...(b.double ? { doubleBattle: true } : {}),
        ...(info ? { info } : {}), ...(v.team.length ? {} : { levelCap: g.splits.find((s) => s.id === b.split).levelCap }),
        pokemon: v.team.map((m) => {
          const p = find(m.species), s = dex.species[norm(m.species)]
          const ab = m.abilities.map((a) => ({ name: a, effect: dex.abilities[norm(a)]?.desc ?? '' }))
          return { name: p?.alias ?? aliasOf(m.species), level: String(m.level), moves: m.moves.map(mv), ability: ab[0], ...(ab.length > 1 ? { abilities: ab } : {}),
            ...(m.item ? { held: { sprite: kebab(m.item), name: m.item, effect: itemDesc(m.item) } } : {}), ...(m.nature ? { nature: lc(m.nature) } : {}),
            sprite: String(p?.imgId ?? formImages[norm(m.species)] ?? s.num), ...(picOf.get(norm(p?.alias ?? aliasOf(m.species))) ? { imgUrl: picOf.get(norm(p?.alias ?? aliasOf(m.species))) } : {}), types: s.types.map(lc), stats: s.stats }
        })
      }]
    })))
  }

  // "Before each split": everything that opens in one split
  const flagFile = `data/item-flags/${g.id}.json`, itemFlags = fs.existsSync(flagFile) ? read(flagFile) : null
  const comesBack = new Set(itemFlags?.loose)
  if (itemFlags) { write(`static/api/items/${g.id}.json`, itemFlags); games[g.id].itemFlags = true }
  const areaName = Object.fromEntries(g.areas.map((a) => [a.id, a.name]))
  write(`static/api/guide/${g.id}.json`, {
    splits: g.splits.map((s) => ({
      id: s.id, name: s.name, boss: s.boss, levelCap: s.levelCap, ...(s.grantsOnClear?.some((x) => /^(badge|power-star)-/.test(x)) ? { badge: true } : {}),
      areas: g.areas.map((a) => ({ name: a.name, pools: a.pools.filter((p) => p.from === s.id).map((p) => ({ method: p.method, confidence: p.confidence, ...(p.note ? { note: p.note } : {}), ...(p.requires.length ? { requires: p.requires } : {}),
        mons: p.mons.map((m) => ({ id: aliasOf(m.species), name: find(m.species)?.label ?? nameOf(m.species), rate: m.rate, min: m.min, max: m.max, ...(m.time ? { time: m.time } : {}) })) })) })).filter((a) => a.pools.length),
      items: g.items.filter((i) => i.from === s.id).map((i) => ({ key: itemKey(i), ...(isBought(i) || comesBack.has(itemKey(i)) ? { loose: true } : {}), sprite: itemIcon(i, i.move && mv(i.move).type), item: itemName(i.item), kind: i.kind, area: areaName[i.area] ?? i.area, how: i.how, qty: i.qty, confidence: i.confidence, ...(i.requires.length ? { requires: i.requires } : {}), ...(i.move ? { move: mv(i.move) } : {}) }))
    }))
  })
  if (g.run === 'generated') write(`static/api/guide/${g.id}.json`, runGuide(g, { aliasOf, mv }))
  // Lookups the tracker needs: ability texts and the move changes list
  const o = {}
  for (const a of full.dex.types) { o[lc(a)] = {}; for (const d of full.dex.types) if (dex.chart[a][d] !== 1) o[lc(a)][lc(d)] = dex.chart[a][d] }
  games[g.id].typing.table = o
  write(`static/api/abilities/${g.id}.json`, Object.fromEntries(Object.values(dex.abilities).filter((a) => a.name !== 'No Ability').map((a) => [a.name, a.desc])))
}
for (const gen of [1, 2, 3, 4, 5, 6, 7, 8, 9]) write(`static/api/abilities/gen${gen}.json`, Object.fromEntries([...gens.get(gen).abilities].filter((a) => a.name !== 'No Ability').map((a) => [a.name, a.shortDesc || a.desc || ''])))

write('static/api/trainers.json', read('src/lib/data/trainers.json'))
write('src/lib/data/games.json', Object.fromEntries(Object.entries(games).sort(([, a], [, b]) => (b.splitData ? 1 : 0) - (a.splitData ? 1 : 0))))
write('src/lib/data/charts.json', { 1: chartOf(1, false), 2: chartOf(2, false), 3: chartOf(3, false), 4: chartOf(4, false), 5: chartOf(5, false), 6: chartOf(6, true) })

// ---------- official moves and learnsets, for games without a full data file
for (const n of new Set(Object.values(games).filter((g) => !g.splitData).map((g) => g.typing.gen))) {
  const { dex } = await resolve({ id: `gen${n}`, baseGen: n, mechanics: { fairy: n > 5, hiddenAbilities: n > 4 }, areas: [], bosses: [], items: [], changes: { species: {}, moves: {}, abilities: {} } })
  write(`static/api/learnset/gen${n}.json`, {
    species: Object.fromEntries(Object.entries(dex.species).map(([k, s]) => [k, { name: s.name, stats: s.stats, learnset: s.learnset, tms: s.tms }])),
    moves: Object.fromEntries(Object.entries(dex.moves).map(([k, m]) => [k, { name: m.name, type: m.type, category: m.category, power: m.power }]))
  })
}

// ---------- styles and logos by game id
const clean = new CleanCSS({ level: 1 })
for (const [n, f] of Object.entries({ badges: '_badges.css', pokemon: '_pokemon.css', 'pokemon-blazingem': '_pokemon-blazingem.css', 'pokemon-radicalred': '_pokemon-radicalred.css', items: 'items.css' }))
  write(`static/assets/css/${n}.css`, clean.minify([f, `_${n}-extra.css`].filter((x) => fs.existsSync(`src/styles/${x}`)).map((x) => fs.readFileSync(`src/styles/${x}`, 'utf8')).join('\n')).styles.replace(/url\(\/assets\/img\//g, 'url(../img/')) // next to the images, wherever the site is hosted
write('static/license.txt', `Nuzlocke Tracker. Copyright (C) 2026 the Nuzlocke Tracker contributors.
Free software under the GNU General Public License, version 3 (below), without any warranty.
Source code: https://github.com/groyper88/Nuzlocke-Tracker

Parts come from nuzlocke.app, under this license:

${fs.readFileSync('LICENSE-nuzlocke.app', 'utf8')}

${fs.readFileSync('LICENSE', 'utf8')}`)
// ---------- what the tips in the Box need (ratings, notes, strategies)
await writeTips()

console.log(`built ${Object.keys(games).length} games (${own.map((g) => g.id).join(', ')} with split data); corrected ${log.types} boss Pokémon typings, ${log.moves} boss moves and ${log.stats} stat blocks in the older games; moved Rustboro fossils in ${log.fossils.join(', ')}`)
