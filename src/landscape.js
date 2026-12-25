import { buildCoast, waves } from './coast.js'
import { adjacent, active } from './grid.js'
import { BLUE, PINK } from './gardeners.js'

const flowers = ['decor.flower.yellow', 'decor.flower.blue', 'decor.flower.pink']
const playerFlowers = { [PINK]: 'decor.flower.pink', [BLUE]: 'decor.flower.blue' }
const GROW_TICKS = 8

function pathKey(m, cell, grass) {
  const key = grass ? 'tile.path.grass' : 'tile.path.dirt'
  const variant =
    (m.spec.mountain || m.spec.space || m.spec.archipelago || m.temple || m.castle) &&
    (cell.i * 17 + cell.x * cell.y + m.seed) % 4
  return variant ? key + '.' + variant : key
}
// The backing canvas uses the world transform so scenery needs one unscaled blit.
export class Landscape {
  constructor(assets) {
    this.assets = assets
    this.canvas = document.createElement('canvas')
    this.ctx = this.canvas.getContext('2d', { alpha: false })
    this.draw = assets.draw.bind(assets, this.ctx)
  }
  build(m, world) {
    const c = this.ctx,
      u = world.unit
    if (this.canvas.width !== world.canvas.width || this.canvas.height !== world.canvas.height) {
      this.canvas.width = world.canvas.width
      this.canvas.height = world.canvas.height
    }
    c.setTransform(world.ctx.getTransform())
    this.map = m
    this.revision = m.revision
    this.assetRevision = this.assets.revision
    this.decor = []
    this.walls = []
    this.blooms = []
    this.sharedReady = false
    this.pending = []
    this.terrain = new Uint8Array(m.cells.length)
    const cols = Math.ceil(this.canvas.width / u / 2),
      rows = Math.ceil(this.canvas.height / u / 2)
    if (m.castle) {
      c.fillStyle = '#101729'
      c.fillRect(-cols, -rows, cols * 3, rows * 3)
      for (let y = (m.h >> 1) - rows; y <= (m.h >> 1) + rows; y++)
        for (let x = (m.w >> 1) - cols; x <= (m.w >> 1) + cols; x++) {
          if (x < 0 || x >= m.w || y < 0 || y >= m.h) this.draw('tile.lawn', x, y, 1.03)
        }
      for (const tile of m.cells) {
        const { x, y, i } = tile
        if (!tile.wall) this.draw(pathKey(m, tile, !tile.required && !tile.gate), x, y, 1.035)
        else {
          const rim = tile.edges.length < 4
          const angle = y === 0 ? 0 : y === m.h - 1 ? Math.PI : x === 0 ? -Math.PI / 2 : Math.PI / 2
          const key = tile.object
            ? 'wall.' + tile.object
            : rim
              ? 'wall.rim'
              : 'wall.block.' + ((i * 31 + x * y + m.seed) % 4)
          this.draw(key, x, y, 1.025, 1.025, rim ? angle : 0)
          if (!tile.object && rim && y % (m.h - 1) === 0 && (x === 4 || x === m.w - 5))
            this.draw('decor.banner', x, y, 0.94)
        }
      }
      this.count = 0
      return
    }
    if (m.tide) {
      buildCoast(this, m, cols, rows, pathKey)
      this.count = 0
      return
    }
    for (let y = (m.h >> 1) - rows; y <= (m.h >> 1) + rows; y++)
      for (let x = (m.w >> 1) - cols; x <= (m.w >> 1) + cols; x++) {
        const cell = x >= 0 && x < m.w && y >= 0 && y < m.h ? m.cells[y * m.w + x] : null
        if (!cell || cell.lawn) {
          this.draw('tile.lawn', x, y, 1.03)
          const v = Math.abs(x * 157 + y * 269 + x * y * 13 + 17 * y * y)
          if (v % 5 === 2 || (cell && v % 7 === 0))
            this.decor.push({
              key: m.temple
                ? 'decor.star'
                : m.spec.space
                  ? v % 13 === 0
                    ? 'decor.planet'
                    : 'decor.star'
                  : flowers[v % 3],
              x: x + ((v % 8) - 4) * 0.07,
              y: y + ((v % 11) - 5) * 0.044,
              v,
            })
        } else if (cell.wall) {
          c.fillStyle = m.temple
            ? '#592b25'
            : m.spec.space
              ? '#161137'
              : m.spec.mountain
                ? '#bed1ed'
                : '#467f39'
          c.fillRect(x - 0.51, y - 0.51, 1.02, 1.02)
          const i = cell.i,
            sides = adjacent(m, i).filter((j) => m.cells[j].wall && !m.cells[j].lawn)
          const shape = m.spec.space
            ? ['corner', 'end', 'straight', 'junction'][(i * 31 + y * x * 5 + m.seed) % 4]
            : sides.length === 2
              ? sides[0] + sides[1] === 2 * i
                ? 'straight'
                : 'corner'
              : sides.length > 2
                ? 'junction'
                : 'end'
          this.walls.push({
            x,
            y,
            i,
            key:
              (m.temple || m.spec.space) && cell.edges.length < 4
                ? 'wall.rim'
                : m.temple
                  ? (i * 7 + m.seed) % 11 === 2
                    ? 'wall.seal'
                    : 'wall.hedge.' +
                      ['corner', 'straight', 'corner', 'straight', 'end', 'junction'][
                        (i * 11 + x * y + m.seed) % 6
                      ]
                  : 'wall.hedge.' + shape,
          })
        } else this.draw(pathKey(m, cell, !cell.required && !cell.gate), x, y, 1.035)
      }
    if (m.temple) {
      this.draw('decor.horizon', m.w / 2 - 0.5, -1.28, 9, 1.6)
      this.draw('decor.wings', m.w / 2 - 0.5, m.h + 0.19, 4, 0.97)
    }
    if (m.spec.space) {
      this.draw('decor.planet', 3, -1.25, 1.45, 1.45, -0.12)
      this.draw('decor.planet', m.w - 4, m.h + 0.17, 1.08, 1.08, 0.16)
    }
    if (m.n === 1) this.draw('decor.pond', 5.29, 7.83, 2.96, 1.2)
    for (const cell of this.walls) this.staticHedge(cell)
    this.count = 0
  }
  staticHedge(cell) {
    if (this.map.temple) {
      this.draw(cell.key, cell.x, cell.y, 1.015)
      return
    }
    const c = this.ctx
    c.fillStyle = this.map.spec.mountain ? '#23366245' : '#3f412750'
    c.beginPath()
    c.ellipse(cell.x, cell.y + 0.098, 0.55, 0.536, 0, 0, 2 * Math.PI)
    c.fill()
    this.hedge(this.draw, cell, 0)
  }
  hedge(draw, { key, x, y, i }, angle) {
    draw(key, x + angle, y - 0.025, 1.075, 1.11, angle)
    if (!this.map.spec.space && (i % 11 === 4 || i % 17 === 5))
      draw(flowers[i % 3], x + 0.16, y - 0.12, 0.43, 0.43, angle * 4)
  }
  // Both gardeners earned half credit. Cache one split bloom using the
  // current asset pack so each shared flower still takes one draw per frame.
  prepareSharedFlower() {
    const canvas = (this.sharedFlower ??= document.createElement('canvas'))
    canvas.width = canvas.height = 200
    const c = canvas.getContext('2d')
    c.setTransform(200, 0, 0, 200, 100, 100)
    for (const colour of [PINK, BLUE]) {
      c.save()
      c.beginPath()
      c.rect(colour === PINK ? -0.5 : 0, -0.5, 0.5, 1)
      c.clip()
      this.assets.draw(c, playerFlowers[colour], 0, 0, 0.32)
      c.restore()
    }
    this.sharedReady = true
  }
  grow(cell, paired) {
    const c = this.ctx
    this.terrain[cell.i] = 2
    if (cell.i % 3 === 1 && !((this.map.temple || this.map.castle) && cell.object)) {
      const shared = paired && cell.growers === (PINK | BLUE)
      if (shared && !this.sharedReady) this.prepareSharedFlower()
      const key = shared ? null : paired ? playerFlowers[cell.growers] : flowers[(cell.i % 5) % 3]
      this.blooms.push({ cell, key })
    }
    // Preserve overhanging leaves and shadows at the newly painted edges.
    c.save()
    c.beginPath()
    c.rect(cell.x - 0.5075, cell.y - 0.5075, 1.015, 1.015)
    c.clip()
    this.draw(pathKey(this.map, cell, true), cell.x, cell.y, 1.015)
    for (const wall of this.walls)
      if (Math.abs(wall.x - cell.x) <= 1 && Math.abs(wall.y - cell.y) <= 1) this.staticHedge(wall)
    c.restore()
  }
  paint(g, world, t) {
    const { map: m } = g,
      { ctx: c, paint: draw, canvas } = world
    const anim = this.assets.animatedTerrain ? g.tick : 0
    if (
      this.map !== m ||
      (!m.logs && !m.tide && !m.temple && this.revision !== m.revision) ||
      this.assetRevision !== this.assets.revision ||
      this.canvas.width !== canvas.width ||
      this.canvas.height !== canvas.height ||
      this.count > g.grown ||
      this.anim !== anim
    ) {
      this.build(m, world)
      this.anim = anim
    }
    // Works for both local growth and guest snapshots that skip several ticks.
    if (this.count !== g.grown) {
      for (const cell of m.cells)
        if (cell.grown && !this.terrain[cell.i]) {
          this.pending.push(cell)
          this.terrain[cell.i] = 1
        }
      this.count = g.grown
    }
    // After a resize or asset reload the scan is in cell order, not age order.
    for (let i = this.pending.length - 1; i >= 0; i--) {
      if (g.tick - this.pending[i].since < GROW_TICKS) continue
      this.grow(this.pending[i], g.players.length === 2)
      this.pending.splice(i, 1)
    }
    c.save()
    c.resetTransform()
    c.drawImage(this.canvas, 0, 0)
    c.restore()
    if (m.tide) waves(this, world, t)
    for (const cell of this.pending) {
      c.save()
      c.beginPath()
      c.arc(cell.x, cell.y, 0.13 + (g.tick - cell.since) * 0.08, 0, 2 * Math.PI)
      c.clip()
      draw(pathKey(m, cell, true), cell.x, cell.y, 1.02)
      c.restore()
    }
    for (const f of this.decor) draw(f.key, f.x, f.y, 0.46, 0.46, Math.sin(t + f.v) * 0.13)
    const near = (cell) => {
      for (const a of g.actors)
        if (active(a) && (cell.x - a.x) ** 2 + (cell.y - a.y) ** 2 < 1.07 ** 2) return true
      return false
    }
    for (const { cell, key } of this.blooms) {
      const x = cell.x + 0.28,
        y = cell.y - 0.25
      const angle = near(cell) ? 0.35 : Math.sin(t + cell.i) * 0.085
      if (key) draw(key, x, y, 0.32, 0.32, angle)
      else {
        c.save()
        c.translate(x, y)
        c.rotate(angle)
        c.drawImage(this.sharedFlower, -0.5, -0.5, 1, 1)
        c.restore()
      }
    }
    if (!m.temple)
      for (const cell of this.walls) if (near(cell)) this.hedge(draw, cell, Math.sin(t * 21 + cell.i) * 0.027)
  }
}
