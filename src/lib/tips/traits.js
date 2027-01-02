/**
 * What an ability, a move or a held item is worth in a Nuzlocke, where nothing may faint and the AI rarely plans ahead.
 * Keyed by what a Pokémon really has in the game being played, so a hack that moves things around still gets the right advice.
 * `worth` only breaks ties between abilities and adds a little to the rating.
 */
export const ABILITIES = {
  intimidate: { worth: 0.12, text: 'Intimidate lowers Attack every time it comes in, so switching it in and out softens physical foes for the whole team' },
  regenerator: { worth: 0.14, text: 'Regenerator heals a third of its HP on every switch, which makes it one of the safest pivots you can own' },
  levitate: { worth: 0.07, text: 'Levitate gives it a free switch into any Ground move' },
  sturdy: { worth: 0.06, text: 'Sturdy means no single hit can knock it out from full HP, in games from gen 5 on' },
  multiscale: { worth: 0.14, text: 'Multiscale halves the first hit at full HP, so it nearly always gets a free turn' },
  shadowshield: { worth: 0.14, text: 'Shadow Shield halves the first hit at full HP' },
  hugepower: { worth: 0.14, text: 'Huge Power doubles its Attack, so ignore how low the number on its card looks' },
  purepower: { worth: 0.14, text: 'Pure Power doubles its Attack, so ignore how low the number on its card looks' },
  speedboost: { worth: 0.13, text: 'Speed Boost lets it Protect once and then outrun nearly everything' },
  magicguard: { worth: 0.12, text: 'Magic Guard ignores poison, hazards, weather and Life Orb recoil' },
  wonderguard: { worth: 0.1, text: 'Wonder Guard blocks every attack that is not super effective. Check the whole enemy team first: one Rock, Fire, Flying, Ghost or Dark move, weather or poison ends it' },
  poisonheal: { worth: 0.13, text: 'Poison Heal turns a Toxic Orb into healing every turn and blocks every other status' },
  guts: { worth: 0.09, text: 'Guts turns a burn or poison into 50% more Attack, so send it into status moves on purpose' },
  marvelscale: { worth: 0.05, text: 'Marvel Scale makes it bulkier while it has a status' },
  naturalcure: { worth: 0.07, text: 'Natural Cure wipes status when it switches, so it can absorb Thunder Wave, Toxic and sleep for the team' },
  shedskin: { worth: 0.05, text: 'Shed Skin often cures status by itself, which pairs well with Rest' },
  waterabsorb: { worth: 0.08, text: 'Water Absorb makes Water moves heal it: a free switch the AI keeps feeding' },
  voltabsorb: { worth: 0.08, text: 'Volt Absorb makes Electric moves heal it: a free switch the AI keeps feeding' },
  stormdrain: { worth: 0.08, text: 'Storm Drain swallows Water moves and raises its Special Attack (gen 5 on)' },
  lightningrod: { worth: 0.06, text: 'Lightning Rod draws Electric moves in doubles, and absorbs them from gen 5 on' },
  motordrive: { worth: 0.07, text: 'Motor Drive turns Electric moves into a Speed boost' },
  sapsipper: { worth: 0.08, text: 'Sap Sipper swallows Grass moves and raises its Attack' },
  eartheater: { worth: 0.09, text: 'Earth Eater makes Ground moves heal it' },
  dryskin: { worth: 0.05, text: 'Dry Skin makes Water moves heal it, but Fire hits harder' },
  flashfire: { worth: 0.07, text: 'Flash Fire swallows Fire moves and boosts its own' },
  wellbakedbody: { worth: 0.07, text: 'Well-Baked Body swallows Fire moves and raises Defense sharply' },
  thickfat: { worth: 0.08, text: 'Thick Fat halves Fire and Ice damage' },
  filter: { worth: 0.07, text: 'Filter takes the edge off super effective hits' },
  solidrock: { worth: 0.07, text: 'Solid Rock takes the edge off super effective hits' },
  furcoat: { worth: 0.13, text: 'Fur Coat halves physical damage' },
  icescales: { worth: 0.13, text: 'Ice Scales halves special damage' },
  fluffy: { worth: 0.08, text: 'Fluffy halves contact damage but doubles Fire' },
  disguise: { worth: 0.13, text: 'Disguise takes the first hit for free, which is a guaranteed turn to set up' },
  iceface: { worth: 0.08, text: 'Ice Face takes the first physical hit for free' },
  prankster: { worth: 0.1, text: 'Prankster lets its status moves go first, so it can always get one off' },
  moxie: { worth: 0.09, text: 'Moxie raises Attack with every knockout, so bring it in to finish something weak and let it snowball' },
  beastboost: { worth: 0.1, text: 'Beast Boost raises its best stat with every knockout' },
  chillingneigh: { worth: 0.09, text: 'Chilling Neigh raises Attack with every knockout' },
  grimneigh: { worth: 0.09, text: 'Grim Neigh raises Special Attack with every knockout' },
  adaptability: { worth: 0.09, text: 'Adaptability makes its own-type moves hit a third harder' },
  technician: { worth: 0.07, text: 'Technician boosts moves of 60 power or less, so weak early moves stay good for a long time' },
  sheerforce: { worth: 0.08, text: 'Sheer Force boosts moves with extra effects, and cancels Life Orb recoil on them' },
  skilllink: { worth: 0.09, text: 'Skill Link makes multi-hit moves hit five times, which also breaks Focus Sash and Sturdy' },
  toughclaws: { worth: 0.08, text: 'Tough Claws boosts contact moves' },
  strongjaw: { worth: 0.06, text: 'Strong Jaw boosts biting moves' },
  sharpness: { worth: 0.08, text: 'Sharpness boosts slicing moves by half' },
  ironfist: { worth: 0.05, text: 'Iron Fist boosts punching moves' },
  tintedlens: { worth: 0.08, text: 'Tinted Lens lets resisted hits do double, so few things wall it' },
  compoundeyes: { worth: 0.08, text: 'Compound Eyes makes shaky moves such as Sleep Powder reliable' },
  noguard: { worth: 0.07, text: 'No Guard makes every move hit, both ways' },
  protean: { worth: 0.1, text: 'Protean gives it a same-type boost on everything' },
  libero: { worth: 0.1, text: 'Libero gives it a same-type boost on everything' },
  contrary: { worth: 0.1, text: 'Contrary turns moves like Leaf Storm into boosts' },
  simple: { worth: 0.05, text: 'Simple doubles stat changes' },
  unaware: { worth: 0.1, text: 'Unaware ignores the foe\'s boosts, so it stops setup sweepers' },
  magicbounce: { worth: 0.11, text: 'Magic Bounce sends status moves and hazards back' },
  shadowtag: { worth: 0.13, text: 'Shadow Tag traps the foe, so you choose the matchup' },
  arenatrap: { worth: 0.1, text: 'Arena Trap stops grounded foes from switching' },
  magnetpull: { worth: 0.06, text: 'Magnet Pull traps Steel types' },
  drizzle: { worth: 0.11, text: 'Drizzle sets rain: Water moves hit 50% harder and Fire is halved' },
  drought: { worth: 0.11, text: 'Drought sets sun: Fire moves hit 50% harder and Water is halved' },
  sandstream: { worth: 0.07, text: 'Sand Stream chips everything that is not Rock, Ground or Steel, your own team included' },
  snowwarning: { worth: 0.06, text: 'Snow Warning makes Blizzard always hit' },
  electricsurge: { worth: 0.09, text: 'Electric Surge boosts Electric moves and stops sleep on the ground' },
  psychicsurge: { worth: 0.09, text: 'Psychic Surge boosts Psychic moves and blocks priority on the ground' },
  grassysurge: { worth: 0.08, text: 'Grassy Surge heals a little each turn and weakens Earthquake' },
  mistysurge: { worth: 0.08, text: 'Misty Surge blocks status on the ground' },
  swiftswim: { worth: 0.05, text: 'Swift Swim doubles Speed in rain' },
  chlorophyll: { worth: 0.05, text: 'Chlorophyll doubles Speed in sun' },
  sandrush: { worth: 0.05, text: 'Sand Rush doubles Speed in a sandstorm' },
  effectspore: { worth: 0.03, text: 'Effect Spore can cripple whatever touches it' },
  static: { worth: 0.04, text: 'Static often paralyses whatever touches it' },
  flamebody: { worth: 0.05, text: 'Flame Body often burns whatever touches it' },
  poisonpoint: { worth: 0.03, text: 'Poison Point often poisons whatever touches it' },
  roughskin: { worth: 0.06, text: 'Rough Skin hurts whatever touches it' },
  ironbarbs: { worth: 0.06, text: 'Iron Barbs hurts whatever touches it' },
  stamina: { worth: 0.1, text: 'Stamina raises Defense every time it is hit' },
  toxicdebris: { worth: 0.05, text: 'Toxic Debris lays Toxic Spikes when it is hit' },
  goodasgold: { worth: 0.12, text: 'Good as Gold blocks every status move' },
  purifyingsalt: { worth: 0.12, text: 'Purifying Salt blocks status and halves Ghost moves' },
  corrosion: { worth: 0.03, text: 'Corrosion can poison Steel and Poison types' },
  serenegrace: { worth: 0.07, text: 'Serene Grace doubles the odds of flinches and other extra effects' },
  clearbody: { worth: 0.05, text: 'Clear Body stops Intimidate and other drops' },
  innerfocus: { worth: 0.03, text: 'Inner Focus stops flinching' },
  shellarmor: { worth: 0.07, text: 'Shell Armor blocks critical hits, the usual way a Nuzlocke plan falls apart' },
  battlearmor: { worth: 0.07, text: 'Battle Armor blocks critical hits, the usual way a Nuzlocke plan falls apart' },
  trace: { worth: 0.05, text: 'Trace copies the foe\'s ability' },
  download: { worth: 0.06, text: 'Download raises an attack stat on entry' },
  defiant: { worth: 0.06, text: 'Defiant punishes Intimidate with +2 Attack' },
  competitive: { worth: 0.06, text: 'Competitive punishes Intimidate with +2 Special Attack' },
  justified: { worth: 0.03, text: 'Justified gains Attack from Dark moves' },
  unburden: { worth: 0.06, text: 'Unburden doubles Speed once its item is used up, so give it a berry' },
  harvest: { worth: 0.06, text: 'Harvest grows its berry back' },
  cudchew: { worth: 0.05, text: 'Cud Chew eats its berry twice' },
  cheekpouch: { worth: 0.06, text: 'Cheek Pouch heals a third more whenever it eats a berry' },
  scrappy: { worth: 0.05, text: 'Scrappy lets Normal and Fighting moves hit Ghosts' },
  transistor: { worth: 0.07, text: 'Transistor boosts Electric moves' },
  waterbubble: { worth: 0.12, text: 'Water Bubble doubles its Water moves, halves Fire and prevents burns' },
  pixilate: { worth: 0.08, text: 'Pixilate turns Normal moves into strong Fairy ones' },
  aerilate: { worth: 0.08, text: 'Aerilate turns Normal moves into strong Flying ones' },
  refrigerate: { worth: 0.08, text: 'Refrigerate turns Normal moves into strong Ice ones' },
  galvanize: { worth: 0.07, text: 'Galvanize turns Normal moves into Electric ones' },
  galewings: { worth: 0.07, text: 'Gale Wings gives Flying moves priority, in gen 7 and later only at full HP' },
  pickup: { worth: 0.04, text: 'Pickup finds free items while it sits in the party, so it earns its place without fighting' },
  soundproof: { worth: 0.03, text: 'Soundproof blocks sound moves' },
  bulletproof: { worth: 0.04, text: 'Bulletproof blocks ball and bomb moves' },
  oblivious: { worth: 0.02, text: 'Oblivious blocks Attract, and Taunt in newer games' },
  immunity: { worth: 0.04, text: 'Immunity blocks poison' },
  limber: { worth: 0.03, text: 'Limber blocks paralysis' },
  insomnia: { worth: 0.04, text: 'Insomnia blocks sleep' },
  vitalspirit: { worth: 0.04, text: 'Vital Spirit blocks sleep' },
  waterveil: { worth: 0.03, text: 'Water Veil blocks burns' },
  hustle: { worth: 0.04, text: 'Hustle hits 50% harder but misses more, so never count on it for the turn that matters' },
  supremeoverlord: { worth: 0.02, text: 'Supreme Overlord only pays off when teammates have fainted, which is what you are trying to avoid' },
  truant: { worth: -0.2, text: 'Truant skips every other turn. Switch out or use Protect on the lazy turn' },
  slowstart: { worth: -0.15, text: 'Slow Start halves its Attack and Speed for five turns, so stall first' },
  defeatist: { worth: -0.06, text: 'Defeatist halves its attacks below half HP, so pull it out early' },
  stall: { worth: -0.05 }, klutz: { worth: -0.03 }
}

