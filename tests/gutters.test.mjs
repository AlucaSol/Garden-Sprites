import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { FLOW } from '../src/config.js'
import { blocked } from '../src/motion.js'
import { neighbors } from '../src/grid.js'
import { Renderer } from '../src/render.js'
import { Replica, snapshot } from '../src/network.js'

function scene(n = 7) {
  const g = new Game(n, 2),
    m = g.map,
    w = m.water
  const cell = (i) => m.cells[w.ids[i]]
  function put(p, c) {
    Object.assign(p, { x: c.x, y: c.y, vx: 0, vy: 0, immune: 999 })
  }
  function visit(i, k = 0) {
    put(g.players[k], cell(i))
    g.step()
  }
  function tick(n) {
    for (let i = 0; i < n; i++) g.step()
  }
  function draws() {
    const calls = []
    Renderer.prototype.pieces.call({ paint: (...args) => calls.push(args) }, g, 0)
    return calls
  }
  return { g, m, w, cell, put, visit, tick, draws }
}
test('hidden route draws only endpoints, including ponds, with ordinary movement and growth rules', () => {
  for (const n of [7, 8]) {
    const { g, m, cell, w, put, draws } = scene(n)
    const keys = draws().map((c) => c[0])
    assert.ok(keys.includes('interactive.water.plugged'))
    assert.ok(keys.includes(w.pond ? 'decor.pond' : 'interactive.bloom_gate.closed'))
    assert.ok(!keys.some((k) => k.includes('channel')))
    for (const actor of g.actors) assert.equal(blocked(g, actor, cell(2).x, cell(2).y), false)
    put(g.chasers[0], cell(4))
    const ordinary = m.cells.find((c) => c.required && !c.object)
    put(g.players[0], ordinary)
    g.step()
    assert.ok(ordinary.grown && ordinary.channelConnected)
    assert.equal(w.revealed, 0)
  }
})
test('occupying an isolated corner reveals its two halves only, permanently and dry', () => {
  const { w, g, cell, visit, put, draws } = scene()
  put(g.players[0], cell(2))
  g.players[0].y -= 0.49
  g.step()
  assert.equal(w.revealed, 1 << 2)
  assert.ok(cell(2).grown && cell(2).channelConnected)
  assert.ok(!cell(1).grown)
  const dry = draws().filter((c) => c[0].includes('channel'))
  assert.equal(dry.length, 2)
  for (const [key, x, y, width] of dry) {
    assert.equal(key, 'interactive.channel.dry')
    assert.equal(width, 0.5)
    assert.ok(Math.abs(x - cell(2).x) + Math.abs(y - cell(2).y) === 0.25)
  }
  assert.notEqual(dry[0][5], dry[1][5])
  visit(6)
  visit(2)
  assert.equal(w.revealed, (1 << 2) | (1 << 6))
  assert.ok(!g.events.some((e) => e[0] === 'gutter'))
  assert.equal(w.wet, 0)
})
test('source waits at gaps, then advances through each prelaid segment and opens only on arrival', () => {
  for (const n of [7, 8]) {
    const { g, m, w, cell, tick, visit, draws } = scene(n)
    visit(0)
    tick(100)
    assert.ok(w.active && !w.done)
    assert.equal(w.age, 0)
    assert.ok(!draws().some((c) => c[0].includes('channel')))
    visit(1, 1)
    tick(50)
    assert.equal(w.age, FLOW)
    for (let i = w.ids.length - 2; i >= 3; i--) visit(i, 1)
    tick(50)
    assert.equal(w.wet, 2)
    assert.equal(w.connected, 1)
    assert.equal(draws().filter((c) => c[0].endsWith('flowing')).length, 2)
    visit(2)
    assert.equal(w.age, FLOW + 1)
    assert.equal(w.connected, w.ids.length - 2)
    const a = cell(w.ids.length - 2),
      gate = m.cells[w.gate]
    tick((w.ids.length - 2) * FLOW - 2)
    assert.ok(!w.done)
    for (const actor of g.actors) {
      assert.ok(blocked(g, actor, gate.x, gate.y))
      assert.ok(!neighbors(m, a.i, actor.kind).includes(w.gate))
    }
    g.step()
    assert.ok(w.done)
    assert.equal(m.revision, 1)
    for (const actor of g.actors) {
      const allowed = w.pond || actor.kind === 'player'
      assert.equal(blocked(g, actor, gate.x, gate.y), !allowed)
      assert.equal(neighbors(m, a.i, actor.kind).includes(w.gate), allowed)
    }
    tick(30)
    assert.ok(
      draws().some(
        (c) => c[0] === (w.pond ? 'decor.stepping_stones' : 'interactive.bloom_gate.open') && c[3] === 1,
      ),
    )
    assert.equal(m.revision, 1)
  }
})
test('simultaneous discovery and mid-flow resync restore shared state without sending geometry', () => {
  const { g, w, put, visit, cell, tick } = scene()
  put(g.players[0], cell(1))
  put(g.players[1], cell(2))
  g.step()
  assert.equal(w.revealed, 6)
  visit(0)
  tick(3)
  const r = new Replica()
  const apply = (seq) => r.accept(JSON.parse(JSON.stringify({ ...snapshot(g, 1, false), seq })))
  assert.ok(apply(1))
  assert.deepEqual(r.game.map.water, w)
  assert.equal(snapshot(g, 1, false).water.length, 4)
  for (let i = 3; i < w.ids.length - 1; i++) visit(i, 1)
  tick(100)
  assert.ok(apply(2))
  assert.deepEqual(r.game.map.water, w)
  assert.equal(r.game.map.revision, 1)
  const fresh = new Game(7, 2)
  assert.ok(r.accept({ ...snapshot(fresh, 2, false), seq: 3 }))
  assert.equal(r.game.map.water.revealed, 0)
  assert.equal(r.game.map.water.age, 0)
  assert.ok(!r.game.map.water.active && !r.game.map.water.done)
})
