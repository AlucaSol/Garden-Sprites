import { ENEMIES } from './config.js'
import { active, at, canCross, distance, neighbors, route, waterBlocks } from './grid.js'

// Walk the exact centre-to-centre sight ray through the grid (cell edges lie
// at half integers). At a corner both axes must be clear. No diagonal peeking.
export function sees(m, a, p) {
  const profile = ENEMIES.caterpillar
  const dx = p.x - a.x,
    dy = p.y - a.y,
    d = Math.hypot(dx, dy)
  if (d > profile.sight || !active(p) || p.god) return false
  if (dx * Math.sin(a.angle) - dy * Math.cos(a.angle) < d * Math.cos((profile.viewDegrees * Math.PI) / 360))
    return false
  const start = at(m, a),
    end = at(m, p)
  if (end.safe || end.exit || start.zone !== end.zone || end.wall) return false
  const sx = Math.sign(dx),
    sy = Math.sign(dy)
  let tx = sx ? (start.x + sx * 0.5 - a.x) / dx : Infinity,
    ty = sy ? (start.y + sy * 0.5 - a.y) / dy : Infinity
  const stepX = Math.abs(1 / dx),
    stepY = Math.abs(1 / dy)
  const clear = (i, j) => canCross(m, i, j, a.kind) && canCross(m, j, i, a.kind)
  let i = start.i
  while (i !== end.i) {
    const col = m.cells[i].x !== end.x,
      row = m.cells[i].y !== end.y
    const horizontal = col && (!row || tx <= ty),
      vertical = row && (!col || ty <= tx)
    if (horizontal && !clear(i, i + sx)) return false
    if (vertical && !clear(i, i + sy * m.w)) return false
    if (horizontal) {
      i += sx
      tx += stepX
    }
    if (vertical) {
      if (horizontal && !clear(i, i + sy * m.w)) return false
      i += sy * m.w
      ty += stepY
    }
  }
  return true
}
const eligible = (g, a, p) => {
  const cell = at(g.map, p)
  return (
    active(p) &&
    !p.god &&
    !cell.wall &&
    !cell.safe &&
    !cell.exit &&
    !waterBlocks(g.map, cell.i, a.kind) &&
    cell.zone === at(g.map, a).zone
  )
}

// Nothing outside this sensor supplies a current player position to the scout.
export function sense(g, a) {
  const s = ENEMIES.caterpillar
  if (g.tick < (a.nextSense ?? 0)) return
  a.nextSense = g.tick + s.senseTicks
  let target = -1,
    best = Infinity
  for (let i = 0; i < g.players.length; i++) {
    const p = g.players[i]
    if (!sees(g.map, a, p)) continue
    const cost = distance(a, p) - (a.target === i ? 1.5 : 0)
    if (cost < best) {
      best = cost
      target = i
    }
  }
  if (target >= 0) {
    if (a.state !== 'chasing' && a.state !== 'searching') {
      g.emit('alert', a)
      a.alertUntil = g.tick + s.alertTicks
    }
    a.target = target
    a.lastSeen = at(g.map, g.players[target]).i
    a.memoryUntil = g.tick + s.memoryTicks * (g.map.spec.mountain ? 1.2 : 1)
    a.boostUntil = g.tick + s.boostTicks
    a.state = 'chasing'
  } else if (a.memoryUntil > g.tick) {
    if (a.state !== 'searching') a.plan = null
    a.state = 'searching'
    if (at(g.map, a).i === a.lastSeen) {
      a.lastSeen = -1
      a.memoryUntil = Math.min(a.memoryUntil, g.tick + s.searchTicks)
    }
  } else {
    a.state = 'wandering'
    a.target = -1
    a.lastSeen = -1
  }
}

export function wander(g, a, options) {
  const visits = (a.visits ??= new Uint16Array(g.map.cells.length))
  visits[at(g.map, a).i]++
  let best = Infinity,
    next = -1
  for (const id of options) {
    if (options.length > 1 && id === a.prev) continue
    const cost = g.rand() + 0.22 * Math.min(6, visits[id])
    if (cost < best) {
      best = cost
      next = id
    }
  }
  return next
}
function pursuer(g, a, targets) {
  let best = Infinity,
    id = -1,
    selected = -1,
    selectedPlan = null
  // Compare real walking distances, with a small switching cost to prevent
  // alternating targets. Reuse a valid remaining path when its goal is stable.
  for (const p of targets) {
    const cell = at(g.map, p).i,
      index = g.players.indexOf(p)
    const here = at(g.map, a).i
    let path = a.goal === cell && a.plan?.length ? a.plan : null
    if (!path) {
      path = route(g.map, here, cell, a.kind)
      a.searches = (a.searches || 0) + 1
    }
    if (!path.length && cell !== here) continue
    const cost = path.length + (a.target === index ? 0 : ENEMIES.beetle.switchAdvantage)
    if (cost < best) {
      best = cost
      id = cell
      selected = index
      selectedPlan = path
    }
  }
  if (id >= 0) {
    a.goal = id
    a.plan = selectedPlan
    a.target = selected
    a.state = 'pursuing'
  } else {
    a.target = -1
    a.state = 'patrolling'
  }
  return id
}
export function decide(g, a) {
  const m = g.map,
    profile = ENEMIES[a.kind]
  if (a.lured > g.tick && !at(m, a).zone) return m.scent.id
  if (profile.role === 'scout') return a.lastSeen ?? -1
  const targets = g.players.filter((p) => eligible(g, a, p))
  if (profile.role === 'pursuer') return pursuer(g, a, targets)
  if (!targets.length || (profile.role === 'patrol' && g.tick % profile.cycle < profile.patrolTicks)) {
    a.state = 'patrolling'
    if (at(m, a).zone) return -1
    if (a.patrol == null || at(m, a).i === a.patrol)
      a.patrol = g.patrolPaths[Math.floor(g.rand() * g.patrolPaths.length)]
    return a.patrol
  }
  a.state = 'pursuing'
  let t = targets.sort((p, q) => distance(a, p) - distance(a, q))[0]
  if (profile.role === 'raven' && g.tick % profile.cycle < profile.leaderTicks)
    t = targets.sort((p, q) => q.score - p.score)[0]
  let id = at(m, t).i
  if (profile.role === 'predict' && g.rand() < profile.predictChance * (m.spec.mountain ? 1.2 : 1)) {
    let d = Math.abs(t.vx) > Math.abs(t.vy) ? Math.sign(t.vx) : m.w * Math.sign(t.vy)
    for (let k = 0; k < 4 && d && canCross(m, id, id + d, a.kind); k++) {
      const prev = id
      id += d
      const turns = neighbors(m, id, a.kind).filter((i) => i !== prev)
      if (turns.length !== 1) break
      d = turns[0] - id
    }
  }
  return id
}
