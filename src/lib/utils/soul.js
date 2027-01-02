/**
 * Soul-link runs played in Tetherwalk: turns its local feed (its docs/feed-api.md, v1) into pairs of Pokémon by area.
 * No Svelte and no browser here, so tests/soul.test.mjs can check it.
 */
import { nonnull } from './obj.js'
import { isHandout } from './starter.js'

export const norm = (s = '') => s.toLowerCase().replace(/♀/g, ' f').replace(/♂/g, ' m').normalize('NFD').replace(/[^a-z0-9]/g, '')
const DEAD = 5, CAPTURED = 1
const NATURES = 'bashful docile hardy quirky serious adamant brave lonely naughty bold impish lax relaxed modest mild quiet rash calm careful gentle sassy hasty jolly naive timid'.split(' ')

const BY_NUMBER = 'hardy lonely brave adamant naughty bold docile relaxed impish lax timid hasty serious jolly naive modest mild quiet bashful rash calm gentle sassy careful quirky'.split(' ')
/** Tetherwalk sends no nature for Radical Red, but the personality value says it. */
const natureOf = (m) => m?.nature || (m?.pid && !m.egg && m.name ? BY_NUMBER[m.pid % 25] : '')
/** Radical Red cuts names to ten letters by leaving some out ("Crabominbl"). The one name that fits, or null. */
export const shortened = (name, names) => {
  const p = norm(name)
  if (p.length < 8) return null
  const fits = names.filter((n) => { let i = 0; for (const c of n) if (c === p[i]) i++; return n[0] === p[0] && n.length > p.length && n.length <= p.length + 4 && i === p.length })
  return fits.length === 1 ? fits[0] : null
}

/** Personality values of the player's own party: they tell one save from another. */
export const ownIds = (feed) => (feed?.me?.party || []).filter((m) => m.pid && !m.egg).map((m) => m.pid)

/** Whether the game open in Tetherwalk is the one this run belongs to */
export const isSameRun = (save, feed) => {
  const known = new Set([...(save.__soul?.ids || []), ...Object.values(save).map((p) => p?.personality)])
  return ownIds(feed).some((id) => known.has(id))
}

const half = (m, find) => (m?.name || m?.species ? { pokemon: find(m)?.alias || null, name: m.name || '', level: m.level, fallen: !!m.fallen } : null)
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const member = (m, find) => ({
  pokemon: m.egg ? null : find(m)?.alias || null, name: m.egg ? 'Egg' : m.name, nickname: m.egg ? '' : m.nick, level: m.level, hp: m.hp, max: m.max,
  nature: capital(natureOf(m)), item: m.item_name || '', shiny: !!m.shiny, status: m.status || []
})
const side = (s, find) => ({ label: s.label, area: s.area, badges: s.badges, party: (s.party || []).map((m) => member(m, find)) })

/**
 * feed: a live answer of /api/state. save: the run. rows: the game's locations. find: a feed Pokémon > its dex entry.
 * Returns what to patch into the run: __soul, and the player's own encounters in areas that are still empty.
 * What the player wrote is kept, except that a fallen half takes the player's own Pokémon of that pair with it (see undoDeath).
 * own: the player's Pokémon from the save file (gen3-save.js), for what the feed leaves out.
 */
