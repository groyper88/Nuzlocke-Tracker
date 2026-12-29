# Game data format, version 1

One JSON file per game in `data/games/<id>.json`, typed by `src/lib/schema.ts`.
Check it with `node scripts/validate.mjs data/games/<id>.json`.

## Ids
- species, moves, items and abilities use Pokemon Showdown names in lower case kebab form: `mr-mime`, `thunder-wave`, `nidoran-f`, `raichu-alola`.
  The app matches them with punctuation removed. Ability names may be written normally ("Cute Charm").
- split, boss and area ids are any unique kebab string.

## Rule that matters most
`from` is the split where the player can **really obtain** the thing, not where they can first walk into the area.
List every gate in `requires` and every gate's origin in a split's `grantsDuring` or `grantsOnClear`.
The validator fails when `from` is earlier than a gate. Example, vanilla Emerald:

    split roxanne:  grantsOnClear ["badge-1"]
    split flannery: grantsOnClear ["badge-4"]
    split norman:   grantsDuring ["go-goggles"]
    area rustboro-city: pools [{ method: "fossil", from: "norman", requires: ["go-goggles"], ... }]

So Rustboro never appears before Roxanne. If you cannot establish timing from a source, set
`confidence: "unverified"` and say why in `note`. Never guess and mark it verified. The "Before each split" tab moves
unverified entries out of the gym lists into "Not confirmed". When sources leave two splits open, use the later one.

An area with grass now and water later is ONE area with two pools with different `from`. It appears at its
earliest split. Every pool of an area, static and gift Pokémon included, is one encounter: one row in the app, whose
dropdown says how each Pokémon is met and, for later pools, after which boss it opens.

## Only differences
`changes` holds only what differs from `baseGen` (data comes from @pkmn/dex for that generation, which already
gives pre-gen-6 typings). Do not copy unchanged species or moves. For a gen 3 hack with modern mechanics set
`baseGen` to the generation its mechanics imitate, e.g. 8 or 9, and `physicalSpecialSplit: true`.

`changes.removedMoves` lists base-game moves the hack replaced. A move may have type `"???"`.

## How a game appears in the app
- `logo`: file in `static/assets/img/logos`, without `-small.png`. Reuse the original game's logo where there is one.
- `replaces`: key of the entry in `data/original/games.json` that this file supersedes (e.g. `renplat`), or a list of keys when one file covers paired versions. The old entry
  leaves the new-game list; runs already saved under it keep the old data.
- boss `group`: `gym-leader`, `elite-four`, `rival`, `evil-team` or `mini-boss`. `image`: trainer picture name.
- `npm run data` rebuilds the app's files after a change.

## Abilities
`mechanics.activeAbilities` is how many are active at once. A tracked Pokemon stores `abilities: string[]`, one per
slot. Elite Redux uses 4: `abilitySlots: [["A","B","C"],["Innate1"],["Innate2"],["Innate3"]]`.

## Emerald Rogue
`run: "generated"`: splits are the run's stages, `areas` may be empty, and `pools` holds candidate species and items.
The player (or the Lua link) adds areas during the run; they are stored in the save, not in the game file.

`data/generated/emerald-rogue.json` holds Emerald Rogue EX. Its `pools`, all worked out from the game's source code:
- `route:<id>`: the three types a route map draws from, then `drops-N`, its item rarity bonus.
- `wild:<split>:<type>`: species that can appear in grass for that type. For a route, join the lists of its three types.
  The run picks a few of them. The lists assume the level cap is reached; earlier in a stage a species can be one evolution lower.
- `tm`: `tm16:ice-beam`. Any TM can turn up in a TM shop from the start (10% chance each, plus 5% per badge).
- `tm-ground:<split>` and `held-ground:<split>`: what can lie on the ground. Held items never do before the fourth badge.
- `held-shop`: held items the shops can stock.
- `legendary`: legendary rooms the path can contain.
- `gym-leaders`, `elite-four`, `champions`, `rivals`: `Brock|rock|kanto`. Teams are built per run, so bosses have no `variants`.
Wild Pokemon are 7 levels under the current cap (level 4 at the very start). Bosses match the cap: 15, 25 ... 85, 88, 91, 94, 97, 100.

## Tracked Pokemon (what the Lua link writes)
    { uid, areaId, species, nickname, status, nature, abilities: string[], level,
      ivs: Stats|null, evs: Stats|null, moves: string[], item: string|null,
      source: "manual"|"link", personality?: number, updatedAt: ISO string }
Match a linked Pokemon to an existing one by `personality`, then by species+nickname. A link must never be required.
Never overwrite a manual status of "dead".
