// The shoreline and deep water stay on the terrain canvas. The moving
// waterline is drawn separately so a wave never repaints the whole maze.
export function buildCoast(land, m, cols, rows, pathKey) {
  const { ctx: c, draw } = land
  const sea = c.createLinearGradient(3, -3, 12, m.h + 3)
  sea.addColorStop(0, '#08629b')
  sea.addColorStop(0.4, '#0fa2bb')
  sea.addColorStop(0.7, '#078fb2')
  sea.addColorStop(1, '#075290')
  c.fillStyle = sea
  c.fillRect(-cols, -rows, m.w + cols * 2, m.h + rows * 2)
  land.ripples = []
  for (let y = (m.h >> 1) - rows; y <= (m.h >> 1) + rows; y++)
    for (let x = (m.w >> 1) - cols; x <= (m.w >> 1) + cols; x++) {
      if (x >= 0 && x < m.w && y >= 0 && y < m.h && !m.cells[y * m.w + x].ocean) continue
      const v = Math.abs(113 * x + 139 * y + 31 * x * y + 23)
      if (v % 5 !== 1) land.ripples.push([x + ((v % 9) - 4) * 0.067, y + ((v % 7) - 3) * 0.069, v])
      if (v % 13 === 2) {
        c.fillStyle = '#01518136'
        c.beginPath()
        c.ellipse(x, y, 0.43, 0.17, -0.13, 0, Math.PI * 2)
        c.fill()
      }
    }
  const ground = m.cells.filter((cell) => cell.island && !cell.bridge && !cell.ocean)
  // Rounded sand banks, shallow lagoon shelf and a thin line of surf.
  for (const [margin, color] of [
    [0.46, '#20c7ce'],
    [0.28, '#56e2d9'],
    [0.14, '#c9fff0'],
    [0.08, '#d18c45'],
    [0.035, '#ffc56b'],
    [0, '#ffe197'],
  ]) {
    c.fillStyle = color
    c.beginPath()
    for (const cell of ground) {
      const { x, y, i } = cell
      const e = (j) => m.cells[j].island && !m.cells[j].bridge && !m.cells[j].ocean
      const up = e(i - m.w),
        down = e(i + m.w),
        left = e(i - 1),
        right = e(i + 1)
      if (!c.roundRect) {
        c.rect(x - 0.508 - margin, y - 0.508 - margin, 1.016 + 2 * margin, 1.016 + 2 * margin)
        continue
      }
      const radius = (a, b) => (a || b ? 0.04 : margin + 0.34)
      c.roundRect(x - 0.508 - margin, y - 0.508 - margin, 1.016 + margin * 2, 1.016 + margin * 2, [
        radius(up, left),
        radius(up, right),
        radius(down, right),
        radius(down, left),
      ])
    }
    c.fill()
  }
  const wallKeys = ['wall.palm', 'wall.reef', 'wall.rock', 'wall.bush', 'wall.palm']
  for (const cell of ground) {
    const { x, y, i } = cell
    if (cell.wall) land.walls.push({ x, y, i, key: wallKeys[(i * 17 + x * y + m.seed) % wallKeys.length] })
    else if (cell.safe) draw('tile.home', x, y, 0.96)
    else draw(pathKey(m, cell, false), x, y, 1)
  }
  for (const cell of m.cells)
    if (cell.bridge) draw('tile.planks', cell.x, cell.y, 1.08, 1.04, cell.across ? 0 : Math.PI / 2)
  for (const wall of land.walls) land.staticHedge(wall)
}