export const SETUP = ['shellsmash', 'quiverdance', 'dragondance', 'victorydance', 'shiftgear', 'tailglow', 'swordsdance', 'nastyplot', 'calmmind', 'bulkup', 'coil', 'bellydrum', 'agility', 'rockpolish', 'curse', 'workup', 'growth', 'howl', 'honeclaws']
export const RECOVERY = ['recover', 'roost', 'softboiled', 'slackoff', 'milkdrink', 'moonlight', 'morningsun', 'synthesis', 'shoreup', 'strengthsap', 'wish', 'leechseed', 'painsplit', 'rest']
export const STATUS = ['spore', 'sleeppowder', 'yawn', 'willowisp', 'thunderwave', 'hypnosis', 'lovelykiss', 'toxic', 'stunspore', 'sing', 'glare', 'nuzzle', 'encore', 'taunt', 'haze', 'protect', 'reflect', 'lightscreen', 'charm']
export const PIVOT = ['uturn', 'voltswitch', 'flipturn', 'partingshot', 'teleport', 'batonpass']
export const HAZARD = ['stealthrock', 'stickyweb', 'spikes', 'toxicspikes', 'rapidspin', 'defog']

export const MOVE_TRAITS = {
  shellsmash: { worth: 1, short: 'doubles its offenses and Speed', text: 'One Shell Smash on something harmless can win the whole fight. A White Herb undoes the defense drop' },
  quiverdance: { worth: 1, short: 'raises Sp. Atk, Sp. Def and Speed', text: 'Quiver Dance raises Special Attack, Special Defense and Speed together. Use it on a weak special attacker' },
  dragondance: { worth: 1, short: 'raises Attack and Speed', text: 'One Dragon Dance on a foe that cannot hurt it is usually enough to sweep' },
  victorydance: { worth: 1, short: 'raises Attack, Defense and Speed' },
  shiftgear: { worth: 1, short: 'raises Attack and doubles Speed', text: 'Shift Gear fixes its Speed and Attack in one turn' },
  tailglow: { worth: 1, short: 'raises Sp. Atk sharply' },
  swordsdance: { worth: 0.5, short: 'doubles Attack', text: 'Swords Dance turns a turn the foe wastes into knockouts' },
  nastyplot: { worth: 0.5, short: 'doubles Sp. Atk', text: 'Nasty Plot turns a turn the foe wastes into knockouts' },
  calmmind: { worth: 0.5, short: 'raises Sp. Atk and Sp. Def', text: 'Calm Mind in front of a special attacker snowballs quickly' },
  bulkup: { worth: 0.5, short: 'raises Attack and Defense', text: 'Bulk Up in front of a physical attacker snowballs quickly' },
  coil: { worth: 0.5, short: 'raises Attack, Defense and accuracy' },
  bellydrum: { worth: 0.5, short: 'maxes Attack for half its HP', text: 'Belly Drum wins a fight outright when you have calculated that it survives the turn. Critical hits are the risk' },
  agility: { short: 'doubles Speed' }, rockpolish: { short: 'doubles Speed' }, autotomize: { short: 'doubles Speed' },
  curse: { worth: 0.3, short: 'raises Attack and Defense', text: 'Curse suits it, since it is slow anyway' },
  workup: { short: 'raises both attacks' }, growth: { short: 'raises its attacks' }, howl: { short: 'raises Attack' }, honeclaws: { short: 'raises Attack and accuracy' },
  recover: { worth: 1, short: 'heals half its HP' }, roost: { worth: 1, short: 'heals half its HP' }, softboiled: { worth: 1, short: 'heals half its HP' }, slackoff: { worth: 1, short: 'heals half its HP' }, milkdrink: { worth: 1, short: 'heals half its HP' },
  moonlight: { worth: 0.5, short: 'heals, less in bad weather' }, morningsun: { worth: 0.5, short: 'heals, less in bad weather' }, synthesis: { worth: 0.5, short: 'heals, less in bad weather' }, shoreup: { worth: 1, short: 'heals half its HP' }, strengthsap: { worth: 1, short: 'heals and lowers Attack' },
  wish: { worth: 1, short: 'heals whoever is in next turn', text: 'Wish can heal the rest of the team, which matters when you cannot use items in battle' },
  leechseed: { worth: 0.6, short: 'drains the foe every turn', text: 'Leech Seed with Protect or Substitute wears down anything that is not Grass' },
  painsplit: { short: 'evens out HP' }, rest: { short: 'heals fully and sleeps two turns' },
  spore: { worth: 1, short: 'puts the foe to sleep, never misses', text: 'Spore never misses. Sleep the most dangerous foe, then set up or switch freely' },
  sleeppowder: { worth: 0.6, short: 'puts the foe to sleep, 75% accurate', text: 'Sleep Powder buys free turns but misses one time in four, so do not stake a life on it' },
  yawn: { worth: 0.5, short: 'puts the foe to sleep next turn', text: 'Yawn puts the foe to sleep or makes it waste a turn' },
  hypnosis: { short: 'puts the foe to sleep, often misses' }, lovelykiss: { short: 'puts the foe to sleep, 75% accurate' }, sing: { short: 'puts the foe to sleep, often misses' },
  willowisp: { worth: 0.5, short: 'burns, halving physical damage', text: 'Will-O-Wisp halves a physical attacker for the rest of the fight. Do not burn anything with Guts' },
  thunderwave: { worth: 0.5, short: 'paralyses, so slow teammates move first', text: 'Thunder Wave on a fast sweeper makes it slower than your whole team' },
  glare: { worth: 0.5, short: 'paralyses' }, stunspore: { short: 'paralyses, 75% accurate' }, nuzzle: { worth: 0.3, short: 'hits and always paralyses' },
  toxic: { worth: 0.3, short: 'badly poisons bulky foes', text: 'Toxic beats walls and Pokémon that heal. Stall with Protect and switches' },
  encore: { worth: 0.5, short: 'locks the foe into its last move', text: 'Encore on a status or setup move gives you free turns' },
  taunt: { short: 'stops status and setup moves' }, haze: { short: 'resets the foe\'s boosts' }, protect: { short: 'scouts moves and stalls turns' },
  reflect: { short: 'halves physical damage for the team' }, lightscreen: { short: 'halves special damage for the team' }, charm: { short: 'cuts Attack sharply' },
  uturn: { worth: 0.3, short: 'hits and switches out safely' }, voltswitch: { worth: 0.3, short: 'hits and switches out' }, flipturn: { worth: 0.3, short: 'hits and switches out' }, partingshot: { worth: 0.5, short: 'weakens the foe and switches' }, teleport: { short: 'switches out (gen 8 on)' }, batonpass: { short: 'passes boosts on' },
  stealthrock: { worth: 0.5, short: 'hurts every foe that comes in', text: 'Stealth Rock breaks Focus Sash and Sturdy and turns near misses into knockouts' },
  stickyweb: { worth: 0.5, short: 'slows every grounded foe that comes in' }, spikes: { short: 'hurts grounded foes that come in' }, toxicspikes: { short: 'poisons grounded foes that come in' }, rapidspin: { short: 'clears hazards' }, defog: { short: 'clears hazards' },
  extremespeed: { worth: 0.3, short: 'strong priority', text: 'Extreme Speed picks off weakened foes before they can move' },
  destinybond: { text: 'Destiny Bond can take a boss ace down with it, if you are ready to lose this one' },
  substitute: { short: 'blocks status and one weak hit' }
}