export const applyFeed = ({ feed, save, rows, find, own = [] }) => {
  const old = save.__soul || {}
  const byPlace = new Map(rows.map((r) => [norm(r.name), r.name]))
  const starters = new Set((rows.find((r) => r.name === 'Starter')?.encounters || []).map((e) => find({ name: e })?.evoline).filter((l) => l !== undefined))
  const pairs = new Map((old.pairs || []).map((p) => [p.area, p]))
  const changes = {}
  const party = (feed.me.party || []).filter((m) => !m.egg)

  for (const link of feed.links || []) {
    if (!link.area) continue
    const mine = find(link.me), was = pairs.get(link.area)
    // The game says a starter was met where it was given (Radical Red: "Oaks Lab"); the tracker has a row of its own for it.
    // The first pair of a run is the starter too when the tracker does not know its place, and while it is the only one, whatever it is.
    const unknown = !byPlace.has(norm(link.area)), first = link === feed.links[0]
    const isFamily = [link.me, link.partner].some((m) => m?.name && starters.has(find(m)?.evoline))
    const isStarter = byPlace.has('starter') && (was?.key === 'Starter' || (isFamily && (isHandout(link.area) || (first && unknown)))
      || (feed.links.length === 1 && party.length === 1 && (isHandout(link.area) || unknown)))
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
    // The save file does say where each one was met
    const family = own.filter((o) => find({ name: o.species })?.evoline === mine.evoline)
    const met = family.find((o) => o.pid === entry?.personality) || family.find((o) => norm(o.metLocation || '') === norm(link.area) && o.metLevel === link.me.level)
    const m = (met && party.find((x) => x.pid === met.pid)) || (!met && twins.length === 1 && linked.length === 1 && (entry?.personality === undefined || entry.personality === twins[0].pid) ? twins[0] : null)
    const known = met || (m && family.find((o) => o.pid === m.pid))
    const nick = m?.nick || known?.nickname, nature = [known?.nature, natureOf(m)].find((n) => NATURES.includes(n?.toLowerCase())), level = m?.level || known?.level || entry?.level
    // Radical Red gives some abilities one number and two names (Insomnia, Vital Spirit), so there the slot decides when the name does not
    const slots = mine.abilities?.[0] || []
    // Without empty values, as the encounter row writes them. Otherwise the two would overwrite each other for ever.
    const next = nonnull({
      ...entry, id: entry?.id ?? rows.find((r) => r.name === key).id, pokemon: mine.alias, location: entry?.location || key,
      status: entry?.pokemon && entry.status ? entry.status : CAPTURED,
      ...(m || known ? { personality: (m || known).pid } : {}), ...(level ? { level } : {}), ...(nature ? { nature: nature.toLowerCase() } : {}),
      ...(nick && ![norm(mine.name), norm(mine.alias), norm(known?.species)].includes(norm(nick)) ? { nickname: nick } : {}),
      ...(known ? { ivs: known.ivs, evs: known.evs, moves: known.moves, item: known.item, friendship: known.friendship, ...(slots.length ? { ability: (known.ability && slots.find((a) => norm(a) === norm(known.ability))) || slots[known.abilitySlot] || slots[0] } : {}) } : {})
    })
    if (JSON.stringify(next) !== JSON.stringify(entry)) changes[key] = next
  }

  // One falls, the other goes with it. What the player took back stays back until that pair is well again.
  const buried = { ...old.buried }, kept = []
  for (const p of pairs.values()) {
    const entry = changes[p.key] || save[p.key], fell = p.me?.fallen ? 'me' : p.partner?.fallen ? 'partner' : null
    if (!fell || !p.me || !entry?.pokemon) continue
    if (old.kept?.includes(p.area)) { kept.push(p.area); continue }
    if (entry.status === DEAD || find({ name: entry.pokemon })?.evoline !== find({ name: p.me.pokemon || p.me.name })?.evoline) continue
    const team = changes.__team || save.__team || []
    buried[p.key] = { area: p.area, status: entry.status, fell, team: team.includes(p.key), seen: false }
    changes[p.key] = { ...entry, status: DEAD }
    if (team.includes(p.key)) changes.__team = team.filter((k) => k !== p.key)
  }

  const soul = {
    ...old, buried, kept,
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

/** Takes back a death the tracker marked by itself. Returns what to patch into the run. */
export const undoDeath = (save, key) => {
  const { [key]: b, ...buried } = save.__soul?.buried || {}
  if (!b) return {}
  return {
    [key]: { ...save[key], status: b.status || CAPTURED },
    ...(b.team && (save.__team || []).length < 6 ? { __team: [...(save.__team || []), key] } : {}),
    __soul: { ...save.__soul, buried, kept: [...(save.__soul.kept || []), b.area] }
  }
}
/** The player has read the notes about deaths; undoing stays possible in the tab. */
export const noteDeaths = (save) =>
  ({ __soul: { ...save.__soul, buried: Object.fromEntries(Object.entries(save.__soul?.buried || {}).map(([k, b]) => [k, { ...b, seen: true }])) } })
/** Deaths the tracker marked, as long as they still stand */
export const deaths = (save) =>
  Object.entries(save.__soul?.buried || {}).filter(([k]) => save[k]?.pokemon && save[k].status === DEAD)
    .map(([key, b]) => ({ key, ...b, pair: (save.__soul.pairs || []).find((p) => p.key === key) }))

// What the two trackers tell each other ------------------------------------
const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe']
const text = (v, max = 40) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, '').slice(0, max) : '')
const int = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : null)
const spread = (o, max) => {
  const e = STATS.map((s) => [s, int(o?.[s], max)]).filter(([, v]) => v !== null)
  return e.length ? Object.fromEntries(e) : null
}
const card = (p, area, team) => ({
  area: text(area), pokemon: text(p.pokemon), nickname: text(p.nickname), nature: text(p.nature, 12), ability: text(p.ability), item: text(p.item),
  level: int(p.level, 100), friendship: int(p.friendship, 255), ivs: spread(p.ivs, 31), evs: spread(p.evs, 255), moves: (Array.isArray(p.moves) ? p.moves : []).slice(0, 4).map((m) => text(m)).filter(Boolean),
  shiny: p.status === 6 || p.shiny === true, dead: p.status === DEAD || p.dead === true, team: !!team
})
/** The player's own Pokémon, as the partner gets them. Nothing else of the run is sent. */
export const toShare = (save) => {
  const names = Object.fromEntries((save.__custom || []).map((c) => [c.id, c.name]))
  return JSON.stringify(Object.entries(save).filter(([k, p]) => !k.startsWith('__') && p?.pokemon && ![0, 4, 7, undefined].includes(p.status))
    .slice(0, 300).map(([k, p]) => card(p, names[k] || p.location || k, save.__team?.includes(k))))
}
/** Comes from another computer: only known fields of the right kind and size get through, and only Pokémon this game knows. */
export const fromShare = (json, find) => {
  let list
  try { list = JSON.parse(json) } catch { return null }
  if (!Array.isArray(list)) return null
  return list.slice(0, 300).map((p) => p && typeof p === 'object' && card(p, p.area, p.team === true)).filter((p) => p && p.pokemon)
    .map((p) => ({ ...p, pokemon: find({ name: p.pokemon })?.alias })).filter((p) => p.pokemon)
}
/** The partner's Pokémon for the Box: what their tracker sent, or else what Tetherwalk's feed says. */
export const partnerBox = (soul) => {
  if (soul?.box?.length) return soul.box
  const pairs = (soul?.pairs || []).filter((p) => p.partner?.pokemon), party = soul?.partner?.party || []
  const only = (list, alias) => (list.filter((x) => x.pokemon === alias).length === 1 ? list.find((x) => x.pokemon === alias) : null)
  const seen = new Set()
  const met = pairs.map(({ area, partner }) => {
    const m = pairs.filter((p) => p.partner.pokemon === partner.pokemon).length === 1 ? only(party, partner.pokemon) : null
    if (m) seen.add(m)
    return { area, pokemon: partner.pokemon, nickname: m?.nickname || '', nature: m?.nature || '', level: m?.level || null, item: m?.item || '', shiny: !!m?.shiny, dead: !!partner.fallen, team: !!m, moves: [] }
  })
  const rest = party.filter((m) => m.pokemon && !seen.has(m) && !met.some((x) => x.pokemon === m.pokemon))
  return met.concat(rest.map((m) => ({ area: '', pokemon: m.pokemon, nickname: m.nickname, nature: m.nature, level: m.level, item: m.item, shiny: m.shiny, dead: false, team: true, moves: [] })))
}
