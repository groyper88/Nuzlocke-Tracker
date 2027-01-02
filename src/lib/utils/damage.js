import { base } from '$app/paths'
import { variantIndex } from '../../calc/variants.js'
import { Expanded as Games } from '$lib/data/games.js'
import { locid } from '$utils/pokemon'

const cache = {}
/** The calculator and the game's full data. Null for games that have no split-aware file yet. */
export const loadCalc = async (key) => {
  if (!Games[key]?.splitData) return null
  if (!cache[key])
    cache[key] = Promise.all([
      import('../../calc/damage.ts'),
      import('../../calc/order.ts'),
      fetch(`${base}/games/${Games[key].pid}.json`).then((r) => r.json())
    ]).then(([m, order, game]) => ({ ...m, ...order, game }))
  return cache[key]
}

const norm = (s = '') => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const ALIAS = { shayminland: 'shaymin' }
export const dexId = (alias) => ALIAS[norm(alias)] || norm(alias)
const title = (s) => (s ? s[0].toUpperCase() + s.slice(1) : undefined)

/** A saved Pokémon as the calculator wants it */
export const fromSave = (p, level) => ({
  species: dexId(p.pokemon),
  level: p.level || level || 50,
  nature: title(p.nature),
  abilities: p.abilities || (p.ability ? [p.ability] : undefined),
  item: p.item || null,
  ivs: p.ivs,
  evs: p.evs
})
/** A boss's Pokémon, from the game file */
export const fromBoss = (m) => ({
  species: dexId(m.species),
  level: m.level,
  nature: title(m.nature),
  abilities: m.abilities,
  item: m.item || null,
  ivs: m.ivs,
  evs: m.evs
})
/** The last four moves learned by level, for when the real ones are not known */
export const levelMoves = (game, species, level) => {
  const known = (game.dex.species[dexId(species)]?.learnset || []).filter(([l, m]) => l <= level && game.dex.moves[m]).map(([, m]) => m)
  return [...new Set(known.reverse())].slice(0, 4).reverse()
}

/** The calculator for the tips: average damage in percent, or nothing when it does not know the move */
export const exactFor = ({ damage, game }) => {
  const mon = (f) => ({ species: f.id, level: f.level, nature: title(f.nature), abilities: f.raw ? f.raw.abilities : f.abilities, item: f.item || null, ivs: f.ivs, evs: f.evs })
  return (a, d, move) => {
    try {
      const r = damage(game, mon(a), mon(d), move)
      return (r.minPercent + r.maxPercent) / 2
    } catch (e) {
      return 0
    }
  }
}

/** Swaps the compare screen's rough numbers for real ones: items, abilities, natures, IVs and EVs all count. */
export const preciseCalc = async (key, bossId, starter, box, boss, estimate) => {
  const calc = await loadCalc(key)
  const fight = calc?.game.bosses.find((b) => b.id === bossId)
  if (!fight) return estimate

  const variant = fight.variants[variantIndex(calc.game, fight, starter)]
  const cap = Math.max(...boss.map((m) => +m.original.level))
  const out = { ...estimate }

  for (const def of box) {
    const moves = {}
    boss.forEach((atk, i) => {
      const real = variant.team[i]
      moves[`${atk.alias}-${i}`] = atk.original.moves.map((move, j) => {
        if (!move.power && move.damage_class === 'status') return move
        try {
          const r = calc.damage(calc.game, fromBoss(real), fromSave(def.original, cap), real.moves[j], { field: { doubles: fight.double } })
          return { ...move, range: [r.min, r.max], desc: [r.minPercent, r.maxPercent], ko: r.ko, notes: r.notes, exact: true }
        } catch (e) {
          return move
        }
      })
    })
    out[locid(def.original)] = moves
  }
  return out
}
