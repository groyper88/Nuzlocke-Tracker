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

/** The routes that only open after the next gym, and who that is. Games without split data are cut at each gym leader. */
export const laterRoutes = (route = [], data = {}) => {
  let n = 0
  const list = route.some((r) => r.split !== undefined) ? route : route.map((r) => {
    const ends = r.type === 'gym' && r.group === 'gym-leader'
    return { ...r, ends, split: ends ? n++ : n }
  })
  const now = currentSplit(list, data)
  const names = (open) => list.filter((r) => r.type === 'route' && r.split <= now === open).map((r) => r.name)
  const open = new Set(names(true))
  return { boss: list.find((r) => r.ends && r.split === now)?.boss, names: new Set(names(false).filter((x) => !open.has(x))) }
}

/** Everything a route can give, what is open now first */
export const allEncounters = (route) => (route.encounters || []).concat(...(route.unlocks || []).map((u) => u.encounters))

/** What the dropdown says next to a Pokémon: how it is met when not by walking, and when it opens if it has not yet */
export const encounterNotes = (route, split) => {
  const how = Object.fromEntries(Object.entries(route.how || {}).map(([id, m]) => [id, { text: methodName(m) }]))
  for (const u of (route.unlocks || []).filter((u) => u.split > split))
    for (const id of u.encounters) how[id] = { text: [how[id]?.text, u.opens].filter(Boolean).join(', '), closed: true, split: u.split }
  return how
}

/** Catches saved when an area's static and gift Pokémon had rows of their own, as rows after that area's one row */
export const withOldRows = (route, data = {}) => {
  const names = new Set(route.map((r) => r.name))
  const old = Object.keys(data).filter((k) => /^.+ \((static|gift|fossil|egg|trade|Game Corner|special|raid)\)( 2)*$/.test(k) && data[k]?.pokemon && !names.has(k))
  if (!old.length) return route
  const areaOf = (k) => k.replace(/ \([^()]*\)( 2)*$/, '')
  const rows = (keys) => keys.map((name) => ({ type: 'route', name, encounters: [], old: true }))
  return route
    .flatMap((r) => (r.type === 'route' ? [r, ...rows(old.filter((k) => areaOf(k) === r.name))] : [r]))
    .concat(rows(old.filter((k) => !names.has(areaOf(k)))))
}

const METHODS = {
  walk: 'Walking', surf: 'Surfing', 'old-rod': 'Old Rod', 'good-rod': 'Good Rod', 'super-rod': 'Super Rod',
  'rock-smash': 'Rock Smash', headbutt: 'Headbutt', honey: 'Honey tree', gift: 'Gift', starter: 'Starter',
  static: 'Static', fossil: 'Fossil', egg: 'Egg', trade: 'Trade', 'game-corner': 'Game Corner', raid: 'Raid', other: 'Special'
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
