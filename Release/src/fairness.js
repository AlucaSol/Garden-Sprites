import { FAIRNESS as F } from './config.js'
import { adjacent, distance, flood, neighbors, route, waterBlocks } from './grid.js'
import { hopOptions, zoneExits } from './raven.js'

// Check both single-log orientations and the starting routes on pass maps.
// validatePasses checks the valleys separately, with all passages sealed.
export function boards(m) {
  const list = []
  for (const vertical of m.log ? [false, true] : [false]) {
    for (const done of m.water ? [false, true] : [false]) {
      list.push({
        ...m,
        open: false,
        log: m.log && { ...m.log, turn: 0, vertical },
        water: m.water && { ...m.water, done },
      })
    }
  }
  return list
}

const sheltered = (c) => c.safe || c.zone || c.object === 'stump'
const exterior = (c) => c.required && !c.zone
const available = (m, c) => c.walkable && !c.exit && !(m.water && !m.water.done && m.water.gate === c.i)

// A turn is still a single way back. Follow outgoing edges, so a bramble
// pointing the wrong way is never credited as an escape.
export function branches(m) {
  const ends = []
  for (const c of m.cells) {
    if (sheltered(c) || !available(m, c)) continue
    let options = neighbors(m, c.i)
    if (options.length !== 1) continue
    const ids = [c.i]
    let prev = -1,
      i = c.i
    while (options.length === 1 && !sheltered(m.cells[i])) {
      prev = i
      i = options[0]
      if (ids.includes(i)) break
      ids.push(i)
      options = neighbors(m, i).filter((j) => j !== prev)
    }
    ends.push({ ids, length: ids.length - 1 })
  }
  return ends
}
const overLimit = (d) => d > Math.min(F.maxDeadEnd, F.maxUnprotectedRetreat)
const occupied = (m, c) => c.object || m.spawns.some((s) => s.id === c.i)
const budget = (m) =>
  Math.min(
    F.maxExtraHedges,
    Math.floor((m.cells.filter((c) => c.wall).length + m.passages.length) * F.maxHedgeFraction),
  )
const used = (m) => m.passages.length + m.curtains.length

// A candidate must actually bridge two corridors, with a long existing
// detour. For a dead end the far bank must be outside the trapped branch.
function bridges(m, branch) {
  const candidates = []
  const board = m.water ? { ...m, water: { ...m.water, done: true } } : m
  for (const c of m.cells) {
    if (!c.wall || c.edges.length !== 4) continue
    if (m.logs && c.region == null) continue
    const sides = c.edges.filter((j) => m.cells[j].walkable)
    if (sides.length !== 2 || sides[0] + sides[1] !== 2 * c.i) continue
    if (m.logs && sides.some((j) => m.cells[j].region !== c.region)) continue
    if (sides.some((j) => !exterior(m.cells[j]) || m.cells[j].object)) continue
    if (m.passages.some((id) => distance(m.cells[id], c) < F.preferredSpacing)) continue
    let depth = 0
    if (branch) {
      const banks = sides.map((j) => branch.ids.indexOf(j))
      if (banks.filter((k) => k >= 0).length !== 1) continue
      depth = Math.max(...banks)
      if (depth > Math.min(branch.length - 2, F.maxDeadEnd)) continue
    }
    const detour = route(board, sides[0], sides[1], 'cat').length
    if (detour < F.minDetour) continue
    candidates.push({
      cell: c,
      score: detour - (branch ? Math.abs(depth - Math.min(F.preferredSpacing, branch.length - 3)) * 3 : 0),
    })
  }
  return candidates.sort((a, b) => b.score - a.score)
}
function connect(m, c, playerOnly) {
  Object.assign(c, {
    wall: false,
    walkable: true,
    required: !playerOnly,
    passage: playerOnly,
    safe: playerOnly,
  })
  if (playerOnly) m.passages.push(c.i)
}
function repair(m, branch, rand) {
  const trim = branch.ids.slice(0, branch.length - F.preferredSpacing)
  const canTrim =
    trim.length &&
    trim.every((i) => {
      const c = m.cells[i]
      return !occupied(m, c) && !c.edges.some((j) => m.cells[j].safe || m.cells[j].exit)
    })
  const gaps = bridges(m, branch)
  if (canTrim && (!gaps.length || rand() < 0.19)) {
    for (const i of trim) Object.assign(m.cells[i], { wall: true, walkable: false, required: false })
    return true
  }
  if (!gaps.length) return false
  const gap = gaps[Math.floor(rand() * Math.min(2, gaps.length))]
  connect(m, gap.cell, !m.logs && used(m) < budget(m) && rand() < 0.62)
  return true
}

