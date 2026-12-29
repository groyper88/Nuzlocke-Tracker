import { normalise } from '$lib/utils/string'

/** A hidden random encounter for every route, never repeating an evolution line. */
export const randomise = (route, pokemon) => {
  const mons = Object.fromEntries(pokemon.map((p) => [normalise(p.alias), p]))
  const seen = new Set()

  return route
    .filter((r) => r.type === 'route')
    .reduce((acc, it, id) => {
      const valid = (it.encounters || []).filter((e) => {
        const p = mons[normalise(e)]
        return p && !seen.has(p.evoline)
      })
      if (!valid.length) return acc

      const p = mons[normalise(valid[Math.floor(Math.random() * valid.length)])]
      seen.add(p.evoline)
      return { ...acc, [it.name]: { id, pokemon: p.alias, location: it.name, hidden: true } }
    }, {})
}
