// Two trackers of one soul link, talking directly. Off until a player asks for a code and the other pastes it.
// The code holds the host's local addresses, a port and a random 128-bit secret. It works once and for ten minutes; the first partner to
// prove it gets a key of its own, which both apps keep so that they find each other again until one of them stops.
// Everything after the two opening random numbers is AES-256-GCM. A stranger learns nothing but one random number.
const crypto = require('node:crypto')
const fs = require('node:fs')
const net = require('node:net')
const os = require('node:os')

const PORT = 38126, MAX = 512 * 1024, CODE_MS = 10 * 60e3, PROVE_MS = 5000, PING_MS = 10e3, DEAD_MS = 30e3, RETRY_MS = 3000, STRANGERS = 4, TRIES = 50

/** Home networks, and the ranges of Tailscale, Hamachi and Radmin. The app never connects or listens for anything else. */
const isLocal = (ip) => {
  if (!net.isIPv4(ip)) return false
  const [a, b] = ip.split('.').map(Number)
  return a === 10 || a === 25 || a === 26 || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b < 128)
}
const plain = (ip = '') => ip.replace(/^::ffff:/, '')
const addresses = (ok) => Object.values(os.networkInterfaces()).flat().filter((i) => !i.internal && ok(i.address)).map((i) => i.address).slice(0, 8)

const encode = ({ port, secret, ips }) =>
  'NUZ-' + Buffer.concat([Buffer.from([1, port >> 8, port & 255]), secret, ...ips.map((i) => Buffer.from(i.split('.').map(Number)))]).toString('base64url')
function parse(code, ok = isLocal) {
  const m = /^NUZ-([\w-]{31,80})$/.exec(String(code).replace(/\s/g, ''))
  const b = m && Buffer.from(m[1], 'base64url')
  if (!b || b[0] !== 1 || b.length < 23 || (b.length - 19) % 4) return null
  const ips = []
  for (let i = 19; i < b.length; i += 4) ips.push([...b.subarray(i, i + 4)].join('.'))
  const port = b.readUInt16BE(1), good = ips.filter(ok)
  return port >= 1024 && good.length ? { port, secret: b.subarray(3, 19), ips: good } : null
}

/** One encrypted conversation. on.ready once the other side has proven the secret, on.message per message, on.end once. */
function talk(sock, secret, host, on) {
  const mine = crypto.randomBytes(16)
  let theirs = null, buf = Buffer.alloc(0), send, recv, sent = 0, got = 0, ready = false, over = false, seen = Date.now(), next = null
  const end = () => { if (over) return; over = true; clearInterval(ping); clearTimeout(prove); sock.destroy(); on.end(ready) }
  const write = (o) => {
    if (over) return
    const iv = Buffer.alloc(12); iv.writeUInt32BE(++sent, 8)
    const c = crypto.createCipheriv('aes-256-gcm', send, iv), body = Buffer.concat([c.update(JSON.stringify(o)), c.final(), c.getAuthTag()]), len = Buffer.alloc(4)
    len.writeUInt32BE(body.length); sock.write(Buffer.concat([len, body]))
  }
  const prove = setTimeout(() => { if (!ready) end() }, PROVE_MS)
  const ping = setInterval(() => { if (Date.now() - seen > DEAD_MS) end(); else if (ready) write({ t: 'ping' }) }, PING_MS)
  sock.setNoDelay(true); sock.on('error', end); sock.on('close', end)
  sock.on('data', (d) => {
    buf = Buffer.concat([buf, d])
    if (buf.length > MAX + 64) return end()
    if (!theirs) {
      if (buf.length < 16) return
      theirs = buf.subarray(0, 16); buf = buf.subarray(16)
      const salt = host ? Buffer.concat([mine, theirs]) : Buffer.concat([theirs, mine])
      const key = (label) => Buffer.from(crypto.hkdfSync('sha256', secret, salt, label, 32))
      const [h, g] = [key('nuzlocke host'), key('nuzlocke guest')]
      send = host ? h : g; recv = host ? g : h; next = key('nuzlocke pair')
      if (!host) write({ t: 'hi' }) // the host answers only after this proof
    }
    while (!over && buf.length >= 4) {
      const len = buf.readUInt32BE(0)
      if (len < 17 || len > (ready ? MAX : 200)) return end()
      if (buf.length < 4 + len) return
      const body = buf.subarray(4, 4 + len), iv = Buffer.alloc(12)
      buf = buf.subarray(4 + len); iv.writeUInt32BE(++got, 8)
      let o
      try {
        const c = crypto.createDecipheriv('aes-256-gcm', recv, iv); c.setAuthTag(body.subarray(-16))
        o = JSON.parse(Buffer.concat([c.update(body.subarray(0, -16)), c.final()]).toString('utf8'))
      } catch { return end() }
      seen = Date.now()
      if (!ready) {
        if (o?.t !== 'hi') return end()
        ready = true; clearTimeout(prove)
        if (host) write({ t: 'hi' })
        on.ready(next)
      } else if (o?.t !== 'ping') on.message(o)
    }
  })
  sock.write(mine)
  return { write, end }
}

