import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Game } from '../src/game.js'
import { generate, validate } from '../src/levels.js'
import { HZ, SPEED, SCORE, LEVEL_COUNT } from '../src/config.js'
import { at, canCross, neighbors, distance, flood } from '../src/grid.js'
import { batPerch, roll, SPIN, stones } from '../src/keep.js'
import { snapshot, Replica } from '../src/network.js'
import { levelGrid, results, restoreProgress } from '../src/ui.js'

const advance = (g, n, input) => {
  for (let k = 0; k < n; k++) g.step(input)
}
const put = (a, c) => Object.assign(a, { x: c.x, y: c.y, vx: 0, vy: 0 })
const empty = (g) => {
  g.chasers = []
  g.actors = g.players
}

test('Castle opens after the pyramid finale and preserves completed saves', () => {
  assert.equal(LEVEL_COUNT, 180)
  assert.match(levelGrid(150, 150), /Castle/)
  assert.match(levelGrid(151, 151), /The Drawbridge/)
  assert.match(levelGrid(151, 151), /title="Guardhouse[^>]+disabled/)
  for (const key of ['solo150', 'duo150']) {
    assert.equal(
      restoreProgress({ worlds: 5, unlocked: 150, best: { [key]: { score: 42 } } }, true).unlocked,
      151,
    )
  }
  assert.equal(restoreProgress({ worlds: 5, unlocked: 150, best: {} }, false).unlocked, 150)
  assert.match(results(new Game(150), {}, false), /Enter Castle/)
  assert.match(results(new Game(180), {}, false), /Finish/)
})
test('30 unique castles with accessible wards, safe cells and patrolled exits', () => {
  const seen = new Set()
  let refuges = 0,
    gauntlets = 0,
    vertical = 0
  for (let n = 151; n <= 180; n++) {
    const m = generate(n),
      { cells, castle: t } = m
    assert.ok(validate(m))
    seen.add(cells.map((c) => Number(c.wall)).join(''))
    assert.ok(!m.water && t.wards.length > 4 && t.spinners.length >= 4)
    if (t.vertical) vertical++
    const reach = flood(m, cells.find((c) => c.gallery).i, 'knight')
    assert.ok(reach.size >= 0.72 * m.total)
    for (const r of t.wards) {
      const incoming = t.spinners.filter((d) => cells[d.to].ward === r.id)
      const outgoing = t.spinners.filter((d) => cells[d.from].ward === r.id)
      if (r.gauntlet) {
        gauntlets++
        assert.ok(r.patrol && incoming.length === 2 && outgoing.length === 1)
      }
      if (!r.refuge) continue
      refuges++
      assert.equal(incoming.length, 1)
      assert.equal(outgoing.length, 1)
      assert.ok(m.spawns.some((s) => s.loop?.includes(outgoing[0].to)))
      assert.ok(cells.filter((c) => c.ward === r.id).every((c) => c.zone && !reach.has(c.i)))
    }
    for (const i of t.dungeons) {
      assert.equal(neighbors(m, i).length, 1)
      assert.ok(cells[i].required)
      assert.ok(cells[neighbors(m, i)[0]].gallery)
    }
    for (const { from, to, length } of t.lanes) {
      assert.ok(cells[from].wall && cells[from].edges.length === 3)
      assert.ok(cells[to].wall && !cells[to].required)
      const step = (to - from) / length
      assert.ok([1, m.w].includes(Math.abs(step)))
      for (let k = 1; k < length; k++) assert.ok(cells[from + k * step].required)
    }
  }
  assert.equal(seen.size, 30)
  assert.ok(refuges && gauntlets && vertical)
})
test('all revolving walls carry both gardeners, block retreat and refuse knights', () => {
  for (let n = 151; n <= 180; n++) {
    const g = new Game(n, 2),
      m = g.map
    empty(g)
    m.castle.lanes = []
    for (const d of m.castle.spinners) {
      const a = m.cells[d.from],
        b = m.cells[d.to]
      const vector = [(b.x - a.x) / 2, (b.y - a.y) / 2],
        reverse = vector.map((v) => -v)
      assert.ok(canCross(m, a.i, d.id) && canCross(m, d.id, b.i))
      assert.ok(!canCross(m, b.i, d.id) && !canCross(m, a.i, d.id, 'knight'))
      for (const p of g.players) put(p, a)
      advance(g, 3, [vector, vector])
      assert.ok(g.players.every((p) => p.spin))
      advance(g, SPIN, [reverse, reverse])
      advance(g, 6, [reverse, reverse])
      for (const p of g.players) assert.equal(at(m, p).i, b.i)
    }
  }
})
test('a rolling stone squashes and respawns a gardener while a dungeon shelters the other', () => {
  const g = new Game(151, 2),
    m = g.map,
    [p, q] = g.players,
    t = m.castle,
    run = t.lanes[0]
  empty(g)
  const pocket = m.cells[t.dungeons[0]]
  put(p, m.cells[neighbors(m, pocket.i)[0]])
  put(q, pocket)
  g.tick = run.delay + Math.round((p.x / run.speed) * HZ)
  roll(g)
  assert.equal(p.dead, HZ)
  assert.equal(p.score, SCORE.catch)
  assert.ok(p.squashed)
  advance(g, HZ)
  assert.equal(at(m, p).i, m.start)
  assert.equal(q.catches, 0)
  assert.equal(p.immune, 2 * HZ)
  const pit = generate(152),
    lane = pit.castle.lanes[0]
  const stone = stones(pit, lane.delay + Math.ceil((lane.length * HZ) / lane.speed))[0]
  assert.ok(stone.pit && distance(stone, pit.cells[lane.to]) === 0)
  assert.equal(stones(pit, lane.delay + Math.ceil(((lane.length + 1) * HZ) / lane.speed)).length, 0)
})
test('patrol distance is constant and bats fly strictly axially between 4–8 second rests', () => {
  const g = new Game(180),
    bat = g.chasers.at(-1)
  let rests = 0
  for (let t = 1; t <= 2100; t++) {
    const { x, y, state } = bat
    g.step()
    for (const a of g.chasers.filter((a) => a.loop)) {
      const u = (a.index + (t * SPEED * 0.8) / HZ) % a.loop.length
      const i = Math.floor(u)
      assert.ok(Math.abs(distance(a, g.map.cells[a.loop[i]]) - (u - i)) < 1e-6)
    }
    assert.ok(bat.x === x || bat.y === y)
    assert.ok(Math.hypot(bat.x - x, bat.y - y) <= (SPEED * 0.5) / HZ + 1e-6)
    if (state === 'flying' && bat.state === 'resting') {
      rests++
      assert.ok(at(g.map, bat).wall)
      assert.ok(bat.wait >= 4 * HZ && bat.wait <= 8 * HZ)
    }
  }
  assert.ok(rests >= 5)
})
test('both bats dive into a clear adjacent corridor in their own half', () => {
  const g = new Game(151, 2),
    m = g.map
  const bats = g.chasers.filter((a) => a.kind === 'bat')
  for (const [k, bat] of bats.entries()) {
    const perch = m.cells.find(
      (c) =>
        batPerch(m, c) &&
        c.x * bat.side >= (m.w >> 1) * bat.side + 4 &&
        m.cells[c.i + 1]?.required &&
        m.cells[c.i + 2]?.required,
    )
    put(bat, perch)
    put(g.players[k], m.cells[perch.i + 2])
    bat.wait = 0
  }
  g.step()
  for (const [k, bat] of bats.entries()) assert.equal(bat.flight[0], at(m, g.players[k]).i)
  advance(g, 25)
  assert.deepEqual(
    g.players.map((p) => p.catches),
    [1, 1],
  )
})

test('bats fly past the start and never perch on or around it', () => {
  const g = new Game(153),
    m = g.map,
    start = m.cells[m.start]
  const west = g.chasers.find((a) => a.side === -1)
  const entrance = m.cells[m.start - m.w]
  const near = (c) => Math.max(Math.abs(c.x - start.x), Math.abs(c.y - start.y)) <= 2
  assert.ok(m.cells.some((c) => near(c) && c.wall && c.edges.length === 4))
  for (const c of m.cells.filter(near)) assert.ok(!batPerch(m, c))
  // Put the player just inside the entrance so the next dive takes the
  // bat into the protected area. It must keep moving until it leaves.
  const perch = m.cells[entrance.i - 3 * m.w]
  assert.ok(batPerch(m, perch))
  put(west, perch)
  put(g.players[0], entrance)
  west.wait = 0
  g.step()
  assert.equal(west.flight[0], entrance.i)
  let passed = false
  for (let i = 0; i < 160 && west.state === 'flying'; i++) {
    const old = { x: west.x, y: west.y }
    g.step()
    if (near(west)) {
      passed = true
      assert.equal(west.state, 'flying')
      assert.ok(distance(old, west) > 0)
    }
  }
  assert.ok(passed)
  assert.equal(west.state, 'resting')
  assert.ok(!near(west))
})

test('opposite bats keep separate routes across every castle even with one shared target', () => {
  for (let n = 151; n <= 180; n++) {
    const g = new Game(n),
      m = g.map,
      start = m.cells[m.start],
      mid = m.w >> 1
    const bats = g.chasers.filter((a) => a.kind === 'bat')
    assert.equal(bats.length, 2)
    const [west, east] = bats
    assert.ok(Math.abs(west.wait - east.wait) >= HZ)
    const centre = m.cells.filter((c) => c.required && !c.zone && Math.abs(c.x - mid) <= 1)
    for (let t = 0; t < 3000; t++) {
      if (t % 180 === 0) put(g.players[0], centre[(t / 180) % centre.length])
      g.step()
      assert.ok(west.x <= mid && east.x >= mid && east.x - west.x >= 4)
      for (const bat of bats) {
        const perch = bat.flight?.length ? m.cells[bat.flight.at(-1)] : at(m, bat)
        assert.ok(perch.wall && !perch.object)
        assert.ok(Math.max(Math.abs(start.x - perch.x), Math.abs(start.y - perch.y)) > 2)
      }
    }
  }
})

test('online snapshots reproduce turning doors, boulders, patrols and crush effects', () => {
  const g = new Game(180, 2),
    r = new Replica()
  advance(g, 98)
  g.map.castle.spinners[0].started = g.tick - 6
  g.players[1].squashed = true
  g.players[1].dead = 12
  const packet = JSON.parse(JSON.stringify({ ...snapshot(g, 1, true), seq: 1 }))
  assert.ok(r.accept(packet))
  assert.deepEqual(r.game.map.castle, g.map.castle)
  assert.deepEqual(stones(r.game.map, r.game.tick), stones(g.map, g.tick))
  assert.equal(r.game.players[1].squashed, true)
  assert.equal(r.game.actors.length, 6)
  assert.equal(r.game.chasers.filter((a) => a.kind === 'bat').length, 2)
  for (const [i, a] of g.chasers.entries()) {
    assert.equal(r.game.chasers[i].state, a.state)
    assert.ok(distance(r.game.chasers[i], a) < 0.001)
  }
  packet.castle.turns[0] = g.tick + 99
  assert.ok(!r.accept({ ...packet, seq: 2 }))
})
test('castle vector pack includes armoured patrols, bats, spinners and stone hazards', async () => {
  const root = new URL('../assets/castle/', import.meta.url)
  const art = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'))
  for (const key of [
    'chaser.knight.body',
    'chaser.bat.body',
    'chaser.bat.rest',
    'wall.spinner',
    'floor.dungeon',
    'effect.boulder',
    'wall.pit',
    'wall.mouth',
  ])
    assert.ok(art[key])
  for (const item of Object.values(art))
    assert.match(await readFile(new URL(item.src, root), 'utf8'), /^<svg/)
})

// Pick the nearest remaining patch using the directed maze graph. Use real
// steering and hazards, replanning after a capture or a committed turn.
function nextTile(m, from, patrol) {
  const queue = [from],
    first = new Map([[from, null]])
  for (const i of queue) {
    const c = m.cells[i]
    if ((c.required && !c.grown) || c.exit) return m.cells[first.get(i)]
    for (const j of neighbors(m, i)) {
      // Follow patrols around their circuits instead of running head-on.
      if (first.has(j) || patrol.get(j) === i) continue
      first.set(j, first.get(i) ?? j)
      queue.push(j)
    }
  }
}
test('a solo gardener clears every castle with live enemies, revolving walls and boulders', () => {
  for (let n = 151; n <= 180; n++) {
    const g = new Game(n),
      m = g.map,
      p = g.players[0]
    const patrol = new Map()
    for (const { loop } of g.chasers) loop?.forEach((i, k) => patrol.set(i, loop[(k + 1) % loop.length]))
    for (let k = 0; k < 5000 && !g.finished; k++) {
      if (p.dead || p.spin || (g.bloom && !m.open)) {
        g.step()
        continue
      }
      let target = nextTile(m, at(m, p).i, patrol)
      assert.ok(target, 'level ' + n + ' at ' + g.progress + '%')
      // Don't leave cover while a boulder is about to roll past the entrance.
      const onTrack = (c) =>
        m.castle.lanes.some((l) => {
          const a = m.cells[l.from],
            b = m.cells[l.to]
          return Math.abs(distance(a, c) + distance(c, b) - l.length) < 1e-6
        })
      const here = at(m, p)
      if (
        onTrack(here) &&
        onTrack(target) &&
        stones(m, g.tick).some((s) => {
          const dt = (p.x - s.x) * s.dx + (p.y - s.y) * s.dy
          return dt > 1.3 && dt < 6 && distance(s, p) < 6 && distance(s, target) < distance(s, p)
        })
      ) {
        const cover = neighbors(m, here.i)
          .map((i) => m.cells[i])
          .find((c) => !onTrack(c) && !c.gate)
        if (cover) target = cover
      }
      if (!onTrack(here) && onTrack(target)) {
        for (let wait = 0; wait < 160; wait++) {
          let clear = true
          for (let t = 0; t < 43; t += 2) {
            if (stones(m, g.tick + t).some((s) => distance(s, target) < 1)) {
              clear = false
              break
            }
          }
          if (clear) break
          g.step()
        }
      }
      if (!patrol.has(here.i)) {
        const enter = target.spinner?.to ?? target.i
        const knight = g.chasers.find((a) => a.loop?.includes(enter))
        if (knight) {
          for (let t = 0; t < 80 && !p.dead; t++) {
            const predicted = g.tick + (target.spinner ? 13 : 7)
            const n = knight.loop.length
            const ahead = (knight.index + (predicted * SPEED * 0.8) / HZ - knight.loop.indexOf(enter) + n) % n
            if (ahead > 1.6 && ahead < n - 1) break
            g.step()
          }
        }
      }
      for (let j = 0; j < 18 && distance(target, p) > 0.09 && !g.finished && !p.dead && !p.spin; j++) {
        const norm = Math.max(0.25, distance(target, p))
        g.step([[(target.x - p.x) / norm, (target.y - p.y) / norm]])
      }
    }
    assert.ok(
      g.finished,
      'level ' + n + ' at ' + g.progress + '%, tile ' + at(m, p).i + ' catches ' + p.catches,
    )
    assert.equal(g.progress, 100)
  }
})
