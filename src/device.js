export function tablet(
  nav = navigator,
  screenSize = screen,
  coarse = globalThis.matchMedia?.('(pointer: coarse)').matches,
) {
  const ua = nav.userAgent || ''
  return (
    /iPad|Tablet|PlayBook|Silk/i.test(ua) ||
    (nav.maxTouchPoints > 0 &&
      ((nav.maxTouchPoints > 1 && /Macintosh/i.test(ua)) ||
        /Android(?!.*Mobile)/i.test(ua) ||
        (Math.min(screenSize.width, screenSize.height) >= 600 && coarse)))
  )
}

// Follow the browser's viewport by default. If the OS holds it in one
// orientation, turn the whole game locally until the viewport turns again.
export function screenRotation(onChange, viewport = window) {
  const classes = viewport.document.documentElement.classList
  const landscape = () => viewport.innerWidth > viewport.innerHeight
  let wasLandscape = landscape()
  viewport.addEventListener('resize', () => {
    // Browser toolbars can resize the window without changing orientation.
    const current = landscape()
    if (current !== wasLandscape) classes.remove('turned')
    wasLandscape = current
    onChange()
  })
  return () => {
    classes.toggle('turned')
    onChange()
  }
}

export async function fullscreen(el) {
  const root = document.documentElement
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement)
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document)
    else await (root.requestFullscreen || root.webkitRequestFullscreen).call(root)
  } catch {
    const note = document.createElement('span')
    note.className = 'screen-note'
    note.role = 'status'
    note.textContent = 'Fullscreen unavailable on this device'
    el.parentElement?.querySelector('.screen-note')?.remove()
    el.after(note)
    setTimeout(() => note.remove(), 2500)
  }
}

export function padMarkup(count, room) {
  const ids = room ? [room.host ? 0 : 1] : count === 2 ? [0, 1] : [0]
  return ids
    .map(
      (
        id,
      ) => `<div class="pad pad-${id}" data-pad="${room ? 0 : id}" aria-label="Gardener ${id + 1} directions">
    ${['Up', 'Left', 'Right', 'Down'].map((name, i) => `<button tabindex="-1" aria-label="${name}" data-dir="${i}"><svg viewBox="0 0 32 32"><path d="M4 20L16 7 28 20 23 25 16 17 9 25Z" fill="currentColor"/></svg></button>`).join('')}
    </div>`,
    )
    .join('')
}

// Each finger stays assigned to its own pad. Capture lets it slide off a key
// or change direction without leaving a stuck input on release.
export class TouchPads {
  pointers = new Map()
  axes = [
    [0, 0],
    [0, 0],
  ]
  constructor(layer) {
    this.layer = layer
    const track = (e) => {
      const pad = this.pointers.get(e.pointerId)?.pad || e.target.closest('[data-pad]')
      if (!pad) return
      if (e.type === 'pointerdown') {
        e.preventDefault()
        pad.setPointerCapture(e.pointerId)
      } else if (!this.pointers.has(e.pointerId)) return
      const key = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-dir]')
      this.pointers.set(e.pointerId, { pad, key: key && pad.contains(key) ? key : null })
      this.update()
    }
    layer.addEventListener('pointerdown', track)
    layer.addEventListener('pointermove', track)
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      layer.addEventListener(type, (e) => {
        if (this.pointers.delete(e.pointerId)) this.update()
      })
    window.addEventListener('blur', () => this.clear())
  }
  update() {
    for (const a of this.axes) a.fill(0)
    for (const key of this.layer.querySelectorAll('.pressed')) key.classList.remove('pressed')
    for (const { pad, key } of this.pointers.values()) {
      if (!key || key.classList.contains('pressed')) continue
      key.classList.add('pressed')
      const d = Number(key.dataset.dir)
      this.axes[pad.dataset.pad][d === 1 || d === 2 ? 0 : 1] += d < 2 ? -1 : 1
    }
  }
  clear() {
    this.pointers.clear()
    this.update()
  }
}