// ---------- held items
const TYPE_ITEMS = {
  Normal: ['silkscarf', 'pinkbow', 'polkadotbow'], Fire: ['charcoal', 'flameplate'], Water: ['mysticwater', 'splashplate', 'seaincense', 'waveincense'], Electric: ['magnet', 'zapplate'], Grass: ['miracleseed', 'meadowplate', 'roseincense'],
  Ice: ['nevermeltice', 'icicleplate'], Fighting: ['blackbelt', 'fistplate'], Poison: ['poisonbarb', 'toxicplate'], Ground: ['softsand', 'earthplate'], Flying: ['sharpbeak', 'skyplate'], Psychic: ['twistedspoon', 'mindplate', 'oddincense'],
  Bug: ['silverpowder', 'insectplate'], Rock: ['hardstone', 'stoneplate', 'rockincense'], Ghost: ['spelltag', 'spookyplate'], Dragon: ['dragonfang', 'dracoplate', 'dragonscale_'], Dark: ['blackglasses', 'dreadplate'], Steel: ['metalcoat', 'ironplate'], Fairy: ['pixieplate', 'fairyfeather']
}
const BOOSTS = Object.fromEntries(Object.entries(TYPE_ITEMS).flatMap(([t, l]) => l.map((i) => [i, t])))
const RESIST = { occaberry: 'Fire', passhoberry: 'Water', wacanberry: 'Electric', rindoberry: 'Grass', yacheberry: 'Ice', chopleberry: 'Fighting', kebiaberry: 'Poison', shucaberry: 'Ground', cobaberry: 'Flying', payapaberry: 'Psychic', tangaberry: 'Bug', chartiberry: 'Rock', kasibberry: 'Ghost', habanberry: 'Dragon', colburberry: 'Dark', babiriberry: 'Steel', roseliberry: 'Fairy' }
const OWN = { lightball: ['pikachu'], thickclub: ['cubone', 'marowak', 'marowakalola'], leek: ['farfetchd', 'farfetchdgalar', 'sirfetchd'], stick: ['farfetchd', 'farfetchdgalar', 'sirfetchd'], luckypunch: ['chansey'], metalpowder: ['ditto'], quickpowder: ['ditto'], deepseatooth: ['clamperl'], deepseascale: ['clamperl'], souldew: ['latios', 'latias'], adamantorb: ['dialga'], lustrousorb: ['palkia'], griseousorb: ['giratina', 'giratinaorigin'] }
const OWN_WHY = { lightball: 'doubles its Attack and Special Attack', thickclub: 'doubles its Attack', leek: 'makes critical hits common', stick: 'makes critical hits common', luckypunch: 'makes critical hits common', metalpowder: 'makes it much bulkier before it transforms', quickpowder: 'doubles its Speed before it transforms', deepseatooth: 'doubles its Special Attack', deepseascale: 'doubles its Special Defense', souldew: 'boosts it and nothing else', adamantorb: 'boosts both of its types', lustrousorb: 'boosts both of its types', griseousorb: 'boosts both of its types' }
// Mega Stones that are not simply the name with -ite, and the misspellings some game files have
const STONE = { blastoisnite: 'blastoise', blastoisinite: 'blastoise', blastoisite: 'blastoise', charizite: 'charizard', charzardite: 'charizard', charizardite: 'charizard', venusaurite: 'venusaur', kangaskanite: 'kangaskhan', kangaskhanite: 'kangaskhan', manectite: 'manectric', glalitite: 'glalie', sablenite: 'sableye', absolite: 'absol', banettite: 'banette', garchompite: 'garchomp', houndoominite: 'houndoom', houndoomnite: 'houndoom', altarianite: 'altaria', heracronite: 'heracross', aerodactylite: 'aerodactyl', aerodactlite: 'aerodactyl', aerodactite: 'aerodactyl', ampharosite: 'ampharos', lopunnite: 'lopunny', lucarionite: 'lucario', galladite: 'gallade', gardevoirite: 'gardevoir', metagrossite: 'metagross', salamencite: 'salamence', tyranitarite: 'tyranitar', steelixite: 'steelix', scizorite: 'scizor', swampertite: 'swampert', sceptilite: 'sceptile', blazikenite: 'blaziken', slowbronite: 'slowbro', pidgeotite: 'pidgeot', beedrillite: 'beedrill', butterfrite: 'butterfree', gengarite: 'gengar', gyaradosite: 'gyarados', pinsirite: 'pinsir', alakazite: 'alakazam', mewtwonite: 'mewtwo', medichamite: 'medicham', mawilite: 'mawile', aggronite: 'aggron', sharpedonite: 'sharpedo', cameruptite: 'camerupt', latiasite: 'latias', latiosite: 'latios', audinite: 'audino', diancite: 'diancie', abomasite: 'abomasnow', orbeetlite: 'orbeetle', coalossite: 'coalossal', kinglerite: 'kingler', laprasite: 'lapras', snorlaxite: 'snorlax', machampite: 'machamp', garbodorite: 'garbodor', drednawite: 'drednaw', toxtricitite: 'toxtricity', centiskite: 'centiskorch', copperajite: 'copperajah', sandacondite: 'sandaconda', alcremite: 'alcremie_', meganiumite: 'meganium', typhlosionite: 'typhlosion', feraligatite: 'feraligatr', feraligatrite: 'feraligatr', milotite: 'milotic', miloticite: 'milotic', flygonite: 'flygon', haxorite: 'haxorus', haxorusite: 'haxorus', hydreigonite: 'hydreigon', bisharpite: 'bisharp', zoronite: 'zoroark', zebstrikite: 'zebstrika', miltankite: 'miltank', magcargonite: 'magcargo', sunflorite: 'sunflora', spiritombite: 'spiritomb', stunfiskite: 'stunfisk', froslassite: 'froslass', gothitite: 'gothitelle', reuniclite: 'reuniclus', cryogonite: 'cryogonal', cacturnite: 'cacturne', crawdite: 'crawdaunt', poliwrathite: 'poliwrath', politoedite: 'politoed', slowkingite: 'slowking', shiftrite: 'shiftry', donphanite: 'donphan', chatotite: 'chatot', sudowoodite: 'sudowoodo', marowite: 'marowak', jirachite: 'jirachi', crobatite: 'crobat', breloomite: 'breloom', slakingite: 'slaking', hitmonchanite: 'hitmonchan', hitmonleenite: 'hitmonlee', hitmontopite: 'hitmontop', nidokingite: 'nidoking', nidoqueenite: 'nidoqueen', infernapenite: 'infernape', torterranite: 'torterra', empoleonite: 'empoleon', shucklenite: 'shuckle', dewgongite: 'dewgong', sandslashite: 'sandslash', krookodilenite: 'krookodile', granbullite: 'granbull', toucannonite: 'toucannon', shedinjite: 'shedinja', dragonitenite: 'dragonite', kingdranite: 'kingdra', butterfrenite: 'butterfree' }
const WEATHER = { drizzle: 'damprock', drought: 'heatrock', sandstream: 'smoothrock', snowwarning: 'icyrock' }

