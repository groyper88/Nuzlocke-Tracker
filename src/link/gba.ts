/** Learns how a Game Boy Advance game stores its data, by comparing the tables found in the cartridge with the official games. */
import { FIRST, FIRST_NAME, MARIOMON } from './mariomon.ts'
import { RED_COUNT, RED_FORMS, RED_LAST } from './radicalred.ts'
import type { GameMove, GameSpecies } from './types.ts'

export interface DexTables {
  species: [slug: string, base: string, types: string, stats: number[], abilities: string[], growth: number | null][]
  moves: [slug: string, type: string, power: number, accuracy: number, pp: number, category: string, priority: number][]
  abilities: string[]
  items: string[]
}
export interface RomTables { names: Record<'species' | 'moves' | 'abilities' | 'items', string | null> & { places?: string | null }; stats: Rows | null; movedata: Rows | null }
interface Rows { size: number; d: string }
export interface GbaGame {
  /** Place names by number, when the game has its own. FireRed's list starts at 88. */
  places: string[] | null
  species: (string | null)[]; moves: (string | null)[]; abilities: (string | null)[]; items: (string | null)[]
  type: (n: number) => string | undefined
  /** hp, atk, def, spe, spa, spd */
  stats: (species: number) => number[] | null
  growth: (species: number) => number | null
  /** The ability slots. Hidden ones come last. */
  slots: (species: number) => (string | null)[]
  /** Elite Redux: abilities every one of this species has on top of its own. */
  innates: (species: number) => string[]
  /** Bytes per ability number. Later hacks need two. */
  wide: boolean
  /** Complete Fire Red Upgrade hacks keep the hidden ability apart. */
  hiddenApart: boolean
  gameMoves: Record<string, GameMove> | null
  gameSpecies: Record<string, GameSpecies>
}

