// Re-write finished files after a change in lib.mjs that does not need the sources again
import fs from 'node:fs';import{write,META}from'./lib.mjs'
for(const id of Object.keys(META))write(JSON.parse(fs.readFileSync(`/home/user/nuzlocke-tracker/data/games/${id}.json`)))
