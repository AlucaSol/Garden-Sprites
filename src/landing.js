import { distance } from './grid.js'

// Centres sit on even coordinates so the room replaces four nodes of the
// odd-coordinate maze lattice. Its surrounding ring stays solid except at doors.
const centres = [
  [2, 2],
  [10, 6],
  [18, 10],
  [6, 4],
  [18, 2],
  [12, 8],
  [2, 10],
  [14, 4],
  [8, 8],
  [4, 6],
  [16, 8],
  [8, 2],
  [2, 6],
  [14, 10],
  [12, 4],
  [6, 10],
  [18, 6],
  [4, 2],
  [10, 8],
  [16, 4],
  [6, 6],
  [12, 2],
  [4, 10],
  [16, 10],
  [10, 4],
  [14, 2],
  [2, 8],
  [16, 2],
  [8, 10],
  [12, 6],
]
export function landing(m, index, carve, rand) {
  const [x, y] = centres[index]
  const { w, cells } = m
  const dir = y > 6 ? -1 : 1
  const center = y * w + x
  const ids = []
  for (let row = -1; row <= 1; row++)
    for (let col = -1; col <= 1; col++) {
      const id = center + row * w + col
      ids.push(id)
      Object.assign(carve(id), { safe: true, required: false, landing: true })
    }
  const doors = [-1, 1].map((side) => {
    const from = center + side + dir * w
    const lateral = x + side * 2 > 0 && x + side * 2 < w - 1 && rand() < 0.5
    const to = from + (lateral ? side : dir * w)
    carve(to).doorway = true
    return [from, to]
  })
  m.start = center
  m.landing = { ids, doors, ship: center - dir * w, dir }
  return cells.find((c) => c.x % 2 && c.y % 2 && !c.landing).i
}

export function placePortal(m, pick) {
  const { cells, start } = m
  const end = pick(
    cells.filter(
      (c) =>
        c.required &&
        !c.doorway &&
        distance(c, cells[start]) >= 7 &&
        c.edges.filter((j) => cells[j].walkable).length === 1,
    ),
  )
  if (!end) return false
  m.end = end.i
  Object.assign(end, { required: false, exit: true })
  return true
}

export function validLanding(m) {
  const { cells, w, landing: l, start, end } = m
  if (
    !l ||
    l.ids.length !== 9 ||
    l.doors.length !== 2 ||
    !cells[l.ship] ||
    l.ship !== start - l.dir * w ||
    Math.abs(l.dir) !== 1 ||
    cells[end].edges.filter((i) => cells[i].walkable).length !== 1
  )
    return false
  if (cells.some((c) => (c.edges.length < 4 && !c.wall) || !!c.landing !== l.ids.includes(c.i))) return false
  const ship = cells[l.ship]
  let count = 0
  for (let row = -1; row <= 1; row++)
    for (let col = -1; col <= 1; col++) {
      const id = start + row * w + col,
        c = cells[id]
      if (!c?.landing || !c.safe || !c.walkable || c.object || c.exit) return false
      for (const j of c.edges) {
        const outside = cells[j]
        if (!outside.walkable || outside.landing) continue
        if (
          Math.abs(c.y - ship.y) < 2 ||
          !outside.doorway ||
          !outside.required ||
          outside.object ||
          !l.doors.some(([a, b]) => a === id && b === j)
        )
          return false
        count++
      }
    }
  return count === 2 && new Set(l.doors.map(([from]) => from)).size === 2
}
