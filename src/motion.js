import { SPEED, HZ, RADIUS, TURN, GAIT } from './config.js'
import { at, clamp, distance, neighbors, route, bug, canCross } from './grid.js'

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
export const active = (a) => !a.dead && !a.escaped && !a.tunnel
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
export function push(g, a, dir) {
  const l = g.map.log
  if (!l || l.turn || l.recoil || a.kind !== 'player') return false
  l.dir = dir
  const blocked =
    l.ids.some((i) => g.map.cells[i].wall || g.map.cells[i].reserved) ||
    g.actors.some((b) => active(b) && !b.god && againstLog(b.x, b.y, l, !l.vertical, b === a ? RADIUS : 0.41))
  if (blocked) {
    l.recoil = 8
    g.emit('bump', l)
    return false
  }
  l.turn = TURN
  l.pusher = g.players.indexOf(a)
  for (const id of l.ids) g.map.cells[id].reserved = true
  g.emit('log', l)
  return true
}
export function commitLog(g) {
  const m = g.map,
    l = m.log
  if (!l) return
  if (l.recoil) l.recoil--
  if (!l.turn || --l.turn) return
  // Both edge sets stay solid through the last animation tick. This synchronous
  // commit is the only point at which the resting collider ever changes.
  l.vertical = !l.vertical
  for (const id of l.ids) m.cells[id].reserved = false
  m.revision++
  if (!l.credit) {
    l.credit = true
    g.credit(g.players[l.pusher])
  }
  g.emit('shake', l)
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
          (c.exit && !m.open) ||
          (m.water && !m.water.done && m.water.gate === c.i) ||
          (a.kind !== 'player' && (c.safe || c.exit))) &&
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
  const l = m.log
  if (!l) return false
  if (againstLog(x, y, l, l.vertical)) {
    const along = l.vertical ? y - l.y : x - l.x
    const into = l.vertical ? x - a.x : y - a.y
    if (permitPush && Math.abs(along) > 0.38 && Math.abs(along) < 0.95 && Math.abs(into) > 0.01)
      push(g, a, Math.sign(along * into) * (l.vertical ? -1 : 1))
    return true
  }
  return !!l.turn && againstLog(x, y, l, !l.vertical)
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
function chooseTarget(g, a) {
  const m = g.map
  if (a.lured > g.tick) return m.scent.id
  const targets = g.players.filter((p) => active(p) && !p.god && !at(m, p).safe && !at(m, p).exit)
  if (!targets.length || (a.kind === 'crow' && g.tick % 270 < 95)) {
    if (a.patrol == null || at(m, a).i === a.patrol) a.patrol = g.paths[Math.floor(g.rand() * g.paths.length)]
    return a.patrol
  }
  let t = targets.sort((a1, b) => distance(a, a1) - distance(a, b))[0]
  if (a.kind === 'raven' && g.tick % 210 < 150) t = targets.sort((a1, b) => b.score - a1.score)[0]
  let id = at(m, t).i
  if (a.kind === 'cat' && g.rand() < 0.6) {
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
export function chase(g, a) {
  const m = g.map,
    here = at(m, a),
    spec = m.spec
  // Finish a legal edge before choosing the next one. A new reservation can
  // invalidate a pending edge, in which case retreat to the current centre.
  if (a.revision !== m.revision || (m.log?.turn && m.log.ids.includes(here.i))) {
    a.revision = m.revision
    if (a.next !== here.i && a.next !== -1 && !canCross(m, here.i, a.next, a.kind)) a.next = here.i
    a.plan = null
  }
  if (a.wait) {
    a.wait--
    return
  }
  if (a.next < 0) {
    const goal = chooseTarget(g, a)
    if (goal === here.i && a.lured > g.tick) return
    const options = neighbors(m, here.i, a.kind).filter(
      (j) => !(a.cooldown && distance(here, m.cells[j]) > 1),
    )
    if (!a.plan?.length || a.goal !== goal || options.length > 2 || !options.includes(a.plan[0])) {
      a.goal = goal
      a.plan = route(m, here.i, goal, a.kind)
      a.searches = (a.searches || 0) + 1
    }
    const alt = options.filter((i) => i !== a.prev)
    const error = spec.error * (a.kind === 'caterpillar' ? 0.22 : 1)
    if (!a.plan.length || !options.includes(a.plan[0]) || (alt.length > 1 && g.rand() < error)) {
      const choices = alt.length ? alt : options
      if (!choices.length) return
      a.next = choices[Math.floor(g.rand() * choices.length)]
      a.plan = null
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
    step = (spec.speed * (a.kind === 'caterpillar' ? 0.86 : 1)) / HZ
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
    if (bug(a.kind) && m.stumps?.includes(t.i) && !a.cooldown) g.enter(a, t.i)
  }
}