export function waves(land, world, t) {
  const { ctx: c } = world,
    { map: m } = land
  const { tide } = m
  c.save()
  c.lineCap = 'round'
  function ripple(x, y, v, opacity) {
    const k = t * 1.6 + v
    const u = x + 0.1 * Math.sin(k),
      z = y + 0.065 * Math.cos(k)
    c.globalAlpha = opacity * (0.56 + 0.35 * Math.sin(k))
    c.strokeStyle = '#dafffb'
    c.lineWidth = 0.044
    c.beginPath()
    c.moveTo(u - 0.19, z)
    c.quadraticCurveTo(u - 0.1, z - 0.079, u, z)
    c.quadraticCurveTo(u + 0.1, z + 0.079, u + 0.19, z)
    c.stroke()
    c.fillStyle = '#cefffa'
    c.beginPath()
    c.arc(u + 0.3, z - 0.13, 0.037, 0, Math.PI * 2)
    c.fill()
  }
  for (const [x, y, v] of land.ripples) ripple(x, y, v, 0.67)
  // Tiny schools of reef fish circle in the open sea.
  for (let j = 0; j < 5; j++) {
    const phase = t * 0.36 + j * 1.8
    const x = 1 + j * 4.4 + Math.sin(phase) * 1.25
    const y = (j % 2 ? m.h - 0.85 : 0.04) + Math.sin(phase * 2) * 0.13
    c.save()
    c.translate(x, y)
    c.scale(Math.cos(phase) < 0 ? -1 : 1, 1)
    c.globalAlpha = 0.6
    for (const [u, v] of [
      [0, 0],
      [-0.41, -0.19],
      [-0.62, 0.08],
    ]) {
      world.oval(u, v, 0.15, 0.062, '#065379')
      c.fillStyle = '#065379'
      c.beginPath()
      c.moveTo(u - 0.1, v)
      c.lineTo(u - 0.22, v - 0.09)
      c.lineTo(u - 0.22, v + 0.09)
      c.fill()
      world.oval(u + 0.05, v - 0.02, 0.022, 0.022, '#6cded7')
    }
    c.restore()
  }
  for (const id of tide.ids) {
    const { x, y, wet, flooded } = m.cells[id]
    c.globalAlpha = 1 - wet
    c.fillStyle = '#d7ad75'
    c.fillRect(x - 0.506, y - 0.506, 1.012, 1.012)
    c.strokeStyle = '#965b3a69'
    c.lineWidth = 0.036
    for (let k = 0; k < 3; k++) {
      const u = x - 0.27 + 0.09 * Math.sin(id + k * 3),
        z = y - 0.24 + 0.24 * k
      c.beginPath()
      c.moveTo(u, z)
      c.bezierCurveTo(u + 0.17, z - 0.15, u + 0.34, z + 0.15, u + 0.53, z)
      c.stroke()
    }
    if (wet > 0) {
      c.globalAlpha = wet
      c.fillStyle = '#13afc1'
      c.fillRect(x - 0.506, y - 0.506, 1.012, 1.012)
      for (const j of m.cells[id].edges) {
        const bank = m.cells[j]
        if (bank.bridge || bank.ocean || (bank.tidal && bank.wet >= wet)) continue
        const dx = bank.x - x,
          dy = bank.y - y
        c.strokeStyle = bank.tidal ? '#ffffff' : '#70e6df'
        c.lineWidth = 0.15
        c.beginPath()
        c.moveTo(x + dx * 0.43 - dy * 0.45, y + dy * 0.43 - dx * 0.45)
        c.lineTo(x + dx * 0.43 + dy * 0.45, y + dy * 0.43 + dx * 0.45)
        c.stroke()
        c.strokeStyle = '#e4fffa'
        c.lineWidth = 0.05
        c.stroke()
      }
      ripple(x, y, id, wet)
    }
    if (tide.danger && !flooded) {
      c.globalAlpha = 0.3 + 0.26 * Math.sin(t * 6)
      c.fillStyle = '#ff5c14'
      c.fillRect(x - 0.5, y - 0.5, 1, 1)
      if (id % 3 === 0 || m.cells[id].depth === 1) {
        c.globalAlpha = 0.93
        world.oval(x, y, 0.19, 0.19, '#9a351c')
        world.line(x, y - 0.1, 0, 0.11, 0.058, '#fff7be')
        world.oval(x, y + 0.095, 0.032, 0.032, '#fff7be')
      }
    }
  }
  c.restore()
}
