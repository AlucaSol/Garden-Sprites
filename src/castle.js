import { flood, distance } from './grid.js'
import { batPerch } from './keep.js'

// Gallery row, widths of the north and south wards (in two-tile units),
// boulder destination (0 = through), and which corner contains a refuge.
// Widths totalling eight run the gallery vertically on the same board.
// Negative pits launch from the east. Asterisks mark opposing launchers.
const plans = [
  [8, '444', '345', 0],
  [6, '354', '543', -8],
  [10, '453', '3333', 0, 'N'],
  [12, '233', '332', 12],
  [8, '435', '444', 0, 'S'],
  [6, '363', '3333', '12*', 'N'],
  [10, '633', '354', 14],
  [8, '3333', '453', -10, 'S'],
  [10, '323', '2222', 0],
  [8, '345', '3333', '14*', 'N'],
  [10, '3333', '363', 0, 'S'],
  [6, '444', '633', 18],
  [14, '233', '323', -6, 'N'],
  [10, '534', '3333', 0],
  [8, '3333', '3333', '10*', 'S'],
  [6, '453', '345', -12, 'N'],
  [12, '2222', '332', 10, 'S'],
  [8, '3333', '444', 0],
  [6, '435', '3333', '8*', 'N'],
  [14, '323', '332', -8, 'S'],
  [8, '444', '354', 0, 'N'],
  [10, '3333', '543', '12*'],
  [6, '336', '444', 14, 'N'],
  [12, '332', '2222', 0, 'S'],
  [10, '444', '3333', '16*', 'S'],
  [8, '3333', '633', -6, 'N'],
  [10, '233', '323', 0, 'N'],
  [14, '323', '2222', '8*', 'S'],
  [10, '3333', '345', 0, 'N'],
  [8, '3333', '3333', '12*', 'S'],
]
const range = (a, b, step = 1) =>
  Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, k) => a + k * step)

// Start each ward with a patrol circuit, then grow a different maze out of
// its perimeter. Each perimeter includes the wall beside a refuge exit.
function buildWard(w, cells, r, carve, pick, rand) {
  const { left, right, top, bottom } = r
  const corners = range(left, right, 2).flatMap((x) => range(top, bottom, 2).map((y) => y * w + x))
  const loop = (r.loop = [])
  const x0 = r.guardSide === 1 ? right - 2 : left
  const x1 = r.guardSide === -1 ? left + 2 : r.guardSide === 1 ? right : pick(range(left + 2, right, 2))
  const y0 = top,
    y1 = r.guardSide ? bottom : pick(range(top + 2, bottom, 2))
  for (let x = x0; x < x1; x++) loop.push(y0 * w + x)
  for (let y = y0; y < y1; y++) loop.push(y * w + x1)
  for (let x = x1; x > x0; x--) loop.push(y1 * w + x)
  for (let y = y1; y > y0; y--) loop.push(y * w + x0)
  if (rand() < 0.5) loop.reverse()
  for (const id of loop) carve(id)
  const nodes = new Set(corners)
  const frontier = corners.filter((id) => cells[id].walkable)
  while (frontier.length) {
    const i = pick(frontier)
    const j = pick([i - 2, i + 2, i - 2 * w, i + 2 * w].filter((j) => nodes.has(j) && cells[j].wall))
    if (j == null) frontier.splice(frontier.indexOf(i), 1)
    else {
      carve((i + j) / 2)
      carve(j)
      frontier.push(j)
    }
  }
  for (const i of corners) {
    const edges = [i - w, i + 1, i + w, i - 1]
    if (edges.filter((j) => cells[j].walkable).length > 1 || rand() < 0.37) continue
    const extra = pick(edges.filter((j) => cells[j].wall && nodes.has(2 * j - i)))
    if (extra != null) carve(extra)
  }
  for (let y = top; y <= bottom; y++)
    for (let x = left; x <= right; x++) {
      const c = cells[y * w + x]
      if (c.walkable) {
        c.ward = r.id
        if (r.refuge) c.zone = 1
      }
    }
}

