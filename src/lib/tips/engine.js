/**
 * Nuzlocke tips for one Pokémon in one game. No interface code, and no guessing where the game file knows better:
 * moves, abilities, TMs, held items and boss teams all come from the game's own data (static/games/<id>.json).
 */
import { ABILITIES, MOVE_TRAITS, SETUP, RECOVERY, STATUS, PIVOT, HAZARD, heldRules } from './traits.js'

export const norm = (s = '') => String(s).toLowerCase().replace(/[^a-z0-9]/g, '')
export const kebab = (s = '') => String(s).toLowerCase().replace(/é/g, 'e').replace(/['’.,:]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const sum = (l) => l.reduce((a, b) => a + b, 0)
const SPECIAL = new Set(['Fire', 'Water', 'Grass', 'Electric', 'Ice', 'Psychic', 'Dragon', 'Dark'])
const NEVER = Infinity
const ALIAS = { shayminland: 'shaymin', thunderstone: 'thunderstone' }

// ---------- what opens when
const contexts = new WeakMap()
/** Looks the game over once: when each TM and held item can first be had, and the fights in order */
export const contextOf = (game) => {
  if (contexts.has(game)) return contexts.get(game)
  const no = Object.fromEntries(game.splits.map((s, i) => [s.id, i]))
  const area = Object.fromEntries((game.areas || []).map((a) => [a.id, a.name]))
  const tms = new Map(), items = new Map()
  for (const it of game.items || []) {
    const split = no[it.from]
    if (split === undefined) continue
    const where = { split, item: kebab(it.item), area: area[it.area] ?? nameOf(it.area), how: it.how, sure: it.confidence !== 'unverified', shop: it.kind === 'mart' }
    const better = (old) => !old || (where.sure !== old.sure ? where.sure : where.split < old.split)
    if (it.move) {
      const id = norm(it.move)
      if (better(tms.get(id))) tms.set(id, { ...where, tm: it.item, kind: it.kind })
    } else if (it.kind !== 'key') {
      const old = items.get(where.item)
      if (better(old)) items.set(where.item, { ...where, count: (old?.count || 0) + 1, shop: where.shop || old?.shop })
      else Object.assign(old, { count: old.count + 1, shop: old.shop || where.shop })
    }
  }
  const bosses = (game.bosses || []).map((b, i) => ({ ...b, no: no[b.split], i })).filter((b) => b.no !== undefined && b.variants.some((v) => v.team.length))
    .sort((a, b) => a.no - b.no || (a.endsSplit ? 1 : 0) - (b.endsSplit ? 1 : 0) || a.i - b.i)
  const main = new Set(game.splits.map((s) => s.boss).filter(Boolean))
  const prevo = new Map()
  for (const [id, s] of Object.entries(game.dex.species)) for (const e of s.evos || []) if (e.to !== id && game.dex.species[e.to] && !prevo.has(e.to)) prevo.set(e.to, { from: id, how: e.how })
  const met = new Map()
  for (const a of game.areas || []) for (const p of a.pools) if (no[p.from] !== undefined) for (const m of p.mons) {
    const id = norm(m.species)
    if (!met.has(id) || met.get(id) > no[p.from]) met.set(id, no[p.from])
  }
  const ctx = { game, no, tms, items, bosses, main, prevo, met, last: lastSplit(game) }
  contexts.set(game, ctx)
  return ctx
}
const nameOf = (id = '') => id.split('-').map((w) => w && w[0].toUpperCase() + w.slice(1)).join(' ')
const lastSplit = (g) => { const i = g.splits.findIndex((s) => !s.boss || s.levelCap === null); return i < 0 ? g.splits.length - 1 : Math.max(0, i - 1) }
const capOf = (ctx, i) => ctx.game.splits[i]?.levelCap ?? 100

// ---------- evolution
/** From which split on the game lets this evolution happen. Infinity when it cannot be told or needs a trade. */
export const evolvesAt = (ctx, id, evo, start = 0) => {
  const how = String(evo.how ?? ''), low = how.toLowerCase()
  const level = low.match(/^(?:level|lv\.?) (\d+)/) ?? low.match(/or (?:at )?(?:level|lv\.?) (\d+)/)
  const from = (test) => { for (let i = start; i < ctx.game.splits.length; i++) if (test(i)) return i; return NEVER }
  if (level) return from((i) => capOf(ctx, i) >= +level[1])
  const known = low.match(/know(?:s|ing) (.+?)(?:\s*$| and| with)/)
  if (known) {
    const at = ctx.game.dex.species[id]?.learnset?.find(([, m]) => m === norm(known[1]))
    return at ? from((i) => capOf(ctx, i) >= at[0]) : NEVER
  }
  let found = NEVER
  const bare = norm(how)
  for (const [item, w] of ctx.items) if (norm(item).length > 4 && bare.includes(norm(item))) found = Math.min(found, w.split)
  if (found < NEVER) return Math.max(start, found)
  if (/friendship|happiness|affection/.test(low)) return start + 1
  return NEVER
}
/** The line this Pokémon belongs to, from its first stage, always through `id` itself */
const pathTo = (ctx, id) => {
  const path = [id], seen = new Set([id])
  let p = ctx.prevo.get(id)
  while (p && !seen.has(p.from)) { path.unshift(p.from); seen.add(p.from); p = ctx.prevo.get(p.from) }
  return path
}
/** Every stage it can have reached by split i, as [[line, last stage]], one for each branch */
export const stagesAt = (ctx, id, i, start = 0) => {
  const out = [], walk = (line, open) => {
    const s = ctx.game.dex.species[line.at(-1)]
    const next = (s?.evos || []).filter((e) => ctx.game.dex.species[e.to] && !line.includes(e.to)).map((e) => [e.to, Math.max(open, evolvesAt(ctx, line.at(-1), e, start))]).filter(([, at]) => at <= i)
    if (!next.length) return out.push(line)
    for (const [to, at] of next) walk([...line, to], at)
  }
  walk(pathTo(ctx, id), start)
  return out
}

// ---------- moves
/** A form without a list of its own (Deerling's seasons, Gourgeist's sizes) learns what its base form does */
const listed = (ctx, id) => {
  const s = ctx.game.dex.species[id]
  if (!s || s.learnset?.length || s.tms?.length) return s
  ctx.sameNo ??= Object.entries(ctx.game.dex.species).reduce((a, [k, x]) => (x.num > 0 && x.learnset?.length && !(a[x.num]?.[0].length <= k.length) && (a[x.num] = [k, x]), a), {})
  const b = ctx.sameNo[s.num]
  return b && id.startsWith(b[0]) ? { ...s, learnset: b[1].learnset, tms: b[1].tms } : s
}
const MULTI = { doublekick: 2, dualchop: 2, doublehit: 2, twineedle: 2, bonemerang: 2, geargrind: 2, dragondarts: 2, dualwingbeat: 2, doubleironbash: 2, twinbeam: 2, tachyoncutter: 2, surgingstrikes: 3, tripledive: 3, triplekick: 6, tripleaxel: 6, populationbomb: 7, boomerang: 2, fireball: 3, icetoss: 3 }
const FIVE = new Set(['furyattack', 'furyswipes', 'cometpunch', 'doubleslap', 'barrage', 'spikecannon', 'pinmissile', 'bonerush', 'iciclespear', 'rockblast', 'bulletseed', 'tailslap', 'armthrust', 'watershuriken', 'scaleshot', 'hammerthrow'])
const SLOW = new Set(['solarbeam', 'solarblade', 'skyattack', 'razorwind', 'skullbash', 'dig', 'fly', 'dive', 'bounce', 'phantomforce', 'shadowforce', 'iceburn', 'freezeshock', 'geomancy', 'skydrop', 'meteorbeam', 'electroshot', 'hyperbeam', 'gigaimpact', 'blastburn', 'frenzyplant', 'hydrocannon', 'rockwrecker', 'roaroftime', 'eternabeam', 'meteorassault', 'prismaticlaser'])
const FADES = new Set(['overheat', 'dracometeor', 'leafstorm', 'psychoboost', 'fleurcannon', 'makeitrain', 'superpower'])
const BOOM = new Set(['explosion', 'selfdestruct', 'mistyexplosion', 'finalgambit', 'memento', 'healingwish', 'lunardance'])
const NOT_USEFUL = new Set(['focuspunch', 'dreameater', 'snore', 'lastresort', 'belch', 'synchronoise', 'futuresight', 'doomdesire', 'fakeout', 'firstimpression', 'hiddenpower', 'naturalgift', 'fling', 'burnup', 'steelbeam', 'mindblown', 'chloroblast', 'struggle', 'guillotine', 'horndrill', 'fissure', 'sheercold', 'counter', 'mirrorcoat', 'metalburst', 'bide', 'spitup', 'uproar', 'thrash', 'petaldance', 'outrage', 'ragingfury', 'rage', 'payday', 'falseswipe', 'holdback', 'upperhand', 'suckerpunch', 'thunderclap'])
const FIXED = { seismictoss: (l) => l, nightshade: (l) => l, dragonrage: () => 40, sonicboom: () => 20 }
const VARIES = { return: 102, frustration: 0, lowkick: 65, grassknot: 65, heavyslam: 75, heatcrash: 75, gyroball: 60, electroball: 60, eruption: 110, waterspout: 110, flail: 40, reversal: 40, crushgrip: 70, wringout: 70, trumpcard: 40, beatup: 40, magnitude: 70, punishment: 60, storedpower: 40, powertrip: 40, hardpress: 60, dragonenergy: 110 }
const LOCKS = new Set(['outrage', 'petaldance', 'thrash', 'ragingfury'])

const categoryOf = (g, m) => (g.mechanics?.physicalSpecialSplit || m.category === 'Status' ? m.category : SPECIAL.has(m.type) ? 'Special' : 'Physical')
const has = (abilities, ...ids) => abilities.some((a) => ids.includes(a))
const STOPS = { Ground: ['levitate', 'eartheater'], Water: ['waterabsorb', 'stormdrain', 'dryskin'], Electric: ['voltabsorb', 'lightningrod', 'motordrive'], Fire: ['flashfire', 'wellbakedbody'], Grass: ['sapsipper'] }
const TURNS = { aerilate: 'Flying', pixilate: 'Fairy', refrigerate: 'Ice', galvanize: 'Electric' }

const statOf = (m, k) => {
  const base = m.sp.stats[k], iv = m.ivs?.[k] ?? 31, ev = m.evs?.[k] ?? 0
  const core = Math.floor(((2 * base + iv + Math.floor(ev / 4)) * m.level) / 100)
  if (k === 'hp') return base === 1 ? 1 : core + m.level + 10
  const n = NATURES[norm(m.nature)]
  return Math.floor((core + 5) * (n?.[0] === k ? 1.1 : n?.[1] === k ? 0.9 : 1))
}
const NATURES = { lonely: ['atk', 'def'], adamant: ['atk', 'spa'], naughty: ['atk', 'spd'], brave: ['atk', 'spe'], bold: ['def', 'atk'], impish: ['def', 'spa'], lax: ['def', 'spd'], relaxed: ['def', 'spe'], modest: ['spa', 'atk'], mild: ['spa', 'def'], rash: ['spa', 'spd'], quiet: ['spa', 'spe'], calm: ['spd', 'atk'], gentle: ['spd', 'def'], careful: ['spd', 'spa'], sassy: ['spd', 'spe'], timid: ['spe', 'atk'], hasty: ['spe', 'def'], jolly: ['spe', 'spa'], naive: ['spe', 'spd'] }
/** A Pokémon ready to fight: its real stats, worked out once */
export const fighter = (g, species, level, o = {}) => {
  const id = ALIAS[norm(species)] ?? norm(species), sp = g.dex.species[id]
  if (!sp) return null
  const m = { id, sp, level, nature: o.nature, ivs: o.ivs, evs: o.evs, item: o.item, abilities: (o.abilities?.length ? o.abilities : ownAbilities(g, sp)).filter(Boolean).map(norm) }
  m.stats = Object.fromEntries(['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map((k) => [k, statOf(m, k)]))
  return m
}
/** What it has when nobody has said: the first ability, and every innate one */
export const ownAbilities = (g, sp, chosen) => {
  const slots = sp.slots || []
  return [chosen ?? slots[0]?.[0], ...((g.mechanics?.activeAbilities ?? 1) > 1 ? slots.slice(1).map((s) => s[0]) : [])].filter(Boolean)
}

/** About how much of the target's HP one use takes on average, in percent. Items are left out. */
export const estimate = (g, a, move, d, foe = false) => {
  const m = g.dex.moves[move]
  if (!m || m.category === 'Status') return 0
  const effect = (type) => d.sp.types.reduce((x, t) => x * (g.dex.chart[type]?.[t] ?? 1), 1)
  if (FIXED[move]) return effect(m.type) ? (FIXED[move](a.level) * 100) / d.stats.hp : 0
  if (move === 'superfang' || move === 'naturesmadness' || move === 'ruination') return effect(m.type) ? 25 : 0
  let power = VARIES[move] ?? m.power
  if (!power || power <= 1) return 0
  if (NOT_USEFUL.has(move) && !(foe && (LOCKS.has(move) || move === 'suckerpunch')) ) return 0
  if (BOOM.has(move) && !foe) return 0
  let type = m.type, boost = 1
  const ab = a.abilities, breaks = has(ab, 'moldbreaker', 'teravolt', 'turboblaze'), da = breaks ? [] : d.abilities
  for (const x of ab) if (TURNS[x] && type === 'Normal' && g.dex.types.includes(TURNS[x])) { type = TURNS[x]; boost *= 1.2 }
  if (has(ab, 'liquidvoice') && /voice|boomburst|bugbuzz|overdrive/.test(move)) type = 'Water'
  let eff = effect(type)
  if (type === 'Normal' || type === 'Fighting') if (!eff && has(ab, 'scrappy', 'mindseye')) eff = d.sp.types.filter((t) => t !== 'Ghost').reduce((x, t) => x * (g.dex.chart[type]?.[t] ?? 1), 1)
  if (!eff || has(da, ...(STOPS[type] ?? []))) return 0
  if (has(da, 'wonderguard') && eff <= 1) return 0
  const cat = categoryOf(g, { ...m, type }), phys = cat === 'Physical'
  const A = move === 'foulplay' ? d.stats.atk : move === 'bodypress' ? a.stats.def : phys ? a.stats.atk : a.stats.spa
  const D = phys || ['psyshock', 'psystrike', 'secretsword'].includes(move) ? d.stats.def : d.stats.spd
  if (phys && has(ab, 'hugepower', 'purepower')) boost *= 2
  if (phys && has(ab, 'gorillatactics', 'hustle')) boost *= 1.4
  let hits = MULTI[move] ?? (FIVE.has(move) ? (has(ab, 'skilllink') ? 5 : 3) : 1)
  if (has(ab, 'technician') && power <= 60) boost *= 1.5
  if (has(ab, 'sheerforce') && /burn|paraly|freeze|flinch|lower|poison|raise/i.test(m.desc || '')) boost *= 1.25
  if (has(ab, 'ironfist') && /punch|meteormash|hammerarm|skyuppercut/.test(move)) boost *= 1.2
  if (has(ab, 'strongjaw') && /fang|bite|crunch|jaw/.test(move)) boost *= 1.5
  if (has(ab, 'sharpness') && /slash|blade|cut|scissor|razor|sword|psychocut|xscissor/.test(move)) boost *= 1.5
  if (has(ab, 'toughclaws') && phys) boost *= 1.2
  if (has(ab, 'tintedlens') && eff < 1) boost *= 2
  if (has(ab, 'transistor') && type === 'Electric' || has(ab, 'dragonsmaw') && type === 'Dragon' || has(ab, 'steelworker') && type === 'Steel' || has(ab, 'rockypayload') && type === 'Rock') boost *= 1.4
  if (has(ab, 'waterbubble') && type === 'Water') boost *= 2
  if (has(da, 'thickfat') && (type === 'Fire' || type === 'Ice') || has(da, 'heatproof', 'waterbubble') && type === 'Fire' || has(da, 'purifyingsalt') && type === 'Ghost') boost *= 0.5
  if (has(da, 'filter', 'solidrock', 'prismarmor') && eff > 1) boost *= 0.75
  if (has(da, 'furcoat') && phys || has(da, 'icescales') && !phys) boost *= 0.5
  if (has(da, 'fluffy')) boost *= type === 'Fire' ? 2 : phys ? 0.5 : 1
  if (has(da, 'multiscale', 'shadowshield')) boost *= 0.75
  if (has(da, 'intimidate') && phys && foe) boost *= 0.67
  const stab = a.sp.types.includes(type) || has(ab, 'protean', 'libero') ? (has(ab, 'adaptability') ? 2 : 1.5) : 1
  const sun = has(ab, 'drought', 'orichalcumpulse', 'desolateland') || has(da, 'drought'), rain = has(ab, 'drizzle', 'primordialsea') || has(da, 'drizzle')
  if (sun) boost *= type === 'Fire' ? 1.5 : type === 'Water' ? 0.5 : 1
  if (rain) boost *= type === 'Water' ? 1.5 : type === 'Fire' ? 0.5 : 1
  if (SLOW.has(move) && !(sun && /solar/.test(move))) boost *= 0.5
  if (FADES.has(move) && !has(ab, 'contrary')) boost *= 0.8
  const acc = foe ? 1 : has(ab, 'noguard') ? 1 : Math.min(1, ((m.accuracy ?? 100) / 100) * (has(ab, 'compoundeyes') ? 1.3 : 1) * (phys && has(ab, 'hustle') ? 0.8 : 1))
  const hp = d.stats.hp, one = ((Math.floor((2 * a.level) / 5 + 2) * power * (A / Math.max(1, D))) / 50 + 2) * stab * eff * boost * 0.925 * hits
  return ((one * acc) / hp) * 100
}

/** Moves it can know by split i and where each comes from. A move taught by a TM counts only once that TM can really be had. */
export const movePool = (ctx, line, i, level, known = []) => {
  const g = ctx.game, pool = new Map()
  const last = listed(ctx, line.at(-1))
  for (const id of line) for (const [l, m] of listed(ctx, id)?.learnset || []) if (l <= level && g.dex.moves[m] && (id === line.at(-1) || l > 0) && !pool.has(m)) pool.set(m, { by: 'level', level: l, species: id === line.at(-1) ? null : g.dex.species[id].name })
  for (const m of last?.tms || []) {
    const id = norm(m), t = ctx.tms.get(id)
    if (t && t.sure && t.split <= i && g.dex.moves[id] && !pool.has(id)) pool.set(id, { by: 'tm', ...t })
  }
  for (const m of known) if (g.dex.moves[norm(m)]) pool.set(norm(m), { by: 'known' })
  return pool
}

// ---------- one fight
/** Knocking it out before it moves, or taking little while doing so, is what keeps a Nuzlocke team alive */
const scoreOf = ({ need, faster, takes, wins, safe, ours, theirs }) => {
  if (need === 1 && faster) return theirs < 60 ? 1 : 0.9
  if (safe) return need <= 2 ? 1 : need <= 3 ? 0.9 : 0.7
  if (wins) return takes < 50 ? 0.7 : 0.5
  return ours >= 50 ? 0.2 : theirs * 1.08 >= 100 ? -0.1 : 0
}
const teamOf = (g, boss, starter) => {
  const slot = (v) => v.starter ?? g.dex.species[norm(v.when ?? '')]?.types[0].toLowerCase()
  return (boss.variants.find((v) => slot(v) === starter) ?? boss.variants.find((v) => v.team.length) ?? boss.variants[0]).team
}
const foes = new WeakMap()
const foesOf = (ctx, boss, starter) => {
  const key = starter ?? '', by = foes.get(boss) ?? {}
  if (!by[key]) { by[key] = teamOf(ctx.game, boss, starter).map((m) => { const f = fighter(ctx.game, m.species, m.level, m); return f && { ...f, moves: (m.moves || []).map(norm), item: m.item, raw: m } }).filter(Boolean); foes.set(boss, by) }
  return by[key]
}
/** attack times, Speed times, turns needed */
const BOOST = { shellsmash: [2, 2, 1], quiverdance: [1.5, 1.5, 1], dragondance: [1.5, 1.5, 1], victorydance: [1.5, 1.5, 1], shiftgear: [1.5, 2, 1], tailglow: [2.5, 1, 1], swordsdance: [2, 1, 1], nastyplot: [2, 1, 1], calmmind: [1.5, 1, 1], bulkup: [1.5, 1, 1], coil: [1.5, 1, 1], curse: [1.5, 0.67, 1], workup: [1.5, 1, 1], growth: [1.5, 1, 1], agility: [1, 2, 1], rockpolish: [1, 2, 1] }
/** One Pokémon against a whole team. `exact(attacker, defender, move)` may be given to replace the estimates with the real calculator. */
export const versus = (ctx, mon, list_, boss, starter, exact) => {
  const g = ctx.game, moves = [...list_]
  const list = foesOf(ctx, boss, starter).map((f) => {
    let ours = 0, move = null, theirs = 0, threat = null
    for (const m of moves) { const x = estimate(g, mon, m, f); if (x > ours) { ours = x; move = m } }
    for (const m of f.moves) { const x = estimate(g, f, m, mon, true); if (x > theirs) { theirs = x; threat = m } }
    if (exact) {
      if (move) ours = exact(mon, f, move) * (SLOW.has(move) ? 0.5 : FADES.has(move) ? 0.8 : 1) * Math.min(1, (g.dex.moves[move].accuracy ?? 100) / 100) || ours
      if (threat) theirs = exact(f, mon, threat) || theirs
    }
    const faster = mon.stats.spe > f.stats.spe
    const sturdy = ours >= 100 && (has(f.abilities, 'sturdy') && g.baseGen > 4 || norm(f.item) === 'focussash')
    const need = ours > 0 ? Math.ceil(100 / (ours * 0.92)) + (sturdy ? 1 : 0) : 99
    const takes = Math.max(0, faster ? need - 1 : need) * theirs * 1.04
    const wins = need < 99 && takes < 100, safe = wins && takes + theirs * 1.08 < 92
    return { foe: f, ours, move, theirs, threat, faster, wins, safe, dies: theirs * 1.08 >= 100 && !(faster && need === 1), score: scoreOf({ need, faster, takes, wins, safe, ours, theirs }) }
  })
  let score = list.length ? sum(list.map((x) => x.score)) / list.length : 0, setup = null
  // A boosting move on the foe that hurts it least, then the rest of the team at +2 (or +1 and faster)
  const known = new Set(moves), side = mon.stats.atk * (has(mon.abilities, 'hugepower', 'purepower') ? 2 : 1) >= mon.stats.spa ? 'physical' : 'special'
  const up = SETUP.find((m) => BOOST[m] && known.has(m) && fitsSetup(g, m, side))
  if (up && list.length > 1) {
    const [power, speed, turns] = BOOST[up], on = list.reduce((a, b) => (b.theirs < a.theirs ? b : a))
    if (on.theirs * 1.08 * turns < 45) {
      const s = list.map((x) => {
        const ours = x.ours * power, faster = mon.stats.spe * speed > x.foe.stats.spe, need = ours > 0 ? Math.ceil(100 / (ours * 0.92)) : 99, takes = Math.max(0, faster ? need - 1 : need) * x.theirs * 1.04
        return scoreOf({ need, faster, takes, wins: need < 99 && takes < 100, safe: need < 99 && takes + x.theirs < 92, ours, theirs: x.theirs })
      })
      const boosted = (sum(s) / s.length) * 0.9
      if (boosted > score + 0.1) { score = boosted; setup = { move: up, on: on.foe.sp.name } }
    }
  }
  return { boss, list, score, setup, verdict: score >= 0.6 ? 'great' : score >= 0.38 ? 'good' : score >= 0.15 ? 'some' : 'avoid' }
}

const levelFor = (ctx, boss, starter) => {
  const top = Math.max(...foesOf(ctx, boss, starter).map((f) => f.level)), cap = ctx.game.splits[boss.no].levelCap
  return Math.min(100, cap ? (boss.endsSplit || ctx.main.has(boss.id) ? cap : Math.min(cap, top)) : top)
}
/** The best it can field against one boss: which stage it has reached by then, its level and its moves */
export const fightFor = (ctx, id, boss, o = {}) => {
  const level = levelFor(ctx, boss, o.starter)
  let best = null
  for (const line of stagesAt(ctx, id, boss.no, Math.min(o.start ?? 0, boss.no))) {
    const at = line.at(-1)
    const mon = fighter(ctx.game, at, level, { ...o, abilities: o.abilitiesFor?.(at) })
    if (!mon) continue
    const pool = movePool(ctx, line, boss.no, level, o.moves)
    const r = versus(ctx, mon, pool.keys(), boss, o.starter, o.exact)
    if (!best || r.score > best.score) best = { ...r, mon, pool, line, level }
  }
  return best
}

// ---------- rating within the game
/** From -1 to 1: how it does in the big fight of every split from the one it is found in */
export const rate = (ctx, id, start, seen) => {
  const main = ctx.bosses.filter((b) => ctx.main.has(b.id) && b.no <= ctx.last)
  const open = main.filter((b) => b.no >= start)
  if (!open.length) return null
  const scores = open.map((b) => { const x = fightFor(ctx, id, b, { start })?.score ?? 0; if (seen) (seen[b.id] ??= []).push(x); return x })
  const g = ctx.game, final = stagesAt(ctx, id, ctx.last, start)[0].at(-1), sp = g.dex.species[final]
  const pool = movePool(ctx, pathTo(ctx, final), ctx.last, capOf(ctx, ctx.last))
  const extra = Math.max(0, ...ownAbilities(g, sp).map((a) => ABILITIES[norm(a)]?.worth ?? 0)) + Math.min(0.08, 0.03 * [...pool.keys()].filter((m) => MOVE_TRAITS[m]?.worth).length)
  return (sum(scores) / scores.length + extra) * (0.7 + 0.3 * (open.length / main.length))
}
export const startOf = (ctx, id) => {
  const line = pathTo(ctx, id).map((x) => ctx.met.get(x)).filter((x) => x !== undefined)
  return line.length ? Math.min(...line) : undefined
}
/** Grades for everything that can be caught: { id: [grade, better than this share of the others in %] } */
export const rateAll = (game, o = {}) => {
  const ctx = contextOf(game), seen = {}, scores = {}, queue = new Set()
  const add = (id) => { if (queue.has(id) || !game.dex.species[id]) return; queue.add(id); for (const e of game.dex.species[id].evos || []) add(e.to) }
  for (const [id, split] of ctx.met) if (split <= ctx.last) add(id)
  for (const id of queue) { const s = startOf(ctx, id); if (s === undefined || s > ctx.last) continue; const r = rate(ctx, id, s, ctx.met.has(id) ? seen : undefined); if (r !== null) scores[id] = r }
  const caught = [...ctx.met.keys()].filter((id) => scores[id] !== undefined).map((id) => scores[id]).sort((a, b) => a - b)
  const below = (x) => { let lo = 0, hi = caught.length; while (lo < hi) { const m = (lo + hi) >> 1; if (caught[m] < x) lo = m + 1; else hi = m } return lo / Math.max(1, caught.length) }
  const ratings = Object.fromEntries(Object.entries(scores).map(([id, x]) => { const p = below(x); return [id, [p >= 0.94 ? 'S' : p >= 0.78 ? 'A' : p >= 0.5 ? 'B' : p >= 0.22 ? 'C' : 'D', Math.round(p * 100)]] }))
  if (!o.bars) return ratings
  // For the other fights, up to 90 of the Pokémon that can be had are enough to tell what is good against each
  const sample = [...ctx.met.keys()].filter((id) => scores[id] !== undefined), step = Math.max(1, sample.length / 90)
  for (const b of ctx.bosses) if (!seen[b.id]) for (let i = 0; i < sample.length; i += step) { const id = sample[Math.floor(i)], at = startOf(ctx, id); if (at <= b.no) (seen[b.id] ??= []).push(fightFor(ctx, id, b, { start: at })?.score ?? 0) }
  const at = (l, q) => +l[Math.min(l.length - 1, Math.floor(l.length * q))].toFixed(2)
  return { ratings, bars: Object.fromEntries(Object.entries(seen).map(([id, l]) => { l.sort((a, b) => a - b); return [id, [at(l, 0.3), at(l, 0.6), at(l, 0.84)]] })) }
}

// ---------- role
export const roleOf = (g, mon, pool) => {
  const s = mon.sp.stats, bulk = (s.hp * (s.def + s.spd)) / 2, off = Math.max(s.atk * (has(mon.abilities, 'hugepower', 'purepower') ? 2 : 1), s.spa), side = s.atk * (has(mon.abilities, 'hugepower', 'purepower') ? 2 : 1) >= s.spa ? 'physical' : 'special'
  const wall = s.hp * s.def > s.hp * s.spd * 1.3 ? 'physical' : s.hp * s.spd > s.hp * s.def * 1.3 ? 'special' : ''
  const setup = SETUP.find((m) => pool.has(m) && fitsSetup(g, m, side)), frail = bulk < 4700, tanky = bulk >= 7000
  const plan = setup && !(tanky && SMALL.has(setup))
  const kind = plan && off >= 85 ? 'setup' : off >= 90 && s.spe >= 85 ? 'fast' : tanky && off >= 90 ? 'tank' : tanky ? 'wall' : off >= 90 ? 'hitter' : s.spe >= 90 ? 'quick' : 'support'
  return { kind, side, wall, setup, frail, tanky, off, bulk }
}
/** Too little to build a wall's whole plan on */
const SMALL = new Set(['agility', 'rockpolish', 'curse', 'workup', 'growth', 'howl', 'honeclaws'])
const fitsSetup = (g, m, side) => { const x = SETUP_SIDE[m]; return !x || x === side }
const SETUP_SIDE = { swordsdance: 'physical', dragondance: 'physical', bulkup: 'physical', bellydrum: 'physical', honeclaws: 'physical', coil: 'physical', victorydance: 'physical', shiftgear: 'physical', curse: 'physical', howl: 'physical', poweruppunch: 'physical', nastyplot: 'special', calmmind: 'special', quiverdance: 'special', tailglow: 'special', takeheart: 'special', growth: 'special' }

// ---------- moves worth running
/** Up to four moves for the fights given: the attacks that do most together, then one that helps */
export const pickMoves = (ctx, mon, pool, bosses, starter, usual = []) => {
  const g = ctx.game, role = roleOf(g, mon, pool)
  const targets = bosses.flatMap((b) => foesOf(ctx, b, starter))
  const attacks = [...pool.keys()].map((m) => ({ m, by: targets.map((f) => Math.min(110, estimate(g, mon, m, f))) })).filter((x) => x.by.some((v) => v > 0))
  const chosen = [], best = targets.map(() => 0)
  while (chosen.length < 3 && attacks.length) {
    let top = null
    for (const x of attacks) {
      if (chosen.includes(x)) continue
      const gain = sum(x.by.map((v, i) => Math.max(0, v - best[i]))) * (usual.includes(x.m) ? 1.04 : 1) * (pool.get(x.m).by === 'known' ? 1.03 : 1)
      if (!top || gain > top.gain) top = { x, gain }
    }
    if (!top || top.gain < Math.max(4, targets.length * 2)) break
    chosen.push(top.x)
    top.x.by.forEach((v, i) => (best[i] = Math.max(best[i], v)))
  }
  const out = chosen.map(({ m, by }) => ({ id: m, ...pool.get(m), kind: 'attack', good: targets.filter((f, i) => by[i] >= 45 && by[i] >= best[i] * 0.99).map((f) => f.sp.name).filter((n, i, l) => l.indexOf(n) === i) }))
  // what else it does for the team
  const wants = role.kind === 'wall' || role.kind === 'support' ? [RECOVERY, STATUS, HAZARD, SETUP, PIVOT] : [SETUP.filter((m) => fitsSetup(g, m, role.side)), STATUS, RECOVERY, PIVOT, HAZARD]
  const rest = wants.flatMap((l) => { const m = l.filter((x) => pool.has(x) && (x !== 'rest' || role.tanky)); return m.length ? [m.find((x) => usual.includes(x)) ?? m[0]] : [] })
  for (const m of rest) if (out.length < 4 && !out.some((x) => x.id === m)) out.push({ id: m, ...pool.get(m), kind: 'help', why: MOVE_TRAITS[m]?.short })
  return out
}

// ---------- held items
/** Held items it can really have by split i, best first: [{ item, why, split, area, how }] */
export const heldItems = (ctx, mon, moves, i, { bosses = [], starter, usual = [], canEvolve = false } = {}) => {
  const g = ctx.game
  if (g.baseGen < 2) return []
  const pool = new Map(moves.map((m) => [m.id ?? m, m])), role = roleOf(g, mon, pool)
  const attacks = [...pool.keys()].map((id) => ({ id, ...g.dex.moves[id] })).filter((m) => m.type && m.category !== 'Status').map((m) => ({ ...m, category: categoryOf(g, m) }))
  const weak = (type) => mon.sp.types.reduce((x, t) => x * (g.dex.chart[type]?.[t] ?? 1), 1) * (has(mon.abilities, ...(STOPS[type] ?? [])) ? 0 : 1)
  // the hit the next fights are most likely to knock it out with
  const danger = {}
  for (const b of bosses) for (const f of foesOf(ctx, b, starter)) for (const m of f.moves) { const t = g.dex.moves[m]?.type, d = estimate(g, f, m, mon, true); if (t && weak(t) > 1 && d > (danger[t]?.d ?? 0)) danger[t] = { d, from: f.sp.name, move: g.dex.moves[m].name, boss: b.name } }
  const state = { g, mon, role, attacks, moves: pool, weak, danger, canEvolve, has: (...a) => has(mon.abilities, ...a) }
  const out = []
  for (const [item, w] of ctx.items) {
    if (w.split > i || !w.sure) continue
    const r = heldRules(norm(item), state)
    if (!r) continue
    out.push({ item, name: nameOf(item), why: r[1], score: r[0] + (usual.includes(norm(item)) ? 6 : 0), ...w })
  }
  return out.sort((a, b) => b.score - a.score || a.split - b.split)
}

/** Good or bad next to what else can be caught: [score 30% stay under, 60%, 84%]. The best of a bad lot is still not "great". */
export const verdictOf = (score, [low, mid, high] = [0.15, 0.38, 0.6]) => (score >= Math.max(0.4, high) ? 'great' : score >= Math.max(0.28, mid) ? 'good' : score < 0.12 || score <= Math.min(0.3, low) ? 'avoid' : 'some')

// ---------- everything, for the pop-up
/**
 * @param game the built game file
 * @param p the saved Pokémon: { pokemon, ability, nature, level, ivs, evs, moves, item }
 * @param o { split, beaten, starter, tips, exact }: how far the run is, and static/api/tips/<id>.json
 */
export const tipsFor = (game, p, o = {}) => {
  const ctx = contextOf(game), id = ALIAS[norm(p.pokemon)] ?? norm(p.pokemon), sp = game.dex.species[id]
  if (!sp) return null
  const split = Math.min(o.split ?? 0, game.splits.length - 1), beaten = new Set(o.beaten || []), usual = (x) => o.tips?.sets?.[x] ?? {}
  const own = p.ability && (sp.slots?.[0] || []).findIndex((a) => norm(a) === norm(p.ability))
  const abilitiesFor = (at) => {
    const s = game.dex.species[at]
    return ownAbilities(game, s, at === id ? p.ability || undefined : own >= 0 ? s.slots?.[0]?.[own] ?? s.slots?.[0]?.[0] : undefined)
  }
  const base = { start: split, starter: o.starter, nature: p.nature, ivs: p.ivs, evs: p.evs, moves: p.moves || [], abilitiesFor }
  const ahead = ctx.bosses.filter((b) => b.no >= split && !beaten.has(b.id))
  const last = Math.max(split, ctx.last)
  // The next few fights with the real calculator, those far off with the estimate
  const near = new Set(ahead.slice(0, 8).map((b) => b.id))
  const fights = ahead.filter((b) => b.no <= last || split > ctx.last).map((b) => fightFor(ctx, id, b, { ...base, exact: near.has(b.id) ? o.exact : undefined })).filter(Boolean).map((f) => ({ ...f, verdict: verdictOf(f.score, o.tips?.bars?.[f.boss.id]) }))

  const level = Math.max(p.level || 0, capOf(ctx, split) === 100 && game.splits[split]?.levelCap == null ? 100 : capOf(ctx, split))
  const line = pathTo(ctx, id), now = fighter(game, id, level, { ...base, abilities: abilitiesFor(id) })
  const nowPool = movePool(ctx, line, split, level, base.moves)
  const next = ahead.filter((b) => b.no === split).slice(0, 4), focus = next.length ? next : ahead.slice(0, 2)
  const moves = pickMoves(ctx, now, nowPool, focus, o.starter, usual(id).m)
  const canEvolve = (sp.evos || []).some((e) => game.dex.species[e.to])
  const held = heldItems(ctx, now, moves, split, { bosses: focus, starter: o.starter, usual: usual(id).i, canEvolve })

  // TMs and items that only come later, for the form it has by then
  const laterTms = new Map(), laterItems = new Map()
  for (let i = split + 1; i <= last; i++) {
    const fight = fights.find((f) => f.boss.no === i && ctx.main.has(f.boss.id))
    if (!fight) continue
    for (const m of pickMoves(ctx, fight.mon, fight.pool, [fight.boss], o.starter, usual(fight.mon.id).m)) if (m.by === 'tm' && m.split > split && !laterTms.has(m.id)) laterTms.set(m.id, { ...m, as: fight.mon.sp.name })
    const own = pickMoves(ctx, fight.mon, fight.pool, [fight.boss], o.starter, usual(fight.mon.id).m)
    const top = heldItems(ctx, fight.mon, own, i, { bosses: [fight.boss], starter: o.starter, usual: usual(fight.mon.id).i, canEvolve: (fight.mon.sp.evos || []).some((e) => game.dex.species[e.to]) })[0]
    if (top && top.split > split && !held.slice(0, 1).some((h) => h.item === top.item) && !laterItems.has(top.item)) laterItems.set(top.item, { ...top, as: fight.mon.sp.name })
  }

  const final = fights.filter((f) => f.boss.no <= last).at(-1)?.mon ?? now
  const finalPool = fights.at(-1)?.pool ?? nowPool
  const evos = (sp.evos || []).filter((e) => game.dex.species[e.to]).map((e) => ({ id: e.to, name: game.dex.species[e.to].name, how: e.how, at: evolvesAt(ctx, id, e, split) }))
  return { id, sp, ctx, split, now, final, finalPool, role: roleOf(game, now, nowPool), finalRole: roleOf(game, final, finalPool), moves, held, fights, focus, evos, level,
    laterTms: [...laterTms.values()].sort((a, b) => a.split - b.split), laterItems: [...laterItems.values()].sort((a, b) => a.split - b.split),
    abilities: abilityChoice(game, sp, p.ability), rating: o.tips?.ratings?.[id], tiers: o.tips?.tiers?.[id] }
}
/**
 * The best held item for each of these Pokémon in one fight, with what can be had before it. An item there is only one of goes to one of them.
 * @returns a list as long as `mons`: { item, name, why, area, split } or null
 */
export const heldFor = (game, mons, bossId, o = {}) => {
  const ctx = contextOf(game), boss = ctx.bosses.find((b) => b.id === bossId)
  if (!boss || game.baseGen < 2) return mons.map(() => null)
  const lists = mons.map((p) => {
    const id = ALIAS[norm(p.pokemon)] ?? norm(p.pokemon), sp = game.dex.species[id]
    if (!sp) return []
    const mon = fighter(game, id, Math.max(p.level || 0, levelFor(ctx, boss, o.starter)), { nature: p.nature, ivs: p.ivs, evs: p.evs, abilities: ownAbilities(game, sp, p.ability || undefined) })
    const usual = o.tips?.sets?.[id] ?? {}, known = (p.moves || []).length >= 2
    const pool = known ? new Map(p.moves.map((m) => [norm(m), { by: 'known' }])) : movePool(ctx, pathTo(ctx, id), boss.no, mon.level, p.moves)
    const moves = known ? [...pool].map(([m, x]) => ({ id: m, ...x })).filter((m) => game.dex.moves[m.id]) : pickMoves(ctx, mon, pool, [boss], o.starter, usual.m)
    return heldItems(ctx, mon, moves, boss.no, { bosses: [boss], starter: o.starter, usual: usual.i, canEvolve: (sp.evos || []).some((e) => game.dex.species[e.to]) }).filter((h) => h.score >= SHOWN)
  })
  const left = new Map(), out = mons.map(() => null)
  const order = lists.flatMap((l, i) => l.map((h) => ({ h, i }))).sort((a, b) => b.h.score - a.h.score)
  for (const { h, i } of order) {
    const n = left.get(h.item) ?? (h.shop ? Infinity : h.count)
    if (out[i] || n < 1) continue
    out[i] = h
    left.set(h.item, n - 1)
  }
  return out
}
/** Items that score less than this are not worth telling anyone about */
export const SHOWN = 28

/** Which of its possible abilities to hope for, going by what the same slot turns into once it has evolved */
const abilityChoice = (g, sp, have) => {
  const ends = (s, line = []) => { const n = (s.evos || []).filter((e) => g.dex.species[e.to] && !line.includes(e.to)); return n.length ? n.flatMap((e) => ends(g.dex.species[e.to], [...line, e.to])) : [s] }
  const last = ends(sp), worth = (a) => ABILITIES[norm(a)]?.worth ?? 0
  const list = (sp.slots?.[0] || []).map((a, i) => ({ name: a, i })).filter((x, i, l) => x.name && x.name !== 'None' && l.findIndex((y) => y.name === x.name) === i)
  if (list.length < 2) return null
  const scored = list.map(({ name, i }) => {
    const then = last.length === 1 && last[0] !== sp ? last[0].slots?.[0]?.[i] ?? last[0].slots?.[0]?.[0] : name
    return { name, then, as: then !== name ? last[0].name : null, worth: worth(then), why: ABILITIES[norm(then)]?.text }
  }).sort((a, b) => b.worth - a.worth)
  return scored[0].worth > 0 && scored[0].worth > scored[1].worth ? { best: scored[0], have: have || null } : null
}
export const multiplier = (g, type, sp, abilities = []) => sp.types.reduce((x, t) => x * (g.dex.chart[type]?.[t] ?? 1), 1) * (has(abilities.map(norm), ...(STOPS[type] ?? [])) ? 0 : 1)
