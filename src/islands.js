import { SPACE_END } from './config.js'
import { distance, flood } from './grid.js'
import { initTide } from './tide.js'
import { hopOptions } from './raven.js'

// Each letter represents a pair of vertically adjacent maze nodes. A change
// of case is a permanent inlet crossed by planks, a change of letter a tidal
// channel. Dots trim the coast and ~ widens a channel into a sandbar.
const charts = [
  'aaAAABBBB. AAAAA~BBBB .AAABBBBbb',
  '.AAAABBBbb AAAABBBBBB aaAAAABBB.',
  'aaAABBBCCC AAAABBBCCC .AAABBBcc.',
  'AAAAAABBbb AAABBBBBBB aaABBBBB..',
  '..AAAABBBB aaAAAA~BBB AAAACCCCCC',
  'aaaaAAAA.. AAAAAAAAAA BBbbBBBBBB',
  'AAAABBBBB. AAAAABBBbb ccCCAABBBB',
  'aaAABBBB.. AAAABBBCCC .AAABBBccC',
  '.aaAABBBbb AAAA~~BBBB AAAABBBBBB',
  'AAAAAAABBB aaAAAACCCC ..AAAACccc',
  'aaAAAAABBB AAAAAAABBB CCCCCCCccc',
  '.AAABBBCCC AAAABBBCCC aaAABBBCC.',
  'AAAA~BBBBB aaAABBBBBB ..AAAABBbb',
  'aaaAAAA... AAAAABBBBB CCCCCCBBbb',
  'aaAAAABBBB AAAA~BBBBB .AAAACCCcc',
  'AAABBBCCcc AAAABBBBCC .AAABBBBCC',
  '..AAAABBbb AAAAAABBBB aaAACCCC..',
  'aaAAABBBBB AAAAABBB.. AAAACCCCcc',
  'AAAABBbb.. AAAABBBCCC aaAABBBCCC',
  'aaAAAAAAAA AAAAAABBBB CCCCC~BBbb',
  '.AAABBBBbb AAAABBBBBB aaAA~BBBB.',
  'aaAAAAABBB AAAAA~BBBB CCCCCBBBbb',
  'AAAABBBCCC .AABBBBCCC aaABBBCCcc',
  'aaAABBBBBB AAAAACCccc ..AAACCCCC',
  'AAABBBCCcc AAABBBCCCC aaAABBCCC.',
  'aaAAAAAA.. AAAAAABBBB CCCCCCBBbb',
  'aaAABBBCCC AAA~BBBCCC AAAABBBccC',
  'AAAABBBBbb AAAACCCBBB aaAACCCBB.',
  'aaAAABBBB. AAAA~BBBBB CCCCCCBBbb',
  'aaAAABBCCC AAAABBBCCC .AAABBBCCc',
]

