import test from 'node:test'
import assert from 'node:assert/strict'
import { laterRoutes } from '../src/lib/utils/progress.js'

test('which routes open after the next gym', () => {
  const at = (route, data) => { const l = laterRoutes(route, data); return [l.boss, [...l.names]] }
  const r = (name, split) => ({ type: 'route', name, split }), g = (value, group, split, ends) => ({ type: 'gym', value, boss: value, group, split, ends })
  const team = (...ids) => ({ __teams: ids.map((id) => ({ id })) })
  // With split data, and without: there the gym leaders make the splits. A place can come back later.
  for (const list of [
    [r('A', 0), g('rival', 'rival', 0, false), g('one', 'gym-leader', 0, true), r('B', 1), g('two', 'gym-leader', 1, true), r('C', 2)],
    [r('A'), g('rival', 'rival'), g('one', 'gym-leader'), r('B'), r('A'), g('two', 'gym-leader'), r('C')]
  ]) {
    assert.deepEqual(at(list, {}), ['one', ['B', 'C']])
    assert.deepEqual(at(list, team('rival')), ['one', ['B', 'C']])
    assert.deepEqual(at(list, team('one')), ['two', ['C']])
    assert.deepEqual(at(list, { B: { pokemon: 'x', status: 1 } }), ['two', ['C']])
    assert.deepEqual(at(list, team('one', 'two')), [undefined, []])
  }
})
