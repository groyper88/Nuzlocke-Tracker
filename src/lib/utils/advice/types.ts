import charts from '$lib/data/charts.json'

type Chart = Record<string, Record<string, number>>

/**
 * attacker > defender > multiplier, for the game being played. Neutral pairs are left out.
 * Games differ: no Fairy before gen 6, Steel resisting Ghost and Dark until gen 5, the gen 1 chart.
 */
export let typeAdvMap: Chart = charts[6]
export const setChart = (chart?: Chart | string) => {
  typeAdvMap = (typeof chart === 'object' ? chart : charts[chart ?? '6']) ?? charts[6]
}

const weakness = (type) => {
  return Object.entries(typeAdvMap)
    .filter(([, dmgMod]) => typeof dmgMod[type] !== 'undefined')
    .map(([t, dmgMod]) => [t, dmgMod[type]])
    .reduce((acc, [t, dmgMod]) => ({ ...acc, [t]: dmgMod }), {})
}

export const weaknesses = (t1, t2) => {
  if (!t2) return weakness(t1)

  const w1 = weakness(t1)
  const w2 = weakness(t2)

  return Object.entries(w1).reduce((acc, [t, dmgMod]) => {
    const mod = (typeof acc[t] === 'undefined' ? 1 : acc[t]) * dmgMod

    if (mod === 1) {
      delete acc[t]
      return acc
    }

    return { ...acc, [t]: mod }
  }, w2)
}

export const pivotWeaknesses = (...types: string[]) => {
    const [t1, t2] = types
  return Object.entries(weaknesses(t1, t2)).reduce(
    (acc, [t, mod]) => ({
      ...acc,
      [mod]: (acc[mod] || []).concat(t)
    }),
    {}
  )
}