/** [score, why] for one item on one Pokémon, or null when it would be wasted */
export const heldRules = (item, x) => {
  const { g, mon, role, attacks, moves, weak, danger, canEvolve, has } = x
  const gen = g.baseGen, mv = (...l) => l.find((m) => moves.has(m)), phys = attacks.filter((m) => m.category === 'Physical').length, spec = attacks.length - phys
  const own = attacks.filter((m) => mon.sp.types.includes(m.type)), sturdy = has('sturdy') || has('multiscale') || has('disguise')
  if (OWN[item]) return OWN[item].includes(mon.id) ? [95, OWN_WHY[item]] : null
  const delta = item.startsWith('delta'), stone = STONE[item.replace(/^delta/, '').replace(/ite[xy]$/, 'ite')]
  if (stone) return mon.id === (delta ? `delta${stone}` : stone) || mon.id === `${stone}delta` && delta ? [90, 'lets it Mega Evolve, if your rules allow it'] : null
  if (BOOSTS[item]) {
    const t = BOOSTS[item], best = own.find((m) => m.type === t) ?? attacks.find((m) => m.type === t)
    return best ? [own.includes(best) ? 46 : 32, `makes its ${t} moves hit harder every turn, with no drawback`] : null
  }
  if (RESIST[item]) {
    const d = danger[RESIST[item]]
    return d && weak(RESIST[item]) > 1 ? [d.d >= 92 && d.d < 190 ? 72 : d.d >= 60 ? 50 : 30, `halves the first ${RESIST[item]} hit, such as ${d.from}'s ${d.move} against ${d.boss}`] : null
  }
  const name = { chanseyeviolite: 1 }[item]
  if (name) return null
  switch (item) {
    case 'eviolite': return canEvolve ? [role.bulk >= 3500 ? 84 : 60, 'makes it 50% bulkier on both sides while it can still evolve'] : null
    case 'leftovers': return has('magicguard') || role.frail ? [30, 'heals a little every turn'] : [role.tanky ? 78 : 56, 'heals it every turn, and it stays longer than any berry']
    case 'blacksludge': return mon.sp.types.includes('Poison') ? [role.frail ? 30 : 77, 'works as Leftovers on a Poison type'] : null
    case 'shellbell': return role.off >= 90 && !role.frail ? [34, 'gives back some HP with each hit'] : null
    case 'toxicorb': return has('poisonheal') ? [96, 'sets off Poison Heal, so it heals every turn and cannot get another status'] : has('toxicboost') ? [90, 'sets off Toxic Boost for 50% more Attack'] : has('guts') ? [52, 'sets off Guts, though the poison adds up'] : null
    case 'flameorb': return has('guts') && phys ? [82, 'sets off Guts for 50% more Attack, and keeps other status away'] : has('flareboost') ? [90, 'sets off Flare Boost'] : null
    case 'lifeorb': return has('magicguard') ? [90, 'adds 30% damage, and Magic Guard ignores the recoil'] : has('sheerforce') ? [88, 'adds 30% damage, and Sheer Force cancels most of the recoil'] : role.off >= 85 && attacks.length >= 2 ? [role.frail ? 50 : 58, 'adds 30% damage. The recoil adds up, so take it for short fights'] : null
    case 'expertbelt': return attacks.length >= 3 && role.off >= 80 ? [55, 'adds 20% to super effective hits, with no recoil'] : null
    case 'choiceband': return phys >= 2 && role.off >= 85 ? [mv('swordsdance', 'dragondance', 'bulkup') ? 50 : 62, 'adds 50% Attack but locks it into one move, so plan which one'] : null
    case 'choicespecs': return spec >= 2 && role.off >= 85 ? [mv('calmmind', 'nastyplot', 'quiverdance') ? 50 : 62, 'adds 50% Special Attack but locks it into one move, so plan which one'] : null
    case 'choicescarf': return attacks.length >= 2 && role.off >= 90 && mon.sp.stats.spe >= 60 && mon.sp.stats.spe <= 110 ? [54, 'lets it outrun faster foes, but locks it into one move'] : null
    case 'assaultvest': return attacks.length >= 3 && !role.frail && role.off >= 80 ? [66, 'adds 50% Special Defense if it only carries attacks'] : null
    case 'muscleband': return phys >= 2 ? [44, 'adds 10% to every physical move'] : null
    case 'wiseglasses': return spec >= 2 ? [44, 'adds 10% to every special move'] : null
    case 'focussash': return sturdy ? null : role.frail || mv('shellsmash', 'dragondance', 'quiverdance', 'swordsdance', 'nastyplot') ? [role.frail ? 76 : 60, 'guarantees it lives through one hit from full HP, even a critical one'] : [26, 'guarantees it lives through one hit from full HP']
    case 'focusband': return [14, 'sometimes saves it, but you can never plan on it']
    case 'sitrusberry': return [role.frail ? 38 : 53, gen < 4 ? 'heals 30 HP once when it drops low' : 'heals a quarter of its HP once, on its own, when bag items are not allowed']
    case 'oranberry': case 'berry': return [mon.level <= 30 ? 40 : 10, `heals 10 HP once${mon.level <= 30 ? ', which is a lot this early' : ''}`]
    case 'berryjuice': return [mon.level <= 35 ? 50 : 16, 'heals 20 HP once']
    case 'goldberry': return [44, 'heals 30 HP once when it drops low']
    case 'figyberry': case 'wikiberry': case 'magoberry': case 'aguavberry': case 'iapapaberry': return [gen >= 7 ? 48 : 28, gen >= 8 ? 'heals a third of its HP once when it is nearly out' : gen === 7 ? 'heals half its HP once when it is nearly out' : 'heals an eighth of its HP once']
    case 'lumberry': case 'miracleberry': return [mv('outrage', 'petaldance', 'rest', 'dragondance', 'swordsdance', 'bellydrum') ? 54 : 47, 'cures any status once, so one burn or sleep cannot ruin the plan']
    case 'chestoberry': case 'mintberry': return mv('rest') ? [role.kind === 'wall' ? 64 : 42, 'wakes it at once after Rest: one free full heal'] : [18, 'wakes it up once']
    case 'persimberry': return mv('outrage', 'petaldance', 'thrash') ? [28, 'cures confusion once'] : null
    case 'rockyhelmet': return role.wall === 'physical' || role.tanky && mon.sp.stats.def >= 90 ? [52, 'hurts everything that touches it, which also breaks Focus Sash and Sturdy'] : null
    case 'lightclay': return mv('reflect', 'lightscreen', 'auroraveil') ? [68, 'makes its screens last 8 turns'] : null
    case 'whiteherb': return mv('shellsmash') ? [86, 'undoes the defense drop from Shell Smash'] : mv('overheat', 'leafstorm', 'dracometeor', 'superpower', 'closecombat') ? [34, 'undoes one stat drop from its own move'] : null
    case 'powerherb': return mv('meteorbeam', 'electroshot', 'geomancy') ? [80, 'skips the charging turn once'] : mv('solarbeam', 'skyattack', 'solarblade') ? [40, 'skips the charging turn once'] : null
    case 'loadeddice': return attacks.some((m) => /iciclespear|rockblast|bulletseed|pinmissile|scaleshot|tailslap|bonerush|populationbomb/.test(m.id)) && !has('skilllink') ? [74, 'makes its multi-hit moves hit four or five times'] : null
    case 'punchingglove': return attacks.filter((m) => /punch|hammerarm|meteormash|drainpunch/.test(m.id)).length ? [has('ironfist') ? 66 : 48, 'boosts its punches and avoids Rough Skin and Static'] : null
    case 'throatspray': return attacks.some((m) => /voice|boomburst|overdrive|snarl|bugbuzz|clangingscales|torchsong/.test(m.id)) ? [60, 'raises Special Attack after its sound move'] : null
    case 'airballoon': return weak('Ground') >= 2 ? [weak('Ground') >= 4 ? 78 : danger.Ground?.d >= 70 ? 64 : 42, 'makes it immune to Ground until it is hit'] : null
    case 'heavydutyboots': return weak('Rock') >= 4 ? [80, 'ignores Stealth Rock, which would take half its HP'] : weak('Rock') >= 2 ? [50, 'ignores Stealth Rock and other hazards'] : [26, 'ignores hazards']
    case 'weaknesspolicy': return !role.frail && role.off >= 90 ? [has('multiscale') || has('solidrock') ? 66 : 40, 'doubles its attacks after a super effective hit it survives. Risky'] : null
    case 'scopelens': case 'razorclaw': return attacks.some((m) => /slash|nightslash|stoneedge|crosschop|psychocut|leafblade|shadowclaw|razorleaf|crabhammer|aircutter/.test(m.id)) ? [has('superluck') || has('sniper') ? 62 : 36, 'raises the odds of critical hits'] : null
    case 'widelens': return attacks.some((m) => m.accuracy && m.accuracy <= 85) || mv('sleeppowder', 'hypnosis', 'willowisp') ? [40, 'helps its shakier moves hit'] : null
    case 'kingsrock': case 'razorfang': return has('skilllink') ? [60, 'with five hits a turn it flinches foes almost half the time'] : role.kind === 'fast' ? [24, 'gives its hits a 10% chance to flinch'] : null
    case 'quickclaw': return mon.sp.stats.spe <= 50 ? [26, 'sometimes lets it move first. A bonus, never a plan'] : null
    case 'brightpowder': case 'laxincense': return [22, 'makes foes miss now and then. A bonus, never a plan']
    case 'bigroot': return mv('leechseed', 'gigadrain', 'drainpunch', 'hornleech') ? [38, 'heals more from its draining moves'] : null
    case 'metronome': return [attacks.length === 1 ? 30 : 16, 'builds up damage when it repeats a move']
    case 'boosterenergy': return has('protosynthesis') || has('quarkdrive') ? [88, 'raises its best stat as soon as it comes in'] : null
    case 'covertcloak': return [30, 'blocks flinches and other extra effects']
    case 'clearamulet': return phys >= 2 ? [42, 'stops Intimidate and other stat drops'] : null
    case 'protectivepads': return phys >= 2 ? [20, 'avoids Rough Skin, Static and the like'] : null
    case 'safetygoggles': return [18, 'blocks powders and weather damage']
    case 'mentalherb': return role.setup || mv('recover', 'spore') ? [16, 'shrugs off one Taunt or Encore'] : null
    case 'damprock': case 'heatrock': case 'smoothrock': case 'icyrock': return Object.entries(WEATHER).some(([a, i]) => i === item && has(a)) && gen > 5 ? [58, 'makes its weather last 8 turns'] : mv({ damprock: 'raindance', heatrock: 'sunnyday', smoothrock: 'sandstorm', icyrock: 'hail' }[item]) ? [44, 'makes its weather last 8 turns'] : null
    case 'salacberry': case 'liechiberry': case 'petayaberry': return mv('bellydrum', 'endure', 'substitute') ? [40, 'boosts it when it drops low'] : null
    default: {
      const gem = item.match(/^(\w+)gem$/)
      const t = gem && own.find((m) => m.type.toLowerCase() === gem[1])
      return t ? [38, `boosts one ${t.type} move, once, when you need a knockout`] : null
    }
  }
}
