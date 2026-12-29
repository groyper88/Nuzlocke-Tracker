import type { Stats } from './schema.ts'
export type Status = 'captured' | 'received' | 'missed' | 'dead' | 'boxed'
export interface Mon {
  uid: string; areaId: string; species: string; nickname: string; status: Status | ''; nature: string
  /** One per active slot. */
  abilities: string[]
  level: number | null; ivs: Stats | null; evs: Stats | null; moves: string[]; item: string | null
  party: boolean; source: 'manual' | 'link'; personality?: number; updatedAt: string
}
export interface Run {
  id: string; gameId: string; name: string; createdAt: string; separateGifts: boolean
  mons: Record<string, Mon>; defeated: string[]
  /** Areas the player adds, used by generated games. */
  custom: { id: string; name: string; split: string }[]
}
const KEY = 'nuzlocke-tracker.v1'
export const load = (): Run[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] } }
export const save = (runs: Run[]) => localStorage.setItem(KEY, JSON.stringify(runs))
export const uid = () => crypto.randomUUID()
export const newRun = (gameId: string, name: string): Run => ({ id: uid(), gameId, name, createdAt: new Date().toISOString(), separateGifts: true, mons: {}, defeated: [], custom: [] })
export const newMon = (areaId: string): Mon => ({ uid: uid(), areaId, species: '', nickname: '', status: '', nature: '', abilities: [], level: null, ivs: null, evs: null, moves: [], item: null, party: false, source: 'manual', updatedAt: new Date().toISOString() })
export const isRun = (r: any): r is Run => !!r && typeof r.id === 'string' && typeof r.gameId === 'string' && typeof r.mons === 'object' && Array.isArray(r.defeated)
export const NATURES: [string, string, string][] = [['Adamant','Atk','SpA'],['Bashful','',''],['Bold','Def','Atk'],['Brave','Atk','Spe'],['Calm','SpD','Atk'],['Careful','SpD','SpA'],['Docile','',''],['Gentle','SpD','Def'],['Hardy','',''],['Hasty','Spe','Def'],['Impish','Def','SpA'],['Jolly','Spe','SpA'],['Lax','Def','SpD'],['Lonely','Atk','Def'],['Mild','SpA','Def'],['Modest','SpA','Atk'],['Naive','Spe','SpD'],['Naughty','Atk','SpD'],['Quiet','SpA','Spe'],['Quirky','',''],['Rash','SpA','SpD'],['Relaxed','Def','Spe'],['Sassy','SpD','Spe'],['Serious','',''],['Timid','Spe','Atk']]
