import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Game } from '../src/game.js'
import { generate, validate } from '../src/levels.js'
import { SPEED, HZ, SCORE, ENEMIES, progression } from '../src/config.js'
import { at, canCross } from '../src/grid.js'
import { chase, blocked } from '../src/motion.js'
import { advanceRays, aim } from '../src/ray.js'
import { Replica, snapshot } from '../src/network.js'
import { levelGrid, restoreProgress, results } from '../src/ui.js'

test('Outer Space opens after the Himalayas and honours previous finishes', () => {
  assert.doesNotMatch(levelGrid(60, 60), /Outer Space|First Landing/)
  assert.match(levelGrid(61, 61), /Outer Space/)
  assert.doesNotMatch(levelGrid(61, 61), /Lunar Lagoon/)
  assert.doesNotMatch(levelGrid(90, 60), /First Landing/)
  assert.match(levelGrid(90, 90), /Garden of Stars/)
  assert.match(results(new Game(60, 2), {}, false), /Enter Outer Space/)
  for (const key of ['solo60', 'duo60']) {
    const old = { worlds: 2, unlocked: 60, best: { [key]: { score: 500, time: 900 } } }
    assert.equal(restoreProgress(old, false).unlocked, 61)
    assert.equal(restoreProgress({ ...old, unlocked: 50 }, false).unlocked, 50)
  }
  assert.equal(restoreProgress({ worlds: 2, unlocked: 60, best: {} }, false).unlocked, 60)
})

test('30 distinct sealed layouts have separate homes and two clear routes past the ship', () => {
  const layouts = new Set(),
    homes = new Set()
  for (let n = 61; n <= 90; n++) {
    const g = new Game(n, 2),
      m = g.map,
      { cells, landing: l } = m
    layouts.add(cells.map((c) => Number(c.wall)).join(''))
    homes.add(m.start)
    const base = progression(n - 60)
    for (const key of ['speed', 'delay', 'error']) assert.equal(m.spec[key], base[key])
    assert.ok(cells.filter((c) => c.edges.length < 4).every((c) => c.wall))
    assert.ok(cells[m.end].exit && cells[m.end].edges.length === 4)
    assert.equal(l.ids.length, 9)
    assert.equal(l.doors.length, 2)
    assert.notEqual(at(m, g.players[0]), at(m, g.players[1]))
    const ship = cells[l.ship]
    for (const id of l.ids) {
      const c = cells[id]
      assert.ok(c.safe && !c.required && !c.object)
      assert.ok(g.players.every((p) => !blocked(g, p, c.x, c.y)))
      assert.ok(g.chasers.every((a) => blocked(g, a, c.x, c.y)))
    }
    for (const p of g.players) {
      const reachable = new Set([at(m, p).i])
      for (const id of reachable)
        for (const next of cells[id].edges) {
          if (cells[next].landing && cells[next].y !== ship.y) reachable.add(next)
        }
      for (const [from, to] of l.doors) {
        assert.ok(reachable.has(from))
        assert.equal(Math.abs(cells[from].y - ship.y), 2)
        assert.ok(canCross(m, from, to))
        assert.ok(!canCross(m, to, from, 'gunner'))
      }
    }
  }
  assert.equal(layouts.size, 30)
  assert.equal(homes.size, 30)
})
test('extra openings in the landing bay invalidate the puzzle', () => {
  const m = generate(62)
  const c = m.cells[m.landing.ship - m.w]
  Object.assign(c, { wall: false, walkable: true, required: true })
  m.total++
  assert.ok(!validate(m))
})

