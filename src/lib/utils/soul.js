/**
 * Soul-link runs played in Tetherwalk: turns its local feed (its docs/feed-api.md, v1) into pairs of Pokémon by area.
 * No Svelte and no browser here, so tests/soul.test.mjs can check it.
 */
export const norm = (s = '') => s.toLowerCase().replace(/♀/g, ' f').replace(/♂/g, ' m').normalize('NFD').replace(/[^a-z0-9]/g, '')
const DEAD = 5, CAPTURED = 1

/** Personality values of the player's own party: they tell one save from another. */
export const ownIds = (feed) => (feed?.me?.party || []).filter((m) => m.pid && !m.egg).map((m) => m.pid)

/** Whether the game open in Tetherwalk is the one this run belongs to */
export const isSameRun = (save, feed) => {
  const known = new Set([...(save.__soul?.ids || []), ...Object.values(save).map((p) => p?.personality)])
  return ownIds(feed).some((id) => known.has(id))
}

const half = (m, find) => (m?.name || m?.species ? { pokemon: find(m)?.alias || null, name: m.name || '', level: m.level, fallen: !!m.fallen } : null)
const member = (m, find) => ({
  pokemon: m.egg ? null : find(m)?.alias || null, name: m.egg ? 'Egg' : m.name, nickname: m.egg ? '' : m.nick, level: m.level, hp: m.hp, max: m.max,
  nature: m.nature || '', item: m.item_name || '', shiny: !!m.shiny, status: m.status || []
})
const side = (s, find) => ({ label: s.label, area: s.area, badges: s.badges, party: (s.party || []).map((m) => member(m, find)) })

/**
 * feed: a live answer of /api/state. save: the run. rows: the game's locations. find: a feed Pokémon > its dex entry.
 * Returns what to patch into the run: __soul, and the player's own encounters in areas that are still empty.
 * What the player wrote is kept, and nobody is marked dead here.
 */
export const applyFeed = ({ feed, save, rows, find }) => {
  const old = save.__soul || {}
  const byPlace = new Map(rows.map((r) => [norm(r.name), r.name]))
  const starters = new Set((rows.find((r) => r.name === 'Starter')?.encounters || []).map((e) => find({ name: e })?.evoline).filter((l) => l !== undefined))
  const pairs = new Map((old.pairs || []).map((p) => [p.area, p]))
  const changes = {}
  const party = (feed.me.party || []).filter((m) => !m.egg)

  for (const link of feed.links || []) {
    if (!link.area) continue
    const mine = find(link.me), was = pairs.get(link.area)
    // The game says a starter was met on the route where it was given; the tracker has a row of its own for it
    const isStarter = [link.me, link.partner].some((m) => m?.name && starters.has(find(m)?.evoline)) && byPlace.has('starter') && /^(route101|pallettown)$/.test(norm(link.area))
    const key = isStarter ? 'Starter' : byPlace.get(norm(link.area)) || null
    // A half that is missing now (partner offline, a Pokémon traded away) keeps what was last seen
    pairs.set(link.area, { area: link.area, key, me: half(link.me, find) || was?.me || null, partner: half(link.partner, find) || was?.partner || null })
    if (!key || !mine) continue

    const entry = save[key]
    const same = entry?.pokemon && find({ name: entry.pokemon })?.evoline === mine.evoline
    if (entry?.pokemon && (!same || entry.status === DEAD)) continue
    // The pairs carry no nickname, so the party member is only taken when it can be no other
    const twins = party.filter((m) => find(m)?.alias === mine.alias)
    const linked = feed.links.filter((l) => find(l.me)?.alias === mine.alias)
    const m = twins.length === 1 && linked.length === 1 && (entry?.personality === undefined || entry.personality === twins[0].pid) ? twins[0] : null
    const next = {
      ...entry, id: entry?.id ?? rows.find((r) => r.name === key).id, pokemon: mine.alias, location: entry?.location || key,
      status: entry?.pokemon && entry.status ? entry.status : CAPTURED,
      ...(m ? { level: m.level, personality: m.pid, ...(m.nick && norm(m.nick) !== norm(m.name) ? { nickname: m.nick } : {}), ...(m.nature ? { nature: m.nature.toLowerCase() } : {}) } : {})
    }
    if (JSON.stringify(next) !== JSON.stringify(entry)) changes[key] = next
  }

  const soul = {
    ids: [...new Set([...(old.ids || []), ...ownIds(feed)])],
    rules: !!(feed.challenge?.soul_link || feed.challenge?.permadeath),
    me: side(feed.me, find),
    partner: feed.partner?.party ? side(feed.partner, find) : old.partner || null,
    pairs: [...pairs.values()]
  }
  if (JSON.stringify(soul) !== JSON.stringify(old)) changes.__soul = soul
  return changes
}

/**
 * How a pair is doing: 'lost' (one half is dead), 'down' (one half is at 0 HP, but Tetherwalk's own death rules are off, so it may
 * only have fainted), 'waiting' (one half is still missing) or 'alive'. Dead in the tracker counts as dead.
 */
export const pairState = (pair, save, rules) => {
  const dead = pair.key && save[pair.key]?.status === DEAD
  if (dead || (rules && (pair.me?.fallen || pair.partner?.fallen))) return 'lost'
  if (pair.me?.fallen || pair.partner?.fallen) return 'down'
  return pair.me && pair.partner ? 'alive' : 'waiting'
}

/** Pairs where someone fell but the player's own Pokémon is not marked dead yet */
export const toBury = (save) =>
  (save.__soul?.pairs || []).filter((p) => p.key && p.me && (p.me.fallen || p.partner?.fallen) && save[p.key]?.pokemon && save[p.key].status !== DEAD)
