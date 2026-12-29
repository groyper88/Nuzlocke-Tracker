# Soul-link runs in Tetherwalk

[Tetherwalk](https://github.com/tetherwalk/tetherwalk) is a co-op mod for Emerald, FireRed, LeafGreen and Radical Red 4.1. Its PC app can serve a read-only feed on the player's own computer (Settings, OBS view; port 38125; its `docs/feed-api.md`, v1). The tracker reads that feed and shows both parties and the pairs by area in a "Soul link" tab. Tetherwalk itself is not changed and none of its code (GPL-3.0) is used here.

- **Only in the desktop app.** The feed refuses other websites, so `desktop/tetherwalk.cjs` asks for it. In a browser the tab only appears in a run that already has soul-link data, and shows what was last seen. The Android version of Tetherwalk has no feed.
- **The partner needs nothing.** Tetherwalk asks the partner's game for its half by itself, on any device.
- **In the feed:** party (species, nickname, level, HP, nature, held item) and, per area, the first Pokemon found in the party and then the boxes (species, met level, fallen). **Not in the feed:** abilities, moves, IVs, EVs.

## In the code
- `src/lib/utils/soul.js`: feed to pairs, without browser code. `src/lib/soul.js`: polling, once a second on the run's page. `SoulPanel.svelte`: which run the game belongs to, and marking the fallen. `SoulLink.svelte`: the tab.
- The save key `__soul` holds both parties, the pairs and `ids`, the player's own personality values, which tell runs apart. The partner's Pokemon are never saved as encounters. The player's own fill empty areas only; nobody is marked dead without a click.
- `species` in the feed is the game's own number, although its documentation says National Dex. The two differ for Hoenn Pokemon (Treecko is 277). Radical Red numbers its own way, so there the name decides.
- A starter is met on Route 101 or in Pallet Town for the game, but goes to the tracker's "Starter" row.
- With Tetherwalk's death rules off, a Pokemon at 0 HP counts as fainted, not lost.

## Tested
`tests/soul.test.mjs`, `desktop/test/tetherwalk.test.mjs` and the end of `desktop/test/app.mjs`. The answer in `tests/tetherwalk-feed.json` came from Tetherwalk's own server code (main, 2026-12-29) fed with two made-up games. Not tried yet: a real game with two players, and Radical Red.
