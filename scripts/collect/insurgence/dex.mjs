// Pokemon Insurgence: species, moves, abilities and learnsets.
// GAME = tables read out of the game (github.com/hebopaul/pok-insurgence-save-editor, gen_resources/).
// MEGA = types, abilities and evolutions of the hack's own Pokemon and Mega Evolutions (github.com/tsheinen/PS-Insurgence, mods/insurgence/pokedex.js).
import fs from 'node:fs'
import { Dex, norm, kebab, problems } from '../lib.mjs'
const SRC = process.env.INS ?? process.env.HOME + '/src/ins'
const T = (f) => fs.readFileSync(`${SRC}/hebopaul_pok-insurgence-save-editor/gen_resources/${f}`, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(' | ').map((x) => x.replace(/^\|?\s*|\s*\|?$/g, '').trim()))
const D6 = Dex.forGen(6)
const STAT = ['hp', 'atk', 'def', 'spa', 'spd', 'spe']
const TYPO = { feintattack: 'Feint Attack', faintattack: 'Feint Attack', vicegrip: 'Vise Grip', hijumpkick: 'High Jump Kick', smellingsalt: 'Smelling Salts', compoundeyes: 'Compound Eyes', lightningrod: 'Lightning Rod' }
export const moves = {}, moveName = {}, abilityNames = {}
const moveRows = T('move_data.txt')
for (const [id, name, type, cat, pp, pow, acc, desc] of moveRows) {
  const n = TYPO[norm(name)] ?? name, b = D6.moves.get(norm(n)), same = b.exists && norm(b.name) === norm(n), k = kebab(same ? b.name : name)
  moveName[id] = k
  if (/^hidden-power/.test(k) || type === 'Shadow') continue
  const c = {}, T2 = type === 'Crystal' ? '???' : type
  if (same) {
    if (T2 !== b.type && b.type !== '???') c.type = T2
    if (cat !== b.category) c.category = cat
    if (+pow > 1 && +pow !== b.basePower) c.power = +pow
    const ba = b.accuracy === true ? null : b.accuracy, a = +acc || null
    if (a !== ba && cat !== 'Status') c.accuracy = a
    if (+pp && +pp !== b.pp) c.pp = +pp
  } else Object.assign(c, { name, type: T2, category: cat, power: +pow > 1 ? +pow : 0, accuracy: +acc || null, pp: +pp, priority: 0, desc: desc ?? '' })
  if (Object.keys(c).length) moves[k] = c
}
export const abilities = {}
const abil = (a) => { if (!a) return; const x = Dex.abilities.get(norm(TYPO[norm(a)] ?? a)); return x.exists && x.gen <= 6 ? x.name : (abilityNames[a] = a) }
const abilDesc = Object.fromEntries(T('ability_data.txt').map(([, n, d]) => [n, d]))
// the hack's own monsters outside the Delta list; the later numbers belong to other Pokemon in the official games
const OWN = (id) => (+id > 721 ? 1 : 0)
export const idOf = {}
const label = Object.fromEntries(T('species_names.txt').map(([i, n]) => [i, n]))
/** 727 -> delta-bulbasaur, 868 -> delta-beldum-grass */
for (const [id, name] of T('pokemon_data.txt')) if (OWN(id)) { label[id] = (label[id] ?? name).replace(/^(Delta (?:Beldum|Metang|Metagross)) \(Ground\)/, '$1 (Spider)').replace(/^(Delta (?:Beldum|Metang|Metagross)) \(Grass\)/, '$1 (Ruin)').replace(/^(Delta (?:Dwebble|Crustle)) \(Grass\)/, '$1 (Berry)').replace(/^(Delta (?:Dwebble|Crustle)) \(Fairy\)/, '$1 (Cake)'); idOf[id] = kebab(label[id].replace(/[()]/g, '')) }
const learn = Object.fromEntries(T('learnset_data.txt').map(([i, l]) => [i, l.split(' ')]))
const teach = Object.fromEntries(T('teachable_data.txt').map(([i, l]) => [i, l.split(' ')]))
// ---- machine moves, so that `tms` holds only what a TM or HM of this game teaches
export const TM = {}
for (const r of T('item_data.txt')) if (/^[TH]M\d+$/.test(r[2])) TM[r[2].toLowerCase()] = r[9]
const machine = new Set(Object.values(TM))
// ---- PS-Insurgence dex: a module of plain data, read in its own context
const text = fs.readFileSync(`${SRC}/tsheinen_PS-Insurgence/mods/insurgence/pokedex.js`, 'utf8')
export const ps = {}
for (const m of text.matchAll(/^\t"?([a-z0-9]+)"?: \{([\s\S]*?)^\t\},?$/gm)) {
  const g = (re) => m[2].match(re)?.[1]
  ps[m[1]] = { id: m[1], species: g(/species: "([^"]+)"/), base: g(/baseSpecies: "([^"]+)"/), types: [...(g(/types: \[([^\]]+)\]/) ?? '').matchAll(/['"](\w+)['"]/g)].map((x) => x[1]),
    abilities: [...(g(/abilities: \{([^}]+)\}/) ?? '').matchAll(/"([^"]+)"/g)].map((x) => x[1]), stats: Object.fromEntries([...(g(/baseStats: \{([^}]+)\}/) ?? '').matchAll(/(\w+): ([\d.]+)/g)].map((x) => [x[1], +x[2]])),
    evos: [...(g(/evos: \[([^\]]+)\]/) ?? '').matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]), prevo: g(/prevo: "([^"]+)"/), evoLevel: g(/evoLevel: "?(\d+)/) }
}
const PREVO = { 'delta-gallade': 'delta-kirlia', 'delta-gardevoir': 'delta-kirlia', 'delta-froslass': 'delta-snorunt', 'delta-glalie': 'delta-snorunt', 'delta-huntail': 'delta-clamperl', 'delta-gorebyss': 'delta-clamperl' }
export const species = {}, num = {}
const rows = T('pokemon_data.txt')
for (const r of rows) {
  const [id, name] = r, t = [...new Set([r[2], r[3]].filter(Boolean))], stats = Object.fromEntries(STAT.map((s, i) => [s, +r[6 + i]])), ab = [r[29], r[30], r[31]].filter(Boolean).map(abil), slots = [[...new Set(ab)]]
  const ls = (learn[id] ?? []).map((x) => { const [level, m] = x.split(':'); return { move: moveName[m], level: +level } }).filter((x) => x.move)
  const tms = [...new Set((teach[id] ?? []).filter((m) => machine.has(m)).map((m) => moveName[m]))]
  if (idOf[id]) { species[idOf[id]] = { name: label[id], num: +id, types: t, baseStats: stats, abilitySlots: slots, evolutions: [], learnset: ls, tms }; continue }
  let b = D6.species.get(norm(name.replace('é', 'e'))); if (!b.exists || b.num !== +id) b = D6.species.all().find((s) => s.num === +id && !s.forme)
  if (!b) { if (+id < 722) problems.push(`species? ${id} ${name}`); continue }
  idOf[id] = kebab(b.name.normalize('NFC')); label[id] ??= b.name
  const c = {}
  if ([...t].sort().join() !== [...b.types].sort().join()) c.types = t
  // the table lists the last three stats of these in another order than the game shows them, and has Scatterbug's and Spewpa's swapped; the wiki and the calculator use the normal values
  const odd = +id >= 650 && +id <= 721 && Math.abs(Object.values(stats).reduce((a, v) => a + v) - Object.values(b.baseStats).reduce((a, v) => a + v)) < 1 || ['664', '665'].includes(id)
  const bs = odd ? {} : Object.fromEntries(Object.entries(stats).filter(([k, v]) => v !== b.baseStats[k])); if (Object.keys(bs).length) c.baseStats = bs
  const own = ['0', '1', 'H'].map((k) => b.abilities[k]).filter(Boolean)
  if ([...slots[0]].sort().join() !== [...own].sort().join()) c.abilitySlots = slots
  c.learnset = ls; c.tms = tms
  species[idOf[id]] = c
}
// ---- how the Deltas evolve (github.com/infinitel8p/PokeDex, taken from the wiki)
{
  const t = fs.readFileSync(`${SRC}/infinitel8p_PokeDex/src/data/insurgence-pokemon.ts`, 'utf8'), how = {}
  for (const p of JSON.parse(t.slice(t.indexOf('= [') + 2, t.lastIndexOf(']') + 1))) for (const e of p.evolution ?? []) if (e.condition) how[norm(e.name)] = e.condition
  const tidy = (c) => { const l = c.match(/Level \d+[^{<]*/)?.[0].replace(/\(Female|\{.*/, '').trim(), sex = /Female/i.test(c) ? ', female' : /Male/i.test(c) ? ', male' : ''
    c = c.replace(/\{\{[^}]*\}*|<[^>]+>|\((?:Fe)?male.*/gi, '').replace(/^(?:Rare Candy|Soothe Bell|Revival Herb|DexNav|\w+tm) /i, '').replace(/(?:Fe)?male only/i, '').trim()
    c = c.replace(/^(.+ Stone) \1$/, '$1').replace(/^.*(Trade holding .*)$/, '$1').replace(/^Trading$/, 'Trade').replace(/^(?:Minimum )?Friendship/, 'High friendship')
    return (l ? l + (/during the day/.test(c) ? ' during the day' : '') : c.replace(/^(\w+ Stone).*$/, '$1')) + sex }
  const by = Object.fromEntries(Object.keys(species).map((k) => [norm(k), k])), last = {}
  for (const p of JSON.parse(t.slice(t.indexOf('= [') + 2, t.lastIndexOf(']') + 1))) {
    const ch = (p.evolution ?? []).map((e) => ({ id: by[norm(e.name)], name: e.name, how: e.condition })); if (!ch.length) continue
    ch.forEach((e, n) => { if (!e.id) problems.push(`evolution? ${e.name}`); if (!e.id || !e.how) return
      // two endings of one line both come from the stage before the first of them
      const from = PREVO[e.id] ?? ch[n - 1]?.id, list = from && species[from].evolutions
      if (!list) problems.push(`evolves from? ${e.id}`); else if (!list.some((x) => x.to === e.id)) list.push({ to: e.id, how: tidy(e.how) }) }) }
  for (const [a, b, h] of [['magneton', 'magnezone', 'Level up in the Whirl Islands'], ['nosepass', 'probopass', 'Level up in the Whirl Islands'], ['inkay', 'malamar', 'Level 30'], ['delta-pichu', 'delta-pikachu', 'High friendship'], ['delta-pikachu', 'delta-raichu', 'Moon Stone or Shiny Stone']]) species[a].evolutions = [{ to: b, how: h }]
}
// ---- Mega Evolutions, armors and primal forms only this hack has. Stats: the game. Types and abilities: the wiki's Mega Evolution page.
export const forms = {}
/** '3_1' -> venusaur-mega, for the live link (scripts/link-insurgence.mjs) */
export const formId = {}
{
  const W = JSON.parse(fs.readFileSync(process.env.WIKI ?? '/tmp/wiki.json', 'utf8'))['Mega Evolution'].megas
  const names = Object.fromEntries(T('form_data.txt').map(([i, , f, n]) => [i + '_' + f, n])), stats = Object.fromEntries(T('form_override_data.txt').map(([i, f, s]) => [i + '_' + f, s.split(' ').map(Number)]))
  const OTHER = { // [types, ability] from each Pokemon's own wiki page
    '150_1': [['Psychic'], 'Hubris'], '150_4': [['Psychic', 'Dark'], 'Intimidate'], '248_2': [['Rock', 'Dark'], 'Sand Stream'], '330_1': [['Ground', 'Dragon'], 'Levitate'], '486_1': [['Normal', 'Ground'], 'Unaware'],
    '487_2': [['Ghost', 'Dragon'], 'Omnitype'], '493_19': [['Normal', 'Dragon'], 'Ancient Presence'], '781_1': [['Electric', 'Steel'], 'Supercell'], '542_1': [['Bug', 'Grass'], 'Swarm'], '644_1': [['Dragon', 'Electric'], 'Teravolt'], '914_1': [['Dark', 'Poison'], 'Levitate'] }
  const six = (...v) => Object.fromEntries(STAT.map((s, n) => [s, v[n]]))
  const WIKISTAT = { '625_1': six(65, 145, 130, 60, 85, 105), '332_1': six(70, 145, 70, 145, 70, 75), '192_1': six(75, 85, 80, 135, 105, 45), '192_2': six(75, 85, 80, 135, 105, 45), '743_1': six(75, 85, 80, 135, 105, 45), '914_1': six(85, 60, 85, 135, 137, 100), '150_1': six(106, 110, 90, 154, 90, 130), '150_4': six(106, 110, 90, 154, 90, 130) }
  for (const [key, name] of Object.entries(names)) {
    const [i, f] = key.split('_'); if (!/^(?:(?:Male |Female )?Mega|Armored|Primal|Shadow Mewtwo)/.test(name) || +f === 0 || /Unleafed|Pokk|\(Active/.test(name)) continue
    const base = idOf[i], row = W.find((w) => w.img.replace(/^0+/, '') === key), kind = /Mega Shadow/.test(name) ? 'shadow-mega' : /Shadow/.test(name) ? 'shadow' : /Mega/.test(name) ? 'mega' : /Armored/.test(name) ? 'armor' : 'primal'
    let id = `${base}-${kind}`
    if (/Male/.test(name)) id += '-m'; if (i === '208') id += f === '1' ? '-fire' : ''
    const off = D6.species.get(id + (/ [XY]$/.test(name) ? '-' + name.slice(-1) : '')); 
    formId[key] = off.exists && i !== '208' ? kebab(off.name) : i === '208' && f === '2' ? 'steelix-mega' : id
    if (off.exists && off.gen <= 6 && !off.isNonstandard?.match(/Future|CAP/) && i !== '208') continue
    if (i === '208' && f === '2') continue
    const [types, a] = OTHER[key] ?? [row?.types, row?.abilities[0]]
    if (!types?.length || !a) { problems.push(`form? ${key} ${id}`); continue }
    const b = species[base], bs = WIKISTAT[key] ?? (stats[key]?.length === 6 ? Object.fromEntries(STAT.map((s, n) => [s, stats[key][n]])) : b.name ? b.baseStats : { ...D6.species.get(base).baseStats, ...b.baseStats })
    if (!(stats[key]?.length === 6) && !WIKISTAT[key]) problems.push(`form stats? ${key} ${id}`)
    forms[id] = { key, base, stone: row?.stone }
    species[id] = { name: (kind === 'shadow' ? 'Shadow ' + label[i] : kind === 'shadow-mega' ? 'Mega Shadow ' + label[i] : (kind === 'mega' ? 'Mega ' : kind === 'armor' ? 'Armored ' : 'Primal ') + label[i]) + (/Male/.test(name) ? ' (male)' : i === '208' ? ' (Fire)' : ''), num: +i, types: [...new Set(types)], baseStats: bs, abilitySlots: [[abil(a)]] }
  }
}
export { rows, abilDesc, label }
export const finish = () => { for (const a of Object.keys(abilityNames)) abilities[kebab(a)] = { name: a, desc: abilDesc[a] ?? '' } }
finish()
if (process.argv[2]) {
  console.log(Object.keys(species).length, Object.keys(moves).length, Object.keys(abilities), problems)
  console.log(Object.entries(species).filter(([, s]) => !s.name && (s.types || s.baseStats || s.abilitySlots)).map(([k, s]) => k + JSON.stringify({ t: s.types, b: s.baseStats, a: s.abilitySlots })).join('\n'))
  console.log(Object.entries(forms).map(([k,f])=>k+' '+JSON.stringify(species[k])).join('\n')); console.log(Object.entries(species).filter(([,s])=>s.evolutions?.length).map(([k,s])=>k+'>'+s.evolutions.map(e=>e.to+':'+e.how).join('|')).join('\n'))
  console.log(Object.entries(moves).map(([k, s]) => k + JSON.stringify({ ...s, desc: undefined })).join('\n'))
  console.log(Object.keys(ps).length, Object.keys(ps).join(' ')); console.log(ps.deltabulbasaur, idOf[29], idOf[122], idOf[669], TM)
}
