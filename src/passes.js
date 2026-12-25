import { PASS_LAYOUTS } from './config.js'
import { flood, route, waterBlocks } from './grid.js'
import { hopOptions } from './raven.js'

export function carveChambers(m,carve,rand,pick,north,south){
  const {w,cells}=m
  const bordersBay = (id) => m.landing && cells[id].edges.some((j) => cells[j].landing)
  // Build a separate maze in each region.
  function valley(x0, x1, y0, region) {
    const low = y0 * w + x0
    const stack = [low]
    carve(low)
    const gaps = []
    for (let y = y0; y <= y0 + 4; y++)
      for (let x = x0; x <= x1; x++) {
        const id = y * w + x
        cells[id].region = region
        if ((x + y) % 2 && !bordersBay(id)) gaps.push(id)
      }
    while (stack.length) {
      const i = stack.at(-1)
      const j = pick(
        [i + 2, i - 2, i + 2 * w, i - 2 * w].filter((id) => cells[id]?.region === region && cells[id].wall),
      )
      if (j == null) stack.pop()
      else {
        carve((i + j) / 2)
        carve(j)
        stack.push(j)
      }
    }
    const walls = gaps.filter((id) => cells[id].wall)
    for (let i = 0; walls.length && i < Math.ceil((x1 - x0 + 1) / (m.spec.pyramids?3:6)); i++)
      carve(walls.splice(Math.floor(rand() * walls.length), 1)[0])
  }
  valley(1, north - 1, 1, 0)
  valley(north + 1, w - 2, 1, 1)
  valley(1, south - 1, 7, 2)
  valley(south + 1, w - 2, 7, 3)
}
export function carvePasses(m, carve, rand, pick) {
  const { w, cells } = m
  const [north, south, left, right, diagonal] = PASS_LAYOUTS[m.n]
  m.logs = []
  m.groups = []
  // Preserve the landing bay's perimeter intact except for its two existing doors.
  const bordersBay = (id) => m.landing && cells[id].edges.some((j) => cells[j].landing)
  carveChambers(m,carve,rand,pick,north,south)
  function pass(x, y, vertical, count = 1) {
    const group = m.groups.length
    const members = []
    for (let k = 0; k < count; k++) {
      const i = y * w + x + 2 * k
      const ids = [i, i + 1, i + w, i + w + 1]
      const index = m.logs.length
      for (const id of ids) {
        const c = carve(id)
        c.object = 'log'
        c.pivot = index
        // The cells cut into the ridge belong to the near valley.
        const bank = vertical ? w : 1
        if (c.region == null) c.region = carve(id - bank).region
        else if (!vertical || c.x % 2 || c.x === x || c.x === x + 2 * count - 1) {
          // Adjacent pivot corners on the same bank can share an approach.
          carve(id + bank)
        }
      }
      m.logs.push({
        ids,
        x: x + 2 * k + 0.5,
        y: y + 0.5,
        vertical,
        openVertical: vertical,
        group,
        tail: 0,
        pusher: -1,
        turn: 0,
        recoil: 0,
        dir: 1,
        credit: false,
      })
      members.push(index)
    }
    m.groups.push(members)
  }
  pass(north, 1 + Math.floor(rand() * 3), false)
  pass(south, 9 + Math.floor(rand() * 2), false)
  const lo = Math.min(north, south),
    hi = Math.max(north, south)
  function span(a, b, count) {
    const room = b - a + 1 - 2 * count
    // The southern approach occupies row 8, just above lower landing bays.
    const starts = Array.from({ length: room + 1 }, (_, i) => a + i)
    const x = pick(
      starts.filter((x) => {
        for (let k = 0; k < 2 * count; k++) if (bordersBay(8 * w + x + k)) return false
        return true
      }),
    )
    if (x == null) return false
    pass(x, 6, true, count)
    return true
  }
  return span(1, lo - 1, left) && span(hi + 1, w - 2, right) && (!diagonal || span(lo + 1, hi - 1, 1))
}

// A set bit closes the entire coupled pass. Used by generation and audits.
export function passBoard(m, mask) {
  return {
    ...m,
    logs: m.logs.map((l) => ({
      ...l,
      turn: 0,
      vertical: mask & (1 << l.group) ? !l.openVertical : l.openVertical,
    })),
  }
}

// Remove BOTH sets of pivot edges. If each valley still has access to its
// own side of every pivot, every resting combination can be reopened from
// either side. A log can never be the only route to another log's controls.
export function validatePasses(m) {
  const { cells, groups, logs, w } = m
  if (!groups || groups.length < 4 || !logs || groups.flat().length !== logs.length) return false
  const cut = { ...m, logs: logs.map((l) => ({ ...l, turn: 1 })) }
  const regions = [0, 1, 2, 3].map((id) => cells.filter((c) => c.required && c.region === id))
  if (regions.some((r) => r.length < 10) || regions.flat().length !== m.total) return false
  // A safe landing bay must never give players a way around a sealed pass.
  if (m.landing && m.landing.doors.some(([, to]) => cells[to].region !== cells[m.start].region)) return false
  const exits = regions.map(() => new Set())
  for (const [group, indices] of groups.entries()) {
    if (!indices.length) return false
    let banks
    for (const [k, index] of indices.entries()) {
      const l = logs[index]
      if (
        !l ||
        l.group !== group ||
        l.ids.length !== 4 ||
        l.ids.some((i, j) => cells[i]?.pivot !== index || i !== l.ids[0] + (j % 2) + Math.floor(j / 2) * w)
      )
        return false
      if (k && (l.x !== logs[indices[k - 1]].x + 2 || l.y !== logs[indices[k - 1]].y)) return false
      const [a, b, c, d] = l.ids.map((i) => cells[i].region)
      if (l.openVertical ? a !== b || c !== d || a === c : a !== c || b !== d || a === b) return false
      if (banks && (a !== banks[0] || d !== banks[1])) return false
      banks = [a, d]
      exits[a].add(group)
      exits[d].add(group)
    }
  }
  if (exits.some((groups) => groups.size < 2)) return false
  for (const done of m.water ? [false, true] : [false]) {
    if (m.water) cut.water = { ...m.water, done }
    for (const region of regions) {
      const ids = region.filter((c) => !waterBlocks(cut, c.i, 'cat'))
      const reach = flood(cut, ids[0].i, 'cat')
      if (reach.size !== ids.length || ids.some((c) => !reach.has(c.i))) return false
    }
    if (m.bramble && !route(cut, m.bramble.to, m.bramble.from, 'cat').length) return false
  }
  if (m.stumps && cells[m.stumps[0]].region !== cells[m.stumps[1]].region) return false
  const closed = passBoard(m, (1 << groups.length) - 1)
  if (
    m.spec.enemies.includes('raven') &&
    regions.some(
      (region) => !region.some((c) => hopOptions(closed, c.i).some((h) => cells[h.to].region !== c.region)),
    )
  )
    return false
  return true
}
