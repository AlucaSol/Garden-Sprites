import { ENEMIES, HZ, SPEED, RADIUS } from './config.js'
import { at, active, canCross, distance } from './grid.js'
const gun = ENEMIES.gunner

// Look for a new lateral crossing, not a player who stays in the firing lane.
// Ray sight follows physical edges, never the tunnel links used by pursuit.
function crosses(g, p, origin, dx, dy) {
  if (!active(p) || p.god || p.immune || p.last == null) return false
  const m = g.map,
    c = at(m, p),
    old = m.cells[p.last]
  if (dx ? old.y === c.y || c.y !== origin.y : old.x === c.x || c.x !== origin.x) return false
  const steps = (c.x - origin.x) * dx + (c.y - origin.y) * dy
  if (steps <= 0) return false
  const stride = dx + dy * m.w
  for (let i = origin.i; i !== c.i; i += stride) if (!canCross(m, i, i + stride, 'gunner')) return false
  return true
}

export function aim(g, a, dx, dy) {
  const m = g.map,
    c = at(m, a)
  if (a.junction !== c.i) a.junction = null
  if (g.tick < (a.reloadAt || 0) || (!dx && !dy)) return false
  if (!canCross(m, c.i, c.i + dx + dy * m.w, a.kind)) return false
  const crossing = g.players.some((p) => crosses(g, p, c, dx, dy))
  let junction = false
  if (a.junction == null) {
    a.junction = c.i
    junction = c.edges.filter((j) => canCross(m, c.i, j, a.kind)).length >= 3
  }
  if (!crossing && !junction) return false
  if (g.rand() >= (crossing ? gun.crossingChance : gun.junctionChance)) return false
  a.shot = { dx, dy, until: g.tick + gun.charge }
  a.angle = Math.atan2(dx, -dy)
  a.alertUntil = a.shot.until
  a.state = 'aiming'
  a.speed = 0
  a.wait = 0
  g.emit('alert', a)
  return true
}

export function fire(g, a) {
  const { dx, dy, until } = a.shot
  if (g.tick < until) return
  g.rays.push({ x: a.x, y: a.y, dx, dy })
  a.reloadAt = g.tick + gun.cooldown
  a.shot = null
  a.state = 'pursuing'
}

// One fixed step is shorter than a player's radius. Recheck each edge
// at the time of impact, since logs and water gates can change in flight.
export function advanceRays(g) {
  const m = g.map
  for (let i = g.rays.length - 1; i >= 0; i--) {
    const r = g.rays[i],
      from = at(m, r)
    r.x += (r.dx * SPEED) / HZ
    r.y += (r.dy * SPEED) / HZ
    const to = at(m, r)
    if (from !== to && !canCross(m, from.i, to.i, 'gunner')) {
      g.rays.splice(i, 1)
      continue
    }
    for (const p of g.players) {
      if (!active(p) || p.god || p.immune || distance(r, p) > RADIUS + 0.105) continue
      const cell = at(m, p)
      if (cell !== to && !canCross(m, to.i, cell.i, 'gunner')) continue
      g.catchPlayer(p) // The bolt continues until a barrier stops it.
    }
  }
}
