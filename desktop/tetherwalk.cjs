// Reads the feed Tetherwalk serves on this computer (its docs/feed-api.md) for soul-link runs. It refuses other websites, so the
// app asks for the page. Only this one address, only on this computer, only reading.
const http = require('node:http')
const MAX = 2e6

/** The feed, or null when Tetherwalk is closed, its OBS view is off, or something else answers on that port. */
function readTetherwalk(port) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535) return Promise.resolve(null)
  return new Promise((done) => {
    const req = http.get({ host: '127.0.0.1', port, path: '/api/state', agent: false, timeout: 2000 }, (res) => {
      if (res.statusCode !== 200) { res.destroy(); return done(null) }
      const parts = []
      let size = 0
      res.on('data', (d) => { size += d.length; if (size > MAX) { res.destroy(); done(null) } else parts.push(d) })
      res.on('error', () => done(null))
      res.on('end', () => {
        try {
          const f = JSON.parse(Buffer.concat(parts).toString('utf8'))
          done(f?.v === 1 && typeof f.live === 'boolean' && f.me ? f : null)
        } catch { done(null) }
      })
    })
    req.on('timeout', () => req.destroy())
    req.on('error', () => done(null))
  })
}
module.exports = { readTetherwalk }
