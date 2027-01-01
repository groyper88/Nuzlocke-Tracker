# Soul-link runs in Tetherwalk

[Tetherwalk](https://github.com/tetherwalk/tetherwalk) is a co-op mod for Emerald, FireRed, LeafGreen and Radical Red 4.1. Its PC app can serve a read-only feed on the player's own computer (Settings, OBS view; port 38125; its `docs/feed-api.md`, v1). The tracker reads that feed and shows both parties and the pairs by area in a "Soul link" tab. Tetherwalk itself is not changed and none of its code (GPL-3.0) is used here.

- **Only in the desktop app.** The feed refuses other websites, so `desktop/tetherwalk.cjs` asks for it. In a browser the tab only appears in a run that already has soul-link data, and shows what was last seen. The Android version of Tetherwalk has no feed.
- **For the pairs the partner needs nothing.** Tetherwalk asks the partner's game for its half by itself, on any device. For details (below) the partner needs a Windows PC with the OBS view on and this app, 0.4.0 or newer.
- **In the feed:** party (species, nickname, level, HP, nature, held item) and, per area, the first Pokemon found in the party and then the boxes (species, met level, fallen). **Not in the feed:** abilities, moves, IVs, EVs.
- **A pair dies together.** When either half falls, the player's own Pokemon in that area is marked dead, with a note and an Undo. What was undone stays undone, until that half is seen alive and falls again.
- **The Box has two tabs** in such a run: the player's own, and the partner's, view only.

## Abilities, moves, IVs and EVs
They come from the player's own Tetherwalk save files (`%APPDATA%/Godot/app_userdata/Tetherwalk/saves`), matched to the feed by personality values. From app 0.4.1 also from Tetherwalk's own checkpoints (`checkpoints/<rom>/<id>.ss`, raw mGBA 0.10 states with the console's memory), which it writes every five minutes, at story moments and on every save in the game; so these details follow within about five minutes. Each Pokemon is taken from the newest file. The feed itself is read every second. Radical Red arranges its save differently, so there only the checkpoints are read (`readRed`; numbers of version 4.1 in `src/link/radicalred.json`, read from the cartridge): the party and the first 19 of its 25 boxes.

The partner sees them only when both agree: one makes a code in the "Soul link" tab, the other pastes it. The two apps then talk directly over the same Wi-Fi or virtual network that Tetherwalk needs. No server, no account.

What listens, when, and what can be read or written (`desktop/share.cjs`):
- Nothing until a player presses "Make a code". Then TCP port 38126 (up to 38136 if taken) for at most ten minutes. It closes as soon as the partner is connected. Later it opens only while a paired run is open and the partner is away, and only the stored partner can get in.
- The code holds the local addresses, the port and a random 128-bit secret, and works once. The first proven partner gets a new key, kept in `soul-share.json` in the app's data folder. "Stop sharing" on either side deletes it.
- Only home and virtual network addresses are connected to or accepted (10/8, 172.16/12, 192.168/16, 100.64/10, 25/8, 26/8). At most 4 unproven connections, 5 seconds each, 50 failed tries per code.
- All messages are AES-256-GCM with a key per direction and connection, and a counter against repeats. At most 512 KB each. There are four: hello, ping, the Pokemon list, stop.
- Sent: the run's Pokemon (species, nickname, nature, ability, level, item, moves, IVs, EVs, area, dead or not). Nothing else of the save. Received: the same fields; everything is checked in `fromShare`, unknown fields and species are dropped, and text is shown as text.
- The page can only call `create`, `join`, `open`, `send`, `state`, `stop` and `tetherwalkSaves`. It never passes an address other than inside a code, nor a file path. `tether-saves.cjs` reads two fixed folders (`saves` and `checkpoints` of Tetherwalk) and writes nothing; a file is read again only when its time or size changed.

## In the code
- `src/lib/utils/soul.js`: feed to pairs, without browser code. `src/lib/soul.js`: polling, once a second on the run's page. `SoulPanel.svelte`: which run the game belongs to, and the notes about the fallen. `SoulLink.svelte`: the tab. `SoulShare.svelte`: the code. `PartnerBox.svelte`: the partner's tab in the Box. `src/lib/utils/gen3-save.js`: the save reader.
- The save key `__soul` holds both parties, the pairs and `ids`, the player's own personality values, which tell runs apart. The partner's Pokemon are never saved as encounters. The player's own fill empty areas only. `__soul.buried` and `__soul.kept` remember who was marked dead and what was undone; `__soul.box` is the partner's shared list.
- `species` in the feed is the game's own number, although its documentation says National Dex. The two differ for Hoenn Pokemon (Treecko is 277). Radical Red numbers its own way, so there the name decides (the game cuts names to ten letters, such as "Crabominbl"; `shortened`). Its natures are missing from the feed and come from the personality value.
- A starter is met on Route 101 or in Pallet Town for the game, but goes to the tracker's "Starter" row.
- With Tetherwalk's death rules off, a Pokemon at 0 HP counts as fainted, not lost.

- `applyFeed` never writes empty values. The encounter row drops them, so an empty one would make the two overwrite each other every second, once for every encounter (this was the lag of 2026-12-30). `desktop/test/app.mjs` counts the writes.
- While another window is in front, the desktop app's page pauses its animations (`resting` in the app layout).

## Tested
`tests/soul.test.mjs`, `tests/gen3-save.test.mjs`, `desktop/test/*.test.mjs` and the end of `desktop/test/app.mjs`, where two copies of the app pair with a code on one computer. The answer in `tests/tetherwalk-feed.json` came from Tetherwalk's own server code (main, 2026-12-29) fed with two made-up games; the save files are built by `tests/gen3-sav.mjs`. Not tried yet: a real game with two players, two computers, a real Tetherwalk save or checkpoint. Radical Red: on a player's PC the feed of a game without a Pokemon yet was seen (empty party, state `empty`); with a party, and its checkpoints, only with made-up ones.
