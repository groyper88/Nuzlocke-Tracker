import type { Area, Boss, Encounter, Game, ItemSpot, Pool } from './schema.ts'
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
type G = Pick<Game, 'splits' | 'areas' | 'items' | 'bosses'>
/** One row in the tracker: one permitted catch. */
export interface Slot { id: string; name: string; split: number; pools: { pool: Pool; split: number }[] }

export const splitIndex = (g: G, id: string) => g.splits.findIndex((s) => s.id === id)

/** Rows, each placed at the earliest split where any of its pools can really be obtained. */
export function slots(g: G, separateGifts: boolean): Slot[] {
  const out: Slot[] = []
  const push = (id: string, name: string, pools: Pool[]) => {
    if (!pools.length) return
    const p = pools.map((pool) => ({ pool, split: splitIndex(g, pool.from) })).sort((a, b) => a.split - b.split)
    out.push({ id, name, split: p[0].split, pools: p })
  }
  for (const a of g.areas) {
    push(a.id, a.name, a.pools.filter((p) => !(separateGifts && p.separateCatch)))
    if (separateGifts) a.pools.forEach((p, i) => { if (p.separateCatch) push(`${a.id}:${p.method}:${i}`, `${a.name} (${methodName(p.method)})`, [p]) })
  }
  return out
}
/** First split whose boss is not beaten. Equals splits.length when the game is finished. */
export function currentSplit(g: G, defeated: string[]): number {
  const i = g.splits.findIndex((s) => s.boss && !defeated.includes(s.boss))
  return i < 0 ? g.splits.length : i
}
/** Everything that opens in one split: the "before this gym" guide. */
export function guide(g: G, i: number): { pools: { area: Area; pool: Pool }[]; items: ItemSpot[]; bosses: Boss[] } {
  const id = g.splits[i].id
  return {
    pools: g.areas.flatMap((area) => area.pools.filter((p) => p.from === id).map((pool) => ({ area, pool }))),
    items: g.items.filter((x) => x.from === id),
    bosses: g.bosses.filter((b) => b.split === id)
  }
}
export function choices(slot: Slot, upTo: number): { mon: Encounter; pool: Pool; open: boolean }[] {
  const seen = new Set<string>()
  return slot.pools.flatMap(({ pool, split }) => pool.mons.map((mon) => ({ mon, pool, open: split <= upTo })))
    .filter((x) => { const k = norm(x.mon.species); if (seen.has(k)) return false; seen.add(k); return true })
}
const METHODS: Record<string, string> = { walk: 'Walking', surf: 'Surfing', 'old-rod': 'Old Rod', 'good-rod': 'Good Rod', 'super-rod': 'Super Rod', 'rock-smash': 'Rock Smash', headbutt: 'Headbutt', honey: 'Honey tree', gift: 'Gift', starter: 'Starter', static: 'Static', fossil: 'Fossil', egg: 'Egg', trade: 'Trade', 'game-corner': 'Game Corner', raid: 'Raid', other: 'Other' }
export const methodName = (m: string) => METHODS[m] ?? m
export type Chart = Record<string, Record<string, number>>
export const effectiveness = (chart: Chart, atk: string, def: string[]) => def.reduce((x, d) => x * (chart[atk]?.[d] ?? 1), 1)
