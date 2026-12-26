import { AssetManager } from './assets.js'
import { AudioGarden } from './sound.js'
import { Renderer } from './render.js'
import { Controls } from './input.js'
import { Game } from './game.js'
import { fullscreen, screenRotation } from './device.js'
import {
  PYRAMIDS_END,
  ARCHIPELAGO_END,
  SPACE_END,
  HZ,
  LEVEL_COUNT,
  UNLOCK_ALL,
  LEVEL_NAMES,
} from './config.js'
import { Room, Replica, RemoteInput, snapshot, sanitize } from './network.js'
import {
  $,
  UI,
  load,
  save,
  btn,
  primary,
  back,
  img,
  stack,
  sliders,
  levelGrid,
  howTo,
  results,
  levelName,
  stamp,
} from './ui.js'

const assets = new AssetManager()
await assets.load()
const data = load(),
  audio = new AudioGarden(data),
  ui = new UI(assets),
  render = new Renderer($('canvas'), assets)
let game,
  room,
  debug = false,
  level = data.selected,
  roundId = 0,
  paused = false,
  guestReady = false,
  ready = false
let remote = new RemoteInput(),
  replica = new Replica(),
  lastRemote = 0,
  lastInput = '',
  lastSent = 0
const maxLevel = () => (debug || UNLOCK_ALL ? LEVEL_COUNT : data.unlocked)
const guest = () => room && !room.host
// Opt in on a particular device with ?perf=1. No timers or extra DOM in normal play.
const meter =
  new URLSearchParams(location.search).get('perf') === '1' ? document.createElement('output') : null
if (meter) {
  meter.style.cssText =
    'position:fixed;top:4px;left:4px;padding:6px;background:#163e32df;color:white;font:13px monospace;pointer-events:none'
  $('#garden').append(meter)
}
let frames = 0,
  elapsed = 0,
  simTime = 0,
  drawTime = 0,
  ticks = 0,
  lastUI = -1,
  lastMethod = ''
