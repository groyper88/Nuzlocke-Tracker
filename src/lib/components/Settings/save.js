import { get } from 'svelte/store'
import { activeGame, parse, savedGames, updateGame } from '$lib/store'
import { getSetting, settingAt, settingsDefault } from './_data'

/** Changes one setting of the run that is open */
export const saveSetting = (id, value) =>
  parse((saves) => {
    const game = saves[get(activeGame)]
    if (!game) return
    const settings = [...settingsDefault].map((_, i) => (i === getSetting(id) ? +value : settingAt(game.settings, i))).join('')
    savedGames.update(updateGame({ ...game, settings }))
  })(get(savedGames))