export function carveCastle(m, open, pick, rand) {
  const { spec } = m
  const [row, north, south, target, refuge] = plans[spec.level - 1]
  // Work in gallery coordinates. Reflect across the anti-diagonal on
  // vertical runs, retaining the usual south entrance and north exit.
  const vertical = Array.from(north, Number).reduce((a, b) => a + b) === 8
  const w = vertical ? m.h : m.w,
    h = vertical ? m.w : m.h
  const index = vertical ? (i) => m.cells.length - 1 - ((i % w) * m.w + Math.floor(i / w)) : (i) => i
  const cells = vertical ? m.cells.map((_, i) => m.cells[index(i)]) : m.cells
  const carve = (i) => open(index(i))
  const gallery = row * w
  const wards = [],
    spinners = [],
    lanes = [],
    dungeons = []
  m.castle = { wards, spinners, lanes, dungeons, row, vertical }
  function spinner(from, to) {
    const id = (from + to) / 2
    const door = { id: index(id), from: index(from), to: index(to), started: null }
    spinners.push(door)
    Object.assign(carve(id), { spinner: door, gate: true, required: false })
  }
  const pit = Math.abs(parseInt(target, 10))
  const double = String(target).endsWith('*')
  const reverse = target < 0 || (!pit && spec.level % 2 === 0)
  function lane(from, to, delay) {
    const length = distance(cells[from], cells[to])
    const speed = 4.9 + spec.level * 0.045
    lanes.push({
      from: index(from),
      to: index(to),
      length,
      period: Math.round(156 - spec.level * 1.65),
      delay,
      speed,
    })
    cells[from].object = 'mouth'
    cells[to].object = cells[to].edges.length === 4 ? 'pit' : 'mouth'
  }
  lane(gallery + (reverse ? w - 1 : 0), gallery + (pit || (reverse ? 0 : w - 1)), 60)
  if (double) lane(gallery + w - 1, gallery + pit, 116)
  for (let x = 1; x < w - 1; x++) if (x !== pit) carve(gallery + x).gallery = true
  // A recessed detour lets players skirt the pit without crossing its tile.
  if (pit) {
    const side = pick([-1, 1])
    for (let x = pit - 1; x <= pit + 1; x++) carve(gallery + side * w + x)
  }
  for (const dir of [-1, 1]) {
    const widths = dir < 0 ? north : south
    const top = dir < 0 ? 1 : row + 3,
      bottom = dir < 0 ? row - 3 : h - 2
    const shelter = dir < 0 && refuge === 'N' ? 0 : dir > 0 && refuge === 'S' ? widths.length - 1 : -1
    // An armoured ward is entered from either neighbouring ward and
    // releases the player onto the gallery, with no way back through it.
    const gauntlet = !refuge && spec.level > 1 && dir === (spec.level % 2 ? 1 : -1) ? 1 : -1
    let left = 1
    for (let k = 0; k < widths.length; k++) {
      const right = left + 2 * Number(widths[k]) - 2
      const r = {
        id: wards.length,
        left,
        right,
        top,
        bottom,
        refuge: k === shelter,
        gauntlet: k === gauntlet,
        guardSide: shelter >= 0 && Math.abs(k - shelter) === 1 ? shelter - k : 0,
      }
      buildWard(w, cells, r, carve, pick, rand)
      r.loop = r.loop.map(index)
      r.shield = index(top * w + left)
      wards.push(r)
      if (k) {
        const mid = pick(range(top, bottom, 2)) * w + left - 1
        const east =
          k === shelter || k - 1 === gauntlet
            ? false
            : k - 1 === shelter || k === gauntlet
              ? true
              : rand() < 0.5
        spinner(mid + (east ? -1 : 1), mid + (east ? 1 : -1))
      }
      const mouths = range(left, right, 2)
      const link = pick(mouths)
      const neck = gallery + link + dir * w
      carve(neck)
      if (r.gauntlet) spinner(neck + 2 * dir * w, neck)
      else if (r.refuge) spinner(neck, neck + 2 * dir * w)
      else {
        carve(neck + dir * w)
        // Secondary doors turn the gallery into a loop. Some are exits only.
        const x = pick(mouths.filter((x) => Math.abs(x - link) >= 4))
        if (x && rand() < 0.65) {
          const i = gallery + x + dir * w
          carve(i)
          if (rand() < 0.35) carve(i + dir * w)
          else if (rand() < 0.5) spinner(i, i + dir * w * 2)
          else spinner(i + dir * w * 2, i)
        }
      }
      left = right + 2
    }
    for (let x = 1; x < w - 1; x += 2) {
      const id = gallery + x + dir * w
      if (
        cells[id].wall &&
        cells[id - 1].wall &&
        cells[id + 1].wall &&
        (spec.level % 4 !== 0 || rand() < 0.45)
      ) {
        carve(id).object = 'dungeon'
        dungeons.push(index(id))
      }
    }
  }
  // Crossfire from a tower runs down an existing ward, ending just
  // before the gallery recesses. Never take away a refuge or its door.
  if (spec.level >= 7 && spec.level % 3 !== 0) {
    const dir = spec.level % 2 === 0 ? 1 : -1
    const options = []
    for (const r of wards) {
      if (r.refuge || (r.top === 1) !== (dir === 1)) continue
      for (const x of range(r.left, r.right, 2)) {
        const from = (dir === 1 ? 0 : h - 1) * w + x,
          to = gallery + x - 2 * dir * w
        if (
          index(from) === m.start ||
          index(from) === m.end ||
          !cells[to].wall ||
          Math.abs(x - (dir === 1 ? w - 2 : 1)) < 4
        )
          continue
        const path = range(r.top, r.bottom).map((y) => y * w + x)
        if (path.every((i) => !cells[i].gate)) options.push({ from, to, path, r })
      }
    }
    if (options.length) {
      const { from, to, path, r } = pick(options)
      for (const i of path) carve(i).ward = r.id
      lane(from, to, 89)
    }
  }
  Object.assign(open(m.start), { required: false, safe: true })
  Object.assign(open(m.end), { required: false, exit: true })
  // Separate circuits mean no two suits of armour ever meet.
  const guards = wards.filter((r) => r.guardSide || r.gauntlet)
  let batSide = -1
  for (const kind of spec.enemies) {
    if (kind === 'bat') {
      const c = pick(
        cells.filter(
          (c) => batPerch(m, c) && (c.x - (m.w >> 1)) * batSide >= 4 && distance(c, m.cells[m.start]) > 9,
        ),
      )
      if (!c) return
      m.spawns.push({ kind, id: c.i, side: batSide })
      batSide = 1
    } else {
      const ward = guards[0] ?? pick(wards.filter((r) => !r.refuge && !r.patrol && r.left > 1))
      guards.shift()
      ward.patrol = true
      const id = pick(ward.loop.filter((i) => distance(m.cells[i], m.cells[m.start]) > 4))
      if (id == null) return
      m.spawns.push({ kind, id, loop: ward.loop })
    }
  }
  m.total = cells.filter((c) => c.required).length
  return m
}

