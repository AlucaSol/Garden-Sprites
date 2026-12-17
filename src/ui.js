import { LEVEL_NAMES, HZ, SCORE } from './config.js'

export const $ = (q) => document.querySelector(q)
export const stamp = (ticks) =>
  Math.floor(ticks / HZ / 60) +
  ':' +
  (Math.floor(ticks / HZ) % 60).toString().padStart(2, '0') +
  '.' +
  Math.floor((ticks % HZ) / 3)
export const levelName = (n) => 'Level ' + n + ' · ' + LEVEL_NAMES[n - 1]
export function save(data) {
  try {
    localStorage.setItem('garden.sprites.1', JSON.stringify(data))
  } catch (e) {
    console.warn('Progress could not be saved', e)
  }
}
export function load() {
  const initial = { master: 65, effects: 75, music: 22, unlocked: 1, best: {}, selected: 1 }
  try {
    return { ...initial, ...JSON.parse(localStorage.getItem('garden.sprites.1')) }
  } catch (e) {
    console.warn('Using new garden', e)
    return initial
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
  return ['master', 'music', 'effects']
    .map(
      (key) => `<label>${key[0].toUpperCase() + key.slice(1)}
    <input data-volume="${key}" type="range" min="0" max="100" value="${data[key]}"><output>${data[key]}</output></label>`,
    )
    .join('')
}
export function levelGrid(max, level) {
  return `<div class="levels">${LEVEL_NAMES.map((name, i) => `<button class="level ${i + 1 === level ? 'chosen' : ''}" data-cmd="level" data-value="${i + 1}" title="${name}" ${i >= max ? 'disabled' : ''}>${i >= max ? img('lock') : ''}${i + 1}</button>`).join('')}</div>`
}
export function howTo() {
  const rows = [
    [
      'character.gardener.one.body',
      'Move with <b>WASD</b> or the first controller. In local pairs, the second gardener uses the <b>arrow keys</b>. Online, either set works.',
    ],
    [
      'sprout',
      'Walk every dirt path to grow grass and join the grooves. Each new tile earns 10 points, split on a tie.',
    ],
    [
      'chaser.beetle.body',
      'Dodge pests or lose 100 points. You’ll return to the thorn shelter with two seconds of protection.',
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
    ['interactive.log', 'Push one end of a log to turn it. A gardener or pest can block the turn.'],
    [
      'interactive.water.plugged',
      'Free a spring for 75 points. Walk over hidden gutter sections to carry water to a gate or pond. Dry sections fill when you close the gap.',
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
    : 'Garden restored!'
  return `<h2>${heading}</h2><p>${levelName(g.map.n)} · ${stamp(g.tick)}</p>
    <table><tr><th></th><th>Gardener 1</th>${duo ? '<th>Gardener 2</th>' : ''}</tr>
    ${row('Tiles grown · points', (p) => p.cells + ' · ' + ((p.cells - p.shared) * SCORE.cell + p.shared * SCORE.shared))}
    ${row('Springs · points', (p) => p.water + ' · ' + p.water * SCORE.water)}
    ${row('Other features · points', (p) => p.mechanics + ' · ' + p.mechanics * SCORE.mechanic)}
    ${row('Catches · points', (p) => p.catches + ' · ' + p.catches * SCORE.catch)}
    ${row('Exit bonus', (p) => p.exit)}${row('Clean run', (p) => p.clean)}
    ${duo ? row('Round wins', (_, i) => g.wins[i]) : ''}
    ${row('Total score', (p) => p.score)}</table>
    <p>${duo ? '' : `Personal best · ${best.score} points · Fastest ${stamp(best.time)}`}</p>
    ${guest ? '<p>Waiting for the host to choose a level.</p>' : `<div class="buttons">${btn('restart', 'Retry')}${g.map.n < 30 ? primary('next', 'Next Level') : primary('home', 'Finish Garden')}</div>`}
    ${back('home', 'Return to Menu')}`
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
      `<button class="round" aria-label="${master ? 'Mute' : 'Unmute'}" data-cmd="mute">${img(master ? 'sound' : 'mute')}</button>
      <button class="debug" aria-pressed="${debug}" title="Unlock all levels. Press Space during local play for God mode." data-cmd="debug">${img('debug')}Debug mode<i></i></button>`
    this.bind()
  }
  board(g, room, master) {
    this.name = 'play'
    $('#garden').hidden = false
    $('#menu').hidden = true
    $('aside').innerHTML =
      `<header><small>LEVEL ${g.map.n}</small><h2>${LEVEL_NAMES[g.map.n - 1]}</h2></header>
      <div><div class="progress">${img('sprout')}<span id="percent"></span></div><meter min="0" max="100" aria-label="Garden completion"></meter></div>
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
  update(g, room, method, debug) {
    const set = (id, n) => {
      const el = $(id)
      if (el.textContent !== String(n)) el.textContent = n
    }
    set('#percent', g.progress + '%')
    if ($('meter').value !== g.progress) $('meter').value = g.progress
    g.players.forEach((p, i) => {
      set('#p' + i, p.score)
      const input = room ? (room.host === (i === 0) ? method : 'Online') : i ? 'Arrows' : method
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
