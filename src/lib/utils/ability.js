/** `slots` is one list of choices per ability slot: [["Overgrow","Chlorophyll"]], or four lists in Elite Redux. */
export const choicesOf = (slots = []) => [...new Set(slots?.[0] || [])]
/** Abilities a Pokémon always has next to the chosen one (Elite Redux innates). */
export const innatesOf = (slots = []) => (slots || []).slice(1).map((s) => s[0]).filter((i) => i)

/** Evolving keeps the ability slot, so the new ability is the one in the same position. */
export const evolveAbility = (ability, from = [], to = []) => {
  const [a, b] = [choicesOf(from), choicesOf(to)]
  if (!ability || !b.length) return ability
  if (b.includes(ability)) return ability
  const i = a.indexOf(ability)
  return i < 0 ? ability : b[i] || b[0]
}
