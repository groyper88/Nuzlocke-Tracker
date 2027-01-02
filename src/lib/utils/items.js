/** The list of items worth going back for, and which of them a run has. */

const SHOP = /\bshops?\b|\bmart\b|department store|game corner|\bprize|exchange|merchant|\bBP\b|\bcoins\b|[$₽]\s?\d|vending|\bsold\b|\bbuy\b/i
const FREE = /\b(roof|given|gives?|hidden|on the ground|hideout)\b/i
/** Things a shop sells can be bought at any time, so nobody misses them. */
export const isBought = (i) => i.kind === 'mart' || (SHOP.test(i.how || '') && !FREE.test(i.how || ''))

/** Names one item of a game's list, also after the list is rebuilt. */
export const itemKey = (i) => [i.from, i.area, i.item.toLowerCase(), i.how].join('|')

const bit = (bytes, n) => ((bytes[n >> 3] ?? 0) >> (n & 7)) & 1

/**
 * What the running game says: which items of the list were taken, and how many badges there are.
 * table: static/api/items/<game>.json (made by scripts/collect/item_flags). flags: { at, bytes, more, badges? } out of the game's memory; a table without `badges` is of a DS game, where the link counts them.
 * Null when the flags are not where this game has them, so that nothing is ever ticked by mistake.
 */
export const takenItems = (table, flags) => {
  if (!table || !flags) return null
  const from = table.at - flags.at, last = Math.max(...Object.values(table.items).flatMap((f) => (Array.isArray(f) ? f.slice(1) : f)).filter((n) => n < (table.ext ?? Infinity)))
  if ((table.badges === undefined) !== (flags.badges !== undefined) || from < 0 || from + (last >> 3) >= flags.bytes.length || (table.ext && !flags.more)) return null
  const set = (n) => (table.ext && n >= table.ext ? bit(flags.more, n - table.ext) : bit(flags.bytes.subarray(from), n))
  // [2, 40, 41, 42] is the second of three things alike: taken once two of their flags are set
  const has = (f) => (Array.isArray(f) ? f.slice(1).filter(set).length >= f[0] : !!set(f))
  return {
    got: Object.keys(table.items).filter((k) => has(table.items[k])),
    badges: flags.badges ?? [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => set(table.badges + i)).length
  }
}

/** The run's own notes: `got` and `badges` come from the game, `hand` is what the player ticked (true) or unticked (false). */
export const emptyItems = { got: [], hand: {}, badges: 0 }

/** What changes in the save after a look at the game, or null. */
export const noteTaken = (save, taken) => {
  if (!taken) return null
  const old = { ...emptyItems, ...save.__items }, same = old.live && old.badges === taken.badges && old.got.length === taken.got.length && old.got.every((k, i) => k === taken.got[i])
  return same ? null : { __items: { ...old, ...taken, live: true } }
}
export const tick = (save, key) => {
  const old = { ...emptyItems, ...save.__items }, now = old.hand[key] ?? old.got.includes(key), hand = { ...old.hand }
  if (now !== old.got.includes(key)) delete hand[key] // back to what the game says
  else hand[key] = !now
  return { __items: { ...old, hand } }
}

/**
 * The list cut at each gym: [{ id, name, boss, state: 'past' | 'now' | 'later', items, left }]. What is left of a past split was missed.
 * now: the split the run is in, by the bosses marked as beaten; the game's own badges can only move it further.
 */
export const trackItems = (guide, save, now = 0) => {
  const notes = { ...emptyItems, ...save?.__items }, got = new Set(notes.got)
  const gyms = guide.splits.flatMap((s, i) => (s.badge ? [i] : []))
  const at = Math.max(now, notes.badges ? (gyms[notes.badges - 1] ?? -1) + 1 : 0)
  return guide.splits.map((s, i) => {
    const items = (s.items || []).filter((x) => !x.loose && x.confidence !== 'unverified').map((x) => ({ ...x, got: notes.hand[x.key] ?? got.has(x.key) }))
    return { id: s.id, name: s.name, boss: s.boss, state: i < at ? 'past' : i === at ? 'now' : 'later', items, left: items.filter((x) => !x.got) }
  })
}
