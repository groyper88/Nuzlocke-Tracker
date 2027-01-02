# Live link and damage calculator

Both are optional. The tracker works without them, and the link button should be hidden when `canConnect()` is false (phones, Firefox, Safari).

## How it works
1. The player loads `static/lua/nuzlocke-link.lua` in DeSmuME or mGBA. It only reads the game's memory. It writes `nuzlocke-link.json` next to itself, at most twice a second, and only when something changed.
2. In Chrome or Edge the player presses Connect and picks that file. `src/link/connect.ts` watches it. There is no server and nothing else to install.
3. The file holds raw bytes. `src/link/decode.ts` unscrambles them and checks the game's own checksum, so a wrong memory layout shows an error instead of wrong Pokemon.
4. Game Boy Advance hacks renumber and change nearly everything, so nothing about them is written down here. The script searches the cartridge for the name lists (species, moves, abilities, items) and the number tables (base stats, moves), which takes a few seconds after loading. `src/link/gba.ts` compares them with the official data to work out type numbers, ability slots, forms and shortened names. Rebuilt hacks also move their live data around, so the script finds the party, boxes and battle in memory each time.

## Use from the app
    import { canConnect, connectGame, reconnectGame } from './link/connect.ts'
    const link = await connectGame({ gameId, onData, onStatus })   // from a click; null if the picker was closed
    link.stop()

- `onData` gets `LinkData` (`src/link/types.ts`): `party`, `boxes` (null until first read), `battle`, `gameMoves`, `gameSpecies`.
- The stats the game shows are saved with each Pokemon as `stats`. A boxed Pokemon has none in the game's memory, so the last ones are kept until its level, species, nature, IVs or EVs change.
- `mergeLinked(run.mons, [...data.party, ...(data.boxes ?? [])], game.areas, newMon)` returns new `mons` plus `unplaced` (ask which area, often the starter) and `fainted` (offer to mark dead). It never edits a Pokemon marked dead.
- `damage(game, attacker, defender, moveId, { field, gameMoves })` in `src/calc/damage.ts`. `game` is the built `static/games/<id>.json`. A linked Pokemon can be passed as is. Show `notes`: they list every assumption.
- `compareWithGame(game, data.gameMoves)` lists every move where the running game disagrees with our data file. Use it to fix the data.

Load `src/calc/damage.ts` with a dynamic import: `@smogon/calc` is large.

## Which games
| Game | Emulator | State |
|---|---|---|
| Platinum Kaizo | DeSmuME 0.9.13 | Works in the real game (Nightmare update final, 2026-12-29): party, boxes, wild battle, switching, stat drops and the move table. The hack's game code is `JAK7`, so the script recognises it by Platinum's party layout. Doubles and weather are not checked yet. |
| Renegade Platinum and other hacks of US Platinum | DeSmuME | Same layout expected. Untested. |
| HeartGold/SoulSilver, Sacred Gold/Storm Silver | DeSmuME | Party, boxes and battle read correctly on a copy of Storm Silver. |
| Black/White, Blaze Black/Volt White | DeSmuME | Party and battle read correctly on a copy of Black. |
| Black 2/White 2, Blaze Black 2/Volt White 2 | DeSmuME | Black 2 checked in the real game (new game, 2026-12-29): the first trainer battle, stats, moves, types and HP after a turn. White 2 has the same layout but was not run. |
| Diamond/Pearl | DeSmuME | Written from published addresses. Untested. |
| Emerald, Emerald Kaizo | mGBA 0.10+ | First battle checked, weather and screens included. |
| FireRed 1.0, Gaia 3.2 | mGBA | First battle checked. Gaia does not scramble its Pokemon. LeafGreen, Ruby and Sapphire are written but untested. |
| Unbound 2.1 | mGBA | Six party Pokemon match their summary screens; a wild battle checked. Boxed Pokemon: level, moves, EVs, IVs and place checked on 3 in a real save (2027-01-01; before that, all but name and level were read wrongly). |
| Run & Bun 1.07, Inclement Emerald 1.13, Emerald Seaglass 3.0, Emerald Rogue 2.2.1-EX | mGBA | First battle checked. The script cannot read weather and screens here (`battle.field` is null); the player sets them. |
| Elite Redux 2.5 and 2.65 beta 2 | mGBA | First battle checked, all four abilities included. Mega, regional and Redux forms have stats but no name in the game, so they get the name of the Pokemon with the same Pokedex number and their own stats, types and abilities. It has its own packed format (`monBare`). Weather and screens are set by the player. IVs are always 31, with a switch for 0 Speed. |
| SuperMarioMon 1.5.1 Anniversary | mGBA | First battle checked (2026-12-29): its own creatures (numbers 906 to 1072), moves, items and place names are read, and two hits did what the calculator says. The game shortens names, so `src/link/mariomon.ts` lists the app's ids. Weather and screens are set by the player; the changing extra effect of Hammer Throw and the abilities Chaos Emeralds and Transmutate are not calculated. |
| New Generations (April 7 2024) | mGBA | First battle checked on a copy. Its moves, types and stats agree with our data file. The game writes Psyduck and Golduck over each other; `src/link/gba.ts` puts that right by their stats. |
| Radical Red 4.1 | mGBA | First battle checked. Boxes use the same record as Unbound (same code in the game), not tried with a boxed Pokemon. Sevii, Galar and boosted forms are named by number (`src/link/radicalred.ts`). |
| X, Y, Omega Ruby, Alpha Sapphire, Sun, Moon, Ultra Sun, Ultra Moon and hacks of them | Azahar | Built, tested only against a simulated Azahar (`tests/link-3ds.test.mjs`). The addresses come from other trackers. Nobody has run it with a real game yet. |
| Insurgence 2 | none, see below | Checked in the real game: party, boxes and a wild battle. |
| Insurgence 1.2 | none, see below | From the save file, each time the player saves. |
| Switch games | - | Not possible: no emulator we can point to shares its memory. |

