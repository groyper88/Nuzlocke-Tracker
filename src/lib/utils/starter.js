/** Which Pokémon belongs in the tracker's "Starter" row. The games say a starter was met in an ordinary place, each in its own way. */
const norm = (s = '') => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')

/** Where the games hand out the first partner. In some of these places the same family can be had later too. */
const HANDOUT = /^(route101|littleroottown|pallettown|(professor)?oakslab(oratory)?|newbarktown|route201|lakeverity|veritylakefront|twinleaftown|nuvematown|aspertiacity|aquacordetown|ikitown)$/
export const isHandout = (place) => HANDOUT.test(norm(place))

/** Emerald Rogue calls it "First partner" */
export const starterRow = (rows) => rows.find((r) => ['Starter', 'First partner'].includes(r.name))

const offers = (r) => (r?.encounters || []).concat(Object.keys(r?.how || {}), (r?.unlocks || []).flatMap((u) => u.encounters))

/**
 * For the emulator link. family: a species name to its evolution line, or undefined.
 * alone: the game holds one Pokémon and the run has none from the game yet, so that one is the starter whatever it is (randomised games, for example).
 * Returns what mergeLinked wants: rank 0 = no starter, otherwise the lowest number is the likeliest.
 */
export const starterRule = ({ rows, family, skipped = [], alone = false }) => {
  const row = starterRow(rows)
  if (!row) return undefined
  const starters = new Set((row.encounters || []).map(family).filter((l) => l !== undefined))
  const same = (a, b) => family(a) !== undefined && family(a) === family(b)
  const rank = (l, area) => {
    if (skipped.includes(l.personality)) return 0
    const wild = offers(rows.find((r) => r.name === area)).some((e) => same(e, l.species))
    if (starters.has(family(l.species))) return !wild ? 1 : isHandout(l.metLocation) && l.metLevel <= 10 ? 2 : 0
    return alone && !wild && l.metLevel <= 15 ? 3 : 0
  }
  return { id: row.name, starters, same, rank }
}
