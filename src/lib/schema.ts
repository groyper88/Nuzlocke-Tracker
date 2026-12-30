/** Game data format, version 1. One file per game: data/games/<id>.json. See docs/data-format.md. */
export const FORMAT_VERSION = 1
export type TypeName = 'Normal'|'Fire'|'Water'|'Electric'|'Grass'|'Ice'|'Fighting'|'Poison'|'Ground'|'Flying'|'Psychic'|'Bug'|'Rock'|'Ghost'|'Dragon'|'Dark'|'Steel'|'Fairy'
export type Confidence = 'verified' | 'unverified'

export interface Game {
  format: 1
  id: string
  title: string
  region: string
  /** Logo in static/assets/img/logos, without '-small.png'. */
  logo?: string
  /** Key, or keys, of the nuzlocke.app games this file takes over from. */
  replaces?: string | string[]
  platform: 'gb' | 'gbc' | 'gba' | 'nds' | '3ds' | 'switch' | 'pc'
  /** Generation whose species, moves, abilities, learnsets and type chart are the starting point. */
  baseGen: number
  /** Hack version the data describes. */
  gameVersion: string
  mechanics: Mechanics
  /** 'fixed': same map every run. 'generated': the run decides (Emerald Rogue), see `pools`. */
  run: 'fixed' | 'generated'
  splits: Split[]
  areas: Area[]
  items: ItemSpot[]
  bosses: Boss[]
  /** Only what differs from baseGen. */
  changes: Changes
  /** run: 'generated' only. Candidates the app offers when the player fills in a run. */
  pools?: Record<string, string[]>
  sources: { label: string; url: string; note?: string }[]
}
export interface Mechanics {
  fairy: boolean
  /** true: category belongs to the move. false: category follows type (gens 1-3). */
  physicalSpecialSplit: boolean
  /** Ability slots active at once. 1 normally, 4 in Elite Redux. */
  activeAbilities: number
  hiddenAbilities: boolean
  /** Type chart cells that differ from baseGen: { Steel: { Ghost: 0.5 } } = attacker > defender > multiplier. */
  typeChart?: Partial<Record<TypeName, Partial<Record<TypeName, number>>>>
}
/** Ordered. A split is everything between the previous boss and this one. */
export interface Split {
  id: string
  name: string
  /** Boss id that ends the split. */
  boss: string | null
  levelCap: number | null
  /** Flags the player gains by finishing this split, e.g. 'badge-1'. Usable from the NEXT split on. */
  grantsOnClear: string[]
  /** Flags gained during this split, e.g. 'hm-surf', 'old-rod', 'item-devon-goods'. */
  grantsDuring: string[]
}
/** An area is one Nuzlocke catch. Several pools can feed that one catch. */
export interface Area {
  id: string
  name: string
  pools: Pool[]
  note?: string
}
export interface Pool {
  method: 'walk'|'surf'|'old-rod'|'good-rod'|'super-rod'|'rock-smash'|'headbutt'|'honey'|'gift'|'starter'|'static'|'fossil'|'egg'|'trade'|'game-corner'|'raid'|'other'
  /** The split where the player can REALLY get this pool, not where the area is first reachable. */
  from: string
  /** Flags needed. The validator rejects `from` if any flag is not yet available there. */
  requires: string[]
  /** Last split in which it can be got, when missable. */
  until?: string
  /** true when it is a separate catch from the area's wild one (house rules differ; the app has a toggle). */
  separateCatch?: boolean
  mons: Encounter[]
  confidence: Confidence
  note?: string
}
export interface Encounter {
  species: string
  /** Percent. Null when the source does not say. */
  rate: number | null
  min: number | null
  max: number | null
  time?: ('morning' | 'day' | 'night')[]
}
export interface ItemSpot {
  item: string
  kind: 'tm' | 'hm' | 'tutor' | 'item' | 'key' | 'berry' | 'mart'
  /** For tm, hm and tutor. The move as this game has it. */
  move?: string
  area: string
  from: string
  requires: string[]
  until?: string
  qty?: number
  how: string
  confidence: Confidence
}
export interface Boss {
  id: string
  name: string
  title: string
  area: string
  split: string
  /** Shown as a split ending. false for rivals and other fights inside a split. */
  endsSplit: boolean
  optional?: boolean
  double?: boolean
  specialty?: TypeName
  /** Which boss filter lists it. Left out: worked out from the id and `endsSplit`. */
  group?: 'gym-leader' | 'elite-four' | 'rival' | 'evil-team' | 'mini-boss'
  /** Trainer picture in static/assets/img/leaders, without extension. Left out: matched on region and name. */
  image?: string
  /** Set when the team depends on the player's starter. */
  /** `starter`: the starter slot the player picked, when the team depends on it. */
  variants: { when?: string; starter?: 'grass' | 'fire' | 'water'; team: BossMon[] }[]
  confidence: Confidence
}
export interface BossMon {
  species: string
  level: number
  /** One entry per active ability slot. */
  abilities: string[]
  item?: string
  nature?: string
  moves: string[]
  ivs?: Partial<Stats>
  evs?: Partial<Stats>
}
export interface Stats { hp: number; atk: number; def: number; spa: number; spd: number; spe: number }
export interface Changes {
  species: Record<string, SpeciesChange>
  moves: Record<string, MoveChange>
  abilities: Record<string, { name?: string; desc: string }>
  /** Moves of baseGen that no longer exist in this game. */
  removedMoves?: string[]
}
export interface SpeciesChange {
  /** Required for new forms and fakemon. */
  name?: string
  num?: number
  types?: TypeName[]
  baseStats?: Partial<Stats>
  /** Each inner list is the choices for one slot. Normal game: [["Overgrow","Chlorophyll"]].
   *  Elite Redux: first list is the pick-one ability, then one single-entry list per innate. */
  abilitySlots?: string[][]
  evolutions?: { to: string; how: string }[]
  learnset?: { move: string; level: number }[]
  tms?: string[]
}
export interface MoveChange {
  name?: string
  /** '???' is the typeless type of gens 2-4 (Curse, Struggle). */
  type?: TypeName | '???'
  category?: 'Physical' | 'Special' | 'Status'
  power?: number
  accuracy?: number | null
  pp?: number
  priority?: number
  desc?: string
}
