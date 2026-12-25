import { SPEED, HZ, ENEMIES } from './config.js'
import { active, at, distance } from './grid.js'

export const SPIN = 12
const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)

// A turn is committed on contact. The gardener travels with the wall
// even if the key is released or reversed while it turns.
export function turnWall(g, p, input) {
  if (p.god && !p.spin) return false
  if (!p.spin) {
    const here = at(g.map, p)
    for (const id of here.edges) {
      const c = g.map.cells[id],
        door = c.spinner
      if (door?.from !== here.i) continue
      const dx = c.x - here.x,
        dy = c.y - here.y
      if (
        (input?.[0] || 0) * dx + (input?.[1] || 0) * dy <= 0.2 ||
        (p.x - here.x) * dx + (p.y - here.y) * dy < 0.06
      )
        continue
      if (door.started != null && g.tick - door.started < SPIN && door.started !== g.tick) continue
      door.started = g.tick
      p.spin = { door, x: p.x, y: p.y }
      p.angle = Math.atan2(dx, -dy)
      p.vx = p.vy = 0
      g.emit('log', c)
      break
    }
  }
  if (!p.spin) return false
  const { door, x, y } = p.spin,
    dest = g.map.cells[door.to]
  const fraction = Math.min(1, (g.tick - door.started + 1) / SPIN)
  p.x = x + (dest.x - x) * fraction
  p.y = y + (dest.y - y) * fraction
  p.gait += 0.5
  if (fraction === 1) p.spin = null
  return true
}

// The simulation and the guest renderer evaluate exactly the same trajectory
// from the map seed and clock, including simultaneous stones on a long run.
export function stones(m, tick) {
  const result = []
  for (const lane of m.castle.lanes) {
    const a = m.cells[lane.from],
      b = m.cells[lane.to]
    const dx = (b.x - a.x) / lane.length,
      dy = (b.y - a.y) / lane.length
    const elapsed = tick - lane.delay
    if (elapsed < 0) continue
    for (let age = elapsed % lane.period; age <= elapsed; age += lane.period) {
      const d = (age * lane.speed) / HZ
      if (d > lane.length + 1) break
      const pit = b.object === 'pit',
        s = Math.max(0, Math.min(d, lane.length))
      result.push({ x: a.x + dx * s, y: a.y + dy * s, dx, dy, d, age, pit, length: lane.length })
    }
  }
  return result
}
export function roll(g) {
  for (const rock of stones(g.map, g.tick)) {
    if (rock.age === 0) g.emit('log', rock)
    if (rock.d >= rock.length) continue
    for (const p of g.players) {
      if (!active(p) || p.god || distance(rock, p) > 0.68) continue
      g.catchPlayer(p)
      if (p.dead) p.squashed = true
    }
  }
}

// Keep the starting tile and both surrounding rings free of roosts,
// including the diagonal wall beside the entrance. A bat can fly over them.
export function batPerch(m, c) {
  const start = m.cells[m.start]
  return (
    c?.wall &&
    !c.object &&
    c.edges.length === 4 &&
    Math.max(Math.abs(c.x - start.x), Math.abs(c.y - start.y)) > 2
  )
}

// Each bat covers its own half. Either can hunt along the centre column,
// but leave four columns between their routes. Since all segments are
// cardinal, checking their endpoints also protects the whole flight.
function flightLimit(g, a) {
  const m = g.map
  let limit = (m.w >> 1) * a.side
  for (const other of g.chasers) {
    if (other === a || other.kind !== 'bat') continue
    limit = Math.max(limit, other.x * a.side + 4)
    for (const i of other.flight ?? []) limit = Math.max(limit, m.cells[i].x * a.side + 4)
  }
  return limit
}

function fly(g, a) {
  const m = g.map,
    roost = at(m, a)
  const limit = flightLimit(g, a)
  const inRange = (c) => c.x * a.side >= limit
  const targets = g.players
    .filter((p) => active(p) && !p.god && !p.immune)
    .map((p) => at(m, p))
    .filter((c) => inRange(c) && !c.safe && !c.zone && !c.gate)
    .sort((p, q) => distance(a, p) - distance(a, q))
  const target = targets[0]
  const pick = (list) => list[Math.floor(g.rand() * list.length)]
  const walls = m.cells.filter((c) => c !== roost && inRange(c) && batPerch(m, c))
  // A clear corridor immediately beside this perch permits an aimed dive.
  // Otherwise choose a nearby wall in the general direction of a gardener.
  const sight = target && (target.x === roost.x || target.y === roost.y)
  const step = sight && Math.sign(target.i - roost.i) * (target.x === roost.x ? m.w : 1)
  let direct = !!step
  if (step)
    for (let i = roost.i + step; i !== target.i; i += step) {
      if (!m.cells[i].walkable || m.cells[i].gate) {
        direct = false
        break
      }
    }
  const dive = direct && manhattan(roost, target) <= 8
  const origin = dive ? target : roost
  const options = walls.filter((c) => {
    const d = manhattan(origin, c) + (dive ? manhattan(roost, target) : 0)
    if (
      !dive &&
      target &&
      ((target.x === roost.x && c.x === roost.x) || (target.y === roost.y && c.y === roost.y))
    )
      return false
    return d >= 6 && d <= 11
  })
  if (target) options.sort((u, v) => distance(u, target) - distance(v, target))
  const dest = pick(options.slice(0, target ? 12 : options.length)) ?? pick(walls)
  const path = []
  if (dive) path.push(target.i)
  // Avoid lining up a distant head-on attack through a wall.
  const xFirst =
    !dive && target && target.y === roost.y
      ? false
      : !dive && target && target.x === roost.x
        ? true
        : g.rand() < 0.5
  const bend = xFirst ? origin.y * m.w + dest.x : dest.y * m.w + origin.x
  if (bend !== origin.i && bend !== dest.i) path.push(bend)
  path.push(dest.i)
  a.flight = path
  a.state = 'flying'
}

export function sentry(g, a, pose) {
  const m = g.map,
    bat = a.kind === 'bat',
    profile = ENEMIES[a.kind]
  a.speed = SPEED * profile.speed
  if (!bat) {
    // Carry fractional distance through corners to preserve exactly 80% speed.
    const u = (a.index + (g.tick * a.speed) / HZ) % a.loop.length
    const i = Math.floor(u),
      f = u - i
    const from = m.cells[a.loop[i]],
      to = m.cells[a.loop[(i + 1) % a.loop.length]]
    const x = from.x + (to.x - from.x) * f,
      y = from.y + (to.y - from.y) * f
    pose(a, x - a.x, y - a.y)
    a.x = x
    a.y = y
    return
  }
  if (a.wait > 0) {
    a.wait--
    a.speed = 0
    if (a.wait === 12) a.alertUntil = g.tick + 12
    return
  }
  if (!a.flight?.length) fly(g, a)
  const dest = m.cells[a.flight[0]]
  // Each segment is axis-aligned. Stop exactly at corners before turning.
  const d = distance(a, dest)
  const k = d ? Math.min(1, a.speed / HZ / d) : 1
  const dx = (dest.x - a.x) * k,
    dy = (dest.y - a.y) * k
  a.x += dx
  a.y += dy
  pose(a, dx, dy)
  if (k === 1) {
    a.flight.shift()
    if (!a.flight.length) {
      a.wait = 4 * HZ + Math.floor(g.rand() * (4 * HZ + 1))
      a.state = 'resting'
      a.speed = 0
    }
  }
}
