import { carveCastle, validCastle } from './castle.js'
import { carveTemple,prepareTemple, validTemple } from './pyramids.js'
import { carveIslands, validIslands } from './islands.js'
import { carvePasses, validatePasses } from './passes.js'
import { landing, placePortal, validLanding } from './landing.js'
import { HIMALAYA_END, LEVEL_COUNT, progression } from './config.js'
import { adjacent, distance, flood, route, neighbors } from './grid.js'
import { refine, validateFairness } from './fairness.js'

export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function build(n, seed) {
  const rand = random(seed),
    pick = (a) => a[Math.floor(rand() * a.length)]
  const spec = progression(n),
    w = spec.width,
    h = spec.height
  const cells = Array.from({ length: w * h }, (_, i) => ({
    i,
    x: i % w,
    y: Math.floor(i / w),
    wall: true,
    walkable: false,
    required: false,
    grown: false,
    growers: 0,
    channelConnected: false,
    safe: false,
    zone: 0,
    passage: false,
    exit: false,
    object: null,
    reserved: false,
  }))
  let start = (h - 1) * w + 1,
    end = w - 2
  const m = {
    n,
    seed,
    w,
    h,
    spec,
    cells,
    start,
    end,
    open: false,
    revision: 0,
    spawns: [],
    zones: [],
    passages: [],
    curtains: [],
  }
  for (const c of cells) c.edges = adjacent(m, c.i)
  const carve = (i) => Object.assign(cells[i], { wall: false, walkable: true, required: true })
  if (spec.castle) return carveCastle(m, carve, pick, rand)
  if (spec.archipelago) return carveIslands(m, carve, pick, rand)
  const first = spec.space ? landing(m, n - HIMALAYA_END - 1, carve, rand) : start - w
  start = m.start
  if (n === 1) {
    let i = start
    carve(i)
    for (const [x, y] of [
      [1, 5],
      [4, 5],
      [4, 2],
      [8, 2],
      [8, 6],
      [11, 6],
      [11, 0],
    ]) {
      while (i !== y * w + x) {
        i += Math.sign(x - cells[i].x) + w * Math.sign(y - cells[i].y)
        carve(i)
      }
    }
    for (const c of cells) if (c.wall && !cells.some((b) => b.walkable && distance(c, b) < 1.5)) c.lawn = true
  } else if(spec.shifting){
    carveTemple(m,carve,rand,pick)
  } else if (spec.passes) {
    if (!carvePasses(m, carve, rand, pick)) return
  } else {
    const stack = [first]
    carve(first)
    while (stack.length) {
      const i = stack.at(-1)
      const next = [i - 2, i + 2, i - 2 * w, i + 2 * w].filter(
        (j) =>
          cells[j]?.wall && cells[j].x > 0 && cells[j].x < w - 1 && Math.abs(cells[j].x - cells[i].x) <= 2,
      )
      if (!next.length) {
        stack.pop()
        continue
      }
      const j = pick(next)
      carve((i + j) / 2)
      carve(j)
      stack.push(j)
    }
    // Break a few interior walls, preferring a loop to a long dead end.
    const gaps = cells.filter(
      (c) =>
        c.wall &&
        c.x &&
        c.y &&
        c.x < w - 1 &&
        c.y < h - 1 &&
        (c.x + c.y) % 2 &&
        (!spec.space || !c.edges.some((j) => cells[j].landing)),
    )
    for (
      let k = 0;
      k <
      Math.min(
        gaps.length,
        spec.pyramids?17:3 + Math.floor((spec.space ? 19 + (n % 10) : spec.mountain ? 20 + (n % 11) : n) * 0.47),
      );
      k++
    ) {
      const idx = Math.floor(rand() * gaps.length)
      carve(gaps.splice(idx, 1)[0].i)
    }
  }
  if (spec.space) {
    if (!placePortal(m, pick)) return
  } else {
    Object.assign(carve(start), { safe: true, required: false })
    Object.assign(carve(end), { exit: true, required: false })
  }
  if(spec.pyramids)return prepareTemple(m,pick)
  const has = (name) => spec.families.includes(name)
  const free = () =>
    cells.filter((c) => c.required && !c.doorway && !c.object && distance(c, cells[start]) > 1.9)
  const mark = (ids, name) => ids.forEach((i) => (cells[i].object = name))
  if (has('log') && !spec.passes) {
    const bases = free().filter((c) => c.x < w - 2 && c.y < h - 2 && c.x % 2 && c.y % 2)
    const a = pick(bases.filter((c) => n !== 4 || distance(c, cells[start]) < 6))
    if (!a) return
    const i = a.i,
      ids = [i, i + 1, i + w, i + w + 1]
    if (spec.space && ids.some((id) => cells[id].landing || cells[id].doorway || cells[id].exit)) return
    ids.forEach(carve)
    mark(ids, 'log')
    m.log = { ids, x: a.x + 0.5, y: a.y + 0.5, vertical: false, turn: 0, recoil: 0, dir: 1, credit: false }
  }
  if (has('bramble')) {
    const a = pick(free().filter((c) => adjacent(m, c.i).filter((j) => cells[j].required).length === 2))
    if (!a) return
    const b = pick(adjacent(m, a.i).filter((j) => cells[j].required && !cells[j].doorway && !cells[j].object))
    if (!b) return
    m.bramble = { from: a.i, to: b, flex: 0 }
    mark([a.i, b], 'bramble')
  }
  if (has('stump')) {
    const ends = free().filter((c) => adjacent(m, c.i).filter((j) => cells[j].walkable).length === 1)
    const pairable = (a, b) =>
      spec.passes ? a.region === b.region && distance(a, b) >= 3 : distance(a, b) > w * 0.42
    const a = pick(spec.passes ? ends.filter((a) => ends.some((b) => pairable(a, b))) : ends)
    if (!a) return
    const b = pick(ends.filter((c) => pairable(a, c)))
    if (!b) return
    m.stumps = [a.i, b.i]
    mark(m.stumps, 'stump')
  }
  if (has('scent')) {
    const a = pick(free().filter((c) => adjacent(m, c.i).filter((j) => cells[j].required).length >= 3))
    if (!a) return
    m.scent = { id: a.i, cool: 0 }
    mark([a.i], 'scent')
  }
  if (has('water')) {
    // Lay one continuous network. A gate blocks the final cell until the flow arrives.
    const a = pick(free().filter((c) => n !== 7 || distance(c, cells[start]) < 4))
    if (!a) return
    const ids = [a.i]
    while (ids.length < 8) {
      const j = pick(
        adjacent(m, ids.at(-1)).filter(
          (j) => cells[j].required && !cells[j].doorway && !cells[j].object && !ids.includes(j),
        ),
      )
      if (!j) break
      ids.push(j)
    }
    if (ids.length < 5) return
    mark(ids, 'water')
    // Only interior cells need discovery. Bit i corresponds to ids[i].
    for (let i = 1; i < ids.length - 1; i++) cells[ids[i]].gutter = i
    m.water = {
      ids,
      gate: ids.at(-1),
      pond: n % 2 === 0,
      revealed: 0,
      connected: 0,
      active: false,
      wet: 0,
      age: 0,
      done: false,
    }
  }
  for (const kind of spec.enemies) {
    const a = pick(
      free().filter(
        (c) =>
          distance(c, cells[start]) > (spec.space ? 6 : w * 0.56) &&
          m.spawns.every((s) => distance(c, cells[s.id]) > 3),
      ),
    )
    if (!a) return
    m.spawns.push({ kind, id: a.i })
  }
  if (n > 1 && !refine(m, rand)) return
  m.total = cells.filter((c) => c.required).length
  return m
}

