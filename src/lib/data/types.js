import { Expanded as Games } from './games.js'

export const types = [
  'normal', 'fire', 'water',
  'grass', 'electric', 'ice', 'fighting',
  'poison', 'ground', 'flying', 'fairy', 'steel',
  'dragon', 'dark', 'ghost', 'rock', 'psychic', 'bug', '???'
]

const nonCanonTypes = ['???']
export const canonTypes = types.filter(i => !nonCanonTypes.includes(i))

/** The types that exist in one game: no Fairy before gen 6 (unless the hack adds it), no Dark or Steel in gen 1. */
export const typesFor = (game) => {
  const { gen = 9, fairy = true } = Games[game]?.typing || {}
  return canonTypes.filter((t) => (fairy || t !== 'fairy') && (gen > 1 || !['dark', 'steel'].includes(t)))
}
export const chartFor = (game) => {
  const t = Games[game]?.typing
  return t?.table || t?.chart
}