## Missed items

Every item that can be taken once has an event flag in the game. The script sends the stretch of memory with the flags (`flags` in the file); `data/item-flags/<game>.json` says which flag is which item; `src/lib/utils/items.js` turns the two into ticks for the "Missed items" tab. In Tetherwalk runs the same flags come out of its checkpoints and saves (`readFlags` in `src/lib/utils/gen3-save.js`), because its feed has no items.

- DS games: `save` in the Lua script says where the flags and the badges are, counted from the party. Badges are no flags there, so the script counts them and sends the number. Sacred Gold and Storm Silver use flags up to 16354, far behind the official ones, so 0x800 bytes are read for that family.
- Items that tick themselves, of those that can be missed:
  - GBA: Radical Red and Hardcore 428 of 463, FireRed and LeafGreen 316 of 322, Fire Red Omega 327 of 333, New Generations 293 of 308, Gaia 297 of 321, Unbound 449 of 563, Ruby 273 and Sapphire 277 of 302, Emerald 321 of 345, Emerald Kaizo 305 of 328, Inclement Emerald 401 of 559, Run & Bun 263 of 284, Emerald Seaglass 347 of 380, SuperMarioMon 245 of 275.
  - DS: Platinum 631 of 651, Platinum Kaizo 435 of 536, Renegade Platinum 228 of 273, HeartGold and SoulSilver 534 of 620, Sacred Gold/Storm Silver 521 of 631, Black and White 194 of 246, Black 2 and White 2 290 of 346, Blaze Black/Volt White 232 of 301, Blaze Black 2/Volt White 2 Redux 332 of 421.
  - The others are marked "by hand": mostly gifts the game remembers in another way, and what can be had again every day.
- By hand only: the games we have no file of (Diamond and Pearl, Elite Redux, Glazed, Blazing Emerald), Insurgence (its game data is encrypted), and all games that are not GBA or DS. Emerald Rogue has no such tab, because its items are new every run.
- Redux: we have no Redux file. It puts other items in the spots of Black 2, and its list names what was there before, so its flags are those of Black 2. Not checked in the game.
- Left out of the list: what shops and prize corners sell, and hidden items that come back.
- Checked in the emulator (2027-01-02), GBA: nothing ticked in a new game of every one of these games; items picked up in Radical Red, FireRed, Fire Red Omega, New Generations, Gaia, Unbound, Ruby, Sapphire, Emerald, Emerald Kaizo, Run & Bun, Inclement Emerald and SuperMarioMon ticked the right entry. In Seaglass and LeafGreen no pick-up was tried.
- DS: in a test copy of each game, a few of its own item balls and hidden items and a badge were put into the player's first room and taken there. The right item, flag and badge came out in Platinum, Platinum Kaizo, Renegade Platinum, HeartGold, SoulSilver, Sacred Gold, Storm Silver, Black, White, Black 2, White 2 and Blaze Black (HeartGold and SoulSilver: the ball was taken before the count began, but its flag was set). Gifts from people come from reading the scripts and were not tried. The real Lua script then read memory copies of these games. Not tried: DeSmuME on Windows with these new parts, and a real Tetherwalk checkpoint.

## 3DS
Lua is not available in Azahar. It has a memory server instead (Emulation > Configure > Debug > Enable RPC server, off by default), which a web page cannot reach. `static/3ds/nuzlocke-link-3ds.mjs` is a small helper without dependencies that asks this server and writes the same `nuzlocke-link.json`.

