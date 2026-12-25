import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { generate } from '../src/levels.js'
import { passBoard } from '../src/passes.js'
import { boards } from '../src/fairness.js'
import { at, canCross, flood, route, waterBlocks } from '../src/grid.js'
import { chase, commitLog, move } from '../src/motion.js'
import { advanceHop, beginHop, hopOptions } from '../src/raven.js'
import { Replica, snapshot } from '../src/network.js'
import { TURN } from '../src/config.js'
import { advanceRays } from '../src/ray.js'

const extensions = [23, 26, 29, 83, 86, 89]
const passLevels = [...extensions, ...Array.from({ length: 15 }, (_, i) => 31 + 2 * i)]

function place(a, c) {
  Object.assign(a, { x: c.x, y: c.y, vx: 0, vy: 0 })
}
function turn(g, p, l, corner = 0) {
  place(p, g.map.cells[l.ids[corner]])
  const input = l.vertical ? [corner % 2 ? -1 : 1, 0] : [0, corner > 1 ? -1 : 1]
  for (let i = 0; i < 4 && !l.turn && !l.recoil; i++) move(g, p, input)
}
function settle(g) {
  for (let i = 0; i < TURN + 8; i++) commitLog(g)
}

test('only designated levels use passes and no single closure can isolate a region', () => {
  for (let n = 1; n <= 90; n++) {
    const m = generate(n)
    assert.equal(!!m.logs, passLevels.includes(n))
    if (!m.logs) continue
    assert.ok(m.groups.length >= 4)
    for (const [i, group] of m.groups.entries()) {
      const closed = passBoard(m, 1 << i)
      for (const j of group) {
        const l = m.logs[j],
          a = l.ids[0],
          b = l.ids[l.openVertical ? 2 : 1]
        for (const kind of ['player', 'beetle']) {
          assert.ok(canCross(m, a, b, kind))
          assert.ok(!canCross(closed, a, b, kind))
          assert.ok(route(closed, a, b, kind).length > 3)
        }
      }
    }
  }
})

test('every gate combination partitions the maze exactly as the open passes predict, even after irrigation', () => {
  for (const n of passLevels) {
    const m = generate(n)
    const regions = [0, 1, 2, 3]
    const edges = m.groups.map(([index]) => {
      const ids = m.logs[index].ids
      return [m.cells[ids[0]].region, m.cells[ids[3]].region]
    })
    for (const region of regions) assert.ok(edges.filter((e) => e.includes(region)).length >= 2)
    for (const base of boards(m))
      for (let mask = 0; mask < 1 << edges.length; mask++) {
        const board = passBoard(base, mask)
        const components = regions.slice()
        edges.forEach(([a, b], k) => {
          if (mask & (1 << k)) return
          const from = components[a],
            to = components[b]
          for (const r of regions) if (components[r] === from) components[r] = to
        })
        for (const kind of ['player', 'beetle', 'cat', 'gunner']) {
          const ids = m.cells.filter((c) => c.required && !waterBlocks(board, c.i, kind))
          for (const r of regions) {
            const start = ids.find((c) => c.region === r)
            const reach = flood(board, start.i, kind)
            for (const c of ids)
              if (reach.has(c.i) !== (components[r] === components[c.region])) {
                assert.fail(`level ${n}, mask ${mask}, ${kind}, ${start.i} to ${c.i}`)
              }
          }
        }
      }
  }
})

test('every pivot can be pushed shut and reopened from either bank with ordinary movement', () => {
  for (const n of passLevels) {
    const g = new Game(n),
      p = g.players[0]
    g.actors = g.players
    for (const l of g.map.logs)
      for (const corner of [0, 3]) {
        turn(g, p, l, corner)
        settle(g)
        assert.notEqual(l.vertical, l.openVertical)
        turn(g, p, l, corner)
        settle(g)
        assert.equal(l.vertical, l.openVertical)
      }
  }
})

test('Garden and Space linked passes replicate mid-turn and after closing', () => {
  for (const n of extensions) {
    const g = new Game(n, 2),
      m = g.map,
      guest = new Replica()
    const group = m.groups.find((indices) => indices.length > 1)
    assert.ok(group)
    turn(g, g.players[1], m.logs[group[0]])
    for (const seq of [1, 2]) {
      const packet = JSON.parse(JSON.stringify({ ...snapshot(g, 1, false), seq }))
      assert.ok(guest.accept(packet))
      const copy = guest.game.map
      assert.deepEqual(copy.logs, m.logs)
      assert.deepEqual(copy.landing, m.landing)
      assert.equal(copy.revision, seq - 1)
      if (seq === 1) settle(g)
    }
    assert.ok(group.every((i) => m.logs[i].vertical !== m.logs[i].openVertical))
  }
})

