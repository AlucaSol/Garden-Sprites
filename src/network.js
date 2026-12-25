import { HZ, LEVEL_COUNT, PYRAMIDS_END } from './config.js'
import { setWalls, STUN } from './pyramids.js'
import { setTide } from './tide.js'
import { Game } from './game.js'

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const prefix = 'garden-sprites-v1-'
export const sanitize = (s) =>
  s
    .toUpperCase()
    .replace(/[^A-HJ-NP-Z2-9]/g, '')
    .slice(0, 6)
export const roomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (v) => alphabet[v % alphabet.length]).join('')
const fields = [
  'x',
  'y',
  'angle',
  'gait',
  'dead',
  'immune',
  'escaped',
  'tunnel',
  'origin',
  'to',
  'god',
  'score',
  'cells',
  'shared',
  'water',
  'mechanics',
  'catches',
  'exit',
  'clean',
]
const round = (n) => (typeof n === 'number' ? Math.round(n * 1000) / 1000 : n)

// Reliable ordered frames carry a bitset of restored cells so a reconnect is
// self-contained. The guest never sends a world, scores, or a position.
export function snapshot(g, roundId, paused) {
  const m = g.map
  // Two bits per path encode untouched, pink, blue or shared in the coverage bitset.
  const bits = new Array(Math.ceil(g.paths.length / 16)).fill(0)
  g.paths.forEach((id, k) => (bits[k >> 4] |= m.cells[id].growers << (2 * (k & 15))))
  return {
    type: 'state',
    roundId,
    n: m.n,
    seed: m.seed,
    t: g.tick,
    countdown: g.countdown || 0,
    paused,
    bits,
    rays: m.spec.space ? g.rays.map((r) => [round(r.x), round(r.y), r.dx, r.dy]) : undefined,
    b: g.bloom,
    wins: g.wins,
    done: !!g.finished,
    winner: g.winner,
    open: m.open,
    actors: g.actors.map((a, i) => fields.slice(0, i < 2 ? fields.length : 10).map((k) => round(a[k]))),
    // Paths, visibility and random decisions stay on the host. The client
    // only needs the current pose and the tick at which a crossing started.
    behavior: g.chasers.map((a) => [
      a.state || 'walking',
      round(a.speed ?? 0),
      a.alertUntil || 0,
      ...(a.hop ? [a.hop.from, a.hop.hedge, a.hop.to, a.hop.start] : []),
    ]),
    castle: m.castle && {
      turns: m.castle.spinners.map((d) => d.started),
      crushed: g.players.map((p) => !!p.squashed),
    },
    temple: m.temple && {
      flipped: m.temple.flipped,
      changedAt: m.temple.changedAt,
      plates: m.temple.plates.map((p) => [p.last, p.held]),
      stun: g.chasers.map((a) => a.stun || 0),
    },
    tide: m.tide && g.chasers.map((a) => [a.sunk ?? null, a.returning ?? null]),
    log: m.log,
    // Pivot geometry and linkage come from the shared maze seed.
    logs: m.logs?.map((l) => [+l.vertical, l.turn, l.tail || 0, l.dir, l.recoil, +l.credit, l.pusher ?? -1]),
    // Geometry comes from the shared seed. This small tuple is sufficient
    // even for a reconnect halfway through a flow animation.
    water: m.water && [m.water.revealed, m.water.connected, m.water.wet, m.water.age],
    revision: m.revision,
    bramble: m.bramble,
    scent: m.scent,
  }
}
export class Replica {
  seq = -1
  accept(s) {
    if (s?.type !== 'state' || !Number.isSafeInteger(s.seq) || s.seq <= this.seq) return false
    // Check numeric fields before they reach the score table or level builder.
    if (
      !Number.isInteger(s.n) ||
      s.n < 1 ||
      s.n > LEVEL_COUNT ||
      !Number.isSafeInteger(s.t) ||
      !Number.isInteger(s.countdown) ||
      s.countdown < 0 ||
      s.countdown > 3 * HZ ||
      !Number.isSafeInteger(s.roundId) ||
      (s.done && ![-1, 0, 1].includes(s.winner)) ||
      !Array.isArray(s.wins) ||
      s.wins.length !== 2 ||
      !s.wins.every(Number.isSafeInteger) ||
      !Array.isArray(s.bits) ||
      !s.bits.every(Number.isInteger) ||
      !Array.isArray(s.actors) ||
      !Array.isArray(s.behavior) ||
      s.behavior.length !== s.actors.length - 2 ||
      !s.behavior.every(
        (v) =>
          Array.isArray(v) &&
          (v.length === 3 || v.length === 7) &&
          typeof v[0] === 'string' &&
          v.slice(1).every(Number.isFinite),
      ) ||
      s.actors.length < 2 ||
      s.actors.length > (s.n > PYRAMIDS_END ? 6 : 5) ||
      !s.actors.every(
        (a) => Array.isArray(a) && a.every((v) => v == null || typeof v === 'boolean' || Number.isFinite(v)),
      )
    )
      return false
    if (
      s.rays !== undefined &&
      (!Array.isArray(s.rays) ||
        s.rays.length > 8 ||
        !s.rays.every(
          (r) =>
            Array.isArray(r) &&
            r.length === 4 &&
            r.every(Number.isFinite) &&
            Math.abs(r[2]) + Math.abs(r[3]) === 1,
        ))
    )
      return false
    this.seq = s.seq
    if (this.roundId !== s.roundId || !this.game) {
      this.game = new Game(s.n, 2)
      this.roundId = s.roundId
    }
    const g = this.game,
      m = g.map
    if (
      s.actors.length !== g.actors.length ||
      s.seed !== m.seed ||
      s.bits.length !== Math.ceil(g.paths.length / 16)
    )
      return false
    if (m.castle) {
      const castle = s.castle
      if (
        !Array.isArray(castle?.turns) ||
        castle.turns.length !== m.castle.spinners.length ||
        !castle.turns.every((t) => t === null || (Number.isSafeInteger(t) && t >= 0 && t <= s.t)) ||
        !Array.isArray(castle.crushed) ||
        castle.crushed.length !== 2 ||
        !castle.crushed.every((v) => typeof v === 'boolean')
      )
        return false
      castle.turns.forEach((t, i) => (m.castle.spinners[i].started = t))
      castle.crushed.forEach((v, i) => (g.players[i].squashed = v))
    }
    if (m.temple) {
      const t = s.temple
      const time = (v) => v === null || (Number.isSafeInteger(v) && v >= 0 && v <= s.t)
      if (
        !t ||
        typeof t.flipped !== 'boolean' ||
        !time(t.changedAt) ||
        !Array.isArray(t.plates) ||
        t.plates.length !== m.temple.plates.length ||
        !t.plates.every(
          (v) => Array.isArray(v) && v.length === 2 && time(v[0]) && typeof v[1] === 'boolean',
        ) ||
        !Array.isArray(t.stun) ||
        t.stun.length !== g.chasers.length ||
        !t.stun.every((v) => Number.isInteger(v) && v >= 0 && v <= STUN)
      )
        return false
      setWalls(m, t.flipped)
      m.temple.changedAt = t.changedAt
      t.plates.forEach(([last, held], i) => Object.assign(m.temple.plates[i], { last, held }))
      t.stun.forEach((v, i) => (g.chasers[i].stun = v))
    }
    if (m.tide) {
      if (
        !Array.isArray(s.tide) ||
        s.tide.length !== g.chasers.length ||
        !s.tide.every(
          (v) => Array.isArray(v) && v.length === 2 && v.every((t) => t === null || Number.isSafeInteger(t)),
        )
      )
        return false
      setTide(m, s.t)
      s.tide.forEach(([sunk, returning], i) => Object.assign(g.chasers[i], { sunk, returning }))
    }
    if (m.logs) {
      if (
        !Array.isArray(s.logs) ||
        s.logs.length !== m.logs.length ||
        !s.logs.every((v) => Array.isArray(v) && v.length === 7 && v.every(Number.isSafeInteger))
      )
        return false
      s.logs.forEach(([vertical, turn, tail, dir, recoil, credit, pusher], i) => {
        const l = m.logs[i]
        Object.assign(l, { vertical: !!vertical, turn, tail, dir, recoil, credit: !!credit, pusher })
        for (const id of l.ids) m.cells[id].reserved = turn > 0
      })
    }
    if (m.spec.space) g.rays = (s.rays || []).map(([x, y, dx, dy]) => ({ x, y, dx, dy }))
    Object.assign(g, {
      tick: s.t,
      countdown: s.countdown,
      bloom: s.b,
      wins: s.wins,
      winner: s.winner,
      finished: s.done,
    })
    if (m.water) {
      if (!Array.isArray(s.water) || s.water.length !== 4 || !s.water.every(Number.isSafeInteger))
        return false
      const [revealed, connected, wet, age] = s.water
      Object.assign(m.water, {
        revealed,
        connected,
        wet,
        age,
        active: wet > 0,
        done: wet === m.water.ids.length,
      })
    }
    Object.assign(m, { log: s.log, revision: s.revision, bramble: s.bramble, scent: s.scent, open: s.open })
    g.paths.forEach((id, k) => {
      const c = m.cells[id]
      const growers = (s.bits[k >> 4] >>> (2 * (k & 15))) & 3
      if (growers && !c.grown) g.grow(c, growers)
    })
    s.actors.forEach((aa, i) => aa.forEach((value, j) => (g.actors[i][fields[j]] = value)))
    s.behavior.forEach(([state, speed, alertUntil, from, hedge, to, start], i) => {
      Object.assign(g.chasers[i], {
        state,
        speed,
        alertUntil,
        hop: from == null ? null : { from, hedge, to, start },
      })
    })
    return true
  }
}
export class RemoteInput {
  seq = -1
  axes = [0, 0]
  accept(packet) {
    if (packet?.type !== 'input' || !Number.isSafeInteger(packet.seq) || packet.seq <= this.seq) return false
    const { x, y } = packet
    if (![x, y].every((v) => Number.isInteger(v) && Math.abs(v) <= 100)) return false
    this.axes = [x / 100, y / 100]
    this.seq = packet.seq
    return true
  }
}
let loading
function peerLibrary() {
  if (window.Peer) return Promise.resolve()
  return (loading ??= new Promise((resolve, reject) => {
    const tag = document.createElement('script')
    tag.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js'
    tag.onload = resolve
    tag.onerror = () => {
      loading = null
      reject(Error('Cannot load PeerJS. Check your internet connection.'))
    }
    document.head.append(tag)
  }))
}
export class Room {
  constructor(host, code, onStatus, onData) {
    Object.assign(this, { host, code: code || roomCode(), onStatus, onData, seq: 0 })
    this.connect()
  }
  async connect() {
    const token = (this.token = {})
    this.connected = false
    this.onStatus('connecting')
    try {
      await peerLibrary()
    } catch (e) {
      if (token === this.token) this.onStatus('error', e.message)
      return
    }
    if (token !== this.token) return
    const peer = (this.peer = new window.Peer(this.host ? prefix + this.code : undefined, { debug: 0 }))
    const fail = (reason) => {
      if (this.token !== token || this.failed) return
      this.failed = true
      this.connected = false
      clearTimeout(this.timeout)
      clearInterval(this.pulse)
      this.conn?.close()
      this.conn = null
      this.onStatus('error', reason)
    }
    this.failed = false
    this.timeout = setTimeout(() => fail('Room unavailable. Check your connection and retry.'), 18000)
    const listen = (conn) => {
      if (this.conn || token !== this.token) {
        conn.on('open', () => {
          conn.send({ type: 'full' })
          setTimeout(() => conn.close(), 250)
        })
        return
      }
      this.conn = conn
      conn.on('open', () => {
        if (this.conn !== conn || token !== this.token) return
        this.failed = false
        this.connected = true
        clearTimeout(this.timeout)
        this.last = Date.now()
        this.pulse = setInterval(() => {
          if (Date.now() - this.last > 14000) fail('Disconnected. Your garden is paused.')
          else this.send({ type: 'ping' })
        }, 2500)
        this.onStatus('connected')
      })
      conn.peerConnection?.addEventListener('connectionstatechange', () => {
        if (conn === this.conn && ['failed', 'closed'].includes(conn.peerConnection?.connectionState))
          fail('Disconnected. Your garden is paused.')
      })
      conn.on('data', (msg) => {
        if (conn !== this.conn || !msg || !this.connected) return
        this.last = Date.now()
        if (msg.type === 'full' && !this.host) fail('Room unavailable. Both gardeners are already here.')
        else if (msg.type !== 'ping') this.onData(msg)
      })
      const lost = () => {
        if (this.conn === conn) fail('Disconnected. Your garden is paused.')
      }
      conn.on('close', lost)
      conn.on('error', lost)
    }
    peer.on('connection', (c) => (this.host ? listen(c) : c.close()))
    peer.on('open', () => {
      if (token !== this.token) return
      if (this.host) {
        clearTimeout(this.timeout)
        this.onStatus('waiting')
      } else listen(peer.connect(prefix + this.code, { reliable: true, serialization: 'json' }))
    })
    peer.on('error', (err) => {
      if (token !== this.token) return
      if (err.type === 'unavailable-id' && this.host && !this.everConnected) {
        this.code = roomCode()
        this.retry()
        return
      }
      if (err.type === 'peer-unavailable') fail('Invalid room or host offline. Check the code.')
      else if (!this.connected) fail('Room unavailable. Check your network and retry.')
    })
    peer.on('disconnected', () => {
      if (token === this.token && !this.connected) fail('Disconnected from the room service.')
    })
  }
  send(packet) {
    if (!this.connected || !this.conn?.open) return
    this.everConnected = true
    this.conn.send({ ...packet, seq: ++this.seq })
  }
  close() {
    this.token = null
    clearTimeout(this.timeout)
    clearInterval(this.pulse)
    this.connected = false
    this.conn?.close()
    this.peer?.destroy()
    this.conn = null
  }
  retry() {
    if (this.host && !this.peer?.destroyed && this.peer?.open && !this.conn) {
      this.failed = false
      this.onStatus('waiting')
      return
    }
    this.close()
    this.connect()
  }
}