const controls = new Controls((code) => {
  if (code === 'Next' && ui.name === 'results' && !guest()) $('#panel [data-cmd=next]')?.click()
  if (code === 'Escape') {
    if (ui.name === 'play') pause()
    else if (ui.name === 'pause') resume()
    else if (ui.name === 'volume') showPause()
    else if (!game && ui.name !== 'home') home()
  }
  if (code === 'Space' && debug && game && !room && !paused) game.godMode()
})
function home() {
  if (
    room &&
    (game || room.connected) &&
    !confirm('Leave this online garden? The other gardener will be disconnected.')
  )
    return
  room?.close()
  room = null
  game = null
  assets.useWorld()
  controls.touch.clear()
  controls.enabled = false
  paused = false
  if (ui.name === 'results' || level > maxLevel()) level = data.selected
  ui.home(debug, data.master)
}
function panel(name, title, content, icon, wide = false) {
  controls.enabled = false
  ui.screen(name, (icon ? img(icon) : '') + '<h2>' + title + '</h2>' + content, !!game, wide)
}
function launch() {
  paused = false
  frames = elapsed = simTime = drawTime = ticks = 0
  lastUI = -1
  controls.enabled = true
  controls.keys.clear()
  controls.touch.clear()
  assets.useWorld(game.map.spec)
  ui.board(game, room, data.master, data.touch)
  ui.countdown(game)
  ui.update(game, room, controls.method, debug)
  render.render(game, 0.016, controls.method)
}
function newRound(n, count = 2, wins = [0, 0]) {
  if (guest()) return
  level = n
  roundId++
  game = new Game(n, count, wins)
  game.countdown = count === 2 ? 3 * HZ : 0 // Wait outside simulation time so scores and enemy timers start at GO.
  acc = 0
  prev = performance.now()
  remote.axes = [0, 0]
  launch()
  sync()
}
function sync() {
  if (room?.host && game) room.send(snapshot(game, roundId, paused))
}
function showPause() {
  paused = true
  panel(
    'pause',
    'Game paused',
    stack(
      (guest() ? '<p>Waiting for the host to resume.</p>' : primary('resume', 'Resume')) +
        btn('rotate', 'Rotate screen') +
        btn('volume', 'Settings') +
        (guest() ? '' : btn('restart', 'Restart Level')) +
        btn('home', 'Return to Menu'),
    ),
    'pause',
  )
}
function pause() {
  if (!game || game.finished || paused) return
  if (guest()) {
    room.send({ type: 'pause' })
    return
  }
  showPause()
  sync()
}
function resume() {
  if (guest()) return
  remote.axes = [0, 0]
  launch()
  sync()
}
function finish() {
  controls.enabled = false
  const n = game.map.n,
    duo = game.players.length > 1,
    key = (duo ? 'duo' : 'solo') + n
  const best = data.best[key] || {}
  const score = game.players[guest() ? 1 : 0].score
  data.best[key] = {
    score: Math.max(best.score ?? -Infinity, score),
    time: Math.min(best.time ?? Infinity, game.tick),
  }
  if (n === data.unlocked) data.unlocked = Math.min(LEVEL_COUNT, n + 1)
  if (n <= data.unlocked) data.selected = Math.min(LEVEL_COUNT, n + 1, data.unlocked)
  save(data)
  ui.screen('results', results(game, data.best[key], guest()), true, true)
}
function local() {
  panel(
    'local',
    'Local Garden',
    '<p>' +
      levelName(level) +
      '</p>' +
      (level > PYRAMIDS_END
        ? '<p>Follow the arrows through spinning walls. Duck into dungeon cells to dodge boulders. Watch for knights and flying bats.</p>'
        : level > ARCHIPELAGO_END
          ? '<p>Round plates fire matching spikes.' +
            (level % 2 === 0 ? ' Each press also swaps the raised and lowered arrow walls.' : '') +
            ' Watch for mummies waiting beside walls.</p>'
          : level > SPACE_END
            ? '<p>Turn the sandy paths green to open the treasure chest. Cross at low tide and wait on planks when the water rises.</p>'
            : '') +
      stack(primary('solo', 'One Player', 'solo') + btn('duo', 'Two Players', 'duo')) +
      (data.touch
        ? '<p>Touch the left pad for Gardener 1 and the right pad for Gardener 2.</p>'
        : '<p>WASD or controller · Arrow keys for Gardener 2</p>') +
      back(),
    'local',
  )
}
function levels(world = level) {
  if (typeof world !== 'number') world = level
  const best = data.best['solo' + level]
  panel(
    'levels',
    'Level Select',
    `<p>Selected · ${levelName(level)}${best ? ' · Best ' + best.score + ' · ' + stamp(best.time) : ''}</p>` +
      levelGrid(maxLevel(), level, world) +
      (world > maxLevel() ? '<p>Complete the previous worlds to unlock these levels.</p>' : '') +
      `<div class="buttons">${primary('local', 'Local Garden')}${btn('online', 'Online Garden')}</div>` +
      back(),
    'levels',
    true,
  )
}
function online() {
  panel(
    'online',
    'Online Garden',
    '<p>Play together from two devices.</p>' +
      stack(primary('host', 'Host Room') + btn('join', 'Join Room')) +
      back(),
    'online',
  )
}
function connect(host, code) {
  ready = guestReady = false
  // Round IDs belong to a room. A new host can start at the same ID as the last one.
  replica = new Replica()
  room = new Room(host, code, status, receive)
}
function lobby(message) {
  const host = room.host
  const options = LEVEL_NAMES.slice(0, maxLevel())
    .map((s, i) => `<option value="${i + 1}" ${level === i + 1 ? 'selected' : ''}>${i + 1} · ${s}</option>`)
    .join('')
  const pick =
    host && !game
      ? `<select id="pick" aria-label="Starting level" ${ready ? 'disabled' : ''}>${options}</select>`
      : '<p>' + levelName(level) + '</p>'
  const code = `<div id="code" class="code">${room.code}</div>${host ? back('copy', 'Copy') : ''}`
  const state =
    message ||
    (!room.connected
      ? 'Waiting for a gardener…'
      : guestReady
        ? 'Your partner is ready!'
        : 'Connected · Two gardeners')
  panel(
    'lobby',
    host ? 'Host Room' : 'Join Room',
    code +
      '<p>' +
      state +
      '</p>' +
      pick +
      (room.connected ? stack(primary('ready', ready ? 'Ready · Cancel' : 'Ready')) : '') +
      back('home', 'Return to Menu'),
    'online',
  )
}
function status(state, text) {
  if (state === 'connecting') {
    panel(
      'connecting',
      'Connecting…',
      '<p>Opening a garden room.</p>' + back('home', 'Return to Menu'),
      'online',
    )
  } else if (state === 'waiting') lobby()
  else if (state === 'error') {
    paused = true
    ready = guestReady = false
    panel(
      'lost',
      game ? 'Connection lost' : 'Room unavailable',
      `<p>${text}</p>` +
        stack(
          primary('retry', 'Retry') +
            (!game && guest() ? btn('join', 'Change Code') : '') +
            btn('home', 'Return to Menu'),
        ),
      'online',
    )
  } else if (state === 'connected') {
    remote = new RemoteInput()
    replica.seq = -1
    lastInput = ''
    if (room.host && game) {
      paused = true
      showPause()
      sync()
    } else {
      lobby()
      if (room.host) room.send({ type: 'level', n: level })
    }
  }
}
function checkReady() {
  if (room.host && ready && guestReady) newRound(level)
  else lobby()
}
function receive(msg) {
  if (msg.type === 'ready' && !game) {
    guestReady = msg.value === true
    checkReady()
    return
  }
  if (room.host) {
    // Strict allowlist. No client-controlled object is ever merged into the world.
    if (!game || game.finished) return
    if (msg.type === 'input' && remote.accept(msg)) lastRemote = performance.now()
    if (msg.type === 'pause' && !paused) pause()
    return
  }
  if (msg.type === 'level' && !game && Number.isInteger(msg.n) && msg.n >= 1 && msg.n <= LEVEL_COUNT) {
    level = msg.n
    ready = false
    lobby()
    return
  }
  if (msg.type === 'events' && msg.roundId === replica.roundId && Array.isArray(msg.events)) {
    present(msg.events)
    return
  }
  if (msg.type !== 'state' || !replica.accept(msg)) return
  const changed = game !== replica.game
  game = replica.game
  if (game.finished) {
    if (ui.name !== 'results') finish()
    return
  }
  if (msg.paused) {
    if (changed || ui.name === 'lobby') launch()
    showPause()
  } else if (changed || paused || ui.name !== 'play') launch()
}
function present(events) {
  for (const ev of events) {
    audio.play(ev[0])
    render.burst(ev)
  }
}
function changeLevel(n) {
  level = n
  if (n <= data.unlocked) {
    data.selected = n
    save(data)
  }
}
function refit() {
  controls.touch.clear()
  // Active play renders every frame. Redraw the frozen board behind a menu too.
  if (game && (paused || game.finished)) render.render(game, 0, controls.method)
}
const rotate = screenRotation(refit)
const actions = {
  rotate,
  home,
  local,
  online,
  levels,
  pause,
  resume,
  fullscreen,
  world: (el) => {
    levels(Number(el.dataset.value))
  },
  level: (el) => {
    if (Number(el.dataset.value) > maxLevel()) return
    changeLevel(Number(el.dataset.value))
    levels()
  },
  settings: () => panel('settings', 'Settings', sliders(data) + back(), 'settings'),
  help: () => panel('help', 'How to Play', howTo(), 'help', true),
  volume: () => panel('volume', 'Settings', sliders(data) + back('pauseMenu'), 'sound'),
  pauseMenu: showPause,
  solo: () => newRound(level, 1),
  duo: () => newRound(level),
  next: () => newRound(game.map.n + 1, game.players.length, game.wins),
  restart: () => newRound(game.map.n, game.players.length, game.wins),
  debug: () => {
    debug = !debug
    if (level > maxLevel()) level = data.unlocked
    home()
  },
  mute: () => {
    if (data.master) data.previous = data.master
    data.master = data.master ? 0 : data.previous || 65
    audio.mix()
    save(data)
    home()
  },
  host: () => connect(true),
  join: () => {
    room?.close()
    room = null
    panel(
      'join',
      'Join Room',
      `<p>Enter the six-character code from your host.</p>
      <form><input class="code" id="join" aria-label="Room code" autocomplete="off" placeholder="ABC234">
      <p id="message"></p>${primary('connect', 'Connect', null).replace('class="btn', 'class="center btn')}</form>` +
        back('online'),
      'online',
    )
    $('#join').focus()
  },
  connect: () => {
    const code = sanitize($('#join').value)
    if (code.length !== 6) {
      $('#message').textContent = 'Invalid room code. Use six letters or digits without I, O, 0 or 1.'
      return
    }
    connect(false, code)
  },
  ready: () => {
    ready = !ready
    room.send({ type: 'ready', value: ready })
    checkReady()
  },
  copy: async (el) => {
    try {
      await navigator.clipboard.writeText(room.code)
      el.textContent = 'Copied!'
    } catch (e) {
      console.warn('Clipboard unavailable', e)
      const range = document.createRange()
      range.selectNodeContents($('#code'))
      const sel = getSelection()
      sel.removeAllRanges()
      sel.addRange(range)
      el.textContent = 'Press Ctrl+C to copy'
    }
  },
  retry: () => room.retry(),
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('button[data-cmd]')
  if (!el) return
  e.preventDefault()
  audio.enable()
  audio.play('menu')
  actions[el.dataset.cmd](el)
})
document.addEventListener('submit', (e) => {
  e.preventDefault()
  actions.connect()
})
document.addEventListener('input', ({ target: el }) => {
  if (el.id === 'join') el.value = sanitize(el.value)
  if (el.id === 'pick') {
    changeLevel(Number(el.value))
    guestReady = false
    room.send({ type: 'level', n: level })
    lobby()
  }
  if (el.id === 'touch') {
    data.touch = el.checked
    save(data)
  }
  if (el.dataset.volume) {
    data[el.dataset.volume] = Number(el.value)
    if (el.nextElementSibling) el.nextElementSibling.value = el.value
    audio.mix()
    save(data)
  }
})
document.addEventListener('visibilitychange', () => {
  prev = performance.now()
  if (document.hidden && !room && game && !paused) pause()
})
let prev = performance.now(),
  acc = 0
