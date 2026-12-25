export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const at = (m, a) => m.cells[Math.round(a.y) * m.w + Math.round(a.x)]
export const adjacent = (m, i) =>
  m.cells[i].edges ??
  [i - m.w, i + 1, i + m.w, i - 1].filter((j) => m.cells[j] && Math.abs(m.cells[i].x - m.cells[j].x) <= 1)
export const bug = (kind) => kind === 'beetle' || kind === 'caterpillar'
export const canTunnel = (kind) => bug(kind) || kind === 'gunner'
export const active = (a) =>
  !a.stun && !a.dead && !a.escaped && !a.tunnel && a.sunk == null && a.returning == null
export function logBlocks(log, a, b, vertical = log.vertical) {
  // Four cell centres surround the pivot. Each orientation cuts two graph edges.
  const i = log.ids.indexOf(a),
    j = log.ids.indexOf(b)
  return i >= 0 && j >= 0 && (i ^ j) === (vertical ? 1 : 2)
}
export function waterBlocks(m, id, kind) {
  if (m.cells[id]?.flooded) return true
  const w = m.water
  return w?.gate === id && (!w.done || (!w.pond && kind !== 'player'))
}
export function canCross(m, i, j, kind = 'player', opened = m.open) {
  const c = m.cells[j]
  if (!c?.walkable || c.raised || (c.exit && !opened) || (kind !== 'player' && (c.safe || c.exit)))
    return false
  // The curtain, not the zone label, cuts the physical graph. Validation can
  // therefore detect a mislabeled zone with a missing or bypassed curtain.
  if (kind !== 'player' && m.cells[i].gates?.includes(j)) return false
  if (waterBlocks(m, j, kind)) return false
  if (c.tidal && kind !== 'player' && m.tide.danger && !m.cells[i].tidal) return false
  if (m.castle) {
    const entry = c.spinner,
      exit = m.cells[i].spinner
    if ((entry && (kind !== 'player' || i !== entry.from)) || (exit && (kind !== 'player' || j !== exit.to)))
      return false
  }
  if (m.bramble && m.bramble.to === i && m.bramble.from === j) return false
  const l = m.logs ? m.logs[c.pivot] : m.log
  return !l || !(logBlocks(l, i, j) || (l.turn && logBlocks(l, i, j, !l.vertical)))
}
export function neighbors(m, i, kind = 'player', opened = m.open) {
  const next = adjacent(m, i).filter((j) => canCross(m, i, j, kind, opened))
  if (canTunnel(kind) && m.stumps?.includes(i)) next.push(m.stumps[1 - m.stumps.indexOf(i)])
  return next
}
export function flood(m, from, kind = 'player', opened = m.open, goal = -1) {
  const queue = [from],
    parent = new Map([[from, -1]])
  for (let k = 0; k < queue.length && !parent.has(goal); k++) {
    const i = queue[k]
    for (const j of neighbors(m, i, kind, opened)) {
      if (!parent.has(j)) {
        queue.push(j)
        parent.set(j, i)
      }
    }
  }
  return parent
}
export function route(m, from, to, kind = 'player') {
  const tree = flood(m, from, kind, m.open, to)
  if (!tree.has(to)) return []
  const path = []
  for (let i = to; i !== from; i = tree.get(i)) path.push(i)
  return path.reverse()
}
