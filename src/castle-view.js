import { HZ } from './config.js'
import { SPIN, stones } from './keep.js'
import { clamp } from './grid.js'

const angle = (dx, dy) => Math.atan2(dx, -dy)
export function castleFloor(view, g) {
  const { map: m, tick } = g,
    { castle, cells } = m,
    draw = view.paint
  for (const id of castle.dungeons) {
    const c = cells[id]
    const entrance = cells[c.edges.find((j) => cells[j].gallery)]
    draw('floor.dungeon', c.x, c.y, 0.96, 0.96, angle(c.x - entrance.x, c.y - entrance.y))
  }
  for (const lane of castle.lanes) {
    const a = cells[lane.from],
      b = cells[lane.to]
    const dx = (b.x - a.x) / lane.length,
      dy = (b.y - a.y) / lane.length
    const facing = angle(dx, dy)
    for (let i = 1; i < lane.length; i += 3)
      draw('floor.arrow', a.x + i * dx, a.y + i * dy, 0.42, 0.48, facing, 0.68)
    const remaining =
      tick < lane.delay ? lane.delay - tick : lane.period - ((tick - lane.delay) % lane.period)
    if (remaining <= HZ) {
      const pulse = 0.5 + 0.4 * Math.cos(remaining * 0.66)
      view.oval(a.x, a.y, 0.61, 0.61, 'rgba(255,92,31,' + pulse * 0.6 + ')')
      draw('floor.arrow', a.x, a.y, 0.81, 0.81, facing)
      view.line(a.x, a.y - 0.24, 0, 0.26, 0.118, '#fff687')
      view.oval(a.x, a.y + 0.22, 0.066, 0.066, '#fff687')
    }
  }
  for (const r of castle.wards) {
    if (r.refuge) draw('floor.refuge', cells[r.shield].x, cells[r.shield].y, 0.75)
  }
  for (const door of castle.spinners) {
    const c = cells[door.id],
      a = cells[door.from]
    const direction = angle(c.x - a.x, c.y - a.y)
    const spin = door.started == null ? 0 : clamp((tick - door.started + 1) / SPIN, 0, 1)
    draw('floor.spinner', c.x, c.y, 1.01)
    draw('wall.spinner', c.x, c.y, 1.13, 1.13, direction + spin * Math.PI * 2)
  }
  for (const y of [2, m.h - 3])
    for (const x of [0, m.w - 1]) {
      const flicker = Math.sin(tick * 0.55 + x + y) * 0.035
      view.oval(x, y, 0.87, 0.87, '#ffab2d32')
      draw('decor.torch', x, y, 0.8, 0.86 + flicker, flicker)
    }
  const exit = cells[m.end]
  draw(m.open ? 'exit.open' : 'exit.closed', exit.x, exit.y, 1.06)
}

export function drawStones(view, g) {
  for (const { x, y, dx, dy, d, length, pit } of stones(g.map, g.tick)) {
    const shrink = clamp(d - length, 0, 1)
    const size = Math.min(1, d + 0.25) * (1 - shrink)
    const px = pit ? x : x + dx * shrink * 0.45,
      py = pit ? y : y + dy * shrink * 0.45
    for (let i = 1; i <= 3; i++) {
      const s = i * 0.28
      if (s < d)
        view.oval(
          x - dx * s + dy * 0.27 * Math.sin(d * 7 + i),
          y - dy * s + dx * 0.27 * Math.sin(d * 7 + i),
          0.14 * size,
          0.1 * size,
          '#fff2cc91',
        )
    }
    view.oval(px, py + 0.09, 0.51 * size, 0.43 * size, '#230f2da8')
    view.paint('effect.boulder', px, py, 1.04 * size, 1.04 * size, (dx + dy) * d * 2.1)
  }
}
