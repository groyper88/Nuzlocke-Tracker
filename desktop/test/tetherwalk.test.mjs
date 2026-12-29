import assert from 'node:assert/strict'
import http from 'node:http'
import test from 'node:test'
import { createRequire } from 'node:module'
const { readTetherwalk } = createRequire(import.meta.url)('../tetherwalk.cjs')

const serve = async (answer, use) => {
  const seen = []
  const s = http.createServer((req, res) => { seen.push(`${req.method} ${req.url} ${req.headers.host}`); answer(res) })
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok))
  try { return [await use(s.address().port), seen, s.address().port] } finally { s.closeAllConnections(); s.close() }
}
test('reads the feed, with the Host header Tetherwalk insists on', async () => {
  const feed = { v: 1, live: false, me: {} }
  const [got, seen, port] = await serve((r) => r.end(JSON.stringify(feed)), readTetherwalk)
  assert.deepEqual(got, feed)
  assert.deepEqual(seen, [`GET /api/state 127.0.0.1:${port}`])
})
test('anything else is no feed: redirects, other programs, too much data, no answer, a bad port', async () => {
  const get = async (answer) => (await serve(answer, readTetherwalk))[0]
  assert.equal(await get((r) => { r.writeHead(302, { location: 'http://example.com' }); r.end() }), null)
  assert.equal(await get((r) => r.end('<html>')), null)
  assert.equal(await get((r) => r.end('{"v":2,"live":true,"me":{}}')), null)
  assert.equal(await get((r) => r.end('x'.repeat(3e6))), null)
  assert.equal(await get(() => {}), null)
  for (const p of [0, 80, 70000, 1.5, '38125', '1@example.com', undefined]) assert.equal(await readTetherwalk(p), null)
})
