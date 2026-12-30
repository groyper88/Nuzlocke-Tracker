/** Translates between a save (keyed by location, status as a number) and the live link's own Pokémon type. */

const FIELDS = ['level', 'ivs', 'evs', 'moves', 'item', 'friendship', 'personality', 'stats']
const DEAD = 5, MISSED = 4, CAPTURED = 1

/** The parts of a saved Pokémon that only the emulator link writes */
export const linkedData = (p = {}) =>
  Object.fromEntries(FIELDS.filter((f) => p[f] !== undefined && p[f] !== null).map((f) => [f, p[f]]))

export const newMon = () => ({
  species: '', nickname: '', status: '', nature: '', abilities: [], level: null, ivs: null, evs: null,
  moves: [], item: null, party: false, source: 'manual', updatedAt: ''
})

const status = (id) => (!id ? '' : id === DEAD ? 'dead' : id === MISSED ? 'missed' : 'captured')

/** data: the save. Only Pokémon are returned; team, bosses and settings stay where they are. */
export const toMons = (data = {}) => {
  const team = data.__team || []
  return Object.fromEntries(
    Object.entries(data)
      .filter(([k, p]) => !k.startsWith('__') && p?.pokemon)
      .map(([k, p]) => [k, {
        ...newMon(), ...linkedData(p), species: p.pokemon, nickname: p.nickname || '', status: status(p.status),
        nature: p.nature || '', abilities: p.abilities || (p.ability ? [p.ability] : []), party: team.includes(k),
        source: p.personality === undefined ? 'manual' : 'link'
      }])
  )
}

/** One merged Pokémon back as a save entry. `old` keeps the player's own status, e.g. Shiny or Received. */
export const toSave = (mon, location, { old = {}, id = 0, alias, abilityName = (a) => a }) => {
  const abilities = mon.abilities.map(abilityName)
  const { stats: _old, ...kept } = old // outdated unless the link still vouches for them
  return {
    ...kept, id: old.id ?? id, pokemon: alias, location: old.location || location,
    status: old.status && old.status !== MISSED ? old.status : CAPTURED,
    ...(mon.nickname ? { nickname: mon.nickname } : {}),
    ...(mon.nature ? { nature: mon.nature.toLowerCase() } : {}),
    ...(abilities.length ? { ability: abilities[0] } : {}),
    ...(abilities.length > 1 ? { abilities } : {}),
    ...linkedData(mon)
  }
}
