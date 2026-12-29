const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

/** Which of a boss's teams this player meets: by starter where it depends on that, otherwise the first */
export const variantIndex = (game, fight, starter) => {
  const slot = (v) => v.starter ?? game.dex.species[norm(v.when ?? '')]?.types[0].toLowerCase()
  return Math.max(0, fight.variants.findIndex((v) => slot(v) === starter))
}
/** Teams that change for another reason (game version, random teams), which only the player can tell apart */
export const openVariants = (game, fight) => (fight.variants.some((v) => v.when && !v.starter && !game.dex.species[norm(v.when)]) ? fight.variants.map((v, i) => ({ i, name: v.when || 'Usual team' })) : [])
