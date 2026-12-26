import { tablet, padMarkup } from './device.js'
import {
  PYRAMIDS_END,
  ARCHIPELAGO_END,
  SPACE_END,
  LEVEL_COUNT,
  HIMALAYA_END,
  GARDEN_LEVELS,
  LEVEL_NAMES,
  HZ,
  SCORE,
} from './config.js'

export const $ = (q) => document.querySelector(q)
export const stamp = (ticks) =>
  Math.floor(ticks / HZ / 60) +
  ':' +
  (Math.floor(ticks / HZ) % 60).toString().padStart(2, '0') +
  '.' +
  Math.floor((ticks % HZ) / 3)
export const levelName = (n) =>
  (n > PYRAMIDS_END
    ? 'Castle · '
    : n > ARCHIPELAGO_END
      ? 'Pyramids · '
      : n > SPACE_END
        ? 'Archipelago · '
        : n > HIMALAYA_END
          ? 'Outer Space · '
          : n > GARDEN_LEVELS
            ? 'Himalayas · '
            : 'Level ') +
  n +
  ' · ' +
  LEVEL_NAMES[n - 1]
export function save(data) {
  try {
    localStorage.setItem('garden.sprites.1', JSON.stringify(data))
  } catch (e) {
    console.warn('Progress could not be saved', e)
  }
}
export function restoreProgress(old, touch) {
  const initial = { worlds: 6, touch, master: 65, effects: 75, music: 22, unlocked: 1, best: {}, selected: 1 }
  const data = { ...initial, ...old }
  if (!old?.worlds && data.unlocked === GARDEN_LEVELS && (data.best.solo30 || data.best.duo30))
    data.unlocked++
  if ((old?.worlds ?? 1) < 3 && data.unlocked === HIMALAYA_END && (data.best.solo60 || data.best.duo60))
    data.unlocked++
  if ((old?.worlds ?? 1) < 4 && data.unlocked === SPACE_END && (data.best.solo90 || data.best.duo90))
    data.unlocked++
  if ((old?.worlds ?? 1) < 5 && data.unlocked === ARCHIPELAGO_END && (data.best.solo120 || data.best.duo120))
    data.unlocked++
  if ((old?.worlds ?? 1) < 6 && data.unlocked === PYRAMIDS_END && (data.best.solo150 || data.best.duo150))
    data.unlocked++
  data.worlds = 6
  return data
}
export function load() {
  const touch = !!tablet()
  try {
    return restoreProgress(JSON.parse(localStorage.getItem('garden.sprites.1')), touch)
  } catch (e) {
    console.warn('Using new garden', e)
    return restoreProgress(null, touch)
  }
}
export const btn = (cmd, title, icon, extra = '') =>
  `<button class="btn ${extra}" data-cmd="${cmd}">${icon ? img(icon) : ''}${title}</button>`
export const back = (cmd = 'home', label = 'Back') =>
  `<button class="back" data-cmd="${cmd}">${label}</button>`
