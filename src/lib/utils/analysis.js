import { typesFor } from '$lib/data/types'
import { moveResistance } from '$utils/advice/advisor-types'

/** Which attacking types a box resists or is weak to, and which types to catch to close the gaps. */
export const analyse = (box, game) => {
  const types = typesFor(game)
  const analysis = types.map((atk) => [
    atk,
    box.reduce((acc, { types }) => {
      const it = moveResistance(atk, types)
      const id = it < 1 ? 'resist' : it > 1 ? 'weak' : 'neutral'
      return { ...acc, [id]: (acc[id] || 0) + 1 }
    }, {})
  ])

  const gaps = analysis.filter(([, { resist }]) => !resist).map(([type]) => type)
  const suggestions = types
    .map((t) => [t, gaps.filter((atk) => moveResistance(atk, [t]) < 1).length])
    .filter(([, n]) => n > 0)
    .sort(([, a], [, b]) => b - a)
    .map(([t]) => t)

  return { analysis, suggestions }
}
