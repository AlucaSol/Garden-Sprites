import { ENEMIES, SPEED, HZ, RADIUS, TURN, GAIT } from './config.js'
import { sentry, turnWall } from './keep.js'
import { ambush } from './mummy.js'
import { aim, fire } from './ray.js'
import { decide, sense, wander } from './ai.js'
import { advanceHop, considerHop, seekExit } from './raven.js'
import { active, at, clamp, distance, neighbors, route, canTunnel, canCross, waterBlocks } from './grid.js'

export function actor(kind, c) {
  return {
    kind,
    x: c.x,
    y: c.y,
    vx: 0,
    vy: 0,
    angle: 0,
    gait: 0,
    dead: 0,
    immune: 0,
    escaped: false,
    cooldown: 0,
    tunnel: 0,
    god: false,
    next: -1,
    revision: -1,
    wait: 0,
  }
}
export { active }
export function pose(a, dx, dy) {
  const speed = Math.hypot(dx, dy)
  if (speed > 0.001) {
    const da = Math.atan2(dx, -dy) - a.angle
    a.angle += Math.atan2(Math.sin(da), Math.cos(da)) * 0.45
    a.gait += speed * GAIT.step
  } else a.gait += 0.23 * (Math.round(a.gait / Math.PI) * Math.PI - a.gait)
}
const touches = (x, y, c, w, h, r = RADIUS) =>
  Math.hypot(Math.max(0, Math.abs(x - c.x) - w), Math.max(0, Math.abs(y - c.y) - h)) < r
export const againstLog = (x, y, l, v, r) => touches(x, y, l, v ? 0.098 : 1, v ? 1 : 0.098, r)
// Linked logs reserve both axes together. Stagger only the visible swings:
// nobody can wedge an actor into a later pivot halfway through a cascade.
export function push(g, a, dir, l = g.map.log ?? g.map.logs?.[at(g.map, a).pivot]) {
  const m = g.map
  if (!l || l.turn || l.recoil || a.kind !== 'player') return false
  const train = m.logs ? m.groups[l.group].map((i) => m.logs[i]) : [l]
  if (
    train.some(
      (log) =>
        log.turn ||
        log.recoil ||
        log.ids.some((i) => m.cells[i].wall || m.cells[i].reserved) ||
        g.actors.some(
          (b) => active(b) && !b.god && againstLog(b.x, b.y, log, !log.vertical, b === a ? RADIUS : 0.41),
        ),
    )
  ) {
    l.dir = dir
    l.recoil = 8
    g.emit('bump', l)
    return false
  }
  const origin = train.indexOf(l)
  const ripple = 4
  const duration = TURN + ripple * Math.max(origin, train.length - 1 - origin)
  for (const [k, log] of train.entries()) {
    const offset = Math.abs(k - origin)
    log.turn = duration
    log.tail = duration - TURN - offset * ripple
    log.dir = offset % 2 ? -dir : dir
    log.pusher = g.players.indexOf(a)
    for (const id of log.ids) m.cells[id].reserved = true
  }
  g.emit('log', l)
  return true
}