/** file: where the pairings are kept, by run. ok: which addresses count as local (tests). */
function createShare({ file, ok = isLocal, port: wanted = PORT, retry = RETRY_MS }) {
  let run = null, pair = null, code = null, server = null, link = null, data = null, seq = 0, outgoing = null, timer = null, problem = '', turn = 0, tries = 0
  const load = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return {} } }
  const keep = (id, p) => { const all = load(); if (p) all[id] = p; else delete all[id]; fs.writeFileSync(file, JSON.stringify(all), { mode: 0o600 }) }
  const goodRun = (id) => typeof id === 'string' && /^[\w-]{1,64}$/.test(id) && !['__proto__', 'constructor', 'prototype'].includes(id)

  const quiet = () => {
    turn++; clearTimeout(timer); server?.close(); server = null
    const l = link; link = null; l?.end(); code = null; data = null; outgoing = null; problem = ''; pair = null; run = null
  }
  const connected = (me, conversation, secret, first) => {
    if (me !== turn) return conversation.end()
    if (link) return conversation.end()
    link = conversation; problem = ''; code = null
    clearTimeout(timer); server?.close(); server = null // nobody else can knock while the partner is here
    if (first) { pair = { ...pair, secret: secret.toString('hex'), first: undefined }; keep(run, pair) }
    if (outgoing) link.write({ t: 'mons', d: outgoing })
  }
  const heard = (o) => { if (o?.t === 'mons' && typeof o.d === 'string') { data = o.d; seq++ } else if (o?.t === 'stop') { const id = run; quiet(); keep(id, null); run = id; problem = 'stopped' } }

  function listen(id, first) {
    const me = turn, open = new Set()
    server = net.createServer((sock) => {
      if (!ok(plain(sock.remoteAddress)) || open.size >= STRANGERS || link) return sock.destroy()
      open.add(sock)
      const c = talk(sock, Buffer.from(pair.secret, 'hex'), true, {
        ready: (next) => connected(me, c, next, first), message: (o) => c === link && heard(o),
        end: () => {
          open.delete(sock)
          if (me !== turn) return
          if (c === link) { link = null; listen(id, false) } else if (first && ++tries >= TRIES) { quiet(); run = id; problem = 'expired' }
        }
      })
    })
    const s = server
    s.on('error', (e) => {
      if (me !== turn || s !== server) return
      // Only a new code can name another port
      if (first && e.code === 'EADDRINUSE' && pair.port < wanted + 10) { pair.port++; code = encode({ ...pair, secret: Buffer.from(pair.secret, 'hex') }); return s.listen(pair.port, '0.0.0.0') }
      server = null; problem = 'port'; timer = setTimeout(() => me === turn && !link && listen(id, first), retry)
    })
    s.listen(pair.port, '0.0.0.0')
  }
  function call(id, first, i = 0) {
    const me = turn, sock = net.connect({ host: pair.ips[i % pair.ips.length], port: pair.port })
    const c = talk(sock, Buffer.from(pair.secret, 'hex'), false, {
      ready: (next) => connected(me, c, next, first), message: (o) => c === link && heard(o),
      end: () => {
        if (me !== turn) return
        const was = c === link
        if (was) link = null; else problem = 'unreachable'
        timer = setTimeout(() => me === turn && call(id, first && !was, was ? i : i + 1), was || (i + 1) % pair.ips.length === 0 ? retry : 50)
      }
    })
  }

  return {
    /** A new code for this run. Whatever was connected before ends. */
    create(id) {
      if (!goodRun(id)) return null
      quiet(); keep(id, null)
      const ips = addresses(ok)
      run = id
      if (!ips.length) { problem = 'network'; return null }
      const secret = crypto.randomBytes(16), me = turn
      pair = { role: 'host', port: wanted, ips, secret: secret.toString('hex') }; tries = 0
      code = encode({ ...pair, secret }); listen(id, true)
      timer = setTimeout(() => { if (me === turn && !link) { quiet(); run = id; problem = 'expired' } }, CODE_MS)
      return code
    },
    /** The partner's code. Returns false when it is none. */
    join(id, text) {
      const p = goodRun(id) && parse(text, ok)
      if (!p) return false
      quiet(); keep(id, null); run = id
      pair = { role: 'guest', port: p.port, ips: p.ips, secret: p.secret.toString('hex') }
      const me = turn
      call(id, true)
      const until = setTimeout(() => { if (me === turn && !load()[id]) { quiet(); run = id; problem = 'expired' } }, CODE_MS); until.unref?.()
      return true
    },
    /** The player opened this run: find the partner again if they paired before. Another run's connection ends. */
    open(id) {
      if (!goodRun(id) || id === run) return
      quiet(); run = id
      const p = load()[id]
      if (!p) return
      pair = p
      p.role === 'host' ? listen(id, false) : call(id, false)
    },
    send(id, text) {
      if (id !== run || typeof text !== 'string' || text.length > MAX / 4 || text === outgoing) return
      outgoing = text
      link?.write({ t: 'mons', d: text })
    },
    /** state: off, waiting, connected. The data only comes when it is newer than `after`. */
    state(id, after = 0) {
      if (id !== run) return { state: 'off' }
      return { state: link ? 'connected' : pair ? 'waiting' : 'off', paired: !!pair && !code && (pair.role === 'host' || !!load()[id]), role: pair?.role, code, problem, seq, data: seq > after ? data : null }
    },
    /** Ends sharing for this run on both sides and forgets the partner. */
    stop(id) {
      if (!goodRun(id)) return
      if (id === run) { link?.write({ t: 'stop' }); const l = link; link = null; if (l) setTimeout(() => l.end(), 200); quiet(); run = id }
      keep(id, null)
    },
    close: quiet
  }
}
module.exports = { createShare, parse, encode, isLocal }
