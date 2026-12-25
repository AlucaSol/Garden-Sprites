import { GAIT, TURN, BLOOM, FLOW, HZ, TUNNEL } from './config.js'
import { castleFloor, drawStones } from './castle-view.js'
import { PLATE_COOLDOWN, WARNING, SPIKES } from './pyramids.js'
import { FADE } from './tide.js'
import { Landscape } from './landscape.js'
import { elevation } from './raven.js'
import { bug, clamp, distance } from './grid.js'
import { active } from './motion.js'
const pi = Math.PI
const ease = (x) => x * x * (3 - 2 * x)
export class Renderer {
  constructor(canvas, assets) {
    this.canvas = canvas
    this.landscape = new Landscape(assets)
    this.ctx = canvas.getContext('2d', { alpha: false })
    this.paint = assets.draw.bind(assets, this.ctx)
    this.particles = Array.from({ length: 192 }, () => ({ life: 0 }))
    this.cursor = 0
    this.views = new WeakMap()
  }
  resize(m) {
    const el = this.canvas,
      ratio = Math.min(2, devicePixelRatio, Math.sqrt(4_000_000 / (el.clientWidth * el.clientHeight)))
    const w = Math.round(el.clientWidth * ratio),
      h = Math.round(el.clientHeight * ratio)
    if (el.width !== w || el.height !== h) {
      el.width = w
      el.height = h
    }
    this.unit = Math.min(w / (m.w + 0.8), h / (m.h + 0.8))
    const u = this.unit
    this.landscape.assets.tilePixels = u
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
      gutter: 4,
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
      p.tint =
        type === 'gutter' ? '#ffdc94' : type === 'water' ? '#98f7ff' : type === 'scent' ? '#ffe668' : null
    }
  }
  render(g, dt, method) {
    const m = g.map,
      { ctx: c, paint: draw } = this,
      t = g.tick / HZ
    if (this.level !== m) {
      this.level = m
      this.particles.forEach((p) => (p.life = 0))
    }
    this.resize(m)
    this.landscape.paint(g, this, t)
    this.pieces(g, t)
    const start = m.cells[m.start],
      exit = m.cells[m.end],
      b = g.bloom / BLOOM
    const curtain = (x, y, vertical) => {
      const pass = g.players.some((p) => active(p) && (p.x - x) ** 2 + (p.y - y) ** 2 < 0.45 ** 2)
      draw('safe.thorns.closed', x, y, 1.14, 1, vertical ? pi / 2 : 0, pass ? 0.22 : 1)
    }
    if (m.landing) {
      for (const [i, j] of m.landing.doors) {
        const a = m.cells[i],
          z = m.cells[j]
        curtain((a.x + z.x) / 2, (a.y + z.y) / 2, a.y === z.y)
      }
    } else if (!m.tide && !start.zone) curtain(start.x, start.y - 0.5, false)
    for (const id of m.passages) {
      const a = m.cells[id]
      curtain(a.x, a.y, m.cells[id + 1].walkable)
    }
    for (const [i, j] of m.curtains) {
      const a = m.cells[i],
        z = m.cells[j]
      curtain((a.x + z.x) / 2, (a.y + z.y) / 2, a.y === z.y)
    }
    if (m.castle) castleFloor(this, g)
    else if (m.temple) {
      this.drawTemple(g, t)
      if (m.open) this.oval(exit.x, exit.y, 0.62, 0.62, '#e7ffadb0')
      draw(m.open ? 'exit.open' : 'exit.closed', exit.x, exit.y, 1.06)
    } else if (m.tide) {
      if (m.open) this.oval(exit.x, exit.y, 0.61, 0.61, '#fffda8aa')
      draw(m.open ? 'exit.open' : 'exit.closed', exit.x, exit.y, 1.09, 1.09, 0.04 * Math.sin(t * 4))
    } else if (m.landing) {
      draw('exit.portal', exit.x, exit.y, 1.03)
      if (b) draw('exit.active', exit.x, exit.y, 1.06, 1.06, t * 1.4, clamp(b, 0, 1))
    } else {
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
    }
    for (const a of g.actors) if (!a.hop) this.drawActor(g, a, t, dt)
    for (const a of g.chasers) if (a.hop) this.drawActor(g, a, t, dt)
    if (m.castle) drawStones(this, g)
    if (m.landing) {
      const ship = m.cells[m.landing.ship]
      draw('decor.lander', ship.x, ship.y - 0.27 * m.landing.dir, 2.58, 1.55)
      for (const r of g.rays) draw('effect.ray', r.x, r.y, 0.76, 0.38, Math.atan2(r.dy, r.dx))
    }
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
      // Each endpoint owns half an edge. Drawing only the discovered halves
      // preserves bends without extending a line into an undiscovered cell.
      const last = w.ids.length - 1
      const elapsed = w.age / FLOW
      const front =
        elapsed < 1 ? elapsed * 1.5 : elapsed < last - 1 ? elapsed + 0.5 : last - (last - elapsed) * 0.5
      for (let i = 1; i <= last; i++) {
        const left = w.revealed & (1 << (i - 1))
        const right = w.revealed & (1 << i)
        if (!left && !right) continue
        const start = left || i === 1 ? 0 : 0.5
        const end = right || i === last ? 1 : 0.5
        const a = cells[w.ids[i - 1]],
          z = cells[w.ids[i]],
          dx = z.x - a.x,
          dy = z.y - a.y
        const angle = Math.atan2(dy, dx)
        const mid = (start + end) / 2
        draw('interactive.channel.dry', a.x + dx * mid, a.y + dy * mid, end - start, 0.27, angle)
        const k = clamp(front - i + 1, 0, end)
        if (k) draw('interactive.channel.flowing', a.x + (dx * k) / 2, a.y + (dy * k) / 2, k, 0.22, angle)
      }
      const a = cells[w.ids[0]],
        z = cells[w.gate]
      draw('interactive.water.' + (w.active ? 'released' : 'plugged'), a.x, a.y, w.active ? 0.62 : 0.91)
      const k = clamp((w.age - last * FLOW) / 12, 0, 1)
      if (w.pond) {
        draw('decor.pond', z.x, z.y, 1)
        draw('decor.stepping_stones', z.x, z.y, k)
      } else {
        if (k < 1) draw('interactive.bloom_gate.closed', z.x, z.y, 1, 1, 0, 1 - k)
        draw('interactive.bloom_gate.open', z.x, z.y, 1, 1, 0, k)
      }
    }
    if (l) this.drawLog(l)
    if (m.logs) {
      for (const log of m.logs) this.drawLog(log)
      // Brass links are visible even when the adjoining logs lie end-to-end.
      for (const group of m.groups)
        for (let i = 1; i < group.length; i++) {
          const { x, y } = m.logs[group[i]]
          this.line(x - 1.73, y, 1.46, 0, 0.115, '#56302b')
          this.line(x - 1.73, y, 1.46, 0, 0.052, '#ffd16b')
          this.oval(x - 1, y, 0.135, 0.135, '#643e29')
          this.oval(x - 1, y, 0.092, 0.092, '#ffce56')
        }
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
  drawLog(l) {
    const k = l.turn ? ease(clamp(1 - (l.turn - l.tail) / TURN, 0, 1)) : 0
    const angle = (l.vertical ? pi / 2 : 0) + l.dir * ((k * pi) / 2 + Math.sin((l.recoil * pi) / 8) * 0.1)
    this.paint('interactive.log', l.x, l.y, 2, 0.51, angle)
    if (l.group == null) return
    const { x, y } = l
    this.oval(x, y, 0.19, 0.19, '#342839')
    if (l.turn || l.recoil) this.oval(x, y, 0.13, 0.13, '#ffc952')
    else if (l.vertical === l.openVertical) {
      this.oval(x, y, 0.12, 0.12, '#79f1ba')
      this.oval(x, y, 0.054, 0.054, '#234352')
    } else {
      this.line(x - 0.078, y - 0.078, 0.156, 0.156, 0.065, '#ff806b')
      this.line(x - 0.078, y + 0.078, 0.156, -0.156, 0.065, '#ff806b')
    }
  }
  drawTemple(g, t) {
    const { cells, temple } = g.map,
      { ctx: c, paint: draw } = this
    const lift = temple.changedAt === null ? 1 : ease(clamp((g.tick - temple.changedAt) / 10, 0, 1))
    for (const id of temple.gates) {
      const { x, y, raised } = cells[id],
        h = raised ? lift : 1 - lift
      draw('wall.lowered', x, y, 1)
      if (h > 0) draw('wall.rising', x, y + 0.13 * (1 - h), 1, 0.64 + 0.36 * h, 0, h)
    }
    for (const [i, p] of temple.plates.entries()) {
      const { x, y } = cells[p.id],
        age = p.last == null ? Infinity : g.tick - p.last
      const ready = age >= PLATE_COOLDOWN
      draw('plate.' + i, x, y, p.held ? 0.69 : 0.84, p.held ? 0.69 : 0.84, 0, ready ? 1 : 0.56)
      if (!ready) {
        c.save()
        c.lineWidth = 0.063
        c.strokeStyle = '#fffac0'
        c.beginPath()
        c.arc(x, y, 0.408, -pi / 2, -pi / 2 + (2 * pi * age) / PLATE_COOLDOWN)
        c.stroke()
        c.restore()
      }
      for (const id of p.targets) {
        const dest = cells[id]
        draw('trap.' + i, dest.x, dest.y, 0.86)
        if (age < WARNING + SPIKES) {
          c.fillStyle =
            age < WARNING ? 'rgba(255,74,24,' + (0.45 + 0.27 * Math.sin(age * 1.3)) + ')' : '#ee31288a'
          c.fillRect(dest.x - 0.48, dest.y - 0.48, 0.96, 0.96)
          if (age < WARNING) {
            this.line(dest.x, dest.y - 0.26, 0, 0.29, 0.13, '#fff4b5')
            this.oval(dest.x, dest.y + 0.21, 0.08, 0.08, '#fff4b5')
          } else {
            const k = clamp(Math.min(age - WARNING + 1, WARNING + SPIKES - age) / 4, 0, 1)
            draw('trap.spikes', dest.x, dest.y + 0.22 * (1 - k), 0.97, 0.54 + 0.46 * k)
          }
        }
      }
    }
  }
  drawActor(g, a, t, dt) {
    const { ctx: c, paint: draw } = this,
      i = g.players.indexOf(a),
      isPlayer = i >= 0
    if (!active(a)) {
      this.views.delete(a)
      if (a.squashed && a.dead) draw(a.gardener.body, a.x, a.y, 1.15, 0.34, 0, a.dead / HZ)
      if (a.stun) {
        draw('chaser.' + a.kind + '.body', a.x, a.y, 1.04, 1.04, a.angle, 0.5)
        for (let k = 0; k < 3; k++) {
          const theta = t * 5 + (k * 2 * pi) / 3
          draw(
            'effect.dazed',
            a.x + 0.37 * Math.cos(theta),
            a.y - 0.52 + 0.14 * Math.sin(theta),
            0.29,
            0.29,
            -theta,
          )
        }
      }
      if (a.sunk != null || a.returning != null) {
        const alpha = clamp(
          a.sunk != null ? 1 - (g.tick - a.sunk) / FADE : (g.tick - a.returning) / FADE,
          0,
          1,
        )
        if (alpha > 0) {
          draw(
            'chaser.' + a.kind + '.body',
            a.x,
            a.y + 0.24 * (1 - alpha),
            0.65 + 0.38 * alpha,
            0.65 + 0.38 * alpha,
            a.angle,
            alpha,
          )
          for (let k = 0; k < 3; k++)
            this.oval(a.x + 0.27 * Math.sin(k * 3 + t * 8), a.y - 0.24 * k, 0.06, 0.06, '#d5ffffcd')
        }
      }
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
    // Interpolating across a sharp turn would make the bat cut diagonally.
    if (a.kind === 'bat') {
      v.x = a.x
      v.y = a.y
    }
    // Keep both hats visible when teammates share a patch of soil.
    const mate = g.players[1 - i]
    const offset =
      isPlayer && mate && active(mate) ? (i ? 1 : -1) * Math.max(0, 0.31 - distance(mate, a) * 0.52) : 0
    c.save()
    if (a.state === 'waiting' && a.kind === 'mummy') {
      c.translate(-Math.sin(a.angle) * 0.17, Math.cos(a.angle) * 0.17)
    }
    if (offset) {
      const across = Math.abs(Math.cos(v.angle)) > 0.69
      c.translate(across ? offset : 0, across ? 0 : offset)
    }
    v.lift = (v.lift || 0) + (elevation(a, g.tick) - (v.lift || 0)) * lerp
    const flying = a.kind === 'bat' && a.state === 'flying'
    const height = flying ? 0.64 : a.hop ? v.lift : 0
    const prep = a.hop && a.state === 'prepare' ? Math.sin((g.tick - a.hop.start) * 0.72) * 0.035 : 0
    this.oval(v.x, v.y + 0.08, 0.42 - height * 0.13, 0.38 - height * 0.2, height ? '#34233066' : '#372a3940')
    if (isPlayer) {
      this.oval(v.x, v.y, 0.454, 0.454, '#fffbdc')
      this.oval(v.x, v.y, 0.421, 0.421, a.gardener.ring)
    }
    c.save()
    c.translate(v.x, v.y - height * 0.32 + prep)
    if (a.hop) c.scale(1 + height * 0.32, 1 + height * 0.32)
    if (a.state === 'aiming') v.angle = a.angle
    c.rotate(v.angle)
    if (g.map.tide && a.state === 'flying' && a.hop) {
      const flap = Math.sin((g.tick - a.hop.start) * 0.78)
      draw('chaser.raven.wings', 0, 0, 1.55 + 0.28 * flap, 0.96 - 0.1 * flap)
    }
    const swing = a.hop || a.state === 'waiting' ? 0 : Math.sin(v.gait)
    for (const side of [-1, 1]) {
      if (a.kind === 'bat') break
      if (bug(a.kind) && !g.map.tide) {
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
    const key = isPlayer ? a.gardener.body : 'chaser.' + a.kind + '.body'
    const hop = ['crow', 'raven'].includes(a.kind) ? Math.abs(swing) * 0.075 : 0
    if (a.kind === 'bat') {
      if (flying) draw(key, 0, 0, 1.44 + 0.27 * Math.sin(t * 24), 1.13)
      else draw('chaser.bat.rest', 0, 0, 1.1)
    } else draw(key, 0, -hop, isPlayer ? 0.98 + Math.sin(t * 3) * 0.008 : 1.04 + hop)
    c.restore()
    if (a.state === 'sprinting') {
      for (const side of [-1, 1]) {
        const x = Math.sin(a.angle),
          y = -Math.cos(a.angle)
        this.line(
          v.x - 0.25 * x + side * 0.31 * y,
          v.y - 0.25 * y - side * 0.31 * x,
          -0.52 * x,
          -0.52 * y,
          0.056,
          '#fff8a1cc',
        )
      }
    }
    if (a.state === 'aiming') {
      const x = v.x + Math.sin(v.angle) * 0.47,
        y = v.y - Math.cos(v.angle) * 0.47
      this.oval(x, y, 0.18, 0.18, '#ff4056b0')
      this.oval(x, y, 0.09, 0.09, '#fff8b4')
    }
    if (a.alertUntil > g.tick || a.state === 'prepare') {
      const x = v.x + 0.28,
        y = Math.max(-0.4, v.y - 0.81)
      this.oval(x, y + 0.13, 0.14, 0.245, '#553236')
      this.line(x, y, 0, 0.14, 0.083, '#fff195')
      this.oval(x, y + 0.267, 0.047, 0.047, '#fff195')
    }
    if (a.immune || a.god)
      for (let j = 0; j < 4; j++) {
        const r = t * 5 + (j * pi) / 2
        draw('effect.leaf_burst', v.x + 0.46 * Math.cos(r), v.y + 0.46 * Math.sin(r), 0.24, 0.24, r, 0.84)
      }
    c.restore()
  }
}
