/** Moves and items whose behaviour (not just numbers) a hack changed. Source for Platinum Kaizo: hzla/Dynamic-Calc-Decomps, its platinum-kaizo profile. Not yet confirmed in game. */
export interface Quirk {
  /** Power of each hit, when it differs from the normal rule. */
  powers?: number[]
  /** Skip the calculator's built-in rule for this move name. */
  plain?: boolean
  /** Doubles when the target is at half HP or less. */
  defenderHalf?: boolean
  itemBoost?: (item: string, type: string) => number | undefined
  note?: string
}
interface Ctx { power: number; attacker: object; defender: object }
const PLATES: Record<string, string> = {
  flameplate: 'Fire', splashplate: 'Water', zapplate: 'Electric', meadowplate: 'Grass', icicleplate: 'Ice', fistplate: 'Fighting', toxicplate: 'Poison', earthplate: 'Ground',
  skyplate: 'Flying', mindplate: 'Psychic', insectplate: 'Bug', stoneplate: 'Rock', spookyplate: 'Ghost', dracoplate: 'Dragon', dreadplate: 'Dark', ironplate: 'Steel'
}
const kaizo = (move: string, { power }: Ctx): Quirk => {
  const itemBoost = (item: string, type: string) => (PLATES[item] === type ? 1.5 : undefined)
  switch (move) {
    case 'trumpcard': return { itemBoost, plain: true, powers: [200] }
    case 'eruption': return { itemBoost, plain: true, powers: [power] }
    case 'crushgrip': return { itemBoost, plain: true, powers: [150] }
    case 'wringout': return { itemBoost, plain: true, powers: [power], defenderHalf: true }
    case 'furycutter': case 'triplekick': case 'tripleaxel': case 'rockwrecker':
      return { itemBoost, plain: true, powers: [power, power * 2, power * 3], note: 'Counts all three hits landing' }
    default: return { itemBoost }
  }
}
export const QUIRKS: Record<string, (move: string, c: Ctx) => Quirk> = { 'platinum-kaizo': kaizo }
