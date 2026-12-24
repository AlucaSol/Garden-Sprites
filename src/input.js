import { TouchPads } from './device.js'
export class Controls {
  keys = new Set()
  method = 'WASD'
  constructor(onCommand) {
    this.touch = new TouchPads(document.querySelector('#pads'))
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input:not([type=range]), select')) return
      if (
        e.code === 'Space' &&
        document.querySelector('#panel [data-cmd=next]') &&
        !document.querySelector('#menu').hidden
      ) {
        e.preventDefault()
        if (!e.repeat) onCommand('Next')
        return
      }
      if (!this.enabled && e.code !== 'Escape') return
      if (
        ![
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowUp',
          'ArrowLeft',
          'ArrowDown',
          'ArrowRight',
          'Escape',
          'Space',
        ].includes(e.code)
      )
        return
      e.preventDefault()
      this.keys.add(e.code)
      if (!e.repeat) onCommand(e.code)
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    window.addEventListener('blur', () => this.keys.clear())
  }
  read(online = false) {
    const pad = Array.from(navigator.getGamepads?.() || []).find((p) => p?.connected)
    const down = (k) => Number(this.keys.has(k))
    const arrows = [down('ArrowRight') - down('ArrowLeft'), down('ArrowDown') - down('ArrowUp')]
    const wasd = [down('KeyD') - down('KeyA'), down('KeyS') - down('KeyW')]
    const button = (i) => Number(!!pad?.buttons[i]?.pressed)
    const stick = (i) => (Math.abs(pad?.axes[i]) > 0.24 ? pad.axes[i] : 0)
    const axes = [button(15) - button(14) || stick(0), button(13) - button(12) || stick(1)]
    const [left, right] = this.touch.axes
    if (left[0] || left[1]) {
      this.method = 'Touch'
      return online ? [left] : [left, right[0] || right[1] ? right : arrows]
    }
    if (this.method === 'Touch') this.method = 'WASD'
    if (!online) {
      this.method = pad ? 'Controller' : 'WASD'
      return [pad ? axes : wasd, right[0] || right[1] ? right : arrows]
    }
    if (axes.some(Boolean)) this.method = 'Controller'
    else if (arrows.some(Boolean)) this.method = 'Arrows'
    else if (wasd.some(Boolean) || (!pad && this.method === 'Controller')) this.method = 'WASD'
    return [this.method === 'Controller' ? axes : this.method === 'Arrows' ? arrows : wasd]
  }
}
