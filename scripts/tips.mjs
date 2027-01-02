// Turns data/tips (notes, game strategies, community tier lists, usual sets) into static/api/tips/<game>.json.
// A note is only written for a game where every sentence in it is true: its moves, abilities, items and types are all
// checked against that game's own data, so a hack that changes a Pokémon never gets advice meant for another version.
import fs from 'node:fs'
import os from 'node:os'
import { createHash } from 'node:crypto'
import { Worker, isMainThread, workerData } from 'node:worker_threads'
import { Dex } from '@pkmn/dex'
import { contextOf, rateAll, norm, kebab, multiplier } from '../src/lib/tips/engine.js'

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
export const NOTES = new Map(fs.readdirSync('data/tips').filter((f) => /^pokemon-\d\.txt$/.test(f)).sort().flatMap((f) => fs.readFileSync(`data/tips/${f}`, 'utf8').split('\n'))
  .filter((l) => l && !l.startsWith('#')).map((l) => { const at = l.indexOf(':'); return [l.slice(0, at), l.slice(at + 1).trim().split(/(?<=[.?!])\s+(?=[A-Z{])/)] }))
const SETS = read('data/tips/sets.json'), TIERS = read('data/tips/tiers.json'), GAMES = read('data/tips/games.json')
export const TYPES = 'Normal|Fire|Water|Electric|Grass|Ice|Fighting|Poison|Ground|Flying|Psychic|Bug|Rock|Ghost|Dragon|Dark|Steel|Fairy'
const names = new Map()
for (const s of Dex.data.Species ? Object.values(Dex.data.Species) : []) if (s.name && !s.forme) names.set(s.name, ['species', norm(s.name)])
for (const s of Object.values(Dex.data.Items)) if (s.name) names.set(s.name, ['item', kebab(s.name)])
for (const s of Object.values(Dex.data.Moves)) if (s.name) names.set(s.name, ['move', norm(s.name)])
for (const s of Object.values(Dex.data.Abilities)) if (s.name) names.set(s.name, [names.has(s.name) ? 'either' : 'ability', norm(s.name)])
for (const t of TYPES.split('|')) names.delete(t)
const NAME = new RegExp(`(?<![\\w-])(${[...names.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\w-])`, 'g')
const LIST = new RegExp(`(?:${NAME.source})(?:, (?:${NAME.source}))*,? (?:and|or) (?:${NAME.source})`, 'g')
/** Everything a sentence names: [[kind, id, text]] */
export const mentions = (s) => [...s.matchAll(NAME)].map((m) => [...names.get(m[1]), m[1]])
const typesIn = (s) => s.match(new RegExp(`\\b(${TYPES})\\b`, 'g')) ?? []

/** The family of a species in this game: everything before and after it */
const familyOf = (ctx, id) => {
  const sp = ctx.game.dex.species, out = new Set([id])
  for (let p = ctx.prevo.get(id); p && !out.has(p.from); p = ctx.prevo.get(p.from)) out.add(p.from)
  const down = (x) => { for (const e of sp[x]?.evos || []) if (sp[e.to] && !out.has(e.to)) { out.add(e.to); down(e.to) } }
  down(id)
  return [...out]
}
/** The sentences of a note that hold in this game */
export const noteFor = (ctx, key, sentences) => {
  const g = ctx.game, fairy = g.dex.types.includes('Fairy'), split = !!g.mechanics?.physicalSpecialSplit
  const family = familyOf(ctx, key), sps = family.map((id) => g.dex.species[id]), last = sps.filter((s) => !(s.evos || []).some((e) => g.dex.species[e.to]))
  const moves = new Set(sps.flatMap((s) => [...(s.learnset || []).map((x) => x[1]), ...(s.tms || []).map(norm).filter((m) => ctx.tms.get(m)?.sure)]).filter((m) => g.dex.moves[m]))
  const abilities = new Set(sps.flatMap((s) => (s.slots || []).flat()).filter(Boolean).map(norm))
  const mega = family.some((id) => g.dex.species[`${id}mega`] || g.dex.species[`${id}megax`])
  const can = ([kind, id]) => kind === 'move' ? moves.has(id) : kind === 'ability' ? abilities.has(id) : kind === 'either' ? moves.has(id) || abilities.has(id) : kind === 'item' ? ctx.items.get(id)?.sure === true : !sameLine(id, key) || family.includes(id)
  const out = []
  for (let s of sentences) {
    const tag = s.match(/^\{(\w+)\}/)?.[1]
    if (tag === 'split' && !split || tag === 'old' && split) continue
    s = s.replace(/^\{\w+\}/, '').replace(/, where it (?:has|exists|have) it,|, where it exists,|, where it has it/g, '')
    if (/^In games with Fairy/.test(s) && !fairy || /^In games without Fairy/.test(s) && fairy) continue
    s = s.replace(/^In games with(?:out)? Fairy,? (\w)/, (_, c) => c.toUpperCase())
    if (/\bFairy\b/.test(s) && !fairy || /\bMega\b/.test(s) && !mega) continue
    // "A, B and C" keeps what is there, as long as two are left. "A or B" can go down to one.
    s = s.replace(LIST, (all) => {
      const list = mentions(all), here = list.filter(can), word = / or /.test(all) ? 'or' : 'and'
      if (here.length === list.length || here.length < (word === 'or' && !/\bboth\b/.test(s) ? 1 : 2)) return all
      const t = here.map((x) => x[2])
      return t.length === 1 ? t[0] : `${t.slice(0, -1).join(', ')} ${word} ${t.at(-1)}`
    })
    // What the foe has ("Defiant punishes Intimidate") need not be its own
    if (!mentions(s.replace(/\b(punishes|blocks|stops|ignores|hits? through|hits?|laughs at|such as|resists)\b [^,]*/g, '')).every(can)) continue
    if (g.baseGen < 5 && /\b(Sturdy|Lightning Rod|Storm Drain)\b/.test(s) && !/doubles/.test(s)) continue
    const typing = s.match(new RegExp(`\\b(${TYPES})(?:/(${TYPES}))? typing`))
    if (typing && !sps.some((x) => x.types.length === (typing[2] ? 2 : 1) && typing.slice(1).filter(Boolean).every((t) => x.types.includes(t)))) continue
    const own = (x) => [...new Set((x.slots || []).flat().filter(Boolean))].filter((a) => g.baseGen > 4 || !/^(lightningrod|stormdrain)$/.test(norm(a)))
    const claim = (word, test) => { const m = s.match(new RegExp(`${word}((?:[ ,]|and|or|both|to|(?:${TYPES})\\b)+)`)); return !m || !typesIn(m[1]).length || typesIn(m[1]).every((t) => last.some((x) => test(t, x))) }
    if (!claim('4x weak to', (t, x) => multiplier(g, t, x) >= 4) || !claim('\\bimmune to', (t, x) => multiplier(g, t, x) === 0 || own(x).some((a) => multiplier(g, t, x, [a]) === 0)) || !claim('\\bresists', (t, x) => multiplier(g, t, x) < 1)) continue
    out.push(s)
  }
  return out
}
const lines = new Map()
const rootOf = (id) => { if (!lines.has(id)) { let s = Dex.species.get(id); while (s.prevo) s = Dex.species.get(s.prevo); lines.set(id, s.id) } return lines.get(id) }
const sameLine = (a, b) => rootOf(a) === rootOf(b)

const VERSION = /^(?:Red|Blue|Yellow|Gold|Silver|Crystal|Ruby|Sapphire|Emerald|Ultra Sun|Ultra Moon|Brilliant Diamond|Shining Pearl)(?: and (?:Blue|Silver|Sapphire))?$/
/** Community tier lists: { species: [[tier, 'Trade' or nothing]] } */
const tiersFor = (game) => {
  const t = Object.values(TIERS).find((x) => x.games.includes(game.id))
  if (!t) return {}
  const out = {}
  for (const [tier, list] of Object.entries(t.tiers)) for (const x of list.split(', ')) {
    const [, name, note] = x.match(/^(.+?)(?: \((.+)\))?$/), id = norm(name)
    if (note && VERSION.test(note) && !note.split(' and ').some((v) => norm(`${v} version`) === norm(game.id))) continue
    const branch = note && game.dex.species[norm(note)] ? norm(note) : null
    if (!game.dex.species[id]) continue
    ;(out[branch ?? id] ??= []).push(note && !branch && !VERSION.test(note) ? [tier, note] : [tier])
  }
  return { tiers: out, source: { label: t.label, url: t.url } }
}

/** One game's file. Returns null for games without boss teams to judge anything by. */
export const tipsFile = (game) => {
  const ctx = contextOf(game)
  if (!ctx.bosses.length) return null
  const { ratings, bars } = rateAll(game, { bars: true }), sets = {}, usual = SETS[game.baseGen] ?? {}, notes = {}
  for (const id of Object.keys(ratings)) {
    const u = usual[id]
    if (!u) continue
    const i = u[0].filter((x) => [...ctx.items.keys()].some((k) => norm(k) === x)), m = u[1].filter((x) => game.dex.moves[x])
    if (i.length || m.length) sets[id] = { ...(i.length ? { i } : {}), ...(m.length ? { m } : {}) }
  }
  for (const [key, s] of NOTES) if (game.dex.species[key]) { const n = noteFor(ctx, key, s); if (n.length) notes[key] = n }
  const plan = GAMES.groups.find((x) => x.games.includes(game.id))
  return { ratings, bars, sets, notes, ...tiersFor(game), strategy: plan ? { rules: plan.rules, picks: plan.picks, sources: plan.sources } : { rules: GAMES.general.rules, picks: {}, sources: GAMES.general.sources, general: true } }
}

/** Writes every game's file, a few at a time. Games that did not change since the last build come out of the cache. */
const CACHE = 'node_modules/.cache/tips'
const one = (id, salt) => {
  const raw = fs.readFileSync(`static/games/${id}.json`, 'utf8'), kept = `${CACHE}/${createHash('sha1').update(salt).update(raw).digest('hex')}.json`
  if (!fs.existsSync(kept)) { const t = JSON.stringify(tipsFile(JSON.parse(raw))); fs.writeFileSync(`${kept}.${process.pid}-${id}`, t); fs.renameSync(`${kept}.${process.pid}-${id}`, kept) }
  const t = fs.readFileSync(kept, 'utf8')
  if (t !== 'null') fs.writeFileSync(`static/api/tips/${id}.json`, t)
}
export const writeTips = async () => {
  fs.mkdirSync(CACHE, { recursive: true }); fs.mkdirSync('static/api/tips', { recursive: true })
  const hash = createHash('sha1')
  for (const f of ['scripts/tips.mjs', 'src/lib/tips/engine.js', 'src/lib/tips/traits.js', ...fs.readdirSync('data/tips').sort().map((x) => `data/tips/${x}`)]) hash.update(fs.readFileSync(f))
  const salt = hash.digest('hex'), ids = fs.readdirSync('static/games').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort((a, b) => fs.statSync(`static/games/${b}.json`).size - fs.statSync(`static/games/${a}.json`).size)
  const n = Math.max(1, Math.min(4, os.availableParallelism?.() ?? os.cpus().length))
  await Promise.all(Array.from({ length: n }, (_, k) => new Promise((done, fail) => new Worker(new URL(import.meta.url), { workerData: { tips: true, salt, ids: ids.filter((_, i) => i % n === k) } }).on('error', fail).on('exit', (c) => (c ? fail(new Error(`tips: worker stopped with ${c}`)) : done())))))
}
if (!isMainThread && workerData?.tips) for (const id of workerData.ids) one(id, workerData.salt)
