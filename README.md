# Nuzlocke Tracker

A rewrite of [Bassel-T/nuzlocke.app](https://github.com/Bassel-T/nuzlocke.app) (BSD 3-Clause, notice in `LICENSE-original`).
Static site, no server; runs are saved in the browser and can be exported.

    npm install
    npm run games     # checks data/games and builds public/games
    npm run dev
    npm test

Game files: see `docs/data-format.md`. Sprites load from PokeAPI's sprites repository.
