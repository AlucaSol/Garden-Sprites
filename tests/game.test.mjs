import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { generate, validate } from '../src/levels.js'
import { at, distance, adjacent, neighbors, route, flood, canCross } from '../src/grid.js'
import { blocked, push, commitLog, chase, move, active } from '../src/motion.js'
import { TURN, FLOW, TUNNEL, BLOOM, HZ, RADIUS } from '../src/config.js'
import { RemoteInput, Replica, snapshot, sanitize, roomCode } from '../src/network.js'
import { readFile } from 'node:fs/promises'

const go = (p, c) => Object.assign(p, { x: c.x, y: c.y, vx: 0, vy: 0 })
const advance = (g, n, input) => {
  for (let i = 0; i < n; i++) g.step(input)
}
const clear = (g) => {
  g.chasers = []
  g.actors = g.players
}
const growAll = (g) => g.paths.forEach((id) => g.restore(g.map.cells[id], [g.players[0]]))

test('exactly 180 deterministic, validated layouts', () => {
  for (let n = 1; n <= 180; n++) {
    const m = generate(n)
    assert.ok(validate(m))
    assert.deepEqual(m, generate(n))
    assert.ok(m.spawns.length <= (m.castle ? 4 : 3))
    assert.equal(m.spec.families.length, n <= 3 ? 0 : n <= 19 ? 1 : 2)
    assert.equal(
      m.total,
      m.cells.filter((c) => c.walkable && !c.exit && !c.safe && !c.tidal && !c.bridge && !c.gate).length,
    )
    assert.ok(!m.cells.some((c) => c.required && (c.lawn || c.wall || !c.walkable)))
  }
  assert.throws(() => generate(181))
  assert.throws(() => generate(0))
})
test('validation rejects overlapping, inaccessible and malformed objectives', () => {
  const m = generate(2)
  m.cells[m.start - m.w].wall = true
  m.cells[m.start - m.w].walkable = false
  m.cells[m.start - m.w].required = false
  m.total--
  assert.ok(!validate(m))
  const w = generate(7)
  w.water.ids[1] = w.water.ids[0]
  assert.ok(!validate(w))
  const s = generate(14)
  s.stumps.pop()
  assert.ok(!validate(s))
  const l = generate(4)
  l.spawns[0].id = l.log.ids[1]
  assert.ok(!validate(l))
})
test('tutorial has one route and requires every tile', () => {
  const m = generate(1)
  m.open = true
  const path = route(m, m.start, m.end)
  assert.equal(path.length, m.total + 1)
  for (const i of path) assert.ok(neighbors(m, i).length <= 2)
  assert.equal(m.spawns.length, 0)
})
test('solo gardener can traverse every generated level with real velocity, colliders, water and tunnels', () => {
  for (let n = 1; n <= 90; n++) {
    const g = new Game(n),
      p = g.players[0],
      m = g.map
    clear(g)
    // Walk one graph edge at a time. Re-plan after each tunnel and water event.
    for (let k = 0; !g.finished && k < 2000; k++) {
      const from = at(m, p).i
      const seen = flood(m, from)
      const goal = [...seen.keys()].find((i) => m.cells[i].required && !m.cells[i].grown)
      if (!goal && !m.open) {
        advance(g, 110)
        assert.ok(m.open || m.water?.done, 'no objective reachable on ' + n)
        continue
      }
      const id = route(m, from, goal ?? m.end)[0],
        c = m.cells[id]
      assert.ok(c, 'no next cell on ' + n)
      for (let t = 0; t < 28 && distance(c, p) > 0.12 && !p.tunnel && !g.finished; t++) {
        const dx = c.x - p.x,
          dy = c.y - p.y
        const norm = Math.max(0.25, Math.hypot(dx, dy))
        g.step([[dx / norm, dy / norm]])
      }
      if (p.tunnel) advance(g, p.tunnel)
      else
        assert.ok(
          g.finished || at(m, p).i === id,
          'stuck on level ' + n + ' heading from ' + from + ' to ' + id,
        )
    }
    assert.ok(g.finished, 'cannot complete ' + n)
    assert.equal(g.progress, 100)
    assert.equal(p.cells, m.total)
  }
})
test('first restoration only and simultaneous points', () => {
  for (const count of [1, 2]) {
    const g = new Game(1, count),
      c = g.map.cells[g.paths[0]]
    for (const p of g.players) go(p, c)
    advance(g, 8)
    for (const p of g.players) {
      assert.equal(p.score, 10 / count)
      assert.equal(p.cells, 1)
    }
    assert.ok(c.grown && c.channelConnected)
    assert.equal(g.grown, 1)
  }
})
test('start and open exit exclude every chaser', () => {
  const m = generate(2)
  for (const kind of ['cat', 'beetle', 'caterpillar', 'crow', 'raven']) {
    assert.ok(!canCross(m, m.start - m.w, m.start, kind, true))
    assert.ok(!canCross(m, m.end + m.w, m.end, kind, true))
    assert.ok(!flood(m, m.start - m.w, kind, true).has(m.start))
  }
})
test('one catch, one second away, immunity and no rollback', () => {
  const g = new Game(2),
    p = g.players[0],
    cell = g.map.cells[g.paths[1]]
  go(p, cell)
  go(g.chasers[0], cell)
  g.step()
  assert.equal(p.score, -90)
  assert.equal(p.dead, HZ)
  advance(g, HZ - 1)
  assert.equal(p.dead, 1)
  assert.equal(p.catches, 1)
  g.step()
  assert.equal(at(g.map, p).i, g.map.start)
  assert.equal(p.immune, 2 * HZ)
  assert.ok(cell.grown)
  go(p, cell)
  g.catchPlayer(p)
  assert.equal(p.catches, 1)
})
test('closed exit and full bloom delay, missing channel prevents bloom', () => {
  const g = new Game(1),
    m = g.map,
    p = g.players[0]
  go(p, m.cells[m.end + m.w])
  assert.ok(blocked(g, p, p.x, 0.6))
  growAll(g)
  m.cells[g.paths[0]].channelConnected = false
  g.step()
  assert.equal(g.bloom, 0)
  m.cells[g.paths[0]].channelConnected = true
  advance(g, BLOOM + 7)
  assert.ok(!m.open)
  g.step()
  assert.ok(m.open)
  assert.ok(!blocked(g, p, p.x, 0.6))
})
test('both must escape, first gets bonus and wins carry, draw awards neither', () => {
  const g = new Game(1, 2, [1, 1]),
    [a, b] = g.players
  growAll(g)
  advance(g, 100)
  go(b, g.map.cells[g.map.end])
  g.step()
  assert.ok(b.escaped && !g.finished)
  assert.equal(b.exit, 125)
  go(a, g.map.cells[g.map.end])
  g.step()
  assert.equal(a.exit, 100)
  assert.equal(a.clean, 200)
  assert.deepEqual(g.wins, [2, 1])
  g.step()
  assert.deepEqual(g.wins, [2, 1])
  const tie = new Game(1, 2, [1, 3])
  tie.finish()
  assert.equal(tie.winner, -1)
  assert.deepEqual(tie.wins, [1, 3])
})
function logScenario() {
  const g = new Game(4, 2),
    l = g.map.log,
    m = g.map
  const [a1, b1, a2, b2] = l.ids.map((id) => m.cells[id])
  go(g.players[0], a2)
  return { g, l, m, a1, b1, a2, b2 }
}
for (const blocker of ['gardener', 'chaser']) {
  test('A2 upward push fails with ' + blocker + ' at A1, horizontal collider remains solid', () => {
    const { g, l, m, a1, a2 } = logScenario()
    go(blocker === 'gardener' ? g.players[1] : g.chasers[0], a1)
    for (let i = 0; i < 22; i++) {
      move(g, g.players[0], [0, -1])
      commitLog(g)
      assert.equal(l.turn, 0)
      assert.equal(l.vertical, false)
      assert.ok(!canCross(m, a2.i, a1.i))
      assert.ok(g.players[0].y > l.y + RADIUS)
    }
    assert.ok(l.recoil)
  })
}
test('old and reserved colliders block both axes for every intermediate angle, then swap atomically', () => {
  const { g, l, m, a1, b1, a2, b2 } = logScenario(),
    p = g.players[0]
  move(g, p, [0, -1])
  move(g, p, [0, -1])
  assert.equal(l.turn, TURN)
  for (let k = 0; k < TURN; k++) {
    assert.ok(!l.vertical && l.ids.every((i) => m.cells[i].reserved))
    for (const [f, t] of [
      [a1, a2],
      [b1, b2],
      [a1, b1],
      [a2, b2],
    ]) {
      assert.ok(!canCross(m, f.i, t.i))
      assert.ok(blocked(g, p, (f.x + t.x) / 2, (f.y + t.y) / 2))
    }
    for (let j = 0; j < 10; j++) move(g, p, [1, -1])
    assert.ok(p.x < l.x - RADIUS && p.y > l.y + RADIUS)
    commitLog(g)
  }
  assert.ok(l.vertical && l.ids.every((i) => !m.cells[i].reserved))
  assert.ok(canCross(m, a1.i, a2.i) && !canCross(m, a1.i, b1.i))
  assert.equal(p.score, 25)
  go(p, a2)
  assert.ok(push(g, p, -1))
  for (let i = 0; i < TURN; i++) commitLog(g)
  assert.equal(p.score, 25)
})
test('AI recalculates after topology change and cannot push', () => {
  const { g, m, a1, b1, a2 } = logScenario(),
    a = g.chasers[0]
  assert.equal(push(g, a, 1), false)
  assert.equal(route(m, a1.i, b1.i, a.kind).length, 1)
  chase(g, a)
  const searches = a.searches
  assert.ok(push(g, g.players[0], 1))
  for (let i = 0; i < TURN; i++) commitLog(g)
  assert.equal(m.revision, 1)
  assert.equal(route(m, a1.i, a2.i, a.kind).length, 1)
  assert.notEqual(route(m, a1.i, b1.i, a.kind).length, 1)
  for (let i = 0; i < 60; i++) chase(g, a)
  assert.equal(a.revision, m.revision)
  assert.ok(a.searches > searches)
})
test('water credit once, ordered flow opens gate and exit only after last segment', () => {
  const g = new Game(7),
    m = g.map,
    w = m.water,
    p = g.players[0]
  clear(g)
  growAll(g)
  advance(g, 90)
  assert.equal(g.bloom, 0)
  assert.ok(!m.open)
  for (const id of w.ids.slice(1, -1).reverse()) {
    go(p, m.cells[id])
    g.step()
  }
  assert.equal(w.wet, 0)
  go(p, m.cells[w.ids[0]])
  for (let t = 1; t < (w.ids.length - 1) * FLOW; t++) {
    g.step()
    assert.equal(w.wet, 1 + Math.floor(t / FLOW))
    assert.ok(!w.done && !g.bloom)
  }
  g.step()
  assert.ok(w.done && g.bloom)
  assert.equal(m.revision, 1)
  advance(g, 100)
  assert.ok(m.open)
  assert.equal(p.water, 1)
})
test('one-way bramble enforces direction for players, animals and graph', () => {
  const g = new Game(11),
    m = g.map,
    b = m.bramble,
    f = m.cells[b.from],
    t = m.cells[b.to]
  for (const a of g.actors) {
    assert.ok(canCross(m, f.i, t.i, a.kind))
    assert.ok(!canCross(m, t.i, f.i, a.kind))
    go(a, t)
    assert.ok(blocked(g, a, (f.x + t.x) / 2, (f.y + t.y) / 2))
    go(a, f)
    assert.ok(!blocked(g, a, (f.x + t.x) / 2, (f.y + t.y) / 2))
  }
})
test('paired stumps transport once, bugs only in graph, no bounce', () => {
  const g = new Game(14),
    m = g.map,
    [id, to] = m.stumps,
    p = g.players[0]
  clear(g)
  go(p, m.cells[id])
  g.step()
  assert.equal(p.tunnel, TUNNEL)
  advance(g, TUNNEL)
  assert.equal(at(m, p).i, to)
  assert.ok(p.cooldown && !p.tunnel)
  advance(g, HZ * 2)
  assert.ok(!p.tunnel && !p.cooldown)
  assert.notEqual(at(m, p).i, to)
  assert.equal(p.mechanics, 1)
  assert.ok(neighbors(m, id, 'beetle').includes(to) && neighbors(m, id, 'caterpillar').includes(to))
  assert.ok(!neighbors(m, id, 'cat').includes(to))
})
test('scent expires before cooldown and cannot be farmed', () => {
  const g = new Game(17),
    m = g.map,
    p = g.players[0],
    a = g.chasers[0]
  go(p, m.cells[m.scent.id])
  go(a, p)
  p.immune = 500
  g.step()
  assert.ok(a.lured > g.tick)
  advance(g, HZ * 4)
  assert.ok(a.lured < g.tick && m.scent.cool)
  advance(g, HZ * 7)
  assert.equal(p.mechanics, 1)
})
test('normal speed cap, no corner cutting, debug can traverse walls', () => {
  const g = new Game(),
    p = g.players[0]
  advance(g, 40, [[1, -1]])
  assert.ok(!blocked(g, p, p.x, p.y))
  go(p, p.home)
  g.godMode()
  advance(g, 4, [[1, -1]])
  assert.ok(distance(p, p.home) < (4 * 4.65) / HZ)
  advance(g, 6, [[1, 0]])
  assert.ok(at(g.map, p).wall)
  g.godMode()
  assert.ok(!at(g.map, p).wall)
})
test('exact contact at the outer edge stays inside the grid', () => {
  const g = new Game(2),
    p = g.players[0]
  assert.ok(!blocked(g, p, p.x, g.map.h - 0.5 - RADIUS))
  assert.ok(blocked(g, p, p.x, g.map.h - 0.5 - RADIUS + 0.001))
})
test('two gardeners and live chasers stay inside valid cells under sustained random input', () => {
  for (let level = 2; level <= 180; level++) {
    const g = new Game(level, 2)
    let inputs
    for (let tick = 0; tick < 3000; tick++) {
      if (tick % 17 === 0)
        inputs = g.players.map(() => [Math.round(g.rand() * 2 - 1), Math.round(g.rand() * 2 - 1)])
      g.step(inputs)
      for (const a of g.actors)
        if (active(a)) {
          if (a.kind === 'bat') {
            assert.ok(at(g.map, a))
            if (a.state === 'resting') assert.ok(at(g.map, a).wall)
            continue
          }
          if (a.spin) {
            assert.ok(g.map.castle.spinners.includes(a.spin.door))
            continue
          }
          if (a.hop && a.state !== 'prepare') {
            assert.equal(a.kind, 'raven')
            const { from, hedge, to } = a.hop
            const src = g.map.cells[from],
              dst = g.map.cells[to]
            assert.ok(src.walkable && dst.walkable)
            if (a.state === 'flying') {
              assert.ok(g.map.tide && g.map.cells[hedge].tidal)
              assert.ok(!src.tidal && !dst.tidal && src.island !== dst.island)
              assert.ok(src.x === dst.x || src.y === dst.y)
              assert.ok([from, to].includes(at(g.map, a).i) || at(g.map, a).tidal)
            } else {
              assert.ok(g.map.cells[hedge].wall)
              assert.ok([from, hedge, to].includes(at(g.map, a).i))
              assert.equal(distance(src, dst), 2)
            }
            assert.ok(Math.abs(distance(a, src) + distance(a, dst) - distance(src, dst)) < 1e-6)
            continue
          }
          assert.ok(at(g.map, a).walkable)
          assert.ok(!blocked(g, a, a.x, a.y))
        }
    }
  }
})
test('invalid and stale input rejected, score and map injection impossible', () => {
  const g = new Game(2, 2),
    input = new RemoteInput()
  assert.ok(input.accept({ type: 'input', x: 0, y: -100, score: 9999, open: true, seq: 12 }))
  assert.ok(!input.accept({ type: 'input', x: 100, y: 0, seq: 11 }))
  assert.ok(!input.accept({ type: 'input', x: 222, y: 0, seq: 13 }))
  assert.ok(!input.accept({ type: 'state', x: 0, y: 0, seq: 14 }))
  g.step([[0, 0], input.axes])
  assert.ok(!g.map.open)
  assert.equal(g.players[1].score, 0)
  assert.deepEqual(input.axes, [0, -1])
})
test('stale snapshots dropped and restored bitsets round trip', () => {
  const g = new Game(30, 2),
    r = new Replica()
  growAll(g)
  g.tick = 35
  const s = JSON.parse(JSON.stringify({ ...snapshot(g, 4, false), seq: 6 }))
  assert.ok(r.accept(s))
  assert.equal(r.game.grown, g.grown)
  assert.equal(r.game.players[0].score, g.players[0].score)
  assert.ok(!r.accept({ ...s, seq: 4, t: 1 }))
  assert.equal(r.game.tick, 35)
})
test('readable sanitized room codes', () => {
  assert.equal(sanitize('oIi0o1ab4-6txQ'), 'AB46TX')
  for (let i = 0; i < 50; i++) assert.match(roomCode(), /^[A-HJ-NP-Z2-9]{6}$/)
})
test('default asset keys reference original nonempty SVG files', async () => {
  const dir = new URL('../assets/default/', import.meta.url)
  const registry = JSON.parse(await readFile(new URL('manifest.json', dir)))
  assert.ok(Object.keys(registry).length >= 50)
  for (const value of Object.values(registry)) {
    assert.match(await readFile(new URL(value.src, dir), 'utf8'), /^<svg/)
    assert.equal(value.forward, 'up')
  }
})