export function validCastle(m) {
  const { cells, w, h, start, end, castle: t, spawns } = m
  if (!t || w !== 25 || h !== 17 || !cells[start]?.safe || !cells[end]?.exit || m.water || t.wards.length < 6)
    return false
  if (spawns.length !== m.spec.enemies.length || !t.lanes.length || t.spinners.length < 4) return false
  if (
    cells.some((c) => c.wall === c.walkable || c.required !== (c.walkable && !c.gate && !c.exit && !c.safe))
  )
    return false
  if (cells.filter((c) => c.required).length !== m.total) return false
  for (const id of t.dungeons) {
    const c = cells[id]
    if (!c?.required || c.object !== 'dungeon') return false
    const entrances = c.edges.filter((j) => cells[j].walkable)
    if (entrances.length !== 1 || !cells[entrances[0]].gallery) return false
  }
  const seen = flood(m, start, 'player', false)
  if (!seen.has(end + w) || cells.some((c) => c.required && !seen.has(c.i))) return false
  for (const { id, from, to } of t.spinners) {
    if (
      !cells[id]?.gate ||
      cells[id].spinner?.from !== from ||
      cells[id].spinner?.to !== to ||
      !cells[id].edges.includes(from) ||
      !cells[id].edges.includes(to) ||
      !cells[from].required ||
      !cells[to].required ||
      !flood(m, to, 'player', false, from).has(from)
    )
      return false
  }
  const patrol = new Set()
  const sides = new Set()
  for (const { kind, id, loop, side } of spawns) {
    if (kind === 'bat') {
      if (!batPerch(m, cells[id]) || ![-1, 1].includes(side) || (cells[id].x - (w >> 1)) * side < 4)
        return false
      sides.add(side)
      continue
    }
    if (!loop?.includes(id) || loop.length < 8) return false
    for (const [k, i] of loop.entries()) {
      if (
        !cells[i].required ||
        cells[i].zone ||
        patrol.has(i) ||
        !cells[i].edges.includes(loop[(k + 1) % loop.length])
      )
        return false
      patrol.add(i)
    }
  }
  if (sides.size !== 2) return false
  const main = cells.find((c) => c.gallery)
  if (!main) return false
  const reach = flood(m, main.i, 'knight')
  if (reach.size < m.total * 0.72 || cells.some((c) => c.zone && reach.has(c.i))) return false
  for (const lane of t.lanes) {
    if (
      !cells[lane.from]?.wall ||
      !cells[lane.to]?.wall ||
      lane.length !== distance(cells[lane.from], cells[lane.to]) ||
      ![1, w].includes(Math.abs((lane.to - lane.from) / lane.length)) ||
      cells[lane.from].edges.length !== 3 ||
      cells[lane.from].object !== 'mouth' ||
      !['mouth', 'pit'].includes(cells[lane.to].object)
    )
      return false
    for (let i = 1; i < lane.length; i++)
      if (!cells[lane.from + (i * (lane.to - lane.from)) / lane.length].required) return false
  }
  return true
}
