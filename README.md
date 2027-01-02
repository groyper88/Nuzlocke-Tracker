# Nuzlocke Tracker

A fork of [nuzlocke.app](https://github.com/Bassel-T/nuzlocke.app) with the same look, plus:

- an ability for every Pokemon, chosen from what it can really have in that game
- encounters listed only once they are really obtainable, with later ones marked 
- a "Before each split" tab with the encounters, TMs and items that open before each gym
- a "Missed items" tab: what was not picked up before each gym, ticked by the running game where its flags are known (docs/live-link.md)
- typings, type charts and moves per game, so no Fairy before gen 6 unless a hack adds it
- an exact damage calculator, and an optional link to DeSmuME, mGBA or Pokemon Insurgence (`docs/live-link.md`)
- a soul-link tab with both players' Pokemon for runs played in Tetherwalk, in the desktop app (`docs/soul-link.md`)
- an optional app for Windows, Mac and Linux that shows this site and connects to the emulator by itself (`docs/desktop-app.md`)

Static site, no server or accounts. Runs are saved in the browser and can be exported.

## Run it

Needs Node 20 or newer.

    npm install
    npm run dev       # then open the address it prints
    npm run build     # writes the finished site to build/, for any static host at a domain root
    npm run validate  # checks data/games
    npm test
    npm run build && node tests/browser.mjs   # clicks through the built app, needs Chrome
    node tests/games.mjs                      # opens every split-aware game in the built app
    node tests/sheet.mjs                      # opens the box sheet in a few games, on a phone screen
    BASE_PATH=/Nuzlocke-Tracker npm run build  # as GitHub Pages serves it; .github/workflows/pages.yml publishes main

## Where things are

- `data/games/<id>.json`: games with split-aware data (`docs/data-format.md`)
- `data/generated/<id>.json`: games that are drawn anew every run (Emerald Rogue); the player adds each place and leader in the "This run" tab
- `data/tips/`: the tips in the Box. `pokemon-<gen>.txt` has the written note of each family, `games.json` each game's rules, picks and sources, `tiers.json` the Smogon in-game tier lists, `sets.json` common sets (made by `scripts/tips-sets.mjs`). The ratings are worked out by `src/lib/tips/engine.js`; `scripts/tips.mjs` leaves out every sentence that is not true in a game.
- `data/original/`: the original app's lists for every other game. `typing.json` says which hacks have Fairy.
- `scripts/build-app.mjs`: turns both into the files the app loads. Runs before `dev` and `build`; its output is not committed.
- `scripts/audit.mjs`: lists what each game still lacks (sprites, items, TMs, encounters, boss teams). Run it after `npm run data`.
- Extra sprites: `scripts/collect/own_sprites.py`, then `extra_icons.mjs` and `extra_sheet.py` (Pokémon and items the original sheets lack), `boss_pictures.py` (trainers).
- `data/item-flags`: which event flag of a game means which item, made by `scripts/collect/item_flags` (`spots.py` for GBA, `spots_ds4.py` and `spots_ds5.py` for DS games, then `match.mjs`). Run `match.mjs` again when a game's item list changes.
- `src/calc`, `src/link`, `static/lua`: damage calculator and emulator link

## License

Copyright (C) 2026 the Nuzlocke Tracker contributors. This program is free software under the GNU General Public License, version 3 (`LICENSE`). Anyone may use, change and share it, but whoever shares a version, changed or not, must share its source code under the same license.

The parts that come from the original nuzlocke.app are Copyright (c) 2021, Diego Ballesteros, and were published under the BSD 3-Clause License. Its notice is kept in `LICENSE-nuzlocke.app`. Versions of this repository from before 2026-12-30 were published under that license too.

Pokémon names and pictures belong to Nintendo, Creatures Inc. and GAME FREAK inc., and the pictures from hacks to their authors. The license does not cover them.

`data/tips/sets.json` is made from [pkmn/smogon](https://github.com/pkmn/smogon) and [pkmn/randbats](https://github.com/pkmn/randbats), and `data/bdsp-learnsets.json` from [Pokémon Showdown](https://github.com/smogon/pokemon-showdown), all under the MIT license.
