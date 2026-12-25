import { HZ, RADIUS } from './config.js'
import { active, at, clamp } from './grid.js'

const HIGH = 5 * HZ,
  EBB = 3 * HZ,
  WARN = 4 * HZ,
  RISE = 4 * HZ,
  FOAM = HZ * 0.7
export const FADE = HZ / 2

// Only propagate from open sea. A wooden deck carries water underneath it.
export function initTide(m, ids) {
  const { cells } = m
  const front = cells.filter((c) => c.edges.length < 4)
  for (const c of front) c.depth = 0
  // First trace permanent inlets. Only sea-connected cells can seed the flood.
  for (const c of front)
    for (const id of c.edges) {
      const next = cells[id]
      if (next.depth != null || !(next.ocean || next.bridge)) continue
      next.depth = 0
      front.push(next)
    }
  if (cells.some((c) => (c.ocean || c.bridge) && c.depth == null)) return false
  for (const c of front)
    for (const id of c.edges) {
      const next = cells[id]
      if (next.depth != null || !next.tidal) continue
      next.depth = c.depth + 1
      front.push(next)
    }
  // A river always has a shallower neighbour back to the edge.
  if (!ids.length || ids.some((id) => !cells[id].depth)) return false
  const max = Math.max(...ids.map((id) => cells[id].depth))
  const banks = cells.filter((c) => c.required || c.bridge)
  for (const c of banks)
    for (const id of c.edges) {
      const next = cells[id]
      if (next.tidal && next.escape == null) {
        next.escape = c.i
        banks.push(next)
      }
    }
  if (ids.some((i) => cells[i].escape == null)) return false
  m.tide = { ids, max }
  setTide(m, 0)
  return true
}

// The host tick is the entire tide clock, including for late joiners.
export function setTide(m, tick) {
  const t = m.tide,
    low = m.spec.lowTicks
  const falling = HIGH,
    dry = falling + EBB,
    warning = dry + low,
    rise = warning + WARN,
    cycle = rise + RISE
  const age = tick % cycle
  const wasDanger = t.danger
  t.danger = age >= warning
  const [phase, until] =
    age < falling
      ? ['High tide', falling]
      : age < dry
        ? ['Falling', dry]
        : age < warning
          ? ['Low tide', warning]
          : age < rise
            ? ['Seek land', rise]
            : ['Rising', cycle]
  t.phase = phase
  t.seconds = Math.ceil((until - age) / HZ)
  let changed = t.danger !== wasDanger
  for (const id of t.ids) {
    const c = m.cells[id],
      delay = (c.depth - 1) / Math.max(1, t.max - 1)
    const ebb = HIGH + (1 - delay) * (EBB - FOAM)
    const arrives = rise + delay * (RISE - FOAM)
    c.wet = clamp(Math.max(1 - (age - ebb) / FOAM, (age - arrives) / FOAM), 0, 1)
    const blocked = c.wet >= 0.8
    if (!!c.flooded !== blocked) changed = true
    c.flooded = blocked
  }
  if (changed) m.revision++
  return changed
}

export function advanceTide(g) {
  const m = g.map,
    changed = setTide(m, g.tick)
  for (const a of g.actors) {
    const c = at(m, a)
    if (a.sunk != null) {
      if (!c.flooded) {
        a.sunk = null
        a.returning = g.tick
      }
      continue
    }
    if (a.returning != null) {
      if (g.tick - a.returning >= FADE) a.returning = null
      continue
    }
    if (!changed || !active(a) || a.god || a.hop) continue
    if (c.flooded) {
      if (a.kind === 'player') g.catchPlayer(a, true)
      else
        Object.assign(a, {
          x: c.x,
          y: c.y,
          sunk: g.tick,
          state: 'submerged',
          next: -1,
          plan: null,
          wait: 0,
          alertUntil: 0,
        })
    } else if (m.tide.danger) {
      // A rising edge must not leave a dry actor embedded in the new collider.
      const clearance = 0.5 - RADIUS - 0.001
      for (const id of m.tide.ids) {
        const water = m.cells[id]
        if (
          !water.flooded ||
          Math.abs(a.x - water.x) >= 1 - clearance ||
          Math.abs(a.y - water.y) >= 1 - clearance
        )
          continue
        if (water.x !== c.x) a.x = c.x + clamp(a.x - c.x, -clearance, clearance)
        if (water.y !== c.y) a.y = c.y + clamp(a.y - c.y, -clearance, clearance)
      }
    }
  }
}
