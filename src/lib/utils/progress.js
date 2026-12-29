/**
 * How far a run has got through a game's splits, from what the player has already recorded:
 * a beaten boss that ends a split opens the next one, and a Pokémon caught in a later split means they are there.
 */
export const currentSplit = (route = [], data = {}) => {
  const beaten = new Set((data?.__teams || []).map((t) => t.id))
  return route.reduce((acc, r) => {
    if (r.ends && beaten.has(r.value)) return Math.max(acc, r.split + 1)
    if (r.type === 'gym' && beaten.has(r.value)) return Math.max(acc, r.split ?? 0)
    if (r.type === 'route' && data?.[r.name]?.pokemon && data[r.name].status) return Math.max(acc, r.split ?? 0)
    return acc
  }, 0)
}

/** What can be met at a route now: its own split's Pokémon, plus whatever later splits have opened since. */
export const openEncounters = (route, split) =>
  (route.encounters || []).concat(...(route.unlocks || []).filter((u) => u.split <= split).map((u) => u.encounters))

const METHODS = {
  walk: 'Walking', surf: 'Surfing', 'old-rod': 'Old Rod', 'good-rod': 'Good Rod', 'super-rod': 'Super Rod',
  'rock-smash': 'Rock Smash', headbutt: 'Headbutt', honey: 'Honey tree', gift: 'Gift', starter: 'Starter',
  static: 'Static', fossil: 'Fossil', egg: 'Egg', trade: 'Trade', 'game-corner': 'Game Corner', raid: 'Raid', other: 'Other'
}
export const methodName = (m) => METHODS[m] || m

/** For games that only have a route list: the same view, cut at each gym, without items or methods. */
export const guideFromRoute = (route = []) => {
  const splits = []
  let areas = []
  const close = (boss, name) => {
    if (areas.length) splits.push({ id: boss || 'rest', name, boss, areas, items: [] })
    areas = []
  }
  for (const r of route) {
    if (r.type === 'route' && r.encounters?.length)
      areas.push({ name: r.name, pools: [{ mons: r.encounters.map((id) => ({ id })) }] })
    if (r.type === 'gym' && r.group === 'gym-leader') close(r.value, `Before ${r.boss}`)
  }
  close(null, 'After the last gym')
  return { splits, partial: true }
}
