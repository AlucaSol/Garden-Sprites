import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { generate, validate } from '../src/levels.js'
import { at, neighbors, flood, route, distance } from '../src/grid.js'
import { branches, boards } from '../src/fairness.js'
import { actor, chase, move, blocked } from '../src/motion.js'
import { decide, sees, sense } from '../src/ai.js'
import { beginHop, considerHop, zoneExits, elevation, hopOptions, grounded } from '../src/raven.js'
import { ENEMIES, FAIRNESS, HZ } from '../src/config.js'
import { Replica, snapshot } from '../src/network.js'

const place = (p, c) => Object.assign(p, { x: c.x, y: c.y, vx: 0, vy: 0, next: -1, wait: 0 })
const R = ENEMIES.raven
const duration = R.prepare + R.ascent + R.perch + R.descent
function isolated(level, kind) {
  const g = new Game(level, 2)
  const a = actor(kind, g.map.cells[g.map.spawns[0].id])
  g.chasers = [a]
  g.actors = [...g.players, a]
  return [g, a, g.map]
}

test('routing counts corners, preserves short ends and evaluates every persistent topology', () => {
  const tutorial = generate(1)
  assert.ok(
    branches(tutorial)[0].length > distance(tutorial.cells[tutorial.start], tutorial.cells[tutorial.end]),
  )
  let ends = 0
  for (let level = 2; level <= 90; level++) {
    const m = generate(level)
    for (const board of boards(m))
      for (const branch of branches(board)) {
        assert.ok(branch.length <= FAIRNESS.maxUnprotectedRetreat)
        ends++
      }
  }
  assert.ok(ends > 20)
})
test('shortcut works in both directions for both gardeners, blocks walking enemies and vision', () => {
  const g = new Game(6, 2),
    m = g.map,
    gate = m.cells[m.passages[0]]
  const [u, v] = gate.edges.filter((i) => m.cells[i].walkable).map((i) => m.cells[i])
  for (const [idx, p] of g.players.entries()) {
    const [from, to] = idx ? [u, v] : [v, u]
    place(p, from)
    const input = [gate.x - from.x, gate.y - from.y]
    for (let i = 0; i < 13; i++) move(g, p, input)
    assert.equal(at(m, p).i, to.i)
    for (const kind of Object.keys(ENEMIES)) {
      const a = actor(kind, from)
      a.angle = Math.atan2(input[0], -input[1])
      assert.ok(!neighbors(m, from.i, kind).includes(gate.i))
      assert.ok(blocked(g, a, gate.x, gate.y))
      assert.ok(!sees(m, a, p))
    }
  }
  assert.ok(route(m, u.i, v.i, 'cat').length >= FAIRNESS.minDetour)
})
test('zones are isolated by real doors, and missing or bypassed gates fail validation', () => {
  const m = generate(24)
  assert.equal(m.zones.length, 2)
  for (const zone of m.zones) {
    assert.ok(zone.doors.length >= 2)
    for (const s of m.spawns) {
      const tree = flood(m, s.id, s.kind)
      for (const i of zone.ids) assert.ok(!tree.has(i))
    }
    for (const [i, j] of zone.doors) {
      assert.ok(neighbors(m, i).includes(j) && neighbors(m, j).includes(i))
      assert.ok(!neighbors(m, j, 'raven').includes(i))
    }
  }
  const [i, j] = m.curtains[0]
  m.cells[j].gates = []
  assert.ok(flood(m, j, 'cat').has(i))
  assert.ok(!validate(m))
})
test('beetle follows a shortest path to the accessible partner, and patrols when both hide', () => {
  const [g, a, m] = isolated(19, 'beetle')
  const [p, q] = g.players,
    zone = m.zones[0]
  place(p, m.cells[zone.ids[1]])
  const target = g.patrolPaths.find((id) => route(m, at(m, a).i, id, 'beetle').length > 6)
  place(q, m.cells[target])
  const path = route(m, at(m, a).i, target, 'beetle')
  chase(g, a)
  assert.equal(a.next, path[0])
  assert.equal(a.target, 1)
  place(q, q.home)
  const searches = a.searches
  const visited = new Set()
  for (let i = 0; i < HZ * 8; i++) {
    g.tick++
    chase(g, a)
    const c = at(m, a)
    visited.add(c.i)
    assert.ok(!c.safe && !c.zone)
  }
  assert.equal(a.searches, searches)
  assert.ok(visited.size > 4)
  assert.equal(a.state, 'patrolling')
})
test('scout senses both players using actual position, field of view, opaque barriers and finite memory', () => {
  const [g, a, m] = isolated(3, 'caterpillar')
  const [p, q] = g.players,
    s = ENEMIES.caterpillar
  const root = m.cells.find((c) => c.required && [1, 2, 3].every((k) => m.cells[c.i + k]?.required))
  place(a, root)
  a.angle = Math.PI / 2
  place(q, m.cells[root.i + 3])
  q.x -= 0.16
  assert.ok(sees(m, a, q))
  a.angle = -Math.PI / 2
  assert.ok(!sees(m, a, q))
  a.angle = Math.PI / 2
  chase(g, a)
  assert.equal(a.state, 'chasing')
  assert.equal(a.target, 1)
  assert.equal(a.speed, m.spec.speed * s.speed * s.chaseMultiplier)
  const seen = a.lastSeen
  place(q, q.home)
  g.tick = s.senseTicks
  sense(g, a)
  assert.equal(a.state, 'searching')
  assert.equal(decide(g, a), seen)
  place(p, m.cells[root.i + 2])
  g.tick += s.senseTicks
  sense(g, a)
  assert.equal(a.target, 0)
  place(p, p.home)
  g.tick += s.memoryTicks + 1
  chase(g, a)
  assert.equal(a.state, 'wandering')
  assert.equal(a.speed, m.spec.speed * s.speed)
  assert.equal(decide(g, a), -1)
  const jump = hopOptions(m, m.cells.find((c) => hopOptions(m, c.i).length).i)[0]
  place(a, m.cells[jump.from])
  place(q, m.cells[jump.to])
  a.angle = Math.atan2(q.x - a.x, a.y - q.y)
  assert.ok(!sees(m, a, q))
})
test('scout wander choices are independent of unseen player locations', () => {
  const [g, a, m] = isolated(3, 'caterpillar')
  const [h, b] = isolated(3, 'caterpillar')
  const p = h.players[1]
  const visited = new Set()
  for (let i = 0; i < 400; i++) {
    g.tick = h.tick = i
    const hidden = h.patrolPaths.find((id) => distance(m.cells[id], b) > ENEMIES.caterpillar.sight + 1)
    if (hidden != null) place(p, m.cells[hidden])
    else place(p, p.home)
    chase(g, a)
    chase(h, b)
    assert.equal(a.x, b.x)
    assert.equal(a.y, b.y)
    assert.equal(b.state, 'wandering')
    visited.add(at(m, a).i)
  }
  assert.ok(visited.size > 7)
})
test('every hop is a straight two-edge crossing over a real hedge with a legal return', () => {
  for (let n = 2; n <= 90; n++) {
    const m = generate(n)
    for (const c of m.cells)
      for (const h of hopOptions(m, c.i)) {
        assert.ok(c.edges.includes(h.hedge) && m.cells[h.hedge].edges.includes(h.to))
        assert.equal(h.from + h.to, h.hedge * 2)
        assert.ok(m.cells[h.hedge].wall && !m.cells[h.hedge].passage)
        assert.ok(m.cells[h.to].walkable && !m.cells[h.to].safe && !m.cells[h.to].object)
        if (m.cells[h.to].zone) assert.ok(zoneExits(m, h.to).length)
      }
  }
})
test('raven prepares, crosses visibly, gives landing grace, then escapes the protected area', () => {
  const [g, a, m] = isolated(24, 'raven')
  const zone = m.zones.find((z) => !z.ids.includes(m.start))
  const out = zoneExits(m, zone.ids[0])[0]
  const h = { from: out.to, to: out.from, hedge: out.hedge }
  place(a, m.cells[h.from])
  const p = g.players[0]
  place(p, m.cells[h.to])
  assert.ok(!beginHop(g, a, { ...h, to: -1 }))
  assert.ok(!beginHop(g, actor('crow', a), h))
  assert.ok(beginHop(g, a, h))
  const phases = new Set()
  for (let time = 1; time <= duration; time++) {
    const prev = { x: a.x, y: a.y }
    g.step()
    phases.add(a.state)
    assert.ok(distance(a, prev) < 0.22)
    if (time < R.prepare) assert.equal(distance(a, m.cells[h.from]), 0)
    if (a.state === 'perch') {
      assert.ok(elevation(a, g.tick) > 0.5)
      assert.equal(at(m, a).i, h.hedge)
    }
    if (time >= R.prepare) assert.ok(!grounded(a, g.tick))
    assert.equal(p.catches, 0)
  }
  assert.ok(['prepare', 'ascent', 'perch', 'descent', 'walking'].every((x) => phases.has(x)))
  assert.equal(distance(a, m.cells[h.to]), 0)
  assert.ok(m.cells[h.hedge].wall)
  assert.ok(!considerHop(g, a, -1))
  for (let i = 0; i < R.landingGrace; i++) g.step()
  assert.equal(p.catches, 1)
  for (let i = 0; i < HZ * 8; i++) g.step()
  assert.ok(!at(m, a).zone && !a.hop)
})
test('raven decisions use the cooldown, a probability roll and same-crossing suppression', () => {
  const [g, a, m] = isolated(6, 'raven')
  const cell = m.cells.find((c) => hopOptions(m, c.i).length === 1)
  place(a, cell)
  g.rand = () => 0
  assert.ok(!considerHop(g, a, -1))
  g.tick = R.firstHop
  g.rand = () => 0.999
  assert.ok(!considerHop(g, a, -1))
  g.rand = () => 0
  a.lastHop = g.tick
  a.lastHedge = hopOptions(m, cell.i)[0].hedge
  assert.ok(!considerHop(g, a, -1))
  g.tick += 2 * R.cooldown + 1
  assert.ok(considerHop(g, a, -1))
})
test('a guest sees the same terrain, states and hop at irregular snapshot intervals', () => {
  const game = new Game(24, 2),
    r = new Replica(),
    m = game.map
  const a = game.chasers.find((a) => a.kind === 'raven')
  const start = m.cells.find((c) => hopOptions(m, c.i).length && !c.zone)
  place(a, start)
  assert.ok(beginHop(game, a, hopOptions(m, start.i)[0]))
  for (let i = 1; i <= duration + 4; i++) {
    game.step()
    if (i % 3 === 1) continue
    const packet = JSON.parse(JSON.stringify({ ...snapshot(game, 2, false), seq: i }))
    assert.ok(r.accept(packet))
    assert.deepEqual(r.game.map.zones, m.zones)
    assert.deepEqual(r.game.map.passages, m.passages)
    for (const [i, enemy] of game.chasers.entries()) {
      const remote = r.game.chasers[i]
      assert.equal(remote.state, enemy.state)
      assert.ok(distance(remote, enemy) < 0.001)
      assert.ok(Math.abs(remote.speed - enemy.speed) < 0.001)
      assert.equal(elevation(remote, r.game.tick), elevation(enemy, game.tick))
      assert.deepEqual(remote.hop, enemy.hop ?? null)
    }
    assert.ok(!r.accept(packet))
  }
})