const bytes = (s: string) => { const o = new Uint8Array(s.length >> 1); for (let i = 0; i < o.length; i++) o[i] = parseInt(s.substr(i * 2, 2), 16); return o }
export const plain = (s: string) => s.toLowerCase().replace(/♀/g, 'f').replace(/♂/g, 'm').normalize('NFD').replace(/[^a-z0-9]/g, '')
const kebab = (s: string) => s.toLowerCase().replace(/♀/g, '-f').replace(/♂/g, '-m').normalize('NFD').replace(/[\u0300-\u036f'’.:,]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const OLD_NAMES: Record<string, string> = { faintattack: 'feint-attack', hijumpkick: 'high-jump-kick', smellingsalt: 'smelling-salts', vicegrip: 'vise-grip', softboiled: 'soft-boiled', parlyzheal: 'paralyze-heal', itemfinder: 'dowsing-machine', nidoranf: 'nidoran-f', nidoranm: 'nidoran-m' }

function namesOf(hex: string, chars: Record<string, string>): string[] {
  const out: string[] = [], d = bytes(hex)
  let s = ''
  for (const v of d) { if (v === 0xff) { out.push(s); s = '' } else s += chars[v] ?? '?' }
  return out
}
/** Ability names that hacks cut or merge to fit. */
const SHORT: Record<string, string> = { electrosurge: 'electric-surge', 'neutralize-gas': 'neutralizing-gas', 'gorilla-tactx': 'gorilla-tactics', gorillatactx: 'gorilla-tactics', 'valiant-shield': 'dauntless-shield', 'odd-medicine': 'curious-medicine' }
/** Game text to the app's names. The games shorten long names, e.g. "Crabominbl". */
function matcher(known: string[]) {
  const exact = new Map(known.map((k) => [plain(k), k]))
  const inside = (short: string, long: string) => { let i = 0; for (const c of long) if (c === short[i]) i++; return i === short.length }
  return (text: string): string | null => {
    const p = plain(text)
    if (!p || /^\?/.test(text)) return null
    // New Generations: a Hidden Power for one type
    const hidden = /^HP ([A-Z][a-z]+)$/i.exec(text)
    if (hidden) return `hidden-power-${hidden[1].toLowerCase()}`
    const hit = exact.get(p) ?? OLD_NAMES[p]
    if (hit) return hit
    if (p.length >= 9) {
      const near = [...exact.keys()].filter((k) => k[0] === p[0] && k.length > p.length && k.length <= p.length + 6 && inside(p, k))
      if (near.length === 1) return exact.get(near[0])!
    }
    return kebab(text) || null
  }
}

/** Letters two names have in common, in order. */
function shared(a: string, b: string): number {
  let row = new Array(b.length + 1).fill(0)
  for (const x of a) { const next = [0]; for (let j = 0; j < b.length; j++) next.push(x === b[j] ? row[j] + 1 : Math.max(row[j + 1], next[j])); row = next }
  return row[b.length]
}
/** Moves some hacks keep once per type under one name. */
const PER_TYPE = ['hidden-power', 'weather-ball']
/** Where a number sits inside a row: byte, shift, width in bits. */
interface Field { at: number; shift: number; bits: number }
const get = (d: Uint8Array, row: number, f: Field) => {
  const at = row + f.at
  return (((d[at] | (d[at + 1] << 8) | (d[at + 2] << 16) | (d[at + 3] << 24)) >>> f.shift) & ((1 << f.bits) - 1)) >>> 0
}
function* fields(size: number, widths: number[]): Generator<Field> {
  for (const bits of widths) for (let at = 0; at + Math.ceil(bits / 8) <= size; at++) {
    if (bits === 8) yield { at, shift: 0, bits }
    else for (let shift = 0; shift < 8; shift++) yield { at, shift, bits }
  }
}
/** The place whose numbers agree with the official ones most often. Earlier candidates win a tie. */
function best(size: number, widths: number[], score: (f: Field) => number): { f: Field; hits: number } {
  let top = { f: { at: 0, shift: 0, bits: 8 }, hits: -1 }
  for (const f of fields(size, widths)) { const hits = score(f); if (hits > top.hits) top = { f, hits } }
  return top
}

let last: { key: string[]; game: GbaGame } | null = null
export function learn(rom: RomTables, chars: Record<string, string>, dex: DexTables): GbaGame | null {
  if (!rom.names.species || !rom.names.moves || !rom.stats) return null
  const key = [rom.names.species, rom.names.moves, rom.names.abilities ?? '', rom.names.items ?? '', rom.stats.d, rom.movedata?.d ?? '']
  if (last && last.key.every((k, i) => k === key[i])) return last.game
  const list = (k: 'species' | 'moves' | 'abilities' | 'items', known: string[]) => { const m = matcher(known); return rom.names[k] ? namesOf(rom.names[k]!, chars).map((s, i) => (i ? m(s) : null)) : [] }
  const moves = list('moves', dex.moves.map((m) => m[0])), abilities = list('abilities', dex.abilities).map((a) => (a && SHORT[a]) ?? a), items = list('items', dex.items)
  const plainSpecies = list('species', [...new Set(dex.species.map((s) => s[1]))])
  if (namesOf(rom.names.species, chars)[FIRST] === FIRST_NAME) MARIOMON.forEach((id, i) => { if (plainSpecies[FIRST + i]) plainSpecies[FIRST + i] = id })

  const S = bytes(rom.stats.d), size = rom.stats.size, count = Math.floor(S.length / size)
  const byBase = new Map<string, DexTables['species']>()
  for (const s of dex.species) byBase.set(s[1], [...(byBase.get(s[1]) ?? []), s])
  // Rows of ordinary Pokemon we know, used to learn everything else.
  const known: { row: number; e: DexTables['species'][0] }[] = [], done = new Set<string>()
  plainSpecies.forEach((s, i) => { const e = s && byBase.get(s)?.[0]; if (e && i < count && !done.has(s!)) { done.add(s!); known.push({ row: i * size, e }) } })

  // New Generations wrote Psyduck and Golduck over each other. Two neighbours that each have exactly the other's official numbers are swapped back.
  const off = (row: number, e: DexTables['species'][0]) => e[3].reduce((n, v, j) => n + Math.abs(v - S[row * size + j]), 0)
  for (let i = 1; i + 1 < Math.min(count, plainSpecies.length); i++) {
    const [a, b] = [plainSpecies[i], plainSpecies[i + 1]], x = a && byBase.get(a)?.[0], y = b && byBase.get(b)?.[0]
    if (a && b && x && y && off(i, x) > 100 && off(i + 1, y) > 100 && off(i, y) + off(i + 1, x) <= 50) { plainSpecies[i] = b; plainSpecies[i + 1] = a }
  }

  // Type numbers: hacks add types and sometimes move them all, so take what the known Pokemon say.
  const votes = new Map<number, Map<string, number>>()
  const vote = (n: number, t: string) => { const m = votes.get(n) ?? new Map(); m.set(t, (m.get(t) ?? 0) + 1); votes.set(n, m) }
  for (const { row, e } of known) {
    const [a, b] = [S[row + 6], S[row + 7]], t = e[2].split('/')
    if (a === b && t.length === 1) vote(a, t[0])
    else if (a !== b && t.length === 2) { vote(a, t[0]); vote(b, t[1]) }
  }
  const types = new Map([...votes].map(([n, m]) => { const [t, c] = [...m].sort((x, y) => y[1] - x[1])[0]; return [n, c >= 2 ? t : undefined] as const }))
  const type = (n: number) => types.get(n)

  const near = known.filter(({ e }) => e[5] !== null)
  const grow = best(Math.min(size, 40), [8], (f) => (f.at < 8 ? -1 : near.filter(({ row, e }) => get(S, row, f) === e[5]).length))
  const growth = grow.hits > near.length * 0.6 ? grow.f : null

  const slotScore = (at: number, wide: boolean, which: (a: string[]) => string[]) => known.filter(({ row, e }) => { const n = S[row + at] | (wide ? S[row + at + 1] << 8 : 0), a = n && abilities[n]; return a && which(e[4]).includes(a) }).length
  const open = (a: string[]) => a.filter((x) => x[0] !== '*'), hidden = (a: string[]) => a.filter((x) => x[0] === '*').map((x) => x.slice(1))
  let slot = { at: 22, wide: false, hits: -1 }
  for (let at = 8; at <= 30; at++) {
    const one = slotScore(at, false, open), two = at % 2 ? -1 : slotScore(at, true, open), wide = two > one * 0.9
    if (Math.max(one, two) > slot.hits) slot = { at, wide, hits: wide ? two : one }
  }
  const hiddenApart = !slot.wide && size >= 28 && slotScore(26, false, hidden) > known.length * 0.25
  const abilityAt = (row: number, at: number) => abilities[S[row + at] | (slot.wide ? S[row + at + 1] << 8 : 0)] ?? null
  const inRange = (n: number) => n >= 0 && n < count
  const slots = (n: number): (string | null)[] => {
    if (!inRange(n)) return []
    const r = n * size
    if (slot.wide) return [0, 2, 4].map((o) => abilityAt(r, slot.at + o))
    return [abilityAt(r, slot.at), abilityAt(r, slot.at + 1), ...(hiddenApart ? [abilityAt(r, 26)] : [])]
  }
  const extra = slot.at + 10
  const has = (row: number) => [0, 2, 4].map((o) => S[row + extra + o] | (S[row + extra + o + 1] << 8))
  const innate = slot.wide && size >= extra + 6 && new Set(known.map(({ row }) => has(row)[0])).size > 40 && known.filter(({ row }) => { const v = has(row); return v[0] > 0 && v[1] + v[2] > 0 && v.every((n) => !n || abilities[n]) }).length > known.length * 0.8

  // Forms share one name. Types and stats tell them apart.
  const species = plainSpecies.map((s, i) => {
    const forms = s ? byBase.get(s) : null
    if (!s || !forms || !inRange(i) || forms.length === 1) return s
    const r = i * size, t = [type(S[r + 6]), type(S[r + 7])]
    let top = forms[0], low = Infinity
    forms.forEach((e, k) => {
      const own = e[2].split('/'), shared = own.some((x) => t.includes(x)), same = own.every((x) => t.includes(x)) && t.every((x) => !x || own.includes(x))
      const off = (same ? 0 : shared && (!k || plainSpecies.indexOf(s) < i) ? 20 : 60) + (k ? 1 : 0) + e[3].reduce((n, v, j) => n + Math.abs(v - S[r + j]), 0)
      if (off < low) { low = off; top = e }
    })
    return top[0]
  })
  if (species.length === RED_COUNT && species[RED_COUNT - 1] === RED_LAST) for (const [n, id] of Object.entries(RED_FORMS)) species[+n] = id

  let gameMoves: GbaGame['gameMoves'] = null
  if (rom.movedata) {
    const M = bytes(rom.movedata.d), z = rom.movedata.size, official = new Map(dex.moves.map((m) => [m[0], m]))
    const ref = moves.map((s, i) => ({ row: i * z, m: s ? official.get(s)! : undefined! })).filter((x) => x.m && x.row + z <= M.length).slice(0, 350)
    const fit = (widths: number[], ok: (v: number, m: DexTables['moves'][0]) => boolean, rows = ref) => { const b = best(z, widths, (f) => rows.filter((x) => ok(get(M, x.row, f), x.m)).length); return { ...b, share: b.hits / (rows.length || 1) } }
    const hits = ref.filter((x) => x.m[2] > 1)
    const power = fit([8, 9], (v, m) => v === m[2], hits), kind = fit([8, 5], (v, m) => type(v) === m[1])
    const acc = fit([8, 7], (v, m) => v === m[3], ref.filter((x) => x.m[3])), pp = fit([8], (v, m) => v === m[4])
    const fast = ref.filter((x) => x.m[6] !== 0)
    const signed = (v: number, bits: number) => (v >= 1 << (bits - 1) ? v - (1 << bits) : v)
    // The exact priorities changed between generations; which moves go first or last mostly did not. The exact number counts extra,
    // or a field read one bit too high (every value halved) would pass in a hack that changed many of them.
    const prio = [8, 4].map((bits) => { const b = best(z, [bits], (f) => ref.reduce((n, x) => { const v = signed(get(M, x.row, f), bits), s = Math.sign(v); return n + (s === Math.sign(x.m[6]) ? (s ? (v === x.m[6] ? 3 : 1) : 0) : -1) }, 0)); return { ...b, share: b.hits / (fast.length || 1) } }).reduce((a, b) => (b.hits > a.hits ? b : a))
    // Physical, special or status: learn which number means which, and only believe it when nearly every move agrees.
    const CATS = ['Physical', 'Special', 'Status'] as const
    let cat: { f: Field; map: (typeof CATS)[number][]; hits: number } | null = null
    for (const f of fields(z, [2])) {
      const tally = [0, 1, 2, 3].map(() => [0, 0, 0])
      for (const x of ref) tally[get(M, x.row, f)][CATS.indexOf(x.m[5] as any)]++
      const map = tally.map((t) => CATS[t.indexOf(Math.max(...t))]), n = tally.reduce((s, t) => s + Math.max(...t), 0)
      if (new Set(map.filter((_, i) => tally[i].some((v) => v > 2))).size === 3 && n > (cat?.hits ?? ref.length * 0.75)) cat = { f, map, hits: n }
    }
    if (power.share > 0.35 && kind.share > 0.6 && acc.share > 0.4) {
      gameMoves = {}
      const copies = (s: string | null) => moves.filter((x) => x === s).length, perType = PER_TYPE.filter((s) => copies(s) > 1)
      for (let n = 1; n < moves.length && (n + 1) * z <= M.length; n++) {
        const r = n * z, t = type(get(M, r, kind.f)), a = get(M, r, acc.f)
        if (t && t !== 'Normal' && perType.includes(moves[n]!)) moves[n] += '-' + t.toLowerCase()
        const id = moves[n]
        if (!id || !t || gameMoves[id]) continue
        const p = get(M, r, prio.f)
        gameMoves[id] = { type: t, power: get(M, r, power.f), accuracy: a > 100 ? null : a || null, pp: get(M, r, pp.f), priority: prio.share > 0.3 ? signed(p, prio.f.bits) : 0, category: cat ? cat.map[get(M, r, cat.f)] : null }
      }
    }
  }
  if (gameMoves) {
    // Hacks shorten or reword newer names to fit, e.g. "Magic Shine" for Dazzling Gleam. Match those by type, category, power and shared letters.
    const official = new Map(dex.moves.map((m) => [m[0], m])), missing = dex.moves.filter((m) => !gameMoves![m[0]])
    moves.forEach((id, n) => {
      const got = id ? gameMoves![id] : null
      if (!id || !got || official.has(id)) return
      const p = plain(id), rank = missing.filter((m) => m[1] === got.type && (!got.category || got.category === m[5]) && Math.abs(m[2] - got.power) <= 20)
        .map((m) => ({ m, s: shared(p, plain(m[0])) / Math.max(p.length, plain(m[0]).length * 0.8) + (m[2] === got.power ? 0.05 : 0) + (m[4] === got.pp ? 0.05 : 0) })).sort((a, b) => b.s - a.s)
      if (rank[0]?.s > 0.55 && rank[0].s - (rank[1]?.s ?? 0) > 0.08) { moves[n] = rank[0].m[0]; delete gameMoves![id]; gameMoves![rank[0].m[0]] = got }
    })
  }
  const innates = (n: number) => (innate && inRange(n) ? has(n * size).map((v) => (v ? abilities[v] : null)).filter((x): x is string => !!x) : [])
  const stats = (n: number) => (inRange(n) ? [...S.subarray(n * size, n * size + 6)] : null)
  const gameSpecies: GbaGame['gameSpecies'] = {}
  species.forEach((id, n) => {
    if (!id || !inRange(n) || gameSpecies[id]) return
    const [hp, atk, def, spe, spa, spd] = stats(n)!, r = n * size
    gameSpecies[id] = {
      types: [...new Set([type(S[r + 6]), type(S[r + 7])].filter((x): x is string => !!x))], baseStats: { hp, atk, def, spa, spd, spe },
      abilities: [...new Set([...slots(n), ...innates(n)].filter((x): x is string => !!x))]
    }
  })
  const game: GbaGame = { places: rom.names.places ? namesOf(rom.names.places, chars) : null, species, moves, abilities, items, type, stats, growth: (n) => (growth && inRange(n) ? get(S, n * size, growth) : null), slots, innates, wide: slot.wide, hiddenApart, gameMoves, gameSpecies }
  last = { key, game }
  return game
}
