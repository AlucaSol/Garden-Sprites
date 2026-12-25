import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Game } from '../src/game.js'
import { HZ, ENEMIES, LEVEL_NAMES, progression } from '../src/config.js'
import { generate } from '../src/levels.js'
import { tablet, padMarkup, screenRotation } from '../src/device.js'
import { levelGrid, restoreProgress, results } from '../src/ui.js'
import { snapshot, Replica } from '../src/network.js'
import { canCross } from '../src/grid.js'
import { blocked, actor } from '../src/motion.js'

test('the Himalayas appear one level at a time, including completed legacy saves', () => {
  assert.doesNotMatch(levelGrid(30, 30), /Himalayas|Snowline/)
  assert.match(levelGrid(31, 31), /Snowline/)
  assert.doesNotMatch(levelGrid(31, 31), /Prayer Flag Pass/)
  assert.match(levelGrid(32, 31), /Prayer Flag Pass/)
  assert.equal(restoreProgress({ unlocked: 30, best: {} }, false).unlocked, 30)
  for (const key of ['solo30', 'duo30']) {
    const best = { [key]: { score: 1000, time: 420 } }
    assert.equal(restoreProgress({ unlocked: 30, best }, false).unlocked, 31)
    assert.equal(restoreProgress({ unlocked: 21, best }, false).unlocked, 21)
  }
  assert.match(results(new Game(30, 2), {}, false), /Enter Himalayas/)
  assert.doesNotMatch(results(new Game(31, 2), {}, true), /data-cmd="next"/)
  assert.doesNotMatch(results(new Game(180, 2), {}, false), /data-cmd="next"/)
})
test('the tablet default respects manual preferences and assigns only local controls', () => {
  const screen = { width: 1024, height: 768 }
  assert.ok(tablet({ userAgent: 'Macintosh Safari', maxTouchPoints: 5 }, screen, false))
  assert.ok(tablet({ userAgent: 'iPad' }, screen, false))
  assert.ok(tablet({ userAgent: 'Android', maxTouchPoints: 2 }, screen, true))
  assert.ok(!tablet({ userAgent: 'Macintosh Safari', maxTouchPoints: 0 }, screen, false))
  assert.equal(restoreProgress({ touch: false }, true).touch, false)
  assert.equal(restoreProgress(null, true).touch, true)
  assert.equal(padMarkup(2, null).match(/data-dir=/g).length, 8)
  assert.doesNotMatch(padMarkup(1, null), /pad-1/)
  assert.match(padMarkup(2, { host: false }), /pad-1" data-pad="0"/)
  assert.doesNotMatch(padMarkup(2, { host: true }), /pad-1/)
})
test('manual rotation survives toolbar resizes and resets when the browser turns', () => {
  const classes = new Set()
  const classList = {
    toggle: (key) => (classes.has(key) ? classes.delete(key) : classes.add(key)),
    remove: (key) => classes.delete(key),
  }
  const view = Object.assign(new EventTarget(), {
    document: { documentElement: { classList } },
    innerWidth: 390,
    innerHeight: 844,
  })
  const turns = []
  const rotate = screenRotation(() => turns.push(classes.has('turned')), view)
  rotate()
  view.innerHeight = 780
  view.dispatchEvent(new Event('resize'))
  view.innerWidth = 844
  view.innerHeight = 390
  view.dispatchEvent(new Event('resize'))
  rotate()
  rotate()
  assert.deepEqual(turns, [true, true, false, true, false])
})
test('all mountains have distinct layouts, two mechanics and stronger enemies', () => {
  const seen = new Set()
  const garden = progression(30)
  assert.equal(new Set(LEVEL_NAMES).size, 180)
  for (let n = 1; n <= 60; n++) {
    const m = generate(n)
    const shape = m.cells.map((c) => Number(c.wall)).join('')
    assert.ok(!seen.has(shape))
    seen.add(shape)
    if (n <= 30) continue
    assert.ok(m.spec.mountain)
    assert.equal(m.spawns.length, 3)
    assert.equal(m.spec.families.length, 2)
    assert.ok(m.spec.speed > progression(n - 1).speed)
    assert.ok(m.spec.error < garden.error)
  }
})
test('a blooming gate blocks every enemy while pond stones remain open', () => {
  for (const n of [7, 8, 31, 60]) {
    const g = new Game(n, 2),
      m = g.map,
      w = m.water
    w.done = true
    const gate = m.cells[w.gate],
      from = m.cells[w.ids.at(-2)]
    for (const kind of ['player', ...Object.keys(ENEMIES)]) {
      const allowed = kind === 'player' || w.pond
      assert.equal(canCross(m, from.i, gate.i, kind), allowed)
      assert.equal(blocked(g, actor(kind, from), gate.x, gate.y), !allowed)
    }
  }
})
test('an online snapshot restores a paused mountain countdown and subsequent GO', () => {
  const g = new Game(60, 2),
    r = new Replica()
  const accept = (seq) => r.accept(JSON.parse(JSON.stringify({ ...snapshot(g, 2, true), seq })))
  g.countdown = 3 * HZ + 1
  assert.ok(!accept(1))
  for (const t of [3 * HZ, 45, 0]) {
    g.countdown = t
    assert.ok(accept(100 - t))
    assert.equal(r.game.countdown, t)
    assert.equal(r.game.tick, 0)
    assert.equal(r.game.map.seed, g.map.seed)
  }
})
test('Himalayan sprites cover all in-game world assets and sidebar portraits', async () => {
  const root = new URL('../assets/', import.meta.url)
  const read = (file) => readFile(new URL(file, root), 'utf8')
  const pack = JSON.parse(await read('himalaya/manifest.json'))
  const base = JSON.parse(await read('default/manifest.json'))
  for (const key of Object.keys(base)) {
    if (/^(menu\.|ui\.(?!player|sprout))/.test(key)) continue
    assert.ok(pack[key], key)
  }
  for (const entry of Object.values(pack)) assert.match(await read('himalaya/' + entry.src), /^<svg/)
})