export function validate(m) {
  if (!m || m.w * m.h !== m.cells.length || m.spec.families.length > 2) return false
  if (m.spec.castle) return validCastle(m)
  if (m.w > 21 || m.h > 13) return false
  if (m.spec.archipelago) return validIslands(m)
  if (m.spec.pyramids) return validTemple(m)
  const { cells, start, end, water, log, bramble, stumps, scent } = m
  if (!cells[start].safe || !cells[end].exit) return false
  if (m.spec.space) {
    if (!validLanding(m)) return false
  } else {
    if (cells[start].y !== m.h - 1 || cells[end].y !== 0) return false
    if ([start, end].some((i) => adjacent(m, i).filter((j) => cells[j].walkable).length !== 1)) return false
  }
  const required = cells.filter((c) => c.required)
  if (
    !required.length ||
    required.length !== m.total ||
    cells.some(
      (c) =>
        c.wall === c.walkable || c.required !== (c.walkable && !c.safe && !c.exit) || (c.required && c.lawn),
    )
  )
    return false
  const objects = [
    ...(water?.ids || []),
    ...(log?.ids || []),
    ...(m.logs?.flatMap((l) => l.ids) || []),
    ...(stumps || []),
    ...(bramble ? [bramble.from, bramble.to] : []),
    ...(scent ? [scent.id] : []),
    ...m.spawns.map((s) => s.id),
  ]
  if (new Set(objects).size !== objects.length || !objects.every((i) => cells[i]?.required)) return false
  if (
    water &&
    (water.ids.length < 2 ||
      water.gate !== water.ids.at(-1) ||
      water.ids.some((i, k) => k && !adjacent(m, i).includes(water.ids[k - 1])))
  )
    return false
  if (
    stumps &&
    (stumps.length !== 2 || stumps.some((i) => adjacent(m, i).filter((j) => cells[j].walkable).length !== 1))
  )
    return false
  if (log && log.ids.some((i, k) => i !== log.ids[0] + (k % 2) + Math.floor(k / 2) * m.w)) return false
  if (bramble && !adjacent(m, bramble.from).includes(bramble.to)) return false
  // Keep the first junction within the distance covered by respawn immunity.
  if (m.n > 1 && !m.spec.space) {
    let from = start,
      at = start - m.w
    for (let steps = 1; ; steps++) {
      const options = neighbors(m, at).filter((i) => i !== from)
      if (options.length >= 2) break
      if (!options.length || steps >= 7) return false
      from = at
      at = options[0]
    }
  }
  if (m.spec.passes && !validatePasses(m)) return false
  // Check both orientations for single logs and the initial open routes for
  // linked passes. Neither requires a partner, a push or a tunnel shortcut.
  for (const vertical of log ? [false, true] : [false]) {
    const board = { ...m, log: log && { ...log, vertical, turn: 0 } }
    if (water) {
      board.water = { ...water, done: false }
      const reachable = flood(board, start)
      if (water.ids.some((id) => id !== water.gate && !reachable.has(id))) return false
      board.water.done = true
    }
    const seen = flood(board, start, 'player', true)
    if (!seen.has(end) || required.some((c) => !seen.has(c.i))) return false
    // A single directed edge is reversible via an alternate path iff its head can reach its tail.
    if (bramble && !route(board, bramble.to, bramble.from).length) return false
  }
  return m.n === 1 || validateFairness(m)
}
export function generate(n, seed = 31063 * n) {
  if (!Number.isInteger(n) || n < 1 || n > LEVEL_COUNT)
    throw new RangeError('Choose a level from 1 to ' + LEVEL_COUNT)
  for (let k = 0; k < 500; k++) {
    const m = build(n, seed + k)
    if (validate(m)) return m
  }
  throw new Error('No valid maze for level ' + n)
}