function frame(now) {
  // Catch up transient slow frames at the original 30 Hz, without replaying
  // minutes of elapsed time after the device wakes from sleep.
  const dt = Math.max(0, Math.min(1, (now - prev) / 1000))
  prev = now
  if (game && !paused && !game.finished && ui.name === 'play') {
    const axes = controls.read(!!room)
    if (guest()) {
      const [x, y] = axes[0].map((v) => Math.round(v * 100))
      const key = x + ',' + y
      if (lastInput !== key || now - lastSent > 240) {
        room.send({ type: 'input', x, y })
        lastSent = now
        lastInput = key
      }
    } else {
      acc += dt
      while (acc >= 1 / HZ && !game.finished) {
        acc -= 1 / HZ
        if (game.countdown > 0) {
          game.countdown--
          if (room && game.countdown % 2 === 0) sync()
          continue
        }
        if (room) axes[1] = now - lastRemote < 1000 ? remote.axes : [0, 0]
        const before = meter && performance.now()
        game.step(axes)
        if (meter) {
          simTime += performance.now() - before
          ticks++
        }
        present(game.events)
        if (room) {
          const important = game.events.filter((e) => e[0] !== 'step')
          if (important.length) room.send({ type: 'events', roundId, events: important })
          if (important.length || game.tick % 2 === 0 || game.finished) sync()
        }
      }
    }
    const start = meter && performance.now()
    ui.countdown(game)
    render.render(game, dt, controls.method)
    if (meter) {
      drawTime += performance.now() - start
      frames++
      elapsed += dt
      if (elapsed >= 1) {
        meter.textContent =
          (frames / elapsed).toFixed(1) +
          ' FPS · ' +
          ((1000 * elapsed) / frames).toFixed(1) +
          ' ms/frame · draw ' +
          (drawTime / frames).toFixed(2) +
          ' ms' +
          (ticks ? ' · sim ' + (simTime / ticks).toFixed(2) + ' ms/tick' : ' · guest')
        frames = elapsed = simTime = drawTime = ticks = 0
      }
    }
    if (game.tick !== lastUI || lastMethod !== controls.method) {
      ui.update(game, room, controls.method, debug && !room)
      lastUI = game.tick
      lastMethod = controls.method
    }
    if (game.finished) finish()
  } else acc = 0
  requestAnimationFrame(frame)
}
home()
requestAnimationFrame(frame)
