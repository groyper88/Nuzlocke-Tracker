// Nuzlocke Tracker live link for 3DS games in the Azahar emulator, version 1
// X, Y, Omega Ruby, Alpha Sapphire, Sun, Moon, Ultra Sun, Ultra Moon and hacks of them.
// Azahar shares the game's memory on this computer once "Enable RPC server" is on (Emulation > Configure > Debug).
// This helper only READS. It writes one file, nuzlocke-link.json, in the same format as the Lua script.
//
// By itself:        node nuzlocke-link-3ds.mjs [folder to write to]
// Inside an app:    import { start } from './nuzlocke-link-3ds.mjs'; const link = start({ dir, say }); link.stop()
import dgram from 'node:dgram'
import { rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PORT = 45987, RPC = 2, READ = 1, PROCESSES = 3, PROCESS = 4, MAX_READ = 32768
const TICK = 500, BOX_REST = 5000, HEARTBEAT = 5000, GONE = 3000

// In memory a party slot is 484 bytes: the 232 bytes a box also keeps, and the current level, HP and stats at 344.
const SLOT = 484, BOXED = 232, STATS = 344, STATS_LEN = 28, PACKED = BOXED + STATS_LEN
// `party`: one address per update of the game. The boxes sit at a fixed distance in front of it.
// `battle`: where the fighters are, one address per kind of battle in the older games. `on`: what stands on the field, turn by turn yours and theirs.
// `foes`: where complete copies of the opponent's Pokemon can be.
const XY = {
  family: 'xy', party: [0x08ce1cf8, 0x08ce1ce8], boxes: -0x5bb30, boxLen: 31 * 30 * BOXED, step: 580,
  battle: [0x08203ed0, 0x082059e0, 0x08209d98], on: { at: 0x083e7098, step: 235568, n: 6 }, foes: [142625392, 142622412, 142622504, 142625484]
}
const ORAS = {
  family: 'oras', party: [0x08cfb26c, 0x08cf727c], boxes: -0x5d138, boxLen: 31 * 30 * BOXED, step: 580,
  battle: [0x082041fc, 0x08205d0c, 0x0820932c], on: { at: 0x083f9550, step: 235568, n: 6 }, foes: [142625428, 142628408, 142622544, 142625524]
}
const SM = {
  family: 'sm', party: [0x34195e10], boxesAt: 0x330d9838, boxLen: 32 * 30 * BOXED, step: 816,
  battle: [0x30002770], flag: 0x341c8ccd, on: { at: 0x30e93f98, step: 20528, n: 4 }, foes: [0x34195e10 - 30000000 + 5702188, 0x33f7fa44 - 30000000 + 7998364, 0x34195e10 - 30000000 + 5705168]
}
const USUM = {
  family: 'usum', party: [0x33f7fa44], boxesAt: 0x33015ab0, boxLen: 32 * 30 * BOXED, step: 816,
  battle: [0x30002770], flag: 0x33fc1f65, on: { at: 0x3093ef7c, step: 20528, n: 4 }, foes: [0x33f7fa44 - 30000000 + 7011648, 0x33f7fa44 - 30000000 + 7113628]
}
export const GAMES = {
  '0004000000055d00': { code: 'EKJ', ...XY }, '0004000000055e00': { code: 'EK2', ...XY },
  '000400000011c400': { code: 'ECR', ...ORAS }, '000400000011c500': { code: 'ECL', ...ORAS },
  '0004000000164800': { code: 'BND', ...SM }, '0004000000175e00': { code: 'BNE', ...SM },
  '00040000001b5000': { code: 'A2A', ...USUM }, '00040000001b5100': { code: 'A2B', ...USUM }
}
const BLOCKS = 24, AROUND = 0x2000

/** A tiny client for Azahar's memory server. Every call resolves to null when Azahar does not answer. */
export function client(port = PORT, host = '127.0.0.1') {
  const sock = dgram.createSocket('udp4'), waiting = new Map()
  let next = 1
  sock.on('message', (m) => {
    if (m.length < 16) return
    const done = waiting.get(m.readUInt32LE(4))
    if (done) done(m.subarray(16, 16 + m.readUInt32LE(12)))
  })
  sock.on('error', () => {})
  sock.unref()
  const ask = (type, a, b) => new Promise((ok) => {
    const id = next = (next + 1) % 0xffffffff, out = Buffer.alloc(24)
    ;[RPC, id, type, 8, a, b].forEach((v, i) => out.writeUInt32LE(v >>> 0, i * 4))
    const end = (v) => { clearTimeout(timer); waiting.delete(id); ok(v) }
    const timer = setTimeout(() => end(null), 700)
    waiting.set(id, end)
    sock.send(out, port, host, (e) => { if (e) end(null) })
  })
  return {
    close: () => sock.close(),
    async read(at, len) {
      const parts = []
      for (let o = 0; o < len; o += MAX_READ) {
        const n = Math.min(MAX_READ, len - o), part = await ask(READ, at + o, n)
        if (!part || part.length !== n) return null
        parts.push(part)
      }
      return Buffer.concat(parts)
    },
    /** Finds the running Pokemon game and points Azahar's server at it. Azahar's own services are in the list too. */
    async game() {
      const list = await ask(PROCESSES, 0, 0x7fffffff)
      if (!list || list.length < 4) return null
      for (let i = 0; i < list.readUInt32LE(0); i++) {
        const at = 4 + i * 20
        if (at + 12 > list.length) break
        const title = list.readBigUInt64LE(at + 4).toString(16).padStart(16, '0')
        if (!title.startsWith('00040000')) continue
        await ask(PROCESS, 1, list.readUInt32LE(at))
        return { title, ...GAMES[title] }
      }
      return { title: null }
    }
  }
}

/** Does a stored Pokemon pass the game's own checksum? */
export function valid(b, at = 0) {
  let seed = b.readUInt32LE(at), sum = 0
  for (let i = 8; i < BOXED; i += 2) {
    seed = (Math.imul(seed, 0x41c64e6d) + 0x6073) >>> 0
    sum = (sum + (b.readUInt16LE(at + i) ^ (seed >>> 16))) & 0xffff
  }
  return sum === b.readUInt16LE(at + 6) && b.readUInt32LE(at) !== 0
}
const pack = (b, n = 6) => Buffer.concat(Array.from({ length: n }, (_, i) => [b.subarray(i * SLOT, i * SLOT + BOXED), b.subarray(i * SLOT + STATS, i * SLOT + STATS + STATS_LEN)]).flat())
const PARTY_LEN = 5 * SLOT + STATS + STATS_LEN

/** One look at the game. `state` is kept between looks. */
export async function look(rpc, g, state) {
  let party = null
  for (const at of g.party) {
    const b = await rpc.read(at, PARTY_LEN)
    if (b && valid(b)) { party = pack(b); state.party = at; break }
  }
  if (!party) return { party: null, battle: null }
  const battle = await fight(rpc, g, state, party.toString('hex'))
  return { party, battle }
}
async function fight(rpc, g, state, partyHex) {
  if (g.flag) { const f = await rpc.read(g.flag, 1); if (!f || !f[0]) return null }
  let blocks = null
  for (const at of g.battle) {
    const b = await rpc.read(at, g.step * BLOCKS)
    if (b && sides(b, g.step)) { blocks = b; break }
  }
  if (!blocks) { state.fought = null; return null }
  // A finished battle can stay in memory. The game writes the results into the party when it ends, which never happens during one.
  const now = blocks.toString('hex')
  if (!state.fought) state.foesAt = null
  if (now !== state.fought) { state.fought = now; state.before = partyHex; state.still = 0; state.over = false }
  else if (++state.still >= 2 && partyHex !== state.before) state.over = true
  else if (state.still < 2) state.before = partyHex
  if (state.over) return null
  const on = [[], []]
  for (let i = 0; i < g.on.n; i++) {
    const b = await rpc.read(g.on.at + i * g.on.step, 2), n = b ? b.readUInt16LE(0) : 0
    if (n > 0 && n < 810) on[i % 2].push(n)
  }
  const foes = await opponents(rpc, g, state, partyHex)
  return { blocks: now, step: g.step, on, foes }
}
/** Complete copies of the opponent's Pokemon. When they are not at the usual place (another update of the game), looks around it once per battle. */
async function opponents(rpc, g, state, partyHex) {
  const own = new Set(Array.from({ length: 6 }, (_, i) => partyHex.substr(i * PACKED * 2, 8)))
  const take = (b, at) => { const hex = pack(b.subarray(at), 1).toString('hex'); return own.has(hex.slice(0, 8)) ? null : hex }
  const found = new Set()
  for (const at of state.foesAt ?? g.foes) {
    const b = await rpc.read(at, PARTY_LEN)
    if (b) for (let i = 0; i < 6; i++) if (valid(b, i * SLOT)) { const hex = take(b, i * SLOT); if (hex) found.add(hex) }
  }
  if (found.size || state.foesAt) return [...found]
  state.foesAt = []
  for (const near of g.foes) {
    const from = near - AROUND, b = await rpc.read(from, AROUND * 2)
    if (!b) continue
    for (let at = 0; at + STATS + STATS_LEN <= b.length; at += 4) if (b.readUInt16LE(at + 4) === 0 && valid(b, at) && take(b, at)) { state.foesAt.push(from + at); at += SLOT - 4 }
  }
  return state.foesAt.length ? opponents(rpc, g, state, partyHex) : []
}
/** Your fighters have numbers 0 to 5, a partner's 6 to 11 and the opponents' 12 and up. A battle needs both sides. */
function sides(b, step) {
  let mine = false, theirs = false
  for (let i = 0; i < BLOCKS; i++) {
    const at = i * step, max = b.readUInt16LE(at + 6), level = b[at + 16], slot = b[at + 17]
    if (!b.readUInt16LE(at + 4) || !max || max > 999 || b.readUInt16LE(at + 8) > max || level < 1 || level > 100) { if (!i) return false; continue }
    if (slot < 6) mine = true
    else if (slot >= 12 && slot < 24) theirs = true
  }
  return mine && theirs
}

export function start({ dir = '.', say = console.log, port = PORT, tick = TICK } = {}) {
  const rpc = client(port), file = path.join(dir, 'nuzlocke-link.json')
  let stopped = false, timer, seq = 0, title, state = {}, boxes = null, boxesAt = 0, written = '', at = 0, heard = 0, warned = ''
  const once = (s) => { if (s !== warned) { warned = s; say(s) } }
  async function save(body) {
    if (body === written && Date.now() - at < HEARTBEAT) return
    const text = `{"v":1,"seq":${++seq},"emu":"azahar",${body}}`
    try {
      // Written next to the file and then swapped in, so the tracker never reads half a file.
      await writeFile(file + '.tmp', text)
      await rename(file + '.tmp', file)
      written = body; at = Date.now()
    } catch (e) { if (e.code !== 'EPERM' && e.code !== 'EBUSY') once(`Nuzlocke link: cannot write ${file} (${e.message}).`) }
  }
  async function step() {
    const g = await rpc.game()
    if (!g) {
      if (Date.now() - heard > GONE) { once('Nuzlocke link: waiting for Azahar. Start a game, and turn on "Enable RPC server" in Emulation > Configure > Debug.'); title = undefined }
      return
    }
    heard = Date.now()
    if (g.title !== title) {
      title = g.title; state = {}; boxes = null; boxesAt = 0
      if (g.family) once(`Nuzlocke link: reading ${g.code} as ${g.family}.`)
      else if (title) once(`Nuzlocke link: this game (${title}) is not supported.`)
    }
    if (!g.family) return save(`"code":"${g.title ?? ''}","family":null`)
    const now = await look(rpc, g, state)
    if (now.party && Date.now() - boxesAt > BOX_REST) {
      const b = await rpc.read(g.boxesAt ?? state.party + g.boxes, g.boxLen)
      if (b) { boxes = b; boxesAt = Date.now() }
    }
    const hex = (b) => (b ? `"${b.toString('hex')}"` : 'null')
    await save(`"code":"${g.code}","family":"${g.family}","party":${now.party ? `{"n":6,"size":${PACKED},"d":${hex(now.party)}}` : 'null'},"battle":${JSON.stringify(now.battle)},"boxes":${now.party ? hex(boxes) : 'null'}`)
  }
  const loop = async () => {
    try { await step() } catch (e) { once(`Nuzlocke link: ${e.message}`) }
    if (!stopped) timer = setTimeout(loop, tick)
  }
  say(`Nuzlocke link for 3DS is running. In the tracker, press Connect game and choose:\n${path.resolve(file)}`)
  void loop()
  return { file, stop() { stopped = true; clearTimeout(timer); rpc.close() } }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) start({ dir: process.argv[2] ?? path.dirname(fileURLToPath(import.meta.url)) })