- By itself: `node nuzlocke-link-3ds.mjs [folder]` (Node 18 or newer).
- In the desktop app: `import { start } from './nuzlocke-link-3ds.mjs'`, then `const link = start({ dir, say })`. `link.file` is the file to watch, `link.stop()` ends it. It can start before Azahar and survives Azahar being closed and opened.
- It recognises the game by its title ID and the update by which party address holds a Pokemon that passes the game's checksum. Hacks that keep the title ID (Rising Ruby, Sinking Sapphire, Photonic Sun, Prismatic Moon) should work the same.
- Weather and screens are not read; the player sets them. When no full copy of an opponent is found, its `personality` is 0 and its IVs, EVs and nature are placeholders, but its stats, ability, moves and types are the game's own.

Emerald Rogue changes how much experience a level takes, so its boxed Pokemon have no level.

## Pokemon Insurgence
Insurgence is a computer game of its own (RPG Maker XP), so there is no emulator. Two ways in, both read by `src/link/insurgence.ts`:

1. **Live, Insurgence 2.** Version 2 runs on mkxp-z, which loads the Ruby files named under `preloadScript` in `mkxp.json`. It also reads a second `mkxp.json` in the player's own folder (`%APPDATA%\Pokemon Insurgence`, `~/.local/share/Pokemon Insurgence`, `~/Library/Application Support/Pokemon Insurgence`). The desktop app puts `static/rgss/nuzlocke-link.rb` and that setting there (`desktop/insurgence.cjs`), so no file of the game is changed and an update of the game keeps the link. The script looks at the party, the boxes and the battle twice a second and writes `nuzlocke-link.json`.
2. **Save file, any version.** `src/link/rxdata.ts` reads `Game.rxdata` (Ruby Marshal; it only builds plain data). It updates when the player saves, and does not name the place a Pokemon was met, because a save only has the map's number: the page asks. In a browser the player picks the file; the desktop app takes the newest one in either folder by itself.

- `src/link/insurgence.json` says what the game's numbers mean. `scripts/link-insurgence.mjs` rebuilds it.
- The script must use `alias_method` on `Graphics.update`, not `prepend`: the game wraps the same method that way, and mixing the two never ends.
- Checked on 2026-12-30 with the official 2.0.1 and a 1.2 save with 32 Pokemon: script and save file agree on every value, and a wild battle is read. The Linux build was tested with the desktop app; the Windows build runs the script in Wine. Trainer and double battles were not tried.
- Tests: `tests/insurgence-link.test.mjs` runs the script in a made-up game (needs Ruby), `desktop/test/insurgence-app.mjs` does the same with the app.

## Checked in the real game (Platinum Kaizo, DeSmuME 0.9.13)
- The script loads and reads the game. All 5 party and 5 box Pokemon match the save file, and one was compared with its summary screens: level, nature, met place, stats, ability and moves are the same.
- Wild battle: the opponent's level, HP, IVs, ability and moves are read, and switching and a -2 Attack drop follow.
- Damage: Knock Off did 18 (calculated 16 to 19). Quick Attack did 4 (calculated 4 to 6).
- `docs/platinum-kaizo-moves.json` is the move table read from the running game. It agrees with hzla's list on 462 of 466 moves. The game differs on Pay Day (40, not 70), Thief (40; no power listed), and Triple Kick and Rock Wrecker (30, not 20). Cut is Normal, 50 power.

## Still to check in the real game
1. The page's Connect picker with the real file.
2. A double battle and weather.
3. Plate-boosted hits and Triple Kick's total.
4. Later battles on mGBA: trainers with several Pokemon, doubles, forms that change in battle.
5. Any 3DS game.

- Friendship (byte 9 of the growth block on GBA, byte 12 of block A on DS, the current handler's on 3DS): layouts from pret/pokeemerald, pokeemerald-expansion, CFRU, Emerald Rogue and PKHeX; tested with made-up Pokemon only. Elite Redux keeps it in bits 118 to 125 (read from its code, and seen rising with steps in 2.5 and 2.65 beta 2); there a new Pokemon starts at 4.

## Tests
`node --test tests/link.test.mjs tests/link-3ds.test.mjs tests/calc.test.mjs`. The link tests run the real Lua script against a fake memory image, so they prove the script and decoder agree with the documented layout. That each hack uses that layout was checked by playing copies to a battle in a test emulator and comparing with the screen.

## Sources
- Memory structures and name lists: pret/pokeplatinum and pret/pokeemerald. `scripts/link-tables.mjs` rebuilds `src/link/tables.json`.
- Addresses: emilyploszaj/vs-link-ersatz (Platinum Kaizo party and boxes), Brian0255/NDS-Ironmon-Tracker (Platinum battle), besteon/Ironmon-Tracker (Emerald, FireRed, Ruby). Only the numbers are used; no code was copied. The first has no licence and the second is GPL-3.0.
- Platinum Kaizo's replaced moves and special rules: hzla/Dynamic-Calc-Decomps (no licence; values only).
- 3DS addresses and battle layout: published trackers for Citra, some GPL-3.0. Only the numbers are used; no code was copied. Azahar's server protocol: its own source.
- Formulas: `@smogon/calc`, MIT.
