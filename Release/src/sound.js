// frequency in Hz, end frequency, envelope length, timbre, optional chord
export const sounds = {
  step: [140, 64, 0.075, 'noise'],
  growth: [390, 660, 0.12, 'sine'],
  flower: [880, 1250, 0.14, 'sine'],
  water: [230, 810, 0.48, 'triangle', [1, 1.25, 1.5]],
  flow: [410, 230, 0.28, 'noise'],
  log: [148, 69, 0.33, 'triangle'],
  bump: [110, 65, 0.13, 'triangle'],
  alert: [310, 390, 0.15, 'triangle', [1, 1.2]],
  catch: [500, 117, 0.48, 'triangle', [1, 0.8, 0.67]],
  respawn: [330, 680, 0.3, 'sine', [1, 1.5]],
  bloom: [392, 420, 0.58, 'sine', [1, 1.25, 1.5, 2, 2.5]],
  complete: [523, 523, 0.5, 'triangle', [1, 1.25, 1.5, 2]],
  menu: [530, 740, 0.095, 'sine'],
  scent: [740, 1100, 0.42, 'sine', [1, 1.25, 1.5]],
  tunnel: [330, 120, 0.3, 'sine'],
  shake: [285, 130, 0.15, 'noise'],
}
export class AudioGarden {
  constructor(settings) {
    this.settings = settings
  }
  enable() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext())
      this.master = c.createGain()
      this.master.connect(c.destination)
      this.music = c.createGain()
      this.music.connect(this.master)
      this.effects = c.createGain()
      this.effects.connect(this.master)
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      this.mix()
      let beat = 0
      const notes = [
        392, 0, 494, 587, 0, 494, 0, 330, 440, 0, 523, 659, 0, 587, 494, 0, 330, 392, 0, 494, 587, 0, 0, 494,
        440, 0, 392, 330, 294, 0, 0, 0,
      ]
      setInterval(() => {
        if (c.state !== 'running' || document.hidden) return
        const n = notes[beat++ % notes.length]
        if (n) this.note([n, n, 1.45, 'sine'], this.music, 0, 0.095)
      }, 440)
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(console.warn)
  }
  mix() {
    if (!this.ctx) return
    for (const key of ['master', 'music', 'effects'])
      this[key].gain.setTargetAtTime(this.settings[key] / 100, this.ctx.currentTime, 0.018)
  }
  play(key) {
    if (!this.ctx || !sounds[key]) return
    const [a, b, d, t, chord = [1]] = sounds[key]
    chord.forEach((v, i) =>
      this.note([a * v, b * v, d, t], this.effects, i * 0.102, key === 'step' ? 0.035 : 0.15),
    )
  }
  note([a, b, d, t], bus, delay, volume) {
    const c = this.ctx,
      start = c.currentTime + delay,
      g = c.createGain()
    let s
    if (t === 'noise') {
      s = c.createBufferSource()
      s.buffer = this.noise
      const filter = c.createBiquadFilter()
      filter.frequency.value = a * 4
      s.connect(filter)
      filter.connect(g)
    } else {
      s = c.createOscillator()
      s.type = t
      s.frequency.setValueAtTime(a, start)
      s.frequency.exponentialRampToValueAtTime(b, start + d)
      s.connect(g)
    }
    g.connect(bus)
    g.gain.setValueAtTime(0.0001, start)
    g.gain.linearRampToValueAtTime(volume, start + 0.016)
    g.gain.exponentialRampToValueAtTime(0.0001, start + d)
    s.start(start)
    s.stop(start + d + 0.01)
  }
}