export function carveIslands(m, carve, pick, rand) {
  const { w, h, cells, spec } = m
  const chart = charts[m.n - SPACE_END - 1].split(' ')
  const nodes = [],
    links = [],
    bays = [],
    shoals = []
  const sea = (c) => Object.assign(c, { ocean: true, lawn: true })
  for (const c of cells) {
    const { i, x, y } = c
    if (!x || !y || x === w - 1 || y === h - 1) {
      sea(c)
      continue
    }
    // A corridor or corner takes its terrain from the nodes that surround it.
    const near = new Set()
    for (let j = (y - 1) >> 1; j <= y >> 1; j++)
      for (let k = (x - 1) >> 1; k <= x >> 1; k++) near.add(chart[j >> 1][k])
    if (near.has('.')) {
      sea(c)
      continue
    }
    const labels = [...near].map((s) => s.toUpperCase())
    if (near.has('~') || new Set(labels).size > 1) {
      Object.assign(carve(i), { tidal: true, required: false })
      shoals.push(i)
      continue
    }
    c.island = labels[0]
    if (near.size > 1) {
      if ((x + y) % 2) {
        Object.assign(carve(i), { bridge: true, required: false, across: !!(y % 2) })
      } else sea(c)
    } else if (x % 2 && y % 2) {
      carve(i)
      nodes.push(c)
    } else if ((x + y) % 2) {
      carve(i)
      links.push(c)
    } else bays.push(c)
  }
  // Remove corridors in seeded order while preserving a dry circuit and
  // at least two routes out of every junction on each high-tide island.
  const dry = (c) => c.walkable && !c.tidal
  const degree = (c) => c.edges.filter((j) => dry(cells[j])).length
  function connected(a, b) {
    const seen = new Set([a])
    for (const id of seen) {
      if (id === b) return true
      for (const j of cells[id].edges) if (dry(cells[j])) seen.add(j)
    }
    return false
  }
  const attempts = Math.floor(links.length * 0.64)
  for (let k = 0; k < attempts; k++) {
    const [c] = links.splice(Math.floor(rand() * links.length), 1)
    const d = c.x % 2 ? w : 1,
      a = c.i - d,
      b = c.i + d
    if (degree(cells[a]) <= 2 || degree(cells[b]) <= 2) continue
    c.walkable = false
    if (!connected(a, b)) {
      c.walkable = true
      continue
    }
    c.wall = true
    c.required = false
  }
  const candidates = bays.filter((c) => degree(c) >= 2)
  const start = pick(candidates.filter((c) => c.x <= 6 && c.y >= 7)) ?? candidates.at(-1)
  if (!start) return
  const end = pick(candidates.filter((c) => c.island !== start.island && distance(start, c) > 11))
  if (!end) return
  m.start = start.i
  m.end = end.i
  Object.assign(carve(m.start), { safe: true, required: false })
  Object.assign(carve(m.end), { exit: true, required: false })
  m.islands = [...new Set(nodes.map((c) => c.island))]
  // Spread the crew across the islands, away from the gardeners' dock.
  const order = m.islands.filter((s) => s !== start.island)
  order.push(start.island)
  for (const [k, kind] of spec.enemies.entries()) {
    const pool = nodes.filter(
      (c) => distance(c, start) > 6 && m.spawns.every((s) => distance(c, cells[s.id]) > 4),
    )
    const spawn = pick(pool.filter((c) => c.island === order[k % order.length])) ?? pick(pool)
    if (!spawn) return
    m.spawns.push({ kind, id: spawn.i })
  }
  m.total = cells.filter((c) => c.required).length
  if (!initTide(m, shoals)) return
  return m
}

export function validIslands(m) {
  const { cells, start, end, tide, islands } = m
  if (
    !tide ||
    m.water ||
    !tide.ids.length ||
    ![2, 3].includes(islands.length) ||
    !cells[start]?.safe ||
    !cells[end]?.exit
  )
    return false
  if (
    cells.some(
      (c) =>
        (c.edges.length < 4 && !c.ocean) ||
        c.wall === c.walkable ||
        ((c.tidal || c.bridge) && (c.required || c.safe || c.exit)),
    )
  )
    return false
  if (!cells.some((c) => c.bridge) || cells.filter((c) => c.required).length !== m.total) return false
  const dry = (c) => c.required || c.bridge
  for (const key of islands) {
    const land = cells.filter((c) => c.island === key && dry(c))
    if (land.length < 12) return false
    const reach = flood(m, land[0].i, 'cat')
    if (
      reach.size !== land.length ||
      land.some((c) => !reach.has(c.i) || c.edges.filter((i) => dry(cells[i])).length < 2)
    )
      return false
  }
  if (!cells.some((c) => c.required && hopOptions(m, c.i).length)) return false
  if (m.spawns.length !== m.spec.enemies.length || m.spawns.some((s) => !cells[s.id].required)) return false
  const low = { ...m, cells: cells.map((c) => (c.tidal ? { ...c, flooded: false } : c)) }
  const access = flood(low, start, 'player', true)
  return cells.every((c) => !c.walkable || access.has(c.i))
}
