import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Game } from '../src/game.js'
import { generate } from '../src/levels.js'
import { chase } from '../src/motion.js'
import { beginHop, elevation, grounded } from '../src/raven.js'
import { ENEMIES, HZ, SCORE, ARCHIPELAGO_END } from '../src/config.js'
import { active, at, distance, flood, route } from '../src/grid.js'
import { setTide, FADE } from '../src/tide.js'
import { Replica, snapshot } from '../src/network.js'
import { levelGrid, restoreProgress, results } from '../src/ui.js'

const go = (a, c) => Object.assign(a, { x: c.x, y: c.y, vx: 0, vy: 0, next: -1 })
const advance = (g, ticks) => {
  for (let i = 0; i < ticks; i++) g.step()
}
function until(g, condition) {
  for (let i = 0; i < 34 * HZ && !condition(); i++) g.step()
  assert.ok(condition())
}
test('Archipelago unlocks after Space and recognises previous level 90 finishes', () => {
  assert.equal(ARCHIPELAGO_END, 120)
  assert.match(levelGrid(90, 90), /Archipelago/)
  assert.match(levelGrid(91, 91), /Sunrise Cay/)
  assert.match(levelGrid(91, 91), /title="Palm Passage[^>]+disabled/)
  assert.match(results(new Game(90, 2), {}, false), /Enter Archipelago/)
  for (const key of ['solo90', 'duo90']) {
    const save = { worlds: 3, unlocked: 90, best: { [key]: { score: 100, time: 200 } } }
    assert.equal(restoreProgress(save, false).unlocked, 91)
    assert.equal(restoreProgress({ ...save, unlocked: 86 }, false).unlocked, 86)
  }
  assert.equal(restoreProgress({ worlds: 3, unlocked: 90, best: {} }, false).unlocked, 90)
})

test('30 distinct maps have dry circuits and edge-connected water at every flood depth', () => {
  const seen = new Set()
  for (let n = 91; n <= 120; n++) {
    const m = generate(n),
      { cells, tide } = m
    seen.add(cells.map((c) => (c.tidal ? '~' : c.ocean ? '.' : c.bridge ? '=' : c.wall ? '#' : ' ')).join(''))
    assert.ok(!m.water && !cells.some((c) => c.gutter))
    assert.equal(m.spawns.length, 3)
    assert.ok(m.spawns.some((a) => a.kind === 'raven'))
    const groups = new Set(cells.filter((c) => c.required || c.bridge).map((c) => c.i))
    let count = 0
    while (groups.size) {
      const ids = flood(m, groups.values().next().value, 'cat')
      assert.ok(ids.size >= 12)
      for (const id of ids.keys()) {
        assert.ok(groups.delete(id))
        assert.ok(cells[id].edges.filter((j) => ids.has(j)).length >= 2)
      }
      count++
    }
    assert.ok([2, 3].includes(count))
    const planks = cells.filter((c) => c.bridge)
    assert.ok(planks.length > 0)
    let low = false,
      partial = false
    for (let tick = 0; tick <= 32 * HZ; tick++) {
      const changed = setTide(m, tick)
      if (!changed && tick !== 0 && tick !== 9 * HZ) continue
      assert.ok(!cells[m.start].flooded && !cells[m.end].flooded)
      assert.ok(planks.every((c) => !c.flooded && c.walkable && !c.required))
      const ocean = cells.filter((c) => c.ocean || c.bridge || c.flooded)
      const reach = new Set(ocean.filter((c) => c.edges.length < 4))
      for (const c of reach)
        for (const j of c.edges)
          if (cells[j].ocean || cells[j].bridge || cells[j].flooded) reach.add(cells[j])
      assert.equal(reach.size, ocean.length)
      if (tide.phase === 'Low tide') {
        low = true
        const access = flood(m, m.start, 'player', true)
        assert.ok(cells.every((c) => !c.walkable || access.has(c.i)))
        const paths = flood(m, m.spawns[0].id, 'cat')
        assert.ok(cells.every((c) => !c.required || paths.has(c.i)))
      }
      if (
        tide.phase === 'Rising' &&
        tide.ids.some((i) => cells[i].flooded) &&
        tide.ids.some((i) => !cells[i].flooded)
      )
        partial = true
    }
    assert.ok(low && partial)
  }
  assert.equal(seen.size, 30)
})

test('the flood gives four seconds of warning, catches a gardener, and spares a gardener on a bridge', () => {
  const g = new Game(91, 2),
    m = g.map,
    [a, b] = g.players
  g.actors = g.players
  g.chasers = []
  until(g, () => m.tide.phase === 'Seek land')
  const edge = m.cells.find((c) => c.tidal && c.depth === 1)
  go(a, edge)
  go(
    b,
    m.cells.find((c) => c.bridge),
  )
  advance(g, 4 * HZ)
  assert.ok(!a.dead && !edge.flooded)
  until(g, () => edge.flooded)
  assert.equal(a.dead, HZ)
  assert.equal(a.score, SCORE.catch)
  advance(g, HZ)
  assert.equal(at(m, a).i, m.start)
  assert.equal(a.immune, 2 * HZ)
  assert.equal(a.catches, 1)
  assert.equal(b.catches, 0)
  assert.ok(at(m, b).bridge)
})

test('each crew member retreats to dry ground from the widest part of a channel', () => {
  for (let n = 91; n <= 120; n++) {
    const g = new Game(n),
      m = g.map
    g.tick = 8 * HZ + m.spec.lowTicks - 1
    setTide(m, g.tick)
    const c = m.cells.find((c) => c.tidal && m.cells[c.escape].tidal) ?? m.cells[m.tide.ids[0]]
    for (const a of g.chasers) go(a, c)
    advance(g, 4 * HZ)
    for (const a of g.chasers) assert.ok(active(a) && !at(m, a).tidal, 'retreat ' + n + ' ' + a.kind)
  }
})

test('drowning and return on the original square replicate over mid-tide reconnects', () => {
  const g = new Game(98, 2),
    m = g.map,
    a = g.chasers[0],
    replica = new Replica()
  let seq = 0
  function check() {
    const frame = JSON.parse(JSON.stringify({ ...snapshot(g, 1, false), seq: seq++ }))
    assert.ok(replica.accept(frame))
    const copy = replica.game
    assert.deepEqual(copy.map.tide, m.tide)
    assert.deepEqual(
      copy.map.cells.map((c) => c.wet),
      m.cells.map((c) => c.wet),
    )
    assert.equal(active(copy.chasers[0]), active(a))
    assert.equal(at(copy.map, copy.chasers[0]).i, at(m, a).i)
  }
  until(g, () => m.tide.phase === 'Rising')
  const c = m.cells.find((c) => c.tidal && c.depth === 1)
  while (c.wet < 0.74) g.step()
  go(a, c)
  until(g, () => c.flooded)
  assert.ok(a.sunk != null && !active(a))
  check()
  advance(g, HZ)
  assert.equal(at(m, a), c)
  check()
  until(g, () => !c.flooded)
  assert.ok(a.returning != null && !active(a))
  check()
  advance(g, FADE)
  assert.ok(active(a))
  assert.equal(at(m, a), c)
  check()
})

test('a solo gardener can finish every Archipelago level with live tides, real movement and no enemies', () => {
  for (let n = 91; n <= 120; n++) {
    const g = new Game(n),
      m = g.map,
      p = g.players[0]
    g.actors = g.players
    g.chasers = []
    for (let k = 0; k < 2200 && !g.finished; k++) {
      if (!active(p)) {
        advance(g, p.dead)
        continue
      }
      const from = at(m, p).i
      const reach = flood(m, from)
      const goal = m.open ? m.end : [...reach.keys()].find((i) => m.cells[i].required && !m.cells[i].grown)
      const c = goal == null ? null : m.cells[route(m, from, goal)[0]]
      if (!c) {
        advance(g, 10)
        continue
      }
      for (let j = 0; j < 20 && active(p) && !c.flooded && distance(c, p) > 0.1 && !g.finished; j++) {
        const norm = Math.max(0.25, distance(c, p))
        g.step([[(c.x - p.x) / norm, (c.y - p.y) / norm]])
      }
    }
    assert.ok(g.finished, 'level ' + n + ' at ' + g.progress + '%')
    assert.equal(g.progress, 100)
  }
})

// Hold high tide so a low-tide walk cannot hide a missed flight.
test('the parrot seeks a bank and reaches every separated island at high tide', () => {
  let indirect = false
  for (let n = 91; n <= 120; n++) {
    const map = generate(n)
    for (const from of map.islands)
      for (const to of map.islands) {
        if (from === to) continue
        const g = new Game(n),
          m = g.map,
          a = g.chasers.find((a) => a.kind === 'raven')
        const bank = (key) => m.cells.find((c) => c.required && c.island === key)
        go(a, bank(from))
        go(g.players[0], bank(to))
        assert.equal(route(m, bank(from).i, bank(to).i, 'raven').length, 0)
        let flights = 0
        for (let t = 0; t < 650; t++) {
          g.tick++
          chase(g, a)
          if (a.hop && a.hop.start === g.tick && m.cells[a.hop.hedge].tidal) flights++
          if (!a.hop && at(m, a).island === to) break
        }
        assert.ok(!a.hop && at(m, a).island === to && flights > 0, 'level ' + n + ' ' + from + ' to ' + to)
        if (flights >= 2) indirect = true
      }
  }
  assert.ok(indirect)
})

test('a parrot flies continuously over a wide flood, lands safely and resumes pursuit', () => {
  const g = new Game(94, 2),
    m = g.map,
    a = g.chasers.find((a) => a.kind === 'raven'),
    copy = new Replica()
  // Row four has a seven-cell flooded stretch between columns five and thirteen.
  const from = m.cells[4 * m.w + 5]
  const hop = { from: from.i, hedge: from.i + 1, to: from.i + 8 }
  const dst = m.cells[hop.to]
  for (const enemy of g.chasers) {
    go(enemy, from)
    if (enemy !== a) {
      assert.ok(!beginHop(g, enemy, hop))
      enemy.wait = 400
    }
  }
  go(g.players[0], dst)
  assert.ok(!beginHop(g, a, { ...hop, to: hop.hedge }))
  assert.ok(beginHop(g, a, hop))
  assert.equal(a.state, 'prepare')
  const crossed = new Set()
  for (let t = 1; t < 120 && a.hop; t++) {
    const prev = { x: a.x, y: a.y }
    g.step()
    assert.ok(active(a) && a.sunk == null)
    if (at(m, a).flooded) {
      assert.equal(a.state, 'flying')
      assert.ok(distance(prev, a) > 0 && !grounded(a, g.tick))
      crossed.add(at(m, a).i)
      assert.ok(copy.accept(JSON.parse(JSON.stringify({ ...snapshot(g, 1, false), seq: t }))))
      const guest = copy.game.chasers.find((b) => b.kind === 'raven')
      assert.deepEqual(guest.hop, a.hop)
      assert.equal(guest.state, a.state)
      assert.equal(elevation(guest, t), elevation(a, t))
      assert.ok(distance(a, guest) < 0.001)
    }
  }
  assert.equal(crossed.size, 7)
  assert.ok(!a.hop && at(m, a) === dst)
  assert.ok(!grounded(a, g.tick))
  advance(g, ENEMIES.raven.landingGrace)
  assert.equal(g.players[0].catches, 1)
  go(a, from)
  a.next = -1
  setTide(m, 8 * HZ)
  assert.ok(!beginHop(g, a, hop))
})
test('a crossing stays airborne when the channel drains during flight', () => {
  const g = new Game(94),
    m = g.map,
    a = g.chasers.find((a) => a.kind === 'raven')
  const from = 4 * m.w + 5
  go(a, m.cells[from])
  g.tick = 6 * HZ
  setTide(m, g.tick)
  assert.ok(beginHop(g, a, { from, hedge: from + 1, to: from + 8 }))
  advance(g, 2 * HZ)
  assert.equal(m.tide.phase, 'Low tide')
  assert.equal(a.state, 'flying')
  assert.ok(elevation(a, g.tick) > 0)
  until(g, () => !a.hop)
  assert.equal(at(m, a).i, from + 8)
  assert.ok(active(a))
})

test('Archipelago has original themed enemies and shares the Garden players', async () => {
  const root = new URL('../assets/archipelago/', import.meta.url)
  const art = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'))
  for (const kind of ['beetle', 'crow', 'cat', 'raven']) assert.ok(art['chaser.' + kind + '.body'])
  assert.ok(art['chaser.raven.wings'])
  assert.ok(!art['character.gardener.one.body'])
  for (const item of Object.values(art))
    assert.match(await readFile(new URL(item.src, root), 'utf8'), /^<svg/)
})
