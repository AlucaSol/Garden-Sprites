const root = new URL('../assets/', import.meta.url)
export class AssetManager {
  entries = new Map()
  async load() {
    const read = async (folder) => {
      try {
        const r = await fetch(new URL(folder + '/manifest.json', root))
        if (!r.ok) throw Error(r.status)
        const manifest = await r.json()
        if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) throw Error('Invalid manifest')
        return manifest
      } catch (e) {
        console.warn('Could not load ' + folder + ' assets', e)
        return {}
      }
    }
    const [base, custom] = await Promise.all(['default', 'overrides'].map(read))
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
  }
  get(key) {
    if (!this.entries.has(key)) {
      console.warn('Using fallback for', key)
      const img = new Image()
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
    const { img, anchor, scale, forward, frames, fps = 8 } = this.get(key)
    if (!img.complete || !img.naturalWidth || alpha <= 0) return
    const sw = img.naturalWidth / frames
    const frame = frames === 1 ? 0 : Math.floor(performance.now() * 0.001 * fps) % frames
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle - (({ right: 1, down: 2, left: 3 }[forward] || 0) * Math.PI) / 2)
    ctx.globalAlpha *= Math.min(1, alpha)
    w *= scale
    h *= scale
    ctx.drawImage(img, sw * frame, 0, sw, img.naturalHeight, -w * anchor[0], -h * anchor[1], w, h)
    ctx.restore()
  }
}
