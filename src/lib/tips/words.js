/** Turns what the engine found into plain sentences for the pop-up */
import { MOVE_TRAITS } from './traits.js'

export const join = (l, word = 'and') => (l.length < 2 ? l[0] ?? '' : `${l.slice(0, -1).join(', ')} ${word} ${l.at(-1)}`)
const unique = (l) => [...new Set(l)]
/** Forms of one Pokémon share a name in some games, and a boss can have the same one twice */
const names = (l, most = 3) => { const u = unique(l); return u.length > most ? `${u.slice(0, most).join(', ')} and ${u.length - most} more` : join(u) }

const ROLE = {
  setup: (r, g) => `Its plan is to use ${g.dex.moves[r.setup].name} while the foe can hardly hurt it, and then knock out one after another.`,
  fast: () => 'It is fast and hits hard, so let it attack first and take it out before it has to take a hit.',
  tank: () => 'It takes a hit and gives one back, so it can switch into most fights.',
  wall: (r) => `It is there to take ${r.wall ? `${r.wall} ` : ''}hits and wear the foe down.`,
  hitter: () => 'It hits hard but is not fast, so bring it in after a knockout or on a move it resists.',
  quick: () => 'It is quick but does not hit very hard, so use it to finish weakened foes or to help the team.',
  support: () => 'Its stats are modest, so pick its fights carefully and use it to help the others.'
}
export const roleText = (t) => {
  const g = t.ctx.game, now = ROLE[t.role.kind](t.role, g)
  if (t.finalRole.kind === t.role.kind || t.final.id === t.id) return now
  const later = ROLE[t.finalRole.kind](t.finalRole, g).replace(/^I/, 'i')
  return ['support', 'quick'].includes(t.role.kind) ? `It still has to grow, so pick its fights carefully for now. As ${t.final.sp.name}, ${later}` : `${now} Later, as ${t.final.sp.name}: ${later}`
}

export const noteFor = (t, tips) => {
  const notes = tips?.notes ?? {}, prevo = t.ctx.prevo, sp = t.ctx.game.dex.species
  for (let id = t.id, n = 0; id && n < 5; id = prevo.get(id)?.from, n++) if (notes[id]) return { text: notes[id], pick: tips.strategy?.picks?.[id] }
  for (let id = t.id, n = 0; id && n < 5; id = sp[id]?.evos?.[0]?.to, n++) if (notes[id]) return { text: notes[id], pick: tips.strategy?.picks?.[id] }
  for (let id = t.id, n = 0; id && n < 5; id = prevo.get(id)?.from, n++) if (tips?.strategy?.picks?.[id]) return { text: [], pick: tips.strategy.picks[id] }
  return { text: [] }
}

/** Why a fight suits it or not: what it beats, and what to look out for */
export const fightText = (t, f) => {
  const g = t.ctx.game, move = (m) => g.dex.moves[m]?.name ?? m, as = f.mon.id !== t.id ? `As ${f.mon.sp.name}, it` : 'It'
  const beats = f.list.filter((x) => x.safe || (x.faster && x.ours * 0.92 >= 100)), worst = f.list.filter((x) => x.threat).sort((a, b) => b.theirs - a.theirs)[0]
  const out = []
  if (f.setup) out.push(`${as} can use ${move(f.setup.move)} on ${f.setup.on} and go from there.`)
  if (beats.length) {
    const with_ = unique(beats.map((x) => x.move).filter(Boolean)).slice(0, 2).map(move)
    out.push(`${f.setup ? 'It' : as} beats ${beats.length === f.list.length && beats.length > 2 ? 'the whole team' : names(beats.map((x) => x.foe.sp.name))}${with_.length ? ` with ${join(with_)}` : ''}.`)
  } else if (!f.setup) {
    const wins = f.list.filter((x) => x.wins)
    out.push(wins.length ? `${as} can beat ${names(wins.map((x) => x.foe.sp.name))}, but not without taking damage.` : f.verdict === 'avoid' ? `${as} beats nothing here.` : `${as} beats nothing here alone, but it does no worse than most.`)
  }
  if (worst && worst.theirs >= 45) out.push(worst.dies ? `${worst.foe.sp.name}'s ${move(worst.threat)} can knock it out in one hit.` : `Watch ${worst.foe.sp.name}'s ${move(worst.threat)}, which takes about ${Math.round(worst.theirs)}%.`)
  return out.join(' ')
}
export const VERDICT = { great: 'Great', good: 'Good', some: 'Some use', avoid: 'Leave at home' }

/** The short version on top: who to bring it for and who not */
export const whenText = (t) => {
  const main = t.fights.filter((f) => t.ctx.main.has(f.boss.id)), of = (v) => unique(main.filter((f) => f.verdict === v).map((f) => f.boss.name))
  const best = of('great').length ? of('great') : of('good'), bad = of('avoid'), out = []
  if (!main.length) return ''
  if (best.length === main.length && main.length > 2) return 'It is a good choice for every big fight that is left.'
  if (best.length) out.push(`Bring it for ${join(best.slice(0, 4))}.`)
  const fine = of('good').filter((n) => !best.includes(n))
  if (best.length && best.length < 3 && fine.length) out.push(`It also does well against ${join(fine.slice(0, 3))}.`)
  if (!best.length) out.push('It is not a first choice for any of the big fights that are left.')
  if (bad.length) out.push(bad.length === main.length ? 'Better use it for the routes in between.' : `Leave it at home against ${join(bad.slice(0, 4), 'and')}.`)
  return out.join(' ')
}

export const sourceOf = (m, known) => {
  if (m.by === 'known') return 'Knows it already'
  if (m.by === 'level') return m.species ? `Learned as ${m.species}${m.level > 1 ? ` at level ${m.level}` : ''}` : m.level > 1 ? `Level ${m.level}` : m.level === 0 ? 'When it evolves' : 'From the start'
  return `${m.kind === 'tutor' ? 'Tutor' : m.tm.toUpperCase()} from ${m.area}`
}
export const moveWhy = (t, m) => (m.kind === 'help' ? cap(MOVE_TRAITS[m.id]?.short ?? 'helps the team') : m.good?.length ? `Good against ${names(m.good)}` : 'Its best attack for now')
export const cap = (s = '') => s.charAt(0).toUpperCase() + s.slice(1)

const HOW = { 'atk gt def': 'Attack above Defense', 'atk lt def': 'Defense above Attack', 'atk eq def': 'Attack equal to Defense', silcoon: 'decided by chance', cascoon: 'decided by chance', 'nature amped': 'with some natures', 'nature low key': 'with the other natures' }
/** How it evolves, without the game data's own shorthand */
export const howText = (e) => e.how.replace(/\(([^()]+)\)/, (all, x) => `(${HOW[x] || x})`)
