// Lists what each game on the "new" page still lacks: sprites, items, TMs, encounters, boss teams.
// Usage: npm run data; node scripts/audit.mjs [game ids, comma separated] [--all: name every gap] [--sprites: also ask the sprite host]
import fs from 'node:fs'
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const args = process.argv.slice(2), all = args.includes('--all'), only = args.find((a) => !a.startsWith('--'))?.split(',')
const games = Object.entries(read('src/lib/data/games.json')).filter(([k, g]) => g.supported !== false && (!only || only.includes(k)))
  .flatMap(([k, g]) => (g.difficulty ?? [':']).map((d) => [k + (d.split(':')[1] ?? ''), g]))
const css = (f, re) => new Set([...fs.readFileSync(f, 'utf8').matchAll(re)].map((m) => m[1]))
const icons = css('src/styles/_pokemon.css', /\.pkm-([a-z0-9-]+)/g), itemIcons = css('src/styles/items.css', /\.pkitem-([a-z0-9-]+)/g)
for (const i of css('src/styles/_items-extra.css', /\.pkitem-([a-z0-9-]+)/g)) itemIcons.add(i)
for (const f of ['_pokemon-blazingem.css', '_pokemon-radicalred.css', '_pokemon-extra.css']) for (const i of css(`src/styles/${f}`, /\.pkm-([a-z0-9-]+)/g)) icons.add(i)
const pictures = new Set(fs.readdirSync('static/assets/img/leaders').map((f) => f.replace(/\.\w+$/, '')))
const remote = new Map()

for (const [id, g] of games) {
  const gaps = {}, add = (k, v) => (gaps[k] ??= new Set()).add(v)
  const list = read(`static/api/pokemon/${g.splitData ? id : id}.json`), by = Object.fromEntries(list.map((p) => [p.alias, p]))
  const seen = (alias, where) => {
    const p = by[alias]
    if (!p) return add('Pokémon unknown to the game', `${alias} (${where})`)
    if (!icons.has(p.sprite)) add('no small icon', p.sprite)
    if (p.imgUrl && !p.imgUrl.startsWith('/assets/')) add('picture on another host', p.alias)
    else if (!p.imgId && !p.imgUrl) add('no picture', p.alias)
    else if (!p.imgUrl) remote.set(String(p.imgId), [...(remote.get(String(p.imgId)) ?? []), `${id}:${alias}`])
    if (!p.types?.length) add('no type', alias)
    if (!p.abilities?.flat().length) add('no ability', alias)
  }
  const route = read(`static/api/route/${id}.json`)
  for (const r of route) {
    if (r.type !== 'route') continue
    const mons = [...(r.encounters ?? []), ...(r.unlocks ?? []).flatMap((u) => u.encounters)]
    if (!mons.length && !g.generated && !r.custom) add('place without encounters', r.name)
    for (const m of mons) seen(m, r.name)
  }
  const starters = ['fire', 'water', 'grass'].filter((s) => fs.existsSync(`static/api/league/${id}.${s}.json`))
  let bosses = 0
  for (const s of starters) for (const [bid, b] of Object.entries(read(`static/api/league/${id}.${s}.json`))) {
    if (!b?.name) continue
    bosses++
    const src = b.img?.src ?? b.img
    if (!src || (src.startsWith('/leaders/') && !pictures.has(src.slice(9)))) add('boss without picture', b.name)
    if (!b.pokemon?.length) add('boss without team', `${b.name} (${bid})`)
    for (const m of b.pokemon ?? []) {
      if (!m) continue
      if (!m.moves?.length) add('boss Pokémon without moves', `${b.name}: ${m.name}`)
      for (const v of m.moves ?? []) if (!v?.type) add('move without type', v?.name)
      if (!m.types?.length || !m.stats) add('boss Pokémon without types or stats', `${b.name}: ${m.name}`)
      if (!by[m.name] && !list.some((p) => p.sprite === m.name)) add('boss Pokémon unknown to the game', m.name)
      const held = m.held?.sprite
      if (held && !itemIcons.has(held)) add('held item without icon', held)
    }
  }
  let n = {}
  if (!g.splitData) add('NO SPLIT DATA', 'no items or TMs, no timing')
  else if (!g.generated) {
    const d = read(`static/games/${id}.json`), tms = {}, count = (x, k) => (n[k] = (n[k] ?? 0) + (x.confidence === 'verified' ? 1 : 0))
    for (const x of d.items) {
      count(x, x.kind); (tms[x.item] ??= []).push(x)
      if (x.confidence !== 'verified') add('item not confirmed', `${x.item} (${x.area})`)
      if (!x.how) add('item without directions', `${x.item} (${x.area})`)
    }
    n.pools = d.areas.reduce((s, a) => s + a.pools.length, 0)
    for (const a of d.areas) for (const p of a.pools) {
      if (p.confidence !== 'verified') add('encounters not confirmed', `${a.name} ${p.method}`)
      if (!p.mons.length) add('empty pool', `${a.name} ${p.method}`)
    }
    for (const b of d.bosses) if (b.confidence && b.confidence !== 'verified') add('boss not confirmed', b.name)
    const guide = read(`static/api/guide/${id}.json`)
    n.splits = guide.splits.map((s) => `${s.items.filter((i) => ['tm', 'hm', 'tutor'].includes(i.kind)).length}/${s.items.filter((i) => !['tm', 'hm', 'tutor'].includes(i.kind)).length}/${s.areas.length}`).join(' ')
    for (const s of guide.splits) if (s.boss && !s.areas.length && !s.items.length) add('split with nothing', s.name)
    // TM numbers that turn up nowhere
    const nums = Object.keys(tms).map((t) => t.match(/^tm-?0*(\d+)/i)?.[1]).filter(Boolean).map(Number), top = Math.max(0, ...nums)
    const lost = Array.from({ length: top }, (_, i) => i + 1).filter((i) => !nums.includes(i))
    if (!nums.length) add('no TMs at all', '')
    for (const i of lost) add('TM without a place', `TM${i}`)
    for (const s of guide.splits) for (const i of s.items) if (['tm', 'hm'].includes(i.kind) && !i.move) add('TM without its move', i.item)
  }
  console.log(`\n${id}  (${g.title}) bosses ${bosses / (starters.length || 1)}, ${Object.entries(n).map(([k, v]) => `${k} ${v}`).join(', ')}`)
  for (const [k, v] of Object.entries(gaps)) console.log(`   ${k}: ${v.size}${all || v.size < 9 ? ` ${[...v].join(', ')}` : ` ${[...v].slice(0, 6).join(', ')} ...`}`)
}
if (args.includes('--sprites')) {
  const ids = [...remote.keys()], bad = []
  const ask = async () => { for (let i; (i = ids.pop()); ) { const r = await fetch(`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${i}.png`, { method: 'HEAD' }); if (!r.ok) bad.push(`${i} ${r.status} ${remote.get(i).slice(0, 4)}`) } }
  await Promise.all(Array.from({ length: 24 }, ask))
  console.log(`\nsprite host: ${remote.size} pictures asked, missing: ${bad.length}\n${bad.join('\n')}`)
}
