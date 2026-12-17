/* Original SVG masters. Run node art/make.mjs to regenerate the default pack. */
import { writeFileSync, mkdirSync } from 'node:fs'
import { scene, logo } from './menu.mjs'
import { icons } from './icons.mjs'
import { random } from '../src/levels.js'
const dir = new URL('../assets/default/', import.meta.url)
mkdirSync(dir, { recursive: true })
const manifest = {}
function save(key, body, w = 100, h = w) {
  const src = key + '.svg'
  manifest[key] = { type: 'image', src, anchor: [0.5, 0.5], scale: 1, forward: 'up', frames: 1 }
  writeFileSync(
    new URL(src, dir),
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}" stroke-linecap="round" stroke-linejoin="round">\n${body}\n</svg>`,
  )
}
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const path = (d, fill, stroke = 'none', width = 3) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
const oval = (x, y, w, h, fill, s = 'none', k = 3) =>
  `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${fill}" stroke="${s}" stroke-width="${k}"/>`
const group = (t, b) => `<g transform="${t}">${b}</g>`
const leaf = (x, y, angle, size, color) =>
  group(
    `translate(${x} ${y}) rotate(${angle}) scale(${size})`,
    path('M0 0Q-17 -14 0 -31Q17 -14 0 0', color) + path('M0 -2L0 -18', 'none', '#194d4544', 1.6),
  )
const flower = (x, y, r, c, p = 6) =>
  group(
    `translate(${x} ${y}) scale(${r / 25})`,
    repeat(p, (i) => group(`rotate(${(i * 360) / p})`, oval(0, -13, 9, 12, c))) +
      oval(0, 0, 10, 10, '#f89922') +
      oval(-1, -2, 8, 7, '#ffe553') +
      oval(-4, -4, 3, 3, '#fff8ac'),
  )
