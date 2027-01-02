import { toKebabCase, capitalise } from '$lib/utils/string'
import { Themes } from '$lib/data/colors.ts'

/**
  0 Permadeath
 */
export const settingsDefault = '01110100101'

export const settingsData = [
  { index: 1, name: 'Encounter suggestions', help: 'Show a prefiltered list of possible encounters - You should turn this off for randomized runs' },
  { index: 5, name: 'Nickname Clause', help: 'Enable Nicknames for every encounter' },
  { index: 2, name: 'Dupe Clause', help: 'How to handle duplicate encounters', options: [ 'Off', 'Highlight', 'Hide' ]},
  { index: 6, name: 'Missed Dupes', help: 'Missing an encounter will mark that Pokémon as a duplicate' },
  { index: 3, name: 'Level Caps', help: 'Display max level caps on Boss Battles', options: [ 'Off', 'Gyms', 'Gym & Rival', 'Everything' ]},
  { index: 4, id: 'team-caps', name: 'Team Size Caps', help: 'Display team size restriction information for Gym Leader battles' },
  { index: 8, id: 'live-calc', name: 'Live Damage Calculator', help: 'Show the damage of each move during battles while your emulator is connected' },
  { index: 9, id: 'missed-reachable', name: 'Missed: only this split', help: 'The Missed list only shows routes you can get before the next gym' },
  { index: 10, id: 'pokemon-tips', name: 'Pokémon tips', help: 'Show a light bulb on each Box card, with how to use that Pokémon in this run' },
  { index: 999,
    name: 'Greenscreen',
    help: 'Greenscreen to make editing screenshots easier. <span class="max-md:hidden"><kbd>Alt+Click</kbd> theme to quickly toggle this.</span>',
    options: [ 'Off', 'Green', 'Blue']
  },
  { index: 7, name: 'Theme', help: 'Select the Colour Theme for the Pokémon types', options: Object.keys(Themes).map(capitalise) },
  { index: 0, name: 'Permadeath', help: 'Setting a Pokémon\'s status to Killed prevents you from changing it' },
].map((i) => ({ ...i, id: i.id || toKebabCase(i.name) }))

const settingsMap = settingsData.reduce((acc, it, i) => ({ ...acc, [it.id]: it }), {})
export const getSetting = id => settingsMap[id].index

/** One setting's number. Runs saved before a setting existed, or with something else in its place, get the default. */
export const settingAt = (settings, index) => +(/^\d$/.test(settings?.[index]) ? settings[index] : settingsDefault[index])
