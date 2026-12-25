const root = new URL('../assets/', import.meta.url)
// Bodies and HUD portraits share the same Garden sprites, including overrides.
const sharedPlayer = (key) => key.startsWith('character.gardener.') || key.startsWith('ui.player.')
const turns = { right: 1, down: 2, left: 3 }
export class AssetManager {
  entries = new Map()
  revision = 0
  tilePixels = 64
  async load() {
    const read = async (folder) => {
      try {
        const r = await fetch(new URL(folder + '/manifest.json', root))
        if (!r.ok) throw Error(r.status)
        const manifest = await r.json()
        if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest))
          throw Error('Invalid manifest')
        return manifest
      } catch (e) {
        console.warn('Could not load ' + folder + ' assets', e)
        return {}
      }
    }
    const themes = ['himalaya', 'space', 'archipelago', 'pyramids', 'castle']
    const [base, custom, ...packs] = await Promise.all(['default', 'overrides', ...themes].map(read))
    for (const [i, pack] of packs.entries()) {
      const folder = themes[i]
      for (const [key, item] of Object.entries(pack)) {
        if (!sharedPlayer(key)) base[folder + '.' + key] = { ...item, src: '../' + folder + '/' + item.src }
      }
    }
    await Promise.all(
      [...new Set([...Object.keys(base), ...Object.keys(custom)])].map(async (key) => {
        for (const [folder, entry] of [
          ['overrides', custom[key]],
          ['default', base[key]],
        ]) {
          if (!entry) continue
          try {
            const data = { anchor: [0.5, 0.5], frames: 1, scale: 1, forward: 'up', ...base[key], ...entry }
            if (
              !entry.src ||
              !Array.isArray(data.anchor) ||
              data.anchor.length !== 2 ||
              !data.anchor.every(Number.isFinite) ||
              !Number.isFinite(data.scale) ||
              !Number.isInteger(data.frames) ||
              !(data.scale > 0) ||
              !(data.frames >= 1)
            )
              throw Error('Invalid metadata')
            const img = new Image()
            img.src = new URL(folder + '/' + entry.src, root)
            await img.decode()
            this.entries.set(key, { ...data, img })
            return
          } catch (e) {
            console.warn('Asset failed', folder, key, e)
          }
        }
        this.get(key)
      }),
    )
    this.garden = this.entries
    for (const name of themes) {
      const themed = (this[name] = new Map(this.garden))
      for (const [key, value] of this.garden) {
        if (!key.startsWith(name + '.')) continue
        const local = key.slice(name.length + 1)
        if (!sharedPlayer(local)) themed.set(local, value)
      }
    }
    this.revision++
    this.animatedTerrain = [...this.entries].some(
      ([key, item]) =>
        item.frames > 1 &&
        /^((himalaya|space|archipelago|pyramids|castle)\.)?(tile\.|wall\.|decor\.)/.test(key),
    )
  }
  useWorld(spec) {
    const pack = spec?.castle
      ? this.castle
      : spec?.pyramids
        ? this.pyramids
        : spec?.archipelago
          ? this.archipelago
          : spec?.space
            ? this.space
            : spec?.mountain
              ? this.himalaya
              : this.garden
    if (this.entries !== pack) {
      this.entries = pack
      this.revision++
    }
  }
  get(key) {
    if (!this.entries.has(key)) {
      console.warn('Using fallback for', key)
      const img = new Image()
      img.onload = () => this.revision++
      img.src =
        'data:image/svg+xml,' +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><circle cx="40" cy="40" r="37" fill="#ffe446"/><path d="M18 60Q7 12 67 13Q68 71 18 60" fill="#347330"/></svg>',
        )
      this.entries.set(key, { anchor: [0.5, 0.5], scale: 1, frames: 1, img })
    }
    return this.entries.get(key)
  }
  url(key) {
    return this.get(key).img.src
  }
  draw(ctx, key, x, y, w, h = w, angle = 0, alpha = 1) {
    const item = this.get(key)
    const { img, anchor, scale, forward, frames, fps = 8 } = item
    if (!img.complete || !img.naturalWidth || alpha <= 0) return
    // One oversampled bitmap per sprite, reused at every rotation. Size buckets
    // avoid re-rasterising the SVG for breathing, growth and hover animations.
    const size = Math.min(1024, 32 * Math.ceil((Math.max(w, h) * scale * this.tilePixels * 1.35) / 32))
    if (!item.bitmap || item.size < size) {
      const bitmap = document.createElement('canvas')
      const aspect = img.naturalWidth / frames / img.naturalHeight
      bitmap.width = Math.max(1, Math.ceil(size * Math.min(1, aspect))) * frames
      bitmap.height = Math.max(1, Math.ceil(size * Math.min(1, 1 / aspect)))
      bitmap.getContext('2d').drawImage(img, 0, 0, bitmap.width, bitmap.height)
      item.bitmap = bitmap
      item.size = size
    }
    const sw = item.bitmap.width / frames
    const frame = frames === 1 ? 0 : Math.floor(performance.now() * 0.001 * fps) % frames
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle - ((turns[forward] || 0) * Math.PI) / 2)
    ctx.globalAlpha *= Math.min(1, alpha)
    w *= scale
    h *= scale
    ctx.drawImage(item.bitmap, sw * frame, 0, sw, item.bitmap.height, -w * anchor[0], -h * anchor[1], w, h)
    ctx.restore()
  }
}
