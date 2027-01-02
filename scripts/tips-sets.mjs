// Rebuilds data/tips/sets.json: the items and moves people usually run, per generation. They only break ties in the tips.
// node scripts/tips-sets.mjs <folder with pkmn/smogon data/sets> <folder with pkmn/randbats data>   (both MIT)
import fs from 'fs'
const [, , smogon, randbats] = process.argv, norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '')
const flat = (x) => (Array.isArray(x) ? x.flat(3) : x ? [x] : []).map(norm).filter((v) => v && v !== 'noitem' && v !== 'nothing')
const out = {}
for (let gen = 1; gen <= 9; gen++) {
  const by = {}
  const add = (name, moves, items) => {
    const e = (by[norm(name)] ??= { m: {}, i: {} })
    for (const m of moves) e.m[m] = (e.m[m] || 0) + 1
    for (const i of items) e.i[i] = (e.i[i] || 0) + 1
  }
  for (const [name, tiers] of Object.entries(JSON.parse(fs.readFileSync(`${smogon}/gen${gen}.json`)))) for (const sets of Object.values(tiers)) for (const s of Object.values(sets)) add(name, new Set(flat(s.moves)), new Set(flat(s.item)))
  for (const [name, s] of Object.entries(JSON.parse(fs.readFileSync(`${randbats}/gen${gen}randombattle.json`)))) for (const r of s.roles ? Object.values(s.roles) : [s]) add(name, new Set(flat(r.moves ?? s.moves)), new Set(flat(r.items ?? s.items)))
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map((x) => x[0])
  out[gen] = Object.fromEntries(Object.entries(by).map(([id, e]) => [id, [top(e.i, 4), top(e.m, 8)]]))
}
fs.writeFileSync('data/tips/sets.json', JSON.stringify(out))
