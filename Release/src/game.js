import { HZ, SCORE, BLOOM, FLOW, TUNNEL } from './config.js'
import { generate, random } from './levels.js'
import { at, distance, adjacent, waterBlocks } from './grid.js'
import { actor, active, move, chase, commitLog, blocked } from './motion.js'
import { grounded } from './raven.js'
import { roll } from './keep.js'
import { rememberFloor, triggerPlates } from './pyramids.js'
import { advanceTide } from './tide.js'
import { advanceRays } from './ray.js'
import { gardeners } from './gardeners.js'

export class Game {
  constructor(level = 1, count = 1, wins = [0, 0]) {
    const m = (this.map = generate(level))
    this.rand = random(m.seed)
    this.tick = this.grown = this.bloom = this.freeze = 0
    this.wins = wins.slice()
    this.rays = []
    this.events = []
    this.paths = m.cells.filter((c) => c.required).map((c) => c.i)
    this.patrolPaths = this.paths.filter((i) => !m.cells[i].zone && m.water?.gate !== i)
    this.players = Array.from({ length: count }, (_, i) => {
      const start = m.cells[m.start]
      const offset = m.landing ? 0.82 : 0.2
      const home = { x: start.x + (count === 1 ? 0 : i ? offset : -offset), y: start.y }
      return {
        ...actor('player', home),
        gardener: gardeners[i],
        home,
        score: 0,
        cells: 0,
        shared: 0,
        water: 0,
        mechanics: 0,
        catches: 0,
        exit: 0,
        clean: 0,
      }
    })
    this.chasers = m.spawns.map((s) => {
      const a = actor(s.kind, m.cells[s.id])
      if (s.loop) Object.assign(a, { loop: s.loop, index: s.loop.indexOf(s.id), state: 'patrolling' })
      if (s.kind === 'bat') {
        // Alternate which side launches first and stagger the opening flights.
        const early = s.side === (level % 2 ? -1 : 1)
        const wait = Math.round((4 + this.rand() * 1.5 + (early ? 0 : 2.5)) * HZ)
        Object.assign(a, { side: s.side, state: 'resting', wait })
      }
      return a
    })
    this.actors = [...this.players, ...this.chasers]
  }
  get progress() {
    const w = this.map.water
    return Math.floor((100 * (this.grown + Number(!!w?.done))) / (this.map.total + Number(!!w)))
  }
  emit(type, a, id = -1) {
    this.events.push([type, a.x, a.y, id])
  }
  credit(p) {
    p.mechanics++
    p.score += SCORE.mechanic
  }
  godMode() {
    for (const p of this.players) {
      p.god = !p.god
      if (!p.god && blocked(this, p, p.x, p.y)) Object.assign(p, p.home, { vx: 0, vy: 0 })
    }
  }
  restore(c, list) {
    if (!c.required || c.grown) return
    let growers = 0
    for (const p of list) {
      growers |= p.gardener.colour
      p.cells++
      if (list.length > 1) p.shared++
      p.score += list.length > 1 ? SCORE.shared : SCORE.cell
    }
    this.grow(c, growers)
    this.emit('growth', c, c.i)
    if (c.i % 5 === 1) this.emit('flower', c)
  }
  grow(c, growers) {
    c.grown = c.channelConnected = true
    c.growers = growers
    c.since = this.tick
    this.grown++
  }
  catchPlayer(p, flooded = false) {
    if (!active(p) || (p.immune && !flooded) || p.god || at(this.map, p).safe) return
    if (p.spin) p.spin = null
    p.dead = HZ
    p.launch = 0
    p.catches++
    p.score += SCORE.catch
    this.emit('catch', p)
  }
  enter(a, id) {
    if (a.cooldown || a.tunnel) return
    const m = this.map,
      to = m.stumps[1 - m.stumps.indexOf(id)]
    a.tunnel = TUNNEL
    a.origin = id
    a.to = to
    a.next = -1
    a.plan = null
    if (a.kind === 'player' && !m.stumpUsed) {
      this.credit(a)
      m.stumpUsed = true
    }
    this.emit('tunnel', a, to)
  }
  timers(a) {
    if (a.stun && !--a.stun) a.state = 'walking'
    if (a.immune) a.immune--
    if (a.cooldown) a.cooldown--
    if (a.dead && !--a.dead) {
      if (a.squashed) a.squashed = false
      Object.assign(a, a.home, { vx: 0, vy: 0, angle: 0, immune: HZ * 2 })
      this.emit('respawn', a)
    }
    if (a.tunnel && !--a.tunnel) {
      const m = this.map,
        c = m.cells[a.to],
        out = m.cells[adjacent(m, c.i).find((i) => m.cells[i].walkable)]
      a.cooldown = HZ
      a.x = c.x
      a.y = c.y
      a.vx = (out.x - c.x) * 0.17
      a.vy = (out.y - c.y) * 0.17
      a.angle = Math.atan2(a.vx, -a.vy)
      a.next = -1
      if (a.kind === 'player') a.launch = 4
      this.emit('respawn', a)
    }
  }
  mechanisms() {
    const m = this.map,
      w = m.water,
      s = m.scent,
      b = m.bramble
    commitLog(this)
    if (b) {
      const f = m.cells[b.from],
        t = m.cells[b.to]
      const close = this.actors.find((a) => active(a) && distance(a, f) < 0.84 && distance(a, t) < 1.1)
      b.flex = Math.max(0, Math.min(1, b.flex + (close ? 0.34 : -0.11)))
      const through = this.players.find((p) => active(p) && at(m, p).i === t.i && p.last === f.i)
      if (!b.used && through) {
        this.credit(through)
        b.used = true
      }
    }
    if (s?.cool) s.cool--
    for (const p of this.players) {
      if (!active(p)) continue
      if (w) {
        const cell = at(m, p)
        if (cell.i !== p.gutterCell) {
          p.gutterCell = cell.i
          const i = cell.gutter
          if (i && !(w.revealed & (1 << i))) {
            w.revealed |= 1 << i
            // Advance only the uninterrupted prefix, including any previously
            // discovered dry sections beyond the gap. Never advance the clock here.
            while (w.revealed & (1 << (w.connected + 1))) w.connected++
            this.emit('gutter', cell)
          }
        }
      }
      if (w && !w.active && distance(p, m.cells[w.ids[0]]) < 0.76) {
        w.active = true
        w.wet = 1
        p.water++
        p.score += SCORE.water
        this.emit('water', m.cells[w.ids[0]])
      }
      if (s && !s.cool && distance(p, m.cells[s.id]) < 0.68) {
        s.cool = HZ * 10
        for (const a of this.chasers) if (distance(a, m.cells[s.id]) < 7) a.lured = this.tick + HZ * 3
        this.emit('scent', m.cells[s.id])
        if (!s.used) {
          this.credit(p)
          s.used = true
        }
      }
      if (m.stumps?.includes(at(m, p).i) && distance(at(m, p), p) < 0.35) this.enter(p, at(m, p).i)
    }
    if (w?.done && w.age < (w.ids.length - 1) * FLOW + 12) w.age++
    if (w?.active && !w.done) {
      // Waiting at a gap earns no travel time. The destination takes one
      // additional interval after water has crossed the last gutter cell.
      const limit = w.connected === w.ids.length - 2 ? w.connected + 1 : w.connected
      if (w.age < limit * FLOW && ++w.age % FLOW === 0) {
        this.emit('flow', m.cells[w.ids[w.wet++]])
        if (w.wet === w.ids.length) {
          w.done = true
          m.revision++
          this.emit('flower', m.cells[w.gate])
        }
      }
    }
  }
  finish() {
    for (const p of this.players) {
      p.clean = p.catches ? 0 : SCORE.clean
      p.score += p.clean
    }
    const [a, b] = this.players
    this.winner = !b || a.score === b.score ? -1 : a.score > b.score ? 0 : 1
    if (this.winner >= 0) this.wins[this.winner]++
    this.finished = true
    this.emit('complete', a)
  }
  step(inputs = []) {
    this.events.length = 0
    if (this.finished) return
    this.tick++
    const m = this.map
    if (this.freeze) {
      this.freeze--
      return
    }
    for (const a of this.actors) this.timers(a)
    if (m.tide) advanceTide(this)
    if (m.temple) for (const a of this.actors) rememberFloor(m, a)
    for (const [i, p] of this.players.entries()) {
      if (!active(p)) continue
      p.last = at(m, p).i
      move(this, p, inputs[i])
    }
    // All feet arrive before a plate can change the board under another actor.
    if (m.temple) {
      for (const a of this.chasers) if (active(a)) chase(this, a)
      triggerPlates(this)
    }
    // Resolve coverage after BOTH moves to avoid player-order bias.
    for (const p of this.players) {
      const c = at(m, p)
      if (active(p) && c.required && !c.grown)
        this.restore(
          c,
          this.players.filter((q) => active(q) && at(m, q) === c),
        )
    }
    this.mechanisms()
    if (
      !this.bloom &&
      this.grown === m.total &&
      (!m.water || m.water.done) &&
      this.paths.every((i) => m.cells[i].grown && m.cells[i].channelConnected)
    ) {
      this.bloom = 1
      if (m.n === 1) this.freeze = 8
      this.emit('bloom', m.cells[m.end])
    } else if (this.bloom && !m.open && ++this.bloom >= BLOOM) {
      m.open = true
      this.emit('flower', m.cells[m.end])
    }
    for (const p of this.players)
      if (active(p) && m.open && at(m, p).exit) {
        p.exit =
          SCORE.exit + (this.players.length === 2 && !this.players.some((q) => q.escaped) ? SCORE.first : 0)
        p.score += p.exit
        p.escaped = true
        this.emit('flower', p)
      }
    if (m.castle) roll(this)
    if (this.rays.length) advanceRays(this)
    for (const a of this.chasers) {
      if (!active(a)) continue
      if (!m.temple) chase(this, a)
      if (a.kind === 'bat' && a.state === 'resting') continue
      if (a.shifted === this.tick || !active(a) || !grounded(a, this.tick)) continue
      let alert = false
      for (const p of this.players) {
        if (
          !active(p) ||
          p.shifted === this.tick ||
          p.god ||
          at(m, p).safe ||
          (m.castle && (at(m, p).zone || p.spin)) ||
          waterBlocks(m, at(m, p).i, a.kind) ||
          at(m, p).zone !== at(m, a).zone
        )
          continue
        const d = distance(a, p)
        if (d < 2) alert = true
        if (d < 0.56) this.catchPlayer(p)
      }
      if (a.kind !== 'caterpillar' && !a.alert && alert) this.emit('alert', a)
      a.alert = alert
    }
    if (this.players.every((p) => p.escaped)) this.finish()
  }
}
