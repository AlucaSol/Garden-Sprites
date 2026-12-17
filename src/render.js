import { GAIT, TURN, BLOOM, FLOW, HZ, TUNNEL } from './config.js'
import { adjacent, at, bug, clamp, distance } from './grid.js'
import { active } from './motion.js'
const pi = Math.PI
const ease = (x) => x * x * (3 - 2 * x)
const flowers = ['decor.flower.yellow', 'decor.flower.blue', 'decor.flower.pink']
const colors = ['#ff6949', '#579eff']
export class Renderer {
  constructor(canvas, assets) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d', { alpha: false })
    this.paint = assets.draw.bind(assets, this.ctx)
    this.particles = Array.from({ length: 192 }, () => ({ life: 0 }))
    this.cursor = 0
    this.views = new WeakMap()
  }
  resize(m) {
    const el = this.canvas,
      ratio = Math.min(2, devicePixelRatio)
    const w = Math.round(el.clientWidth * ratio),
      h = Math.round(el.clientHeight * ratio)
    if (el.width !== w || el.height !== h) {
      el.width = w
      el.height = h
    }
    this.unit = Math.min(w / (m.w + 0.8), h / (m.h + 0.8))
    const u = this.unit
    this.ctx.setTransform(u, 0, 0, u, (w - (m.w - 1) * u) / 2, (h - (m.h - 1) * u) / 2)
  }
  oval(x, y, w, h, color, angle = 0) {
    const c = this.ctx
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, w, h, angle, 0, pi * 2)
    c.fill()
  }
  line(x, y, dx, dy, w, color) {
    const c = this.ctx
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + dx, y + dy)
    c.lineCap = 'round'
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke()
  }
  burst([type, x, y]) {
    const n = {
      catch: 24,
      bloom: 46,
      growth: 5,
      respawn: 12,
      water: 10,
      scent: 23,
      shake: 8,
      flower: 6,
      tunnel: 10,
    }[type]
    for (let i = 0; i < n; i++) {
      const p = this.particles[this.cursor++ % this.particles.length]
      p.x = x
      p.y = y
      p.a = 2 * pi * Math.random()
      p.life = p.max = (0.48 + Math.random() * 0.4) * (type === 'bloom' ? 2 : 1)
      p.speed = (0.45 + Math.random()) * (n > 20 ? 1.3 : 0.65)
      p.key =
        type === 'bloom' || type === 'flower'
          ? 'effect.exit_bloom'
          : type === 'growth'
            ? 'effect.grass_growth'
            : 'effect.leaf_burst'
      p.tint = type === 'water' ? '#98f7ff' : type === 'scent' ? '#ffe668' : null
    }
  }
  render(g, dt, method) {
    const m = g.map,
      { ctx: c, paint: draw } = this,
      t = g.tick / HZ
    if (this.level !== m) {
      this.level = m
      this.particles.forEach((p) => (p.life = 0))
      for (const cell of m.cells) {
        const sides = adjacent(m, cell.i).filter((i) => m.cells[i].wall && !m.cells[i].lawn)
        const shape =
          sides.length === 2
            ? sides[0] + sides[1] === cell.i * 2
              ? 'straight'
              : 'corner'
            : sides.length > 2
              ? 'junction'
              : 'end'
        cell.hedge = 'wall.hedge.' + shape
      }
    }
    this.resize(m)
    const cols = Math.ceil(this.canvas.width / this.unit / 2),
      rows = Math.ceil(this.canvas.height / this.unit / 2)
    const near = (cell) => g.actors.some((a) => active(a) && distance(a, cell) < 1.07)
    for (let y = (m.h >> 1) - rows; y <= (m.h >> 1) + rows; y++)
      for (let x = (m.w >> 1) - cols; x <= (m.w >> 1) + cols; x++) {
        const cell = x >= 0 && x < m.w && y >= 0 && y < m.h ? m.cells[y * m.w + x] : null
        const v = Math.abs(x * 157 + y * 269 + x * y * 13 + 17 * y * y)
        if (!cell || cell.lawn) {
          draw('tile.lawn', x, y, 1.03)
          if (v % 5 === 2 || (cell && v % 7 === 0))
            draw(
              flowers[v % 3],
              x + ((v % 8) - 4) * 0.07,
              y + ((v % 11) - 5) * 0.044,
              0.46,
              0.46,
              Math.sin(t + v) * 0.13,
            )
          continue
        }
        if (cell.wall) {
          c.fillStyle = '#467f39'
          c.fillRect(x - 0.51, y - 0.51, 1.02, 1.02)
          continue
        }
        const age = g.tick - cell.since
        const grown = cell.grown && age >= 8
        draw(grown || !cell.required ? 'tile.path.grass' : 'tile.path.dirt', x, y, 1.035)
        if (cell.grown && !grown) {
          c.save()
          c.beginPath()
          c.arc(x, y, 0.13 + age * 0.08, 0, 2 * pi)
          c.clip()
          draw('tile.path.grass', x, y, 1.02)
          c.restore()
        }
      }
    if (m.n === 1) draw('decor.pond', 5.29, 7.83, 2.96, 1.2)
    for (const cell of m.cells) {
      const { x, y, i } = cell
      if (!cell.grown) continue
      for (const j of adjacent(m, i)) {
        const b = m.cells[j]
        if (b.grown || b.safe || b.exit) {
          this.line(x, y, (b.x - x) * 0.52, (b.y - y) * 0.52, 0.088, '#478f47')
          this.line(x, y, (b.x - x) * 0.52, (b.y - y) * 0.52, 0.043, '#81dcca')
        }
      }
      if (i % 3 === 1)
        draw(
          flowers[(i % 5) % 3],
          x + 0.28,
          y - 0.25,
          0.32,
          0.32,
          near(cell) ? 0.35 : Math.sin(t + i) * 0.085,
        )
    }
    for (const cell of m.cells) {
      if (!cell.wall || cell.lawn) continue
      const { x, y, i } = cell
      this.oval(x, y + 0.098, 0.55, 0.536, '#3f412750')
      const rustle = near(cell) ? Math.sin(t * 21 + i) * 0.027 : 0
      draw(cell.hedge, x + rustle, y - 0.025, 1.075, 1.11, rustle)
      if (i % 11 === 4 || i % 17 === 5) draw(flowers[i % 3], x + 0.16, y - 0.12, 0.43, 0.43, rustle * 4)
    }
    this.pieces(g, t)
    const start = m.cells[m.start],
      exit = m.cells[m.end],
      b = g.bloom / BLOOM
    const pass = g.players.some(
      (p) => active(p) && Math.abs(p.y - start.y + 0.5) < 0.43 && Math.abs(p.x - start.x) < 0.65,
    )
    draw('safe.thorns.closed', start.x, start.y - 0.5, 1.14, 1, 0, pass ? 0.22 : 1)
    const part = ease(clamp((b - 0.52) / 0.48, 0, 1))
    for (const side of [-1, 1]) {
      const key = 'exit.thorns.' + (side < 0 ? 'left' : 'right') + '.'
      const x = exit.x + side * (0.31 + part * 0.62)
      if (b < 0.55) draw(key + 'closed', x, 0.06, 0.68, 1.21)
      if (b) draw(key + 'blooming', x, 0.06, 0.68, 1.21, 0, clamp(b * 2.4, 0, 1))
    }
    if (m.open) {
      const y = 0.1 + Math.sin(t * 6) * 0.07
      this.line(exit.x - 0.23, y, 0.23, -0.22, 0.105, '#fff7b1')
      this.line(exit.x + 0.23, y, -0.23, -0.22, 0.105, '#fff7b1')
    }
    for (const a of g.actors) this.drawActor(g, a, t, dt)
    for (const p of this.particles) {
      if (p.life <= 0) continue
      p.life -= dt
      const k = Math.max(0, p.life / p.max),
        r = (1 - k) * p.speed,
        angle = p.a + 2 * (1 - k)
      const x = p.x + Math.cos(angle) * r,
        y = p.y + Math.sin(angle) * r - r * 0.55
      if (p.tint) this.oval(x, y, k * 0.085, k * 0.085, p.tint)
      else draw(p.key, x, y, 0.23 * k, 0.23 * k, angle, k)
    }
    if (m.n === 1 && !g.grown) {
      this.tag(
        start.x + 1.54,
        start.y + 0.02,
        method === 'Controller' ? 'D-pad' : method === 'Arrows' ? 'Arrows' : method,
        0.32,
      )
      if (g.players.length > 1) this.tag(start.x + 3.22, start.y + 0.02, 'Arrows', 0.32)
    }
  }
  tag(x, y, text, size) {
    const c = this.ctx
    c.font = 'bold ' + size + 'px "Trebuchet MS", sans-serif'
    const w = c.measureText(text).width + 0.4
    c.fillStyle = '#184a39df'
    c.beginPath()
    c.roundRect(x - w / 2, y - 0.3, w, 0.6, 0.16)
    c.fill()
    c.fillStyle = '#fff6cc'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, x, y)
  }
  pieces(g, t) {
    const { map: m } = g,
      { log: l, water: w, bramble: b, scent: s, cells } = m,
      draw = this.paint
    if (w) {
      for (let i = 1; i < w.ids.length; i++) {
        const a = cells[w.ids[i - 1]],
          z = cells[w.ids[i]],
          dx = z.x - a.x,
          dy = z.y - a.y
        const angle = Math.atan2(dy, dx)
        draw('interactive.channel.dry', a.x + dx / 2, a.y + dy / 2, 1.06, 0.27, angle)
        const k = clamp(w.age / FLOW - i + 1, 0, 1)
        if (k)
          draw('interactive.channel.flowing', a.x + (dx * k) / 2, a.y + (dy * k) / 2, k + 0.03, 0.22, angle)
      }
      const a = cells[w.ids[0]],
        z = cells[w.gate]
      draw('interactive.water.' + (w.active ? 'released' : 'plugged'), a.x, a.y, w.active ? 0.62 : 0.91)
      const k = clamp((w.age - (w.ids.length - 1) * FLOW) / 12, 0, 1)
      if (w.pond) {
        draw('decor.pond', z.x, z.y, 1)
        draw('decor.stepping_stones', z.x, z.y, k)
      } else {
        if (k < 1) draw('interactive.bloom_gate.closed', z.x, z.y, 1, 1, 0, 1 - k)
        draw('interactive.bloom_gate.open', z.x, z.y, 1, 1, 0, k)
      }
    }
    if (l) {
      const k = l.turn ? ease(1 - l.turn / TURN) : 0
      const angle = (l.vertical ? pi / 2 : 0) + l.dir * ((k * pi) / 2 + Math.sin((l.recoil * pi) / 8) * 0.1)
      draw('interactive.log', l.x, l.y, 2, 0.51, angle)
    }
    if (b) {
      const a = cells[b.from],
        z = cells[b.to]
      draw(
        'interactive.bramble.one_way',
        (a.x + z.x) / 2,
        (a.y + z.y) / 2,
        1,
        0.91 - 0.54 * b.flex,
        Math.atan2(z.x - a.x, a.y - z.y),
        1 - 0.5 * b.flex,
      )
    }
    for (const i of m.stumps || []) draw('interactive.stump.entrance', cells[i].x, cells[i].y, 0.94)
    if (s) {
      const a = cells[s.id]
      draw('interactive.scent_blossom', a.x, a.y, 0.86, 0.86, t * 0.32, s.cool ? 0.53 : 1)
      if (s.cool) {
        const c = this.ctx
        c.strokeStyle = '#fff8b3'
        c.lineWidth = 0.068
        c.beginPath()
        c.arc(a.x, a.y, 0.43, -pi / 2, pi * (1.5 - (2 * s.cool) / (10 * HZ)))
        c.stroke()
      }
    }
  }
  drawActor(g, a, t, dt) {
    const { ctx: c, paint: draw } = this,
      i = g.players.indexOf(a),
      isPlayer = i >= 0
    if (!active(a)) {
      this.views.delete(a)
      if (a.tunnel) {
        const f = g.map.cells[a.origin],
          z = g.map.cells[a.to],
          k = 1 - a.tunnel / TUNNEL
        draw('effect.leaf_burst', f.x * (1 - k) + z.x * k, f.y * (1 - k) + z.y * k, 0.42, 0.42, k * 13)
      }
      return
    }
    let v = this.views.get(a)
    if (!v || distance(a, v) > 1.35) {
      v = { x: a.x, y: a.y, angle: a.angle, gait: a.gait }
      this.views.set(a, v)
    }
    const lerp = 1 - Math.exp(-dt * 27)
    for (const k of ['x', 'y', 'angle', 'gait']) v[k] += (a[k] - v[k]) * lerp
    // Keep both hats visible when teammates share a patch of soil.
    const mate = g.players[1 - i]
    const offset =
      isPlayer && mate && active(mate) ? (i ? 1 : -1) * Math.max(0, 0.31 - distance(mate, a) * 0.52) : 0
    c.save()
    if (offset) {
      const across = Math.abs(Math.cos(v.angle)) > 0.69
      c.translate(across ? offset : 0, across ? 0 : offset)
    }
    this.oval(v.x, v.y + 0.08, 0.42, 0.38, '#372a3940')
    if (isPlayer) {
      this.oval(v.x, v.y, 0.454, 0.454, '#fffbdc')
      this.oval(v.x, v.y, 0.421, 0.421, colors[i])
    }
    c.save()
    c.translate(v.x, v.y)
    c.rotate(v.angle)
    const swing = Math.sin(v.gait)
    for (const side of [-1, 1]) {
      if (bug(a.kind)) {
        for (let j = -1; j <= 1; j++) {
          const y = j * 0.21 + (j === 0 ? -1 : 1) * side * swing * 0.084
          this.line(0.17 * side, j * 0.18, 0.19 * side, y - j * 0.18, GAIT.legWidth, GAIT.leg)
          this.line(0.36 * side, y, (GAIT.reach - 0.36) * side, 0.068, GAIT.legWidth, GAIT.leg)
        }
      } else {
        this.oval(
          GAIT.spacing * side,
          0.09 + side * swing * GAIT.stride,
          GAIT.width,
          GAIT.length,
          isPlayer ? GAIT.colors[i] : GAIT.paw,
        )
      }
    }
    const key = isPlayer
      ? 'character.gardener.' + (i ? 'two' : 'one') + '.body'
      : 'chaser.' + a.kind + '.body'
    const hop = ['crow', 'raven'].includes(a.kind) ? Math.abs(swing) * 0.075 : 0
    draw(key, 0, -hop, isPlayer ? 0.98 + Math.sin(t * 3) * 0.008 : 1.04 + hop)
    c.restore()
    if (a.immune || a.god)
      for (let j = 0; j < 4; j++) {
        const r = t * 5 + (j * pi) / 2
        draw('effect.leaf_burst', v.x + 0.46 * Math.cos(r), v.y + 0.46 * Math.sin(r), 0.24, 0.24, r, 0.84)
      }
    c.restore()
  }
}
