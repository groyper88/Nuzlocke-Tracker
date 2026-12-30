# Desktop app (optional, for Windows, Mac and Linux)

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

## Mac and Linux
- mGBA 0.11 connects as on Windows, through `~/.config/mgba/qt.ini` on both (Flatpak: `~/.var/app/io.mgba.mGBA/config`). Packages, AppImages and Flatpaks are found.
- Azahar: `~/.config/azahar-emu/qt-config.ini`, on a Mac `~/Library/Application Support/Azahar/config`. Not tried with a real 3DS game.
- DeSmuME for Mac and Linux has no scripts: its Lua code is left out of every build that isn't for Windows. The Windows DeSmuME inside Wine works on Linux, and the app sets it up like on Windows (`toWine` and `fromIni` translate the paths). On a Mac the same code runs, but nobody has tried it.
- The Mac app is one file for Apple and Intel Macs. It has only an ad-hoc signature, so macOS asks the player to allow it in System Settings, Privacy & Security. It searches only the Applications folders, because looking into Downloads would make macOS ask the player.
- The Linux app keeps Chromium's sandbox. Ubuntu 23.10 and newer block it for unpacked programs, so `nuzlocke-tracker.sh` then shows the two commands that allow it. The path may not contain a space, or the sandbox helper doesn't start.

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
    node package.mjs [win32|linux|darwin]  # desktop/dist; the Mac app needs a Mac
    node test/app.mjs <program> [shots]    # clicks through the app
    node test/real-emulators.mjs <emulators>      # with the real emulators

`.github/workflows/desktop.yml` does all of this on Windows and Linux, and `mac.yml` on an Apple and an Intel Mac. The app is not signed, so Windows shows a SmartScreen warning the first time.

## The download on the website
`.github/workflows/pages.yml` builds the Windows and Linux apps from the same code each time the site is published, and puts them on the site itself. These links always lead to the newest version, in https://groyper88.github.io/Nuzlocke-Tracker/download/:
`Nuzlocke-Tracker-Windows.zip`, `Nuzlocke-Tracker-Linux.tar.xz` and `Nuzlocke-Tracker-Mac.dmg`. Only a Mac can build the last one, and GitHub's Macs are not always available, so `mac.yml` builds it separately. The site takes the newest one that passed on the Intel Mac and did not fail on the Apple one.

- After publishing, the same workflow downloads the file and checks that the zip is whole. If the app can't be built, nothing is published and the last site stays.
- Raise `version` in `desktop/package.json` when something in `desktop/` changes.
- It is built from the repository alone, which holds no game files or saves. Keep it that way.
- GitHub Pages allows 1 GB for the whole site and about 100 GB of downloads a month (a soft limit, several hundred downloads of the app). A GitHub release has more room if that gets tight.

## Updates
From 0.5.0 on the app looks at `download/latest.json` on the site when it starts and every six hours, and asks "Install now" or "Later" when its number there is higher than its own. The menu has "Check for updates..." too. So players only get a prompt when `version` in `desktop/package.json` was raised; changes to the website reach the app without that.
- `update.cjs` downloads the file for this system from the site, compares size and SHA-256 with `latest.json`, and unpacks it. Then the app closes, `swap.cjs` puts the new files in place and opens the app again. If a step fails, the old files come back. Files of the player's in the same folder are not touched.
- The app isn't signed, so an update is as trustworthy as the site itself: whoever can publish the site can publish an app. Keep access to the repository safe.
- Where the app may not change its own folder (Program Files, or on a Mac when it runs from the disk image), it offers the website instead.
- On Linux `chrome-sandbox` stays as it is once the player has allowed it, so that is not needed again.
- `latest.mjs` writes `latest.json` during publishing. The Mac entry has the version of the Mac file, which can be older.
- Test: `node test/update.mjs <folder in dist>` installs a made-up version 99 over a real packaged app.
