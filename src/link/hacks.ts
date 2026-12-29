/** Move and item slots a hack reuses for something new, by number in the game. Everything else keeps its normal name. */
export interface HackSlots { moves?: Record<number, string>; items?: Record<number, string> }
export const HACK_SLOTS: Record<string, HackSlots> = {
  // Values checked against hzla/Dynamic-Calc-Decomps, "Platinum Kaizo". Confirm in game with compareWithGame().
  'platinum-kaizo': {
    moves: {
      4: 'water-ball', 20: 'mystical-fire', 30: 'fire-ball', 111: 'rock-ball', 130: 'solar-beam', 131: 'hail-ball', 140: 'hurricane',
      149: 'triple-axel', 150: 'hidden-power-water', 160: 'hidden-power-ice', 171: 'hidden-power-ghost', 205: 'accelerock', 209: 'wild-charge',
      222: 'bulldoze', 229: 'hidden-power-fire', 255: 'hidden-power-rock', 269: 'hidden-power-dark', 271: 'hidden-power-psychic',
      289: 'drill-run', 292: 'hidden-power-fighting', 300: 'hidden-power-ground', 343: 'hidden-power-grass', 346: 'scald',
      361: 'hidden-power-electric', 377: 'aqua-cutter', 415: 'hidden-power-flying'
    }
  }
}
