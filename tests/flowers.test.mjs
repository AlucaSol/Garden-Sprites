import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { PINK, BLUE } from '../src/gardeners.js'
import { Landscape } from '../src/landscape.js'
import { Replica, snapshot } from '../src/network.js'

// Run the normal growth queue with a recording canvas in place of the DOM.
function landscape(g) {
  const noop = () => {}
  const ctx = new Proxy(
    {},
    { get: (_, name) => (name === 'stroke' ? () => assert.fail('Unexpected water trail') : noop) },
  )
  const canvas = { width: 640, height: 480, getContext: () => ctx }
  const calls = []
  const paint = (...args) => calls.push(args)
  const scene = Object.assign(Object.create(Landscape.prototype), {
    ctx,
    canvas,
    sharedFlower: canvas,
    draw: noop,
    assets: { draw: (_, ...args) => paint(...args) },
  })
  return (age) => {
    calls.length = 0
    g.tick = age
    scene.paint(g, { canvas, ctx, unit: 32, paint }, 0)
    return calls.filter(([key, , , width]) => key.startsWith('decor.flower.') && width === 0.32)
  }
}

test('solo keeps the original flower positions, colours and eight-tick growth', () => {
  const g = new Game(30)
  const frame = landscape(g)
  for (const id of g.paths) g.restore(g.map.cells[id], g.players)
  assert.deepEqual(frame(7), [])
  const palette = ['decor.flower.yellow', 'decor.flower.blue', 'decor.flower.pink']
  const expected = g.paths
    .filter((id) => id % 3 === 1)
    .reverse()
    .map((id) => {
      const { x, y } = g.map.cells[id]
      return [palette[(id % 5) % 3], x + 0.28, y - 0.25, 0.32, 0.32]
    })
  assert.deepEqual(
    frame(8).map((call) => call.slice(0, 5)),
    expected,
  )
})

test('the credited gardener determines the flower even if player order changes during growth', () => {
  const g = new Game(1, 2)
  const [pink, blue] = g.players
  const [a, b] = g.paths.filter((id) => id % 3 === 1).map((id) => g.map.cells[id])
  const move = (p, c) => Object.assign(p, { x: c.x, y: c.y })
  g.players.reverse()
  move(blue, a)
  move(pink, b)
  g.step()
  assert.equal(a.growers, BLUE)
  assert.equal(b.growers, PINK)
  move(pink, a)
  move(blue, b)
  g.step()
  for (const p of g.players) assert.deepEqual([p.cells, p.shared, p.score], [1, 0, 10])
  const frame = landscape(g)
  assert.deepEqual(frame(8), [])
  assert.deepEqual(
    frame(9).map((v) => v[0]),
    ['decor.flower.pink', 'decor.flower.blue'],
  )
  g.map.revision++
  assert.deepEqual(
    frame(10).map((v) => v[0]),
    ['decor.flower.pink', 'decor.flower.blue'],
  )
})

test('simultaneous credit splits points and reuses a single two-colour sprite', () => {
  const g = new Game(1, 2)
  const frame = landscape(g)
  for (const id of g.paths.filter((id) => id % 3 === 1).slice(0, 2)) {
    const c = g.map.cells[id]
    for (const p of g.players) Object.assign(p, { x: c.x, y: c.y })
    g.step()
    assert.equal(c.growers, PINK | BLUE)
    g.restore(c, [g.players[1]])
  }
  for (const p of g.players) assert.deepEqual([p.cells, p.shared, p.score], [2, 2, 10])
  assert.deepEqual(
    frame(10).map((v) => v[0]),
    ['decor.flower.pink', 'decor.flower.blue'],
  )
  assert.deepEqual(frame(11), [])
})

test('mixed credit survives bitset boundaries, missed frames and reconnect, then resets', () => {
  const g = new Game(30, 2),
    guest = new Replica(),
    reconnected = new Replica()
  const packet = (game, roundId, seq) =>
    JSON.parse(JSON.stringify({ ...snapshot(game, roundId, false), seq }))
  g.paths.forEach((id, k) => {
    if (k % 4 !== 0) g.restore(g.map.cells[id], k % 4 === 3 ? g.players : [g.players[k % 2]])
  })
  assert.ok(guest.accept(packet(g, 1, 1)))
  g.tick = 45
  for (const id of g.paths) g.restore(g.map.cells[id], [g.players[1]])
  const state = packet(g, 1, 5)
  for (const peer of [guest, reconnected]) {
    assert.ok(peer.accept(state))
    assert.deepEqual(
      peer.game.map.cells.map((c) => c.growers),
      g.map.cells.map((c) => c.growers),
    )
    assert.equal(peer.game.grown, g.grown)
    assert.deepEqual(
      peer.game.players.map((p) => p.score),
      g.players.map((p) => p.score),
    )
    assert.ok(peer.accept(packet(new Game(30, 2), 2, 6)))
    assert.equal(peer.game.grown, 0)
    assert.ok(peer.game.map.cells.every((c) => !c.grown && !c.growers))
  }
})
