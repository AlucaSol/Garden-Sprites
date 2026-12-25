import { ENEMIES } from './config.js'
import { adjacent, at, distance, route } from './grid.js'

const R = ENEMIES.raven
const validBank = (c) => c?.required && c.walkable && !c.safe && !c.exit && !c.object && !c.reserved

// These triples are never walking edges. An ordinary, permanently traversable
// bank at either end also guarantees the reverse crossing remains available.
function crossings(m, from) {
  if (!validBank(m.cells[from])) return []
  const options = []
  for (const hedge of adjacent(m, from)) {
    const wall = m.cells[hedge],
      to = hedge + (hedge - from)
    if (!wall.wall || wall.lawn || !wall.edges.includes(to) || !validBank(m.cells[to])) continue
    options.push({ from, hedge, to })
  }
  return options
}
export function zoneExits(m, from) {
  const zone = m.cells[from]?.zone
  if (!zone) return []
  const result = []
  for (const i of m.zones[zone - 1].ids) {
    const path = route(m, from, i, 'raven')
    if (i !== from && !path.length) continue
    for (const hop of crossings(m, i)) if (!m.cells[hop.to].zone) result.push({ ...hop, path })
  }
  return result
}
export function hopOptions(m, from) {
  if (m.cells[from]?.zone) return crossings(m, from).filter((h) => !m.cells[h.to].zone)
  return crossings(m, from).filter((h) => {
    if (m.cells[h.to].zone) return zoneExits(m, h.to).length > 0
    const detour = route(m, from, h.to, 'raven').length
    return detour >= R.minDetour || (m.spec.passes && detour === 0)
  })
}
export function beginHop(g, a, hop) {
  if (
    a.kind !== 'raven' ||
    a.hop ||
    a.next !== -1 ||
    !g.map.cells[hop?.from] ||
    distance(a, g.map.cells[hop.from]) > 0.001
  )
    return false
  const valid = hopOptions(g.map, hop.from).find((h) => h.hedge === hop.hedge && h.to === hop.to)
  if (!valid) return false
  a.hop = { ...valid, start: g.tick }
  a.plan = null
  a.state = 'prepare'
  a.speed = 0
  a.wait = 0
  g.emit('hop', a)
  return true
}
export function considerHop(g, a, goal) {
  const m = g.map,
    from = at(m, a).i
  if (m.cells[from].zone || g.tick < (a.nextHop ?? R.firstHop) || g.rand() >= R.hopChance) return false
  const options = hopOptions(m, from).filter(
    (h) => h.hedge !== a.lastHedge || g.tick - a.lastHop > 2 * R.cooldown,
  )
  if (!options.length) return false
  if (goal >= 0 && g.rand() < 0.65)
    options.sort((l, r) => distance(m.cells[l.to], m.cells[goal]) - distance(m.cells[r.to], m.cells[goal]))
  else options.reverse()
  return beginHop(g, a, options[0])
}
// A trapped bird seeks a reachable launch point, preferring a different hedge.
// This overrides the usual cooldown only after the bounded visit has elapsed.
export function seekExit(g, a) {
  const from = at(g.map, a).i
  const exits = zoneExits(g.map, from)
  if (!exits.length) return false
  const chosen =
    exits.find((h) => h.hedge === a.departVia) || exits.find((h) => h.hedge !== a.lastHedge) || exits[0]
  a.departVia = chosen.hedge
  if (!chosen.path.length) return beginHop(g, a, chosen)
  a.state = 'leaving'
  a.prev = from
  a.next = chosen.path[0]
  return true
}
export function hopPhase(age) {
  if (age < R.prepare) return 'prepare'
  if (age < R.prepare + R.ascent) return 'ascent'
  if (age < R.prepare + R.ascent + R.perch) return 'perch'
  if (age < R.prepare + R.ascent + R.perch + R.descent) return 'descent'
  return 'landed'
}
export function advanceHop(g, a) {
  const { from, hedge, to, start } = a.hop,
    age = g.tick - start
  const m = g.map,
    src = m.cells[from],
    dst = m.cells[to]
  a.state = hopPhase(age)
  const dx = dst.x - src.x,
    dy = dst.y - src.y
  if (a.state === 'prepare') {
    const turn = Math.atan2(dx, -dy) - a.angle
    a.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.32
    return
  }
  if (a.state === 'landed') {
    a.x = dst.x
    a.y = dst.y
    a.hop = null
    a.lastHedge = hedge
    a.lastHop = g.tick
    a.nextHop = g.tick + R.cooldown
    a.groundedAt = g.tick + R.landingGrace
    a.leaveAt = dst.zone ? g.tick + R.investigate : 0
    a.departVia = null
    a.prev = -1
    a.state = 'walking'
    g.emit('shake', a)
    return
  }
  const k =
    a.state === 'ascent'
      ? (age - R.prepare) / R.ascent
      : a.state === 'descent'
        ? 1 + (age - R.prepare - R.ascent - R.perch) / R.descent
        : 1
  const progress = (1 - Math.cos((Math.PI * k) / 2)) * 0.5
  a.x = src.x + dx * progress
  a.y = src.y + dy * progress
}
export function grounded(a, tick) {
  return !(a.groundedAt > tick) && (!a.hop || a.state === 'prepare')
}

// Visual elevation is derived from the host tick. No visual offset is ever
// used for grid decisions or damage.
export function elevation(a, tick) {
  if (!a.hop) return 0
  const age = tick - a.hop.start - R.prepare
  if (age <= 0) return 0
  if (age < R.ascent) return (0.65 * age) / R.ascent + 0.6 * Math.sin((Math.PI * age) / R.ascent)
  if (age < R.ascent + R.perch) return 0.65
  const t = Math.min(1, (age - R.ascent - R.perch) / R.descent)
  return 0.65 * (1 - t) + 0.6 * Math.sin(Math.PI * t)
}