// Verify the outside using the real movement graph. Every exterior tile
// except a closed gate or player-only bloom must remain available from every enemy spawn.
// A reversible path around the only directed edge proves strong connectivity.
function exteriorConnected(board) {
  const origin = board.spawns[0]?.id
  if (!origin) return false
  const seen = flood(board, origin, 'cat')
  if (board.cells.some((c) => seen.has(c.i) !== !!(exterior(c) && !waterBlocks(board, c.i, 'cat'))))
    return false
  const b = board.bramble
  return !b || route(board, b.to, b.from, 'cat').length > 0
}
function border(m, ids) {
  const edges = []
  for (const i of ids)
    for (const j of adjacent(m, i)) {
      const c = m.cells[j]
      if (!c.walkable || ids.includes(j)) continue
      if (!exterior(c) || c.object || c.passage) return []
      edges.push([i, j])
    }
  return edges
}
function addZone(m, spawn, rand) {
  const allowed = (c) =>
    exterior(c) && !occupied(m, c) && !c.edges.some((i) => m.cells[i].zone || m.cells[i].passage)
  const starts = spawn
    ? [m.cells[m.start - m.w]]
    : m.cells.filter((c) => allowed(c) && distance(c, m.cells[m.start]) >= 4)
  if (!starts.length) return
  const attempts = spawn ? 6 : 18
  let best
  for (let k = 0; k < attempts; k++) {
    const root = starts[Math.floor(rand() * starts.length)]
    if (!allowed(root)) continue
    const ids = spawn ? [m.start, root.i] : [root.i]
    while (ids.length <= F.maxZoneSize) {
      const doors = border(m, ids)
      if (
        ids.length >= 2 &&
        doors.length >= F.minExits &&
        doors.length <= F.preferredExits &&
        used(m) + doors.length <= budget(m) &&
        new Set(doors.map((d) => d[1])).size === doors.length
      ) {
        // Two nearby cuts into the same lane aren't two useful escape choices.
        const spread = Math.min(
          ...doors.flatMap(([, a], i) => doors.slice(i + 1).map(([, b]) => distance(m.cells[a], m.cells[b]))),
        )
        if (spread >= 2) {
          const score = doors.length * 2 + spread - Math.abs(ids.length - 4)
          if (!best || score > best.score) best = { score, ids: ids.slice(), doors }
        }
      }
      if (ids.length === F.maxZoneSize) break
      const frontier = ids
        .flatMap((i) => adjacent(m, i))
        .filter((j) => !ids.includes(j) && allowed(m.cells[j]))
      if (!frontier.length) break
      ids.push(frontier[Math.floor(rand() * frontier.length)])
    }
  }
  if (!best) return
  const { ids, doors } = best
  const zone = m.zones.length + 1
  for (const i of ids) m.cells[i].zone = zone
  for (const [i, j] of doors) {
    ;(m.cells[i].gates ??= []).push(j)
    ;(m.cells[j].gates ??= []).push(i)
  }
  if (boards(m).every(exteriorConnected)) {
    m.zones.push({ ids, doors })
    m.curtains.push(...doors)
  } else {
    for (const i of ids) m.cells[i].zone = 0
    for (const [i, j] of doors) {
      m.cells[i].gates = m.cells[i].gates.filter((id) => id !== j)
      m.cells[j].gates = m.cells[j].gates.filter((id) => id !== i)
    }
  }
}
export function refine(m, rand) {
  for (let k = 0; k < F.maxRepairs; k++) {
    const worst = boards(m)
      .flatMap(branches)
      .sort((a, b) => b.length - a.length)[0]
    if (!worst || !overLimit(worst.length)) break
    if (!repair(m, worst, rand)) return false
  }
  // Keep the ridges intact and leave the pass controls accessible to both sides.
  if (m.logs) return true
  if (used(m) < budget(m) && rand() < F.shortcutChance) {
    const candidate = branches(m).find((b) => b.length >= F.reviewFrom)
    const gap = bridges(m, candidate)[0] ?? bridges(m)[0]
    if (gap) connect(m, gap.cell, true)
  }
  if (!m.landing && m.zones.length < F.maxZones && rand() < F.expandedStartChance) addZone(m, true, rand)
  if (m.zones.length < F.maxZones && rand() < F.additionalZoneChance) addZone(m, false, rand)
  return true
}
export function validateFairness(m) {
  if (used(m) > budget(m) || m.zones.length > F.maxZones || m.spawns.length !== m.spec.enemies.length)
    return false
  if (m.spawns.some((s) => !exterior(m.cells[s.id])) || !m.cells[m.start].safe) return false
  if (
    m.cells.some(
      (c) =>
        c.passage !== m.passages.includes(c.i) ||
        c.safe !== (c.i === m.start || !!c.landing || c.passage) ||
        (c.zone && !m.zones[c.zone - 1]?.ids.includes(c.i)),
    )
  )
    return false
  let doors = 0
  for (const [index, z] of m.zones.entries()) {
    if (
      z.ids.length < 2 ||
      z.ids.length > F.maxZoneSize ||
      z.ids.some((i) => m.cells[i]?.zone !== index + 1 || m.cells[i].object)
    )
      return false
    const edges = border(m, z.ids)
    if (
      edges.length !== z.doors.length ||
      edges.length < F.minExits ||
      edges.length > F.preferredExits ||
      new Set(edges.map((d) => d[1])).size !== edges.length
    )
      return false
    for (const [i, j] of edges) {
      if (
        !m.cells[i].gates?.includes(j) ||
        !m.cells[j].gates?.includes(i) ||
        !m.curtains.some(([a, b]) => a === i && b === j)
      )
        return false
    }
    doors += edges.length
    const inside = new Set([z.ids[0]])
    for (const i of inside) for (const j of adjacent(m, i)) if (z.ids.includes(j)) inside.add(j)
    if (inside.size !== z.ids.length) return false
  }
  if (doors !== m.curtains.length) return false
  if (m.spec.enemies.includes('raven')) {
    if (!m.cells.some((c) => !c.zone && hopOptions(m, c.i).length)) return false
    for (const z of m.zones)
      if (
        !zoneExits(
          m,
          z.ids.find((id) => id !== m.start),
        ).length
      )
        return false
  }
  for (const board of boards(m)) {
    if (!exteriorConnected(board) || branches(board).some((b) => overLimit(b.length))) return false
    for (const i of m.passages) {
      const sides = adjacent(m, i).filter((j) => m.cells[j].walkable)
      if (
        sides.length !== 2 ||
        sides.some((j) => !exterior(m.cells[j])) ||
        sides[0] + sides[1] !== 2 * i ||
        route(board, sides[0], sides[1], 'cat').length < F.minDetour
      )
        return false
    }
  }
  return true
}