function tickLog(g, l) {
  if (l.recoil) l.recoil--
  if (!l.turn || --l.turn) return
  const m = g.map
  l.vertical = !l.vertical
  l.tail = 0
  for (const id of l.ids) m.cells[id].reserved = false
  // A coupled pass is one mechanism: one reward, shake and topology change.
  if (m.logs && m.logs[m.groups[l.group][0]] !== l) return
  m.revision++
  if (!l.credit) {
    l.credit = true
    g.credit(g.players[l.pusher])
  }
  g.emit('shake', l)
}
export function commitLog(g) {
  const m = g.map
  if (m.logs) for (const l of m.logs) tickLog(g, l)
  else if (m.log) tickLog(g, m.log)
}
function logCollision(g, a, x, y, permitPush, l) {
  if (Math.abs(x - l.x) > 1 + RADIUS || Math.abs(y - l.y) > 1 + RADIUS) return false
  if (againstLog(x, y, l, l.vertical)) {
    const along = l.vertical ? y - l.y : x - l.x
    const into = l.vertical ? x - a.x : y - a.y
    if (permitPush && Math.abs(along) > 0.38 && Math.abs(along) < 0.95 && Math.abs(into) > 0.01)
      push(g, a, Math.sign(along * into) * (l.vertical ? -1 : 1), l)
    return true
  }
  return !!l.turn && againstLog(x, y, l, !l.vertical)
}
export function blocked(g, a, x, y, permitPush = false) {
  const m = g.map
  if (x < RADIUS - 0.5 || y < RADIUS - 0.5 || x > m.w - 0.5 - RADIUS || y > m.h - 0.5 - RADIUS) return true
  if (a.god) return false
  for (let j = Math.round(y - RADIUS); j < m.h && j <= Math.round(y + RADIUS); j++) {
    for (let i = Math.round(x - RADIUS); i < m.w && i <= Math.round(x + RADIUS); i++) {
      const c = m.cells[j * m.w + i]
      if (
        (c.wall ||
          c.raised ||
          c.spinner ||
          (c.exit && !m.open) ||
          waterBlocks(m, c.i, a.kind) ||
          (a.kind !== 'player' && (c.safe || c.exit || c.zone !== at(m, a).zone))) &&
        touches(x, y, c, 0.5, 0.5)
      )
        return true
    }
  }
  const b = m.bramble
  if (b) {
    const f = m.cells[b.from],
      t = m.cells[b.to],
      dx = t.x - f.x,
      dy = t.y - f.y
    const side = (x - f.x) * dx + (y - f.y) * dy - 0.5
    if (
      (x - a.x) * dx + (y - a.y) * dy < 0 &&
      side < RADIUS &&
      side > -0.5 &&
      (a.x - f.x) * dx + (a.y - f.y) * dy >= 0.5 &&
      Math.abs((x - f.x) * dy - (y - f.y) * dx) < 0.5 + RADIUS
    )
      return true
  }
  if (m.logs) {
    for (const l of m.logs) if (logCollision(g, a, x, y, permitPush, l)) return true
    return false
  }
  return !!m.log && logCollision(g, a, x, y, permitPush, m.log)
}
function moveAxis(g, a, key, amount, pushable) {
  const other = key === 'x' ? 'y' : 'x'
  const x = a.x + (key === 'x' ? amount : 0),
    y = a.y + (key === 'y' ? amount : 0)
  if (!blocked(g, a, x, y, pushable)) {
    a[key] += amount
    return
  }
  // Ease around the lip of a corridor when a turn starts a fraction early.
  if (!pushable || Math.abs(amount) < 0.03) return
  const shift = clamp(Math.round(a[other]) - a[other], -0.09, 0.09)
  if (!shift) return
  const dx = key === 'x' ? 0 : shift,
    dy = key === 'y' ? 0 : shift
  if (!blocked(g, a, x + dx, y + dy) && !blocked(g, a, a.x + dx, a.y + dy)) a[other] += shift
}
export function move(g, p, input) {
  if (g.map.castle && turnWall(g, p, input)) return
  // A brief launch clears the destination even when the player lets go.
  if (p.launch) {
    input = [Math.sign(p.vx), Math.sign(p.vy)]
    p.launch--
  }
  const [x, y] = input || [0, 0],
    len = Math.max(1, Math.hypot(x, y)),
    speed = SPEED / HZ
  const ox = p.x,
    oy = p.y
  p.vx += ((speed * x) / len - p.vx) * (x ? 0.58 : 0.52)
  p.vy += ((speed * y) / len - p.vy) * (y ? 0.58 : 0.52)
  if (!p.god && Math.abs(x) > 0.3 && !y) p.vy += (Math.round(p.y) - p.y) * 0.19
  if (!p.god && Math.abs(y) > 0.3 && !x) p.vx += (Math.round(p.x) - p.x) * 0.19
  moveAxis(g, p, 'x', p.vx, !!x)
  moveAxis(g, p, 'y', p.vy, !!y)
  pose(p, p.x - ox, p.y - oy)
  if (distance({ x: ox, y: oy }, p) > 0.07 && g.tick % 8 === 0) g.emit('step', p)
}
export function chase(g, a) {
  if (g.map.castle) return sentry(g, a, pose)
  if (a.stun) return
  const m = g.map,
    here = at(m, a),
    spec = m.spec,
    profile = ENEMIES[a.kind]
  if (a.shot) return fire(g, a)
  if (a.hop) {
    advanceHop(g, a)
    return
  }
  if (profile.role === 'scout') sense(g, a)
  a.speed = spec.speed * profile.speed * (a.boostUntil > g.tick ? profile.chaseMultiplier : 1)
  if (a.kind === 'mummy' && ambush(g, a)) return
  if (profile.role === 'raven' && here.zone && a.next === -1 && g.tick >= a.leaveAt && seekExit(g, a)) return
  // Finish a legal edge before choosing the next one. A new reservation can
  // invalidate a pending edge, in which case retreat to the current centre.
  if (a.revision !== m.revision || here.reserved) {
    a.revision = m.revision
    if (a.next !== here.i && a.next !== -1 && !canCross(m, here.i, a.next, a.kind)) a.next = here.i
    a.plan = null
  }
  if (here.tidal && m.tide.danger) {
    // Turn back at the nearest centre before following the shortest dry route.
    if (a.state !== 'retreating' || a.next < 0) {
      a.next = distance(a, here) > 0.001 ? here.i : here.escape
      a.state = 'retreating'
      a.plan = null
      a.wait = 0
    }
  }
  if (a.wait) {
    if (a.kind === 'gunner' && a.next >= 0) {
      const to = m.cells[a.next]
      if (aim(g, a, Math.sign(to.x - a.x), Math.sign(to.y - a.y))) return
    }
    a.wait--
    return
  }
  if (a.next < 0) {
    const goal = decide(g, a)
    if (profile.role === 'raven' && !here.zone && !(a.lured > g.tick) && considerHop(g, a, goal)) return
    if (goal === here.i && a.lured > g.tick) return
    const options = neighbors(m, here.i, a.kind).filter(
      (j) => !(a.cooldown && distance(here, m.cells[j]) > 1),
    )
    if (goal < 0) a.plan = null
    else if (!a.plan?.length || a.goal !== goal || !options.includes(a.plan[0])) {
      a.goal = goal
      a.plan = route(m, here.i, goal, a.kind)
      a.searches = (a.searches || 0) + 1
    }
    const deliberate = profile.role === 'pursuer' || profile.role === 'scout' || a.lured > g.tick
    if (
      !a.plan?.length ||
      !options.includes(a.plan[0]) ||
      (!deliberate && options.length > 2 && g.rand() < spec.error)
    ) {
      a.next = wander(g, a, options)
      a.plan = null
      if (a.next < 0) return
    } else a.next = a.plan.shift()
    a.prev = here.i
    if (options.length > 2) a.wait = spec.delay
    if (distance(here, m.cells[a.next]) > 1) {
      g.enter(a, here.i)
      return
    }
  }
  const t = m.cells[a.next],
    d = distance(a, t),
    step = a.speed / HZ
  if (a.kind === 'gunner' && aim(g, a, Math.sign(t.x - a.x), Math.sign(t.y - a.y))) return
  const k = d ? Math.min(1, step / d) : 0,
    dx = (t.x - a.x) * k,
    dy = (t.y - a.y) * k
  if (blocked(g, a, a.x + dx, a.y + dy)) {
    a.next = here.i
    a.plan = null
    return
  }
  a.x += dx
  a.y += dy
  pose(a, dx, dy)
  if (d <= step) {
    a.next = -1
    if (canTunnel(a.kind) && m.stumps?.includes(t.i) && !a.cooldown) g.enter(a, t.i)
  }
}
