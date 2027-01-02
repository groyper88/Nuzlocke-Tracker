import type { Stats } from '../lib/schema.ts'
export type BoostId = 'atk' | 'def' | 'spa' | 'spd' | 'spe' | 'accuracy' | 'evasion'
export type StatusId = '' | 'slp' | 'psn' | 'brn' | 'frz' | 'par' | 'tox'
export type Weather = '' | 'Sun' | 'Rain' | 'Sand' | 'Hail'
/** One Pokemon read from the game. Every value comes from memory; null means the game does not say. */
export interface LinkedMon {
  personality: number
  species: string
  nickname: string
  nature: string
  abilities: string[]
  level: number | null
  ivs: Stats
  evs: Stats
  moves: string[]
  item: string | null
  /** 0 to 255. Left out where the game's layout is not known. */
  friendship?: number
  isEgg: boolean
  /** The game's place name, e.g. "Route 201". Use it to suggest the area. */
  metLocation: string | null
  metLocationId: number
  metLevel: number
  party: boolean
  /** Position in the party, or in the boxes counted from the first slot of box 1. */
  slot: number
  /** Party only. */
  hp?: number
  status?: StatusId
  /** Party only: the six numbers on the summary screen. */
  stats?: Stats
}
export interface ActiveMon extends LinkedMon {
  hp: number
  status: StatusId
  stats: Stats
  /** Types right now, as the game has them, including any the hack changed. */
  types: string[]
  boosts: Record<BoostId, number>
}
/** A move as the running game has it. */
export interface GameMove { type: string; power: number; accuracy: number | null; pp: number; priority: number; category: 'Physical' | 'Special' | 'Status' | null }
export interface GameSpecies { types: string[]; baseStats: Stats; abilities: string[] }
export interface SideState { reflect: boolean; lightScreen: boolean; spikes: boolean; stealthRock: boolean; tailwind: boolean }
export interface Battle {
  weather: Weather
  gravity: boolean
  player: ActiveMon[]
  foe: ActiveMon[]
  foeParty: LinkedMon[]
  sides: { player: SideState; foe: SideState }
  /** True when the link cannot read weather and side effects in this game. Let the player set them. */
  manualField?: boolean
}
export interface LinkData {
  seq: number
  code: string
  party: LinkedMon[]
  /** null until the boxes have been read once. */
  boxes: LinkedMon[] | null
  battle: Battle | null
  /** Move data from the game itself. In DS games it is only in memory during a battle. */
  gameMoves: Record<string, GameMove> | null
  /** Game Boy Advance games only: DS games do not keep this table in memory. */
  gameSpecies: Record<string, GameSpecies> | null
  /** The game's event flags, for which items were taken. Not in 3DS games. */
  flags?: FlagBytes | null
}
/** A stretch of the first save block starting `at` bytes in, and the 0x200 bytes of extra flags of Complete Fire Red Upgrade hacks. DS games: all flags, `at` 0, and the number of badges, which are no flags there. */
export interface FlagBytes { at: number; bytes: Uint8Array; more: Uint8Array | null; badges?: number }
export type LinkProblem = 'no-game' | 'unsupported-game' | 'unreadable'
export type LinkResult = { ok: true; data: LinkData } | { ok: false; problem: LinkProblem; code: string }