export const img = (key, alt = '') => `<img data-img="${key.includes('.') ? key : 'ui.' + key}" alt="${alt}">`
export const stack = (html) => `<div class="stack">${html}</div>`
export const primary = (cmd, label, icon) => btn(cmd, label, icon, 'primary')
export function sliders(data) {
  return (
    ['master', 'music', 'effects']
      .map(
        (key) => `<label>${key[0].toUpperCase() + key.slice(1)}
    <input data-volume="${key}" type="range" min="0" max="100" value="${data[key]}"><output>${data[key]}</output></label>`,
      )
      .join('') +
    `<label class="touch-toggle">On-screen controls<input type="checkbox" id="touch" ${data.touch ? 'checked' : ''}></label>`
  )
}
export function levelGrid(max, level, world = level) {
  const worlds = [
    ['Garden', 0, ''],
    ['Himalayas', GARDEN_LEVELS, 'mountains'],
    ['Outer Space', HIMALAYA_END, 'cosmos'],
    ['Archipelago', SPACE_END, 'isles'],
    ['Pyramids', ARCHIPELAGO_END, 'temples'],
    ['Castle', PYRAMIDS_END, 'castles'],
  ]
  const index = worlds.filter(([, offset]) => world > offset).length - 1
  const [, start, style] = worlds[index]
  const tabs =
    `<div class="worlds">${worlds
          .map(
            ([label, offset], i) =>
              `<button data-cmd="world" data-value="${offset + 1}" aria-label="${label}${max <= offset ? ', locked' : ''}" aria-pressed="${index === i}">${label}${max <= offset ? '<span aria-hidden="true"> &#128274;</span>' : ''}</button>`,
          )
          .join('')}</div>`
  const end = start + 30
  return (
    tabs +
    `<div class="levels ${style}">${LEVEL_NAMES.slice(start, end)
      .map((name, i) => {
        const n = start + i + 1
        return `<button class="level ${n === level ? 'chosen' : ''}" data-cmd="level" data-value="${n}" title="${name}${n > max ? ' · Locked' : ''}" aria-label="Level ${n}, ${name}${n > max ? ', locked' : ''}" ${n > max ? 'disabled' : ''}><span>${n}</span>${n > max ? '<img class="level-lock" src="./assets/level-lock.svg" alt="" aria-hidden="true">' : ''}</button>`
      })
      .join('')}</div>`
  )
}
export function howTo() {
  const rows = [
    [
      'character.gardener.one.body', // Shared across all worlds
      'Move with <b>WASD</b> or the first controller. Use the <b>arrow keys</b> for Gardener 2. Online, either set works. Enable touch pads in Settings.',
    ],
    ['sprout', 'Walk every dirt path to make it bloom. Each new tile earns 10 points, split on a tie.'],
    [
      'chaser.beetle.body',
      'Dodge pests or lose 100 points. You’ll return to your starting area with two seconds of protection.',
    ],
    [
      'safe.thorns.closed',
      'White-flowered hedges let gardeners through. Look for shortcuts and sheltered paths.',
    ],
    [
      'chaser.caterpillar.body',
      'Beetles track you. Caterpillars sprint on sight. Turn a corner to shake them.',
    ],
    ['chaser.raven.body', 'A raven pauses before hopping a hedge. It can land inside a shelter.'],
    [
      'castle.wall.spinner',
      'Castle walls spin in the arrow direction for gardeners only. Shield rooms offer shelter. Check the knight’s circuit before you leave.',
    ],
    [
      'castle.effect.boulder',
      'When a doorway flashes, duck into a dungeon cell to dodge the boulder. Grow the cells too. You can skip the pits and revolving walls.',
    ],
    [
      'castle.chaser.bat.body',
      'Two bats patrol opposite sides of the castle. They can fly over walls but never roost beside the start. Step out of their line before they take off.',
    ],
    [
      'pyramids.plate.0',
      'Anyone can trigger a round plate. Matching grates flash before spikes rise. On maps with arrow walls, every plate also raises two walls and lowers two.',
    ],
    [
      'pyramids.chaser.mummy.body',
      'Waiting mummies sprint up to six tiles when they see you in a straight line. Turn a corner to dodge. Spikes stun enemies for five seconds.',
    ],
    [
      'archipelago.chaser.raven.body',
      'In Archipelago, grow the sandy paths and leave through the treasure chest. Cross at low tide. When the sand flashes, reach land or planks. Parrots can fly across flooded channels.',
    ],
    [
      'space.chaser.gunner.body',
      'In Outer Space, dodge when a gunner flashes. Cyan shields stop shots. Finish the garden to light the exit portal.',
    ],
    [
      'interactive.log',
      'Push a log end to turn it. Stand in its swing to block a rival. Gold links turn logs together. Seal a region to trap pests. Watch for birds and winged aliens!',
    ],
    [
      'interactive.water.plugged',
      'Free a spring for 75 points. Walk over hidden gutter sections to carry water to a gate or pond. Blooming gates let only gardeners through. Any creature can use pond stones.',
    ],
    ['interactive.bramble.one_way', 'Cross brambles in the arrow direction.'],
    ['interactive.stump.entrance', 'Step into a hollow stump to tunnel across the maze. Bugs can follow.'],
    [
      'interactive.scent_blossom',
      'Brush a pink blossom to distract nearby pests. First use of each garden feature earns 25 points.',
    ],
    [
      'effect.exit_bloom',
      'Leave through the flowering exit for 100 points, plus 200 for a clean run. In pairs, both must leave. The first out earns 25 extra.',
    ],
  ]
  return (
    '<p>All you need to do is move.</p><div class="guide">' +
    rows.map(([key, text]) => img(key) + '<div>' + text + '</div>').join('') +
    '</div>' +
    back()
  )
}
export function results(g, best, guest) {
  const duo = g.players.length === 2
  const row = (label, value) =>
    '<tr><td>' + label + '</td>' + g.players.map((p, i) => '<td>' + value(p, i) + '</td>').join('') + '</tr>'
  const heading = duo
    ? g.winner === -1
      ? 'A draw!'
      : 'Gardener ' + (g.winner + 1) + ' wins!'
    : g.map.castle
      ? 'Castle restored!'
      : g.map.spec.pyramids
        ? 'Pyramid restored!'
        : g.map.spec.archipelago
          ? 'Islands restored!'
          : g.map.spec.space
            ? 'Orbit restored!'
            : g.map.spec.mountain
              ? 'Mountain restored!'
              : 'Garden restored!'
  return `<h2>${heading}</h2><p>${levelName(g.map.n)} · ${stamp(g.tick)}</p>
    <table><tr><th></th><th>Gardener 1</th>${duo ? '<th>Gardener 2</th>' : ''}</tr>
    ${row('Tiles grown · points', (p) => p.cells + ' · ' + ((p.cells - p.shared) * SCORE.cell + p.shared * SCORE.shared))}
    ${g.map.tide || g.map.temple ? '' : row('Springs · points', (p) => p.water + ' · ' + p.water * SCORE.water)}
    ${g.map.tide || g.map.temple ? '' : row('Other features · points', (p) => p.mechanics + ' · ' + p.mechanics * SCORE.mechanic)}
    ${row('Catches · points', (p) => p.catches + ' · ' + p.catches * SCORE.catch)}
    ${row('Exit bonus', (p) => p.exit)}${row('Clean run', (p) => p.clean)}
    ${duo ? row('Round wins', (_, i) => g.wins[i]) : ''}
    ${row('Total score', (p) => p.score)}</table>
    <p>${duo ? '' : `Personal best · ${best.score} points · Fastest ${stamp(best.time)}`}</p>
    ${guest ? '<p>Waiting for the host to choose a level.</p>' : `<div class="buttons">${btn('restart', 'Retry')}${g.map.n < LEVEL_COUNT ? primary('next', g.map.n === GARDEN_LEVELS ? 'Enter Himalayas' : g.map.n === HIMALAYA_END ? 'Enter Outer Space' : g.map.n === SPACE_END ? 'Enter Archipelago' : g.map.n === ARCHIPELAGO_END ? 'Enter Pyramids' : g.map.n === PYRAMIDS_END ? 'Enter Castle' : 'Next Level') : primary('home', 'Finish')}</div>`}
    ${!guest && g.map.n < LEVEL_COUNT ? '<p class="next-hint">Press Space to continue</p>' : ''}${back('home', 'Return to Menu')}`
}
export class UI {
  constructor(assets) {
    this.assets = assets
    $('#scenery').style.setProperty('--scene', 'url("' + assets.url('menu.background') + '")')
    $('#scenery').innerHTML = Array.from(
      { length: 21 },
      (_, i) =>
        `<i class="spark" style="left:${(i * 43 + 3) % 99}%;top:${(i * 31 + 9) % 91}%;animation-delay:-${i * 0.81}s"></i>`,
    ).join('')
  }
  bind() {
    document.querySelectorAll('[data-img]').forEach((el) => {
      el.src = this.assets.url(el.dataset.img)
      el.removeAttribute('data-img')
    })
  }
  screen(name, html, overlay = false, wide = false) {
    this.name = name
    $('#garden').hidden = !overlay
    $('#menu').hidden = false
    $('#menu').className = overlay ? 'overlay' : name === 'home' ? 'main' : ''
    const p = $('#panel')
    p.className = name === 'home' ? 'home' : 'card' + (wide ? ' wide' : '')
    p.innerHTML = html
    p.scrollTop = 0
    $('#extras').innerHTML = ''
    this.bind()
  }
  home(debug, master) {
    this.screen(
      'home',
      '<h1>' +
        img('menu.logo', 'Garden Sprites') +
        '</h1>' +
        stack(
          primary('local', 'Local Garden', 'local') +
            btn('online', 'Online Garden', 'online') +
            btn('levels', 'Level Select', 'levels') +
            btn('settings', 'Settings', 'settings') +
            btn('help', 'How to Play', 'help'),
        ),
    )
    $('#extras').innerHTML =
      `<button class="round rotate" aria-label="Rotate screen" title="Rotate screen" data-cmd="rotate"><svg width="100%" height="100%" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7.5" y="4" width="9" height="16" rx="1.6" transform="rotate(-40 12 12)"/><path d="M13 2a10 10 0 0 1 9 9l-3-2M11 22a10 10 0 0 1-9-9l3 2"/></svg></button>
      <button class="round fullscreen" aria-label="Toggle fullscreen" title="Toggle fullscreen" data-cmd="fullscreen"><svg width="100%" height="100%" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2.6" stroke-linecap="round"><path d="M3 9V3H9M15 3H21V9M3 15V21H9M15 21H21V15"/></svg></button>
      <button class="round" aria-label="${master ? 'Mute' : 'Unmute'}" data-cmd="mute">${img(master ? 'sound' : 'mute')}</button>
      <button class="debug" aria-pressed="${debug}" title="Unlock all levels. Press Space during local play for God mode." data-cmd="debug">${img('debug')}Debug mode<i></i></button>`
    this.bind()
  }
  board(g, room, master, touch) {
    $('#garden').classList.toggle('mountain', !!g.map.spec.mountain)
    $('#garden').classList.toggle('castle', !!g.map.castle)
    $('#garden').classList.toggle('pyramids', !!g.map.temple)
    $('#garden').classList.toggle('archipelago', !!g.map.tide)
    $('#garden').classList.toggle('space', !!g.map.spec.space)
    this.touch = touch
    $('#pads').innerHTML = touch ? padMarkup(g.players.length, room) : ''
    this.name = 'play'
    $('#garden').hidden = false
    $('#menu').hidden = true
    $('aside').innerHTML =
      `<header><small>${g.map.castle ? 'CASTLE · ' : g.map.temple ? 'PYRAMIDS · ' : g.map.tide ? 'ARCHIPELAGO · ' : g.map.spec.space ? 'OUTER SPACE · ' : g.map.spec.mountain ? 'HIMALAYAS · ' : ''}LEVEL ${g.map.n}</small><h2>${LEVEL_NAMES[g.map.n - 1]}</h2></header>
      <div><div class="progress">${img('sprout')}<span id="percent"></span></div><meter min="0" max="100" aria-label="Garden completion"></meter>
      ${g.map.tide ? `<div id="tide">${img('tide.wave')}<span id="phase"></span><strong id="seconds"></strong></div>` : ''}</div>
      ${g.players
        .map(
          (p, i) => `<div class="player ${i ? 'two' : 'one'}">${img('ui.player.' + (i ? 'two' : 'one'))}
      <b>Gardener ${i + 1}${room && room.host === (i === 0) ? ' · You' : ''}</b><strong id="p${i}"></strong><small id="in${i}"></small>
      ${g.players.length > 1 ? '<small>Wins · ' + g.wins[i] + '</small>' : ''}</div>`,
        )
        .join('')}
      <footer>${room ? '<small>Connected · ' + room.code + '</small>' : ''}
      <label>${img('sound')}<input aria-label="Master volume" type="range" min="0" max="100" data-volume="master" value="${master}"></label>
      ${btn('pause', 'Menu', 'pause')}</footer>`
    this.bind()
  }
  countdown(g) {
    const label = g.countdown
      ? Math.ceil(g.countdown / HZ).toString()
      : g.players.length === 2 && g.tick < 18
        ? 'GO!'
        : ''
    if (this.countLabel === label) return
    this.countLabel = label
    const el = $('#countdown')
    el.textContent = label
    el.hidden = !label
    el.classList.toggle('go', label === 'GO!')
  }
  update(g, room, method, debug) {
    const set = (id, n) => {
      const el = $(id)
      if (el.textContent !== String(n)) el.textContent = n
    }
    if (g.map.tide) {
      const t = g.map.tide
      set('#phase', t.phase)
      set('#seconds', t.seconds + 's')
      $('#tide').classList.toggle('danger', t.danger)
    }
    set('#percent', g.progress + '%')
    if ($('meter').value !== g.progress) $('meter').value = g.progress
    g.players.forEach((p, i) => {
      set('#p' + i, p.score)
      const input =
        this.touch && (!room || room.host === (i === 0))
          ? 'Touch'
          : room
            ? room.host === (i === 0)
              ? method
              : 'Online'
            : i
              ? 'Arrows'
              : method
      set(
        '#in' + i,
        p.escaped
          ? 'Escaped'
          : p.dead
            ? 'Returning…'
            : input + (debug && !room ? (p.god ? ' · God mode' : ' · Space for God mode') : ''),
      )
    })
  }
}