const grad = (id, a, b) =>
  `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
const ink = '#462c3c',
  gold = '#ffc140'
for (const two of [false, true]) {
  const primary = two ? '#698dfb' : '#ff6553',
    shadow = two ? '#3a44ae' : '#bb3545'
  const body =
    grad('hat', two ? '#bceafa' : '#fff6a0', two ? '#52b9e5' : '#ed9226') +
    path('M17 57Q-1 26 17 24L38 35H64L85 24Q101 32 84 58L68 73Q50 82 32 73Z', primary, ink, 4) +
    oval(11, 34, 8, 10, '#ffbe85', ink) +
    oval(89, 34, 8, 10, '#ffbe85', ink) +
    path('M26 48L29 78Q48 89 71 78L75 47Z', shadow, ink, 4) +
    path('M32 59L36 76H64L68 59', primary) +
    oval(50, 40, 40, 35, 'url(#hat)', ink, 4) +
    oval(50, 37, 34, 28, 'none', '#fff9cf', 2) +
    oval(50, 37, 27, 26, shadow, ink, 3) +
    oval(50, 34, 26, 23, primary) +
    oval(50, 30, 23, 20, 'url(#hat)', shadow, 2) +
    path('M32 26Q37 14 51 15', 'none', '#ffffffb0', 5) +
    path('M47 56L37 72L52 67L62 73L57 55', primary, ink, 2) +
    leaf(65, 55, 73, 0.67, '#488633') +
    flower(68, 51, 10, two ? '#ff98c2' : '#fffde1')
  const id = two ? 'two' : 'one'
  save('character.gardener.' + id + '.body', body)
  save('ui.player.' + id, body)
}
save(
  'chaser.cat.body',
  path('M48 78Q73 101 88 77T76 64', 'none', ink, 13) +
    path('M48 78Q73 101 88 77T76 64', 'none', '#f49732', 8) +
    oval(50, 58, 26, 30, '#ed7d27', ink, 4) +
    oval(50, 56, 21, 27, '#ffb43d') +
    path('M27 59L41 63L26 66M74 59L60 63L73 66M31 73L46 75L35 79M68 74L56 76L65 80', '#ab452f') +
    oval(50, 46, 25, 12, '#1bb8b4', ink) +
    path('M21 30L21 6L39 13Q50 8 61 13L79 6L79 30C86 63 14 63 21 30', '#ffb543', ink, 4) +
    path('M26 15L37 20L27 28M74 15L63 20L73 28', '#ff887a') +
    path('M36 46L39 33L44 49L50 29L55 48L62 34L65 46', '#cc5521') +
    path('M18 25L8 22M17 31H5M82 25L92 22M83 31H95', 'none', ink, 2),
)
for (const raven of [true, false]) {
  const c = raven ? '#59418e' : '#38577d'
  save(
    'chaser.' + (raven ? 'raven' : 'crow') + '.body',
    path('M35 60L29 93L49 88L57 95L71 91L63 60', c, ink, 4) +
      oval(50, 49, 27, 33, c, ink, 4) +
      path('M40 23L50 2L60 23', raven ? '#bf90e6' : gold, ink, 3) +
      repeat(2, (i) =>
        group(
          i ? 'translate(100 0) scale(-1 1)' : '',
          path('M42 33Q4 23 14 66L19 58L20 76Q44 68 42 33', c, ink, 4) +
            path('M19 46Q23 34 32 38M25 58L29 49', 'none', raven ? '#9476cb' : '#6c9ab6', 4),
        ),
      ) +
      oval(50, 28, 21, 18, '#202339', ink) +
      oval(46, 25, 15, 12, c) +
      path('M36 22Q41 16 47 17', 'none', '#aecae8', 3),
  )
}
save(
  'chaser.beetle.body',
  path('M40 20Q35 6 24 6M60 20Q65 6 76 6', 'none', ink, 4) +
    oval(50, 26, 22, 19, '#39263c', ink) +
    oval(50, 57, 31, 34, '#d92e40', ink, 4) +
    oval(50, 52, 28, 28, '#ff6047') +
    path('M50 24V89', 'none', ink, 4) +
    repeat(2, (i) => group(`translate(${i * 29} 0)`, oval(35, 43, 7, 8, ink) + oval(36, 68, 6, 6, ink))) +
    path('M27 54Q28 39 41 34', 'none', '#ffddaf', 5),
)
save(
  'chaser.caterpillar.body',
  path('M41 18L32 3M59 18L68 3', 'none', ink, 4) +
    repeat(
      5,
      (i) =>
        oval(50, 80 - 14 * i, 16 + i * 1.8, 14, i % 2 ? '#f077ce' : '#a880f9', ink, 3) +
        oval(44, 76 - 14 * i, 7, 4, '#ffceee'),
    ),
)
const rand = random(431)
for (const [name, base, dark, light] of [
  ['dirt', '#f3c27f', '#d99860', '#ffe1a3'],
  ['grass', '#90d94d', '#63b749', '#c2f269'],
  ['lawn', '#a1d755', '#82c34d', '#cbe76b'],
]) {
  save(
    name === 'lawn' ? 'tile.lawn' : 'tile.path.' + name,
    `<rect width="100" height="100" fill="${base}"/>` +
      repeat(24, (i) => {
        const x = Math.floor(7 + rand() * 86),
          y = Math.floor(8 + rand() * 85)
        return name !== 'dirt' && i % 4 === 1
          ? path(`M${x} ${y}l-4 -6l5 4l3 -6l-1 8`, dark)
          : oval(x, y, (i % 4) + 1, (i % 3) + 1, i % 2 ? light : dark)
      }),
  )
}
for (const [name, count] of [
  ['straight', 0],
  ['end', 1],
  ['corner', 2],
  ['junction', 3],
]) {
  let foliage =
    grad('b', '#70ba3e', '#217344') +
    `<rect x="1" y="3" width="98" height="96" rx="21" fill="#175d40"/><rect x="2" y="0" width="96" height="91" rx="18" fill="url(#b)"/>`
  for (let i = 0; i < 22; i++) {
    const x = 10 + Math.floor(rand() * 80),
      y = 10 + Math.floor(rand() * 66)
    foliage +=
      oval(x, y + 4, 10 + (i % 4), 10, '#236e4066') +
      oval(x, y, 11 + (i % 3), 10, y > 52 ? '#41943b' : '#72b737')
  }
  for (let i = 0; i < 38; i++) {
    const x = 10 + Math.floor(rand() * 80),
      y = 12 + Math.floor(rand() * 74)
    foliage += leaf(
      x,
      y,
      rand() * 360,
      0.35 + rand() * 0.24,
      (y < 50 ? ['#c1df50', '#91cf43', '#59a535'] : ['#71b537', '#33843c', '#6db533'])[i % 3],
    )
  }
  save(
    'wall.hedge.' + name,
    foliage + (count === 1 ? flower(55, 45, 8, '#fff6bc') : count === 2 ? flower(22, 22, 7, '#ffa4b4') : ''),
  )
}
for (const [key, c] of [
  ['pink', '#ff80a3'],
  ['blue', '#aeb7ff'],
  ['yellow', '#fff8df'],
]) {
  save(
    'decor.flower.' + key,
    leaf(47, 67, -75, 1.4, '#4c9b42') + leaf(48, 76, 67, 1.49, '#428f41') + flower(48, 41, 33, c),
  )
}
const wood = '#723c30'
function thorn(bloom, mirror) {
  return group(
    mirror ? 'translate(50 0) scale(-1 1)' : '',
    repeat(3, (i) =>
      group(
        `translate(0 ${i * 27})`,
        path('M-1 4Q45 8 44 34Q43 46 25 40Q6 29 46 3', 'none', bloom ? '#267842' : '#602d46', 9) +
          path('M7 12L17 26L21 8M32 19L48 24L40 9', bloom ? '#a3d941' : '#9c5261') +
          (bloom
            ? leaf(26, 32, -50, 0.88, '#9cde49') + flower(31, 20, 14, i === 1 ? '#ff94ba' : '#ffffdb')
            : ''),
      ),
    ),
  )
}
for (const side of ['left', 'right'])
  for (const state of ['closed', 'blooming'])
    save('exit.thorns.' + side + '.' + state, thorn(state === 'blooming', side === 'right'), 50, 100)
save(
  'safe.thorns.closed',
  repeat(4, (i) =>
    group(
      `translate(${i * 25} 0)`,
      path('M0 54Q10 19 25 54Q13 85 0 54', 'none', '#29583d', 7) +
        path('M9 39L17 22L20 45M6 60L18 77L19 58', '#407a37') +
        flower(12, 52, 8, '#ffefae'),
    ),
  ),
)
save(
  'interactive.log',
  `<rect x="3" y="7" width="194" height="37" rx="15" fill="#ad542a" stroke="#653531" stroke-width="5"/>` +
    path('M17 17H178M21 26H53M68 32H150M153 24H182', 'none', '#ea903c', 5) +
    oval(13, 25, 9, 16, '#ffcc73', wood) +
    oval(187, 25, 9, 16, '#ffcc73', wood) +
    oval(100, 25, 23, 23, '#f0ab42', wood, 4) +
    oval(100, 25, 14, 14, '#925135', wood) +
    path('M93 25L100 17L107 25M93 29L100 35L107 29', 'none', '#fff2a3', 3),
  200,
  50,
)
for (const open of [false, true]) {
  save(
    'interactive.channel.' + (open ? 'flowing' : 'dry'),
    path('M0 10H100', 'none', open ? '#188c9f' : '#a66744', 16) +
      path('M0 10H100', 'none', open ? '#56dfff' : '#c5834b', 10) +
      path('M22 8H60', 'none', open ? '#cffffb' : '#ffbd70', 3),
    100,
    20,
  )
  save(
    'interactive.water.' + (open ? 'released' : 'plugged'),
    oval(50, 50, 44, 44, '#a1b6ac', '#475170', 4) +
      oval(50, 50, 34, 34, open ? '#5bebff' : '#2584bc', '#40749b', 3) +
      (open
        ? oval(50, 50, 23, 24, '#2584bb') + path('M29 45Q31 26 51 27', 'none', '#fff', 6)
        : oval(50, 51, 25, 27, '#c97a38', wood, 4) +
          oval(50, 46, 24, 22, '#ffbe65', wood, 3) +
          path('M50 29Q28 55 50 57Q72 55 50 29', '#71f4ff', '#2376b3', 3)),
  )
  save(
    'interactive.bloom_gate.' + (open ? 'open' : 'closed'),
    repeat(2, (i) =>
      group(
        `translate(${74 * i} 0)`,
        oval(13, 50, 13, 44, '#337643') +
          repeat(3, (j) => flower(13, 24 + j * 25, 12, open ? '#fff3ba' : '#e58779')),
      ),
    ) + (open ? '' : path('M22 30L78 70M22 70L78 30', 'none', wood, 11) + flower(50, 50, 22, '#ff7a90')),
  )
}
save(
  'interactive.bramble.one_way',
  repeat(5, (i) => leaf(5 + i * 20, 58, 30, 0.86, '#216644')) +
    path('M10 68L50 34L90 68', 'none', '#28543a', 22) +
    path('M10 68L50 34L90 68', 'none', '#fff376', 11),
)
save(
  'interactive.stump.entrance',
  oval(50, 55, 46, 42, '#995134', wood, 4) +
    oval(50, 48, 44, 40, '#ffc675', wood, 4) +
    oval(50, 48, 36, 34, '#ec9b56', wood, 2) +
    oval(50, 48, 28, 26, '#3a233b', wood, 4) +
    leaf(22, 80, 32, 0.85, '#8ed24b') +
    leaf(22, 80, -51, 0.82, '#438d43'),
)
save(
  'interactive.scent_blossom',
  repeat(7, (i) => leaf(50, 50, i * 51, 1.6, '#428743')) +
    flower(50, 50, 42, '#a450ce') +
    flower(50, 50, 31, '#ffafe7'),
)
save(
  'decor.pond',
  oval(50, 50, 48, 48, '#318ea0', '#427b5e', 3) +
    oval(51, 52, 44, 42, '#5ed6df') +
    path('M23 59H51M45 35H73M49 78H65', 'none', '#c4fdfc', 4) +
    oval(25, 27, 17, 13, '#6aba42') +
    flower(29, 25, 9, '#ffbddc'),
)
save(
  'decor.stepping_stones',
  repeat(3, (i) => oval(26 + i * 23, 68 - i * 19, 19, 15, '#ffe7b0', '#698688', 4)),
)
save('effect.leaf_burst', leaf(28, 84, 35, 2.7, '#91d436'))
save(
  'effect.grass_growth',
  repeat(3, (i) => leaf(50, 89, i * 46 - 46, 2.3, '#daf66d')),
)
save('effect.exit_bloom', flower(50, 50, 48, '#fff4bf'))
for (const [id, b] of Object.entries(icons({ path, oval, flower, leaf, group, repeat }))) save('ui.' + id, b)
save(
  'menu.background',
  scene({ path, oval, leaf, flower, grad, repeat, group, rand: random(723) }),
  1600,
  900,
)
save('menu.logo', logo({ grad, leaf, flower }), 600, 300)
writeFileSync(new URL('manifest.json', dir), JSON.stringify(manifest, null, 2) + '\n')
