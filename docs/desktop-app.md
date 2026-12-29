# Desktop app (optional, Windows)

`desktop/` is the tracker's website in its own window (Electron), plus the one thing a website cannot do: set up the emulators and read the link file without asking. There is no second copy of the tracker. The website works the same without it.

## What is automatic
| Emulator | After pressing Connect once |
|---|---|
| DeSmuME 0.9.13 | Loads the link by itself whenever a game opens. `[Scripting] AutoLoad=1` in `desmume.ini` makes it run `<Lua folder>/<game file name>.lua`, so the app puts a one-line file there for every game it knows: the last ten opened and every .nds next to them. A game from a new folder gets its file within seconds of being opened, so it connects from the second time on. DeSmuME opens a small script window; closing that window stops the link. |
| mGBA 0.11 or newer | Loads the link by itself at startup, for every game, with no window. The app adds it to mGBA's own list of startup scripts (`[autorunSettings]` in `qt.ini`). |
| Azahar (3DS) | The app turns on Azahar's memory server ("Enable RPC server") and runs the 3DS helper itself, so neither Node.js nor a terminal is needed. Not tried with a real 3DS game yet. |
| mGBA 0.10 | Cannot start scripts by itself, so the app asks the player to update. |

An emulator that is open during Connect has to be closed and opened again, because they read these settings only when they start. Azahar must be closed during Connect, because it overwrites its settings when it closes.

The first time a run meets a game, the player confirms that they belong together ("Use this game for this run"). From then on the page recognises the save by the Pokémon they share, so opening another run or another save never mixes them up.

## How it fits together
- The window shows https://groyper88.github.io/Nuzlocke-Tracker, so changes to the website appear in the app without a new download. Without internet it serves the build inside the app at the same address, so runs are the same either way.
- `emulators.cjs` finds the emulators and changes their settings. Disconnect takes everything back out. Scripts the player made are never overwritten.
- Each emulator gets its own copy of `nuzlocke-link.lua` in the app's data folder, updated from the site at every start. The app passes on the newest `nuzlocke-link.json` that is less than 15 seconds old. The 3DS helper (`static/3ds/nuzlocke-link-3ds.mjs`) runs inside the app and writes to `link/azahar/`; it is taken from the app's own copy, never from the site.
- `preload.cjs` gives the page `window.nuzlockeDesktop` with `read()` and `setup()`, and for soul links `tetherwalk(port)`, `tetherwalkSaves(have)` and `share` (`docs/soul-link.md` says what these open and read). The page side is `desktopHandle` in `src/link/connect.ts` and `guarded` in `src/lib/live.js`.
- Runs live in the app's own storage, separate from the browser's. Move one with Download save and Import saved game on the saves page.

## Build and test
    BASE_PATH=/Nuzlocke-Tracker npm run build
    cd desktop && npm ci
    npm test
    node package.mjs                       # desktop/dist, works on Linux too
    node test/app.mjs <program> [shots]    # clicks through the app
    node test/windows.mjs <emulators>      # Windows only, with the real emulators

`.github/workflows/desktop.yml` does all of this on Windows and keeps the finished app as a download on the run's page. The app is not signed, so Windows shows a SmartScreen warning the first time.

## Publishing a new version
The download on the website is a release of this repository. Its link always leads to the newest one:
https://github.com/groyper88/Nuzlocke-Tracker/releases/latest/download/Nuzlocke-Tracker-Windows.zip

1. Raise `version` in `desktop/package.json`, merge to `main`, and wait until the site is published: the app shows the site.
2. Build from `main` as above, rename the folder in `desktop/dist` to `Nuzlocke Tracker` and zip that folder as `Nuzlocke-Tracker-Windows.zip`. The file name must stay the same, or the link breaks.
3. Check that the zip holds no game files, saves or personal paths.
4. Create the release `desktop-v<version>` with that one file, marked as latest.
