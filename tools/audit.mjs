// Run separately from the regression suite for reproducible balancing statistics.
import assert from 'node:assert/strict'
import { generate, validate } from '../src/levels.js'
import { FAIRNESS } from '../src/config.js'
import { boards, branches } from '../src/fairness.js'
import { flood, route } from '../src/grid.js'
import { zoneExits, hopOptions } from '../src/raven.js'

const count = Number(process.argv[2] || 890)
const stats = {
  mazes: 0,
  states: 0,
  maxRetreat: 0,
  ends: 0,
  shortcuts: 0,
  zones: 0,
  expanded: 0,
  threeExits: 0,
  ravenMaps: 0,
  ravenZones: 0,
  maxHedges: 0,
  maxZone: 0,
  maxRetries: 0,
  minEnemyAccess: 1,
}
const timings = []
for (let k = 0; k < count; k++) {
  const level = 2 + (k % 89)
  const seed = k < 89 ? 31063 * level : 17 + k * 7919
  const start = performance.now()
  const m = generate(level, seed)
  timings.push(performance.now() - start)
  assert.ok(validate(m))
  stats.mazes++
  stats.maxRetries = Math.max(stats.maxRetries, m.seed - seed)
  stats.shortcuts += m.passages.length
  stats.maxHedges = Math.max(stats.maxHedges, m.passages.length + m.curtains.length)
  stats.ends += branches(m).length
  const raven = m.spawns.some((s) => s.kind === 'raven')
  if (raven) {
    stats.ravenMaps++
    assert.ok(m.cells.some((c) => !c.zone && hopOptions(m, c.i).length > 0))
  }
  const protectedIds = new Set()
  for (const z of m.zones) {
    stats.zones++
    stats.maxZone = Math.max(stats.maxZone, z.ids.length)
    if (z.ids.includes(m.start)) stats.expanded++
    if (z.doors.length === 3) stats.threeExits++
    for (const i of z.ids) protectedIds.add(i)
    if (raven) {
      stats.ravenZones++
      const from = z.ids.find((i) => i !== m.start)
      const exits = zoneExits(m, from)
      assert.ok(exits.length > 0)
      for (const e of exits) assert.ok(hopOptions(m, e.to).some((h) => h.to === e.from))
    }
  }
  for (const board of boards(m)) {
    stats.states++
    for (const branch of branches(board)) {
      stats.maxRetreat = Math.max(branch.length, stats.maxRetreat)
      assert.ok(branch.length <= FAIRNESS.maxUnprotectedRetreat)
    }
    const seen = flood(board, m.start, 'player', true)
    // A closed gate can be the final approach to the exit. The spring must
    // already be reachable in that topology and the exit after release.
    if (board.water && !board.water.done) assert.ok(seen.has(board.water.ids[0]))
    if (board.water?.done !== false || !m.cells[m.end].edges.includes(board.water.gate))
      assert.ok(seen.has(m.end))
    assert.ok(m.cells.every((c) => !c.required || seen.has(c.i) || board.water?.gate === c.i))
    for (const s of m.spawns) {
      const enemy = flood(board, s.id, s.kind)
      stats.minEnemyAccess = Math.min(stats.minEnemyAccess, enemy.size / m.total)
      assert.ok(!enemy.has(m.start) && !enemy.has(m.end))
      for (const i of protectedIds) assert.ok(!enemy.has(i))
      for (const i of m.passages) {
        assert.ok(!enemy.has(i))
        const [a, b] = m.cells[i].edges.filter((j) => m.cells[j].walkable)
        assert.ok(enemy.has(a) && enemy.has(b))
        assert.equal(route(board, a, b).length, 2)
      }
    }
  }
}
timings.sort((a, b) => a - b)
console.log({
  ...stats,
  meanMs: timings.reduce((s, t) => s + t) / timings.length,
  p95Ms: timings[Math.floor(count * 0.95)],
})