test('Space landing doors cannot bypass passes and linked logs stop rays during and after a turn', () => {
  for (const n of [83, 86, 89]) {
    const g = new Game(n),
      m = g.map
    const sealed = passBoard(m, (1 << m.groups.length) - 1)
    const startRegion = m.cells[m.start].region
    const reach = flood(sealed, m.start)
    for (const [, door] of m.landing.doors) assert.ok(reach.has(door))
    for (const id of reach.keys()) assert.equal(m.cells[id].region, startRegion)
    const group = m.groups.find((indices) => indices.length > 1)
    const first = m.logs[group[0]],
      last = m.logs[group.at(-1)]
    const c = m.cells[last.ids[0]]
    function shoot() {
      g.rays = [{ x: c.x, y: c.y + 0.45, dx: 0, dy: 1 }]
      advanceRays(g)
      return g.rays.length
    }
    assert.equal(shoot(), 1)
    turn(g, g.players[0], first)
    assert.equal(shoot(), 0)
    settle(g)
    assert.equal(shoot(), 0)
    turn(g, g.players[0], last, 3)
    settle(g)
    assert.equal(shoot(), 1)
  }
})

test('an opponent can hold a linked pass shut at the far end, then the trapped gardener can reopen it', () => {
  const g = new Game(59, 2),
    m = g.map,
    [a, b] = g.players
  const group = m.groups.find((indices) => indices.length === 3).map((i) => m.logs[i])
  const [first, , last] = group
  turn(g, a, first)
  assert.ok(group.every((l) => l.turn > 0))
  assert.ok(first.tail > last.tail)
  for (const l of group) {
    assert.ok(l.ids.every((i) => m.cells[i].reserved))
    for (const j of [1, 2]) assert.ok(!canCross(m, l.ids[0], l.ids[j]))
  }
  settle(g)
  assert.ok(group.every((l) => l.vertical !== l.openVertical))
  assert.equal(m.revision, 1)
  assert.equal(a.mechanics, 1)
  // Leave gardener A in the sweep of the first log and push the last from the other bank.
  turn(g, b, last, 3)
  assert.ok(last.recoil)
  assert.ok(group.every((l) => !l.turn))
  settle(g)
  assert.equal(m.revision, 1)
  place(a, a.home)
  turn(g, b, last, 3)
  assert.ok(last.tail > first.tail)
  settle(g)
  assert.equal(m.revision, 2)
  assert.equal(b.mechanics, 0)
  assert.ok(group.every((l) => l.vertical === l.openVertical && l.ids.every((i) => !m.cells[i].reserved)))
})

test('independent turns and their reservations survive a mid-cascade online snapshot', () => {
  const g = new Game(59, 2),
    m = g.map,
    replica = new Replica()
  turn(g, g.players[0], m.logs[0])
  turn(g, g.players[1], m.logs[m.groups.find((indices) => indices.length === 3)[0]])
  for (let i = 0; i < 5; i++) commitLog(g)
  assert.equal(m.logs.filter((l) => l.turn).length, 4)
  function sync(seq) {
    const packet = JSON.parse(JSON.stringify({ ...snapshot(g, 1, false), seq }))
    assert.ok(replica.accept(packet))
    const guest = replica.game.map
    assert.deepEqual(guest.logs, m.logs)
    assert.deepEqual(
      guest.cells.map((c) => c.reserved),
      m.cells.map((c) => c.reserved),
    )
    assert.equal(guest.revision, m.revision)
  }
  sync(1)
  settle(g)
  sync(2)
  assert.equal(m.revision, 2)
  assert.deepEqual(
    g.players.map((p) => p.mechanics),
    [1, 1],
  )
})

test('a ground pursuer stays trapped until a player reopens a pass', () => {
  const g = new Game(31),
    m = g.map,
    p = g.players[0]
  const a = g.chasers.find((a) => a.kind === 'beetle')
  for (const l of m.logs) {
    turn(g, p, l)
    settle(g)
  }
  const l = m.logs[0]
  place(a, m.cells[l.ids[1]])
  place(p, m.cells[l.ids[0]])
  const valley = at(m, a).region
  for (let i = 0; i < 200; i++) {
    g.tick++
    chase(g, a)
    assert.equal(at(m, a).region, valley)
  }
  while (l.ids.includes(at(m, a).i) && g.tick < 300) {
    g.tick++
    chase(g, a)
  }
  turn(g, p, l)
  settle(g)
  assert.equal(l.vertical, l.openVertical)
  for (let i = 0; i < 400 && at(m, a).region === valley; i++) {
    g.tick++
    chase(g, a)
  }
  assert.equal(at(m, a).region, at(m, p).region)
})

test('wall-jumping birds and aliens can enter every sealed region on their maps', () => {
  for (const n of passLevels) {
    const g = new Game(n),
      a = g.chasers.find((a) => a.kind === 'raven')
    if (!a) continue
    const m = (g.map = passBoard(g.map, (1 << g.map.groups.length) - 1))
    for (let r = 0; r < 4; r++) {
      const hop = m.cells
        .filter((c) => c.region !== r)
        .flatMap((c) => hopOptions(m, c.i))
        .find((h) => m.cells[h.to].region === r)
      assert.ok(hop)
      assert.equal(route(m, hop.from, hop.to, 'raven').length, 0)
      place(a, m.cells[hop.from])
      assert.ok(beginHop(g, a, hop))
      for (let i = 0; i < 100 && a.hop; i++) {
        g.tick++
        advanceHop(g, a)
      }
      assert.equal(at(m, a).i, hop.to)
    }
  }
})