// A straight lane with a gardener crossing the gunner's path from the left.
function scene() {
  const g = new Game(61, 2),
    m = g.map,
    a = g.chasers[0],
    p = g.players[0]
  m.log = null
  const cell = (x, y) => m.cells[x + y * m.w]
  for (let y = 1; y <= 9; y++)
    for (let x = 9; x <= 11; x++) {
      const path = (x === 10 && y < 9) || y === 6
      Object.assign(cell(x, y), { wall: !path, walkable: path, safe: false, exit: false, zone: 0, gates: [] })
    }
  Object.assign(a, { x: 10, y: 1, angle: Math.PI, next: cell(10, 2).i, revision: m.revision })
  Object.assign(p, { x: 10, y: 6, last: cell(9, 6).i })
  g.rand = () => 0
  return { g, m, a, p, cell }
}
test('a crossing triggers a brief stationary warning, straight shot and pursuit recovery', () => {
  const { g, a, p } = scene()
  chase(g, a)
  assert.equal(a.state, 'aiming')
  assert.equal(a.alertUntil, ENEMIES.gunner.charge)
  for (g.tick = 1; g.tick < a.alertUntil; g.tick++) {
    chase(g, a)
    assert.equal(a.y, 1)
    assert.equal(g.rays.length, 0)
  }
  chase(g, a)
  assert.deepEqual(g.rays, [{ x: 10, y: 1, dx: 0, dy: 1 }])
  g.tick++
  chase(g, a)
  assert.ok(a.y > 1)
  assert.ok(!aim(g, a, 0, 1))
  advanceRays(g)
  assert.equal(g.rays[0].y, 1 + SPEED / HZ)
  for (let i = 0; i < 40; i++) advanceRays(g)
  assert.equal(p.catches, 1)
  assert.equal(p.score, SCORE.catch)
  assert.equal(g.rays.length, 1)
  for (let i = 0; i < 10; i++) advanceRays(g)
  assert.equal(g.rays.length, 0)
})
test('no crossing shot from behind, through cover, while standing still or on a failed roll', () => {
  const { g, a, p, cell } = scene()
  g.rand = () => 0.99
  assert.ok(!aim(g, a, 0, 1))
  g.rand = () => 0
  p.last = cell(10, 6).i
  assert.ok(!aim(g, a, 0, 1))
  p.last = cell(9, 6).i
  a.y = 7
  assert.ok(!aim(g, a, 0, 1))
  a.y = 1
  cell(10, 4).walkable = false
  assert.ok(!aim(g, a, 0, 1))
})
test('junction shots roll just once per visit and cannot enter a protected cell', () => {
  const { g, a, p, cell } = scene()
  a.y = 6
  p.x = 9
  let rolls = 0
  g.rand = () => {
    rolls++
    return 1
  }
  for (let i = 0; i < 6; i++) assert.ok(!aim(g, a, 0, 1))
  assert.equal(rolls, 1)
  a.y = 5
  aim(g, a, 0, 1)
  g.rand = () => 0
  a.y = 6
  assert.ok(aim(g, a, 0, 1))
  cell(10, 7).safe = true
  g.rays.push({ x: 10, y: 6, dx: 0, dy: 1 })
  for (let i = 0; i < 5; i++) advanceRays(g)
  assert.equal(g.rays.length, 0)
})
test('guest snapshots restore charge, flight, and a fresh level', () => {
  const { g, a } = scene(),
    r = new Replica()
  const send = (game, seq, id = 1) =>
    r.accept(JSON.parse(JSON.stringify({ ...snapshot(game, id, false), seq })))
  chase(g, a)
  assert.ok(send(g, 1))
  assert.equal(r.game.chasers[0].state, 'aiming')
  g.tick = a.alertUntil
  chase(g, a)
  advanceRays(g)
  assert.ok(send(g, 2))
  assert.deepEqual(g.rays, r.game.rays)
  assert.ok(send(new Game(62, 2), 3, 2))
  assert.deepEqual(r.game.rays, [])
})
test('the space pack provides the lander, aliens, portal and live projectiles', async () => {
  const read = (file) => readFile(new URL('../assets/space/' + file, import.meta.url), 'utf8')
  const pack = JSON.parse(await read('manifest.json'))
  for (const key of [
    'decor.lander',
    'chaser.gunner.body',
    'chaser.raven.body',
    'chaser.caterpillar.body',
    'effect.ray',
    'exit.portal',
    'exit.active',
  ])
    assert.ok(pack[key])
  for (const item of Object.values(pack)) assert.match(await read(item.src), /^<svg/)
})
