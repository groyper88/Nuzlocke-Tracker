# Live link and damage calculator

Both are optional. The tracker works without them, and the link button should be hidden when `canConnect()` is false (phones, Firefox, Safari).

## How it works
1. The player loads `public/lua/nuzlocke-link.lua` in DeSmuME or mGBA. It only reads the game's memory. It writes `nuzlocke-link.json` next to itself, at most twice a second, and only when something changed.
2. In Chrome or Edge the player presses Connect and picks that file. `src/link/connect.ts` watches it. There is no server and nothing else to install.
3. The file holds raw bytes. `src/link/decode.ts` unscrambles them and checks the game's own checksum, so a wrong memory layout shows an error instead of wrong Pokemon.

## Use from the app
    import { canConnect, connectGame, reconnectGame } from './link/connect.ts'
    const link = await connectGame({ gameId, onData, onStatus })   // from a click; null if the picker was closed
    link.stop()

- `onData` gets `LinkData` (`src/link/types.ts`): `party`, `boxes` (null until first read), `battle`, `gameMoves`, `gameSpecies`.
- `mergeLinked(run.mons, [...data.party, ...(data.boxes ?? [])], game.areas, newMon)` returns new `mons` plus `unplaced` (ask which area, often the starter) and `fainted` (offer to mark dead). It never edits a Pokemon marked dead.
- `damage(game, attacker, defender, moveId, { field, gameMoves })` in `src/calc/damage.ts`. `game` is the built `public/games/<id>.json`. A linked Pokemon can be passed as is. Show `notes`: they list every assumption.
- `compareWithGame(game, data.gameMoves)` lists every move where the running game disagrees with our data file. Use it to fix the data.

Load `src/calc/damage.ts` with a dynamic import: `@smogon/calc` is large.

## Which games
| Game | Emulator | State |
|---|---|---|
| Platinum Kaizo | DeSmuME 0.9.13 | Works in the real game (Nightmare update final, 2026-12-29): party, boxes, wild battle, switching, stat drops and the move table. The hack's game code is `JAK7`, so the script recognises it by Platinum's party layout. Trainer battles, doubles and weather are not checked yet. |
| Other hacks of US Platinum (Renegade Platinum) | DeSmuME | Same layout expected. Untested. |
| Emerald Kaizo | mGBA 0.10+ | Emerald's layout expected. Untested. |
| Run & Bun, Inclement Emerald, Elite Redux, Emerald Seaglass, Emerald Rogue | mGBA | Not supported yet. Each keeps its data in its own place, which can change with each version. The script says so. |
| Radical Red, Unbound, Gaia | mGBA | Not supported yet. Built on FireRed with changed data. The script says so. |
| HeartGold/SoulSilver and Black/White hacks | DeSmuME | Not built yet. |
| 3DS hacks | Azahar | Not built. Azahar can share memory over a local network port (its RPC server setting), which a web page cannot open, so this needs a small helper program. |

## Checked in the real game (Platinum Kaizo, DeSmuME 0.9.13)
- The script loads and reads the game. All 5 party and 5 box Pokemon match the save file, and one was compared with its summary screens: level, nature, met place, stats, ability and moves are the same.
- Wild battle: the opponent's level, HP, IVs, ability and moves are read, and switching and a -2 Attack drop follow.
- Damage: Knock Off did 18 (calculated 16 to 19). Quick Attack did 4 (calculated 4 to 6).
- `docs/platinum-kaizo-moves.json` is the move table read from the running game. It agrees with hzla's list on 462 of 466 moves. The game differs on Pay Day (40, not 70), Thief (40; no power listed), and Triple Kick and Rock Wrecker (30, not 20). Cut is Normal, 50 power.

## Still to check in the real game
1. The page's Connect picker with the real file.
2. A trainer battle, a double battle and weather.
3. Plate-boosted hits and Triple Kick's total.
4. Everything on mGBA.

## Tests
`node --test tests/link.test.mjs tests/calc.test.mjs`. The link tests run the real Lua script against a fake memory image, so they prove the script and decoder agree with the documented layout, not that a hack uses that layout.

## Sources
- Memory structures and name lists: pret/pokeplatinum and pret/pokeemerald. `scripts/link-tables.mjs` rebuilds `src/link/tables.json`.
- Addresses: emilyploszaj/vs-link-ersatz (Platinum Kaizo party and boxes), Brian0255/NDS-Ironmon-Tracker (Platinum battle), besteon/Ironmon-Tracker (Emerald). Only the numbers are used; no code was copied. The first has no licence and the second is GPL-3.0.
- Platinum Kaizo's replaced moves and special rules: hzla/Dynamic-Calc-Decomps (no licence; values only).
- Formulas: `@smogon/calc`, MIT.
