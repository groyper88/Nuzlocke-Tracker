/** Who moves first, and which moves have priority. Numbers come from the game's own data; nothing here changes the damage. */
import { Generations } from '@smogon/calc'
import { getFinalSpeed } from '@smogon/calc/dist/mechanics/util.js'
import { Field, Side } from '@smogon/calc'
import type { GameMove, SideState } from '../link/types.ts'
import { generationOf, toPokemon, type CalcGame, type CalcMon } from './damage.ts'

const norm = (s?: string | null) => (s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
export interface OrderField { weather?: string; sides?: [Partial<SideState>?, Partial<SideState>?] }
export interface Order {
  /** 0 or 1: who moves first when both use moves of the same priority, with the values entered. null for equal Speed. */
  first: 0 | 1 | null
  /** False when unknown Speed IVs could turn it around. */
  sure: boolean
  speeds: [number, number]
  /** Lowest and highest Speed with the IVs that are not known. */
  ranges: [[number, number], [number, number]]
  /** When one side's Speed IV alone decides: the lowest one with which it goes first. */
  need: { who: 0 | 1; iv: number } | null
  notes: string[]
}
export interface Priority { value: number; /** The move's own, before abilities. */ base: number; notes: string[] }

const WEATHER: Record<string, string> = { chlorophyll: 'Sun', swiftswim: 'Rain', sandrush: 'Sand', slushrush: 'Hail', icecleats: 'Hail' }
const FIRST_TURN = ['bullrush', 'quillrush', 'violentrush'], LAST = ['stall', 'atlas'], LAST_ITEMS = ['laggingtail', 'fullincense']
const LUCK: Record<string, string> = { quickclaw: 'Quick Claw', quickdraw: 'Quick Draw', custapberry: 'Custap Berry' }
const ONE_TYPE: Record<string, string> = { galewings: 'Flying', blazingsoul: 'Fire', flamingsoul: 'Fire', frozensoul: 'Ice', voltrush: 'Electric' }
const HEALING = 'absorb bitterblade bouncybubble drainingkiss drainpunch dreameater floralhealing gigadrain healingwish healorder healpulse hornleech junglehealing leechlife leechseed lifedew lunarblessing lunardance matchagotcha megadrain milkdrink moonlight morningsun oblivionwing paraboliccharge purify recover rest revivalblessing roost shoreup slackoff softboiled strengthsap swallow synthesis wish'.split(' ')
const BLOCK = ['dazzling', 'queenlymajesty', 'armortail']

const abilitiesOf = (m: CalcMon) => (m.abilities ?? []).map(norm)
const abilityName = (g: CalcGame, id: string) => g.dex.abilities[id]?.name ?? id
const describes = (g: CalcGame, id: string, re: RegExp) => re.test((g.dex.abilities[id] as { desc?: string } | undefined)?.desc ?? '')

function speedOf(g: CalcGame, m: CalcMon, iv: number | undefined, weather: string, tailwind: boolean, notes: Set<string>): number {
  const own = abilitiesOf(m), freed = own.some((a) => a === 'quickfeet' || a === 'lithe')
  const p = toPokemon(g, generationOf(g), { ...m, ...(iv === undefined ? {} : { ivs: { ...m.ivs, spe: iv } }), ...(freed ? { status: '' as const } : {}) }, undefined, '', new Set())
  let speed: number = getFinalSpeed(generationOf(g), p, new Field({}) as any, new Side({ isTailwind: tailwind }) as any)
  const times = (by: number) => (speed = Math.floor(speed * by))
  for (const a of own) {
    if (WEATHER[a] && WEATHER[a] === weather) times(describes(g, a, /1\.5/) ? 1.5 : 2)
    if (a === 'quickfeet' && m.status) times(1.5)
    if (a === 'lithe' && m.status) times(2)
    if (a === 'leadcoat') times(0.9)
    if (a === 'slowstart') { times(0.5); notes.add('Slow Start is counted: half Speed for its first five turns') }
    if (FIRST_TURN.includes(a)) { times(1.5); notes.add(`${abilityName(g, a)} is counted: it only helps on the first turn`) }
  }
  return speed
}

/** Who goes first between two Pokemon that use moves of the same priority. The first one is the player's. */
export function turnOrder(g: CalcGame, mons: [CalcMon, CalcMon], names: [string, string], f: OrderField = {}): Order {
  const notes = new Set<string>()
  const of = (i: 0 | 1, iv?: number) => speedOf(g, mons[i], iv, f.weather ?? '', !!f.sides?.[i]?.tailwind, notes)
  const range = (i: 0 | 1): [number, number] => {
    const m = mons[i]
    if (m.ivs?.spe !== undefined && m.ivs.spe !== null || !m.ivs && m.stats) { const s = of(i); return [s, s] }
    notes.add(`${names[i]}: Speed IV unknown, 31 used for the Speed shown`)
    return [of(i, 0), of(i, 31)]
  }
  const speeds: [number, number] = [of(0), of(1)], ranges: [[number, number], [number, number]] = [range(0), range(1)]
  mons.forEach((m, i) => {
    if (m.ivs || !m.stats) {
      if (m.evs?.spe === undefined || m.evs?.spe === null) notes.add(`${names[i]}: Speed EVs unknown, assumed 0`)
      if (!m.nature) notes.add(`${names[i]}: nature unknown, assumed neutral`)
    }
    for (const x of [...abilitiesOf(m), norm(m.item)]) if (LUCK[x]) notes.add(`${names[i]} sometimes goes first anyway (${LUCK[x]})`)
  })
  // Generations 1 to 3 raise the player's own Speed with a badge. The damage numbers leave badges out too.
  if (g.baseGen <= 3) notes.add(`In this game a gym badge makes your own Pokémon ${g.baseGen === 3 ? '10' : '12.5'}% faster, which is not counted`)
  notes.add('Trick Room reverses the order')

  const last = mons.map((m) => abilitiesOf(m).some((a) => LAST.includes(a)) || LAST_ITEMS.includes(norm(m.item)))
  if (last[0] !== last[1]) {
    const slow = last[0] ? 0 : 1
    notes.add(`${names[slow]} always moves last (${[...abilitiesOf(mons[slow]).filter((a) => LAST.includes(a)).map((a) => abilityName(g, a)), ...(LAST_ITEMS.includes(norm(mons[slow].item)) ? [Generations.get(9).items.get(norm(mons[slow].item) as any)?.name] : [])][0]})`)
    return { first: (1 - slow) as 0 | 1, sure: true, speeds, ranges, need: null, notes: [...notes] }
  }
  const first = speeds[0] === speeds[1] ? null : speeds[0] > speeds[1] ? 0 : 1
  const [a, b] = ranges, sure = a[0] > b[1] || b[0] > a[1] || (a[0] === a[1] && b[0] === b[1])
  let need: Order['need'] = null
  const open = ranges.map(([lo, hi]) => lo !== hi)
  if (!sure && open[0] !== open[1]) {
    const who = open[0] ? 0 : 1, goal = ranges[1 - who][0]
    for (let iv = 0; iv <= 31 && !need; iv++) if (of(who, iv) > goal) need = { who, iv }
  }
  return { first, sure, speeds, ranges, need, notes: [...notes] }
}

/** The priority of one move as this Pokemon uses it. */
export function priorityOf(g: CalcGame, user: CalcMon, target: CalcMon | null, moveId: string, gameMoves?: Record<string, GameMove> | null): Priority {
  const id = norm(moveId), listed = g.dex.moves[id], live = gameMoves && Object.entries(gameMoves).find(([k]) => norm(k) === id)?.[1]
  const base = live?.priority ?? listed?.priority ?? 0, notes: string[] = []
  let value = base
  if (!listed) return { value, base, notes }
  const type = live && live.type !== '???' ? live.type : listed.type
  const full = () => user.hp === undefined || user.hp >= (user.stats?.hp ?? toPokemon(g, generationOf(g), user, undefined, '', new Set()).rawStats.hp)
  for (const a of abilitiesOf(user)) {
    const up = (by: number) => { value += by; notes.push(`+${by} from ${abilityName(g, a)}`) }
    // Some games only give the boost at full HP; each game's own description says so
    const ready = () => !describes(g, a, /full (hp|health)/i) || full()
    if ((a === 'prankster' || a === 'nefarious') && listed.category === 'Status') up(1)
    else if (ONE_TYPE[a] === type && ready()) up(1)
    else if (a === 'triage' && HEALING.includes(id)) up(describes(g, a, /\+1/) ? 1 : 3)
    else if (a === 'blitzboxer' && ready() && (generationOf(g).moves.get(id)?.flags?.punch || / punch$/i.test(listed.name))) up(1)
    else if (a === 'coilup' && generationOf(g).moves.get(id)?.flags?.bite) { up(1); notes.push('only the first time') }
    else if (a === 'myceliummight' && listed.category === 'Status') notes.push(`goes after other moves of the same priority (${abilityName(g, a)})`)
  }
  if (id === 'grassyglide' && g.baseGen >= 8 && !base) notes.push('+1 on Grassy Terrain')
  const wall = target && abilitiesOf(target).find((a) => BLOCK.includes(a))
  if (wall && value > 0 && listed.category !== 'Status') notes.push(`blocked by ${abilityName(g, wall)}`)
  return { value, base, notes }
}
