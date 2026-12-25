// Original vector masters. Rebuild with node art/castle.mjs.
import { writeFileSync, mkdirSync } from 'node:fs'
import { random } from '../src/levels.js'
const out = new URL('../assets/castle/', import.meta.url)
mkdirSync(out, { recursive: true })
const rand = random(18016),
  manifest = {}
const ink = '#20223b',
  white = '#fff9df',
  gold = '#ffcb4c'
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const P = (d, f, s = 'none', w = 3) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
const O = (x, y, r, h, f, s = 'none', w = 3) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
const G = (tr, body) => `<g transform="${tr}">${body}</g>`
const R = (x, y, w, h, r, f, s = 'none', t = 3) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s}" stroke-width="${t}"/>`
const pair = (b) => b + G('translate(100 0) scale(-1 1)', b)
function asset(key, body) {
  const src = key.replaceAll('.', '-') + '.svg'
  manifest[key] = { src }
  writeFileSync(
    new URL(src, out),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`,
  )
}
const line = (d, s, w = 3) => P(d, 'none', s, w)
const gradient = (id, colors, radial = false) => {
  const tag = radial ? 'radialGradient' : 'linearGradient'
  return `<defs><${tag} id="${id}" ${radial ? 'cx=".34" cy=".25" r=".74"' : 'x2="0" y2="1"'}>${colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join('')}</${tag}></defs>`
}
const night = '#101528',
  iron = '#394762',
  red = '#ae2049',
  light = '#9cbbdb'
const brass = gradient('metal', ['#fffaac', '#ffaa33', '#a34d27'])
const flecks = (n, tint) =>
  rep(n, () => O(6 + rand() * 88, 6 + rand() * 88, 1 + rand() * 2, 1 + rand(), tint))
asset('tile.lawn', R(0, 0, 100, 100, 0, '#141d32') + flecks(14, '#1e2c45'))
for (let i = 0; i < 4; i++) {
  const suffix = i ? '.' + i : ''
  asset(
    'tile.path.dirt' + suffix,
    R(0, 0, 100, 100, 0, '#be895e') +
      R(1, 1, 98, 98, 6, ['#e9bb80', '#edc288', '#eab77b', '#e9bf8c'][i]) +
      line('M6 90V7H92', '#ffdc9c', 4) +
      flecks(8, '#ce9e69') +
      flecks(6, '#ffe1a1') +
      (i % 2 ? line('M98 27L83 34L86 44L77 47', '#d39462', 2) : ''),
  )
  asset(
    'tile.path.grass' + suffix,
    R(0, 0, 100, 100, 0, '#29745d') +
      R(2, 2, 96, 96, 8, ['#68ad64', '#68b967', '#60b566', '#65b86c'][i]) +
      flecks(14, '#459764') +
      flecks(14, '#a4d97c') +
      P('M18 71L10 55L22 65L26 48L29 68Z', '#3b8755'),
  )
}
for (const [name, tint] of [
  ['pink', '#fc356a'],
  ['blue', '#56a1ff'],
  ['yellow', '#ffd334'],
]) {
  asset(
    'decor.flower.' + name,
    pair(P('M50 72Q7 98 8 42Q36 46 50 72', '#377735', '#154135', 4)) +
      rep(5, (i) => G(`rotate(${i * 72} 50 48)`, O(50, 27, 19, 21, tint, ink, 4))) +
      O(50, 48, 16, 16, white, ink),
  )
}
const brick = (x, y, w, h, tint) =>
  R(x, y, w, h, 4, tint, night, 3) +
  line(`M${x + 5} ${y + h - 9}V${y + 5}h${w - 10}`, '#93a7bf', 3) +
  line(`M${x + 5} ${y + h - 6}h${w - 10}`, '#374462', 6)
const slab = R(0, 0, 100, 100, 0, night) + R(2, 2, 96, 96, 6, '#313a59')
for (let i = 0; i < 4; i++) {
  const v = ['#5e7193', '#64799a', '#687998', '#637392']
  const x = 32 + 11 * i
  asset(
    'wall.block.' + i,
    slab +
      brick(1, 1, x, 42, v[i]) +
      brick(x + 1, 1, 98 - x, 42, v[(i + 1) % 4]) +
      brick(1, 44, 98, 43, v[(i + 3) % 4]) +
      line('M6 91H94', '#485475', 4) +
      (i === 1 ? line('M66 45L55 56L60 63L49 73', '#394767', 3) : ''),
  )
}
const rim =
  slab +
  brick(1, 1, 98, 80, '#4d5979') +
  brick(4, 4, 25, 33, light) +
  brick(71, 4, 25, 33, light) +
  line('M5 66H95', '#a36a40', 8) +
  line('M5 63H95', '#f2b456', 3)
asset('wall.rim', rim)
asset(
  'decor.banner',
  P('M17 12H83V78L50 98L17 78Z', red, night, 5) +
    P('M28 17H72V72L50 85L28 72Z', '#d12e50', gold) +
    P('M33 43L43 49L50 32L57 49L67 43L63 61H37Z', gold) +
    R(7, 8, 86, 10, 4, gold, ink),
)
asset(
  'decor.torch',
  R(39, 43, 22, 50, 5, '#73402f', ink, 6) +
    P('M21 58H79L67 76H33Z', gold, ink, 6) +
    P('M34 59Q13 40 39 23L43 33L58 3Q94 49 65 59Z', '#ff781b', '#ad3e1c', 4) +
    P('M40 59Q28 44 54 27Q52 40 66 41L59 59Z', '#fff68a'),
)
const arch =
  slab +
  R(4, 12, 92, 82, 5, iron) +
  P('M8 96V46A42 40 0 0 1 92 46V96Z', '#0d0b19', '#a3a8b4', 8) +
  P('M20 95V45A30 29 0 0 1 80 45V95Z', '#050617') +
  pair(line('M7 51H14M10 76H14M19 17L24 23', night, 5)) +
  P('M38 3H62L58 22H42Z', gold, night)
asset('wall.mouth', arch + pair(P('M24 55L34 65L24 75Z', '#ff7935')))
asset(
  'wall.pit',
  R(0, 0, 100, 100, 0, iron) +
    O(50, 50, 47, 46, '#735034', night, 4) +
    O(50, 55, 42, 39, '#100e20') +
    rep(10, (i) => G(`rotate(${36 * i} 50 50)`, R(45, 1, 10, 9, 1, '#ffb43c'))),
)
asset(
  'exit.closed',
  arch +
    rep(4, (i) => P(`M${23 + i * 16} 28v52l4 12 4-12V28Z`, light, iron, 2)) +
    R(17, 47, 66, 13, 3, '#a37838', night) +
    R(37, 44, 26, 25, 4, gold, ink) +
    O(50, 57, 4, 6, night),
)
asset(
  'exit.open',
  arch +
    P('M14 96V46A36 34 0 0 1 86 46V96Z', '#9bffb8') +
    P('M18 58L50 24L82 58H64V84H36V58Z', white, '#10614c', 5),
)
asset(
  'safe.thorns.closed',
  R(0, 37, 100, 26, 4, '#206455', night) +
    rep(3, (i) => P(`M${7 + i * 32} 55l11-12 11 12`, 'none', '#caff96', 6)),
)
asset(
  'floor.dungeon',
  pair(R(2, 4, 10, 90, 3, iron, ink) + R(17, 1, 7, 26, 1, iron)) +
    R(2, 1, 96, 12, 2, '#5e6782', night) +
    rep(3, (i) => O(40 + i * 10, 18 + i * 6, 6, 6, 'none', iron, 4)) +
    O(66, 39, 12, 12, 'none', iron, 6),
)
asset('floor.arrow', P('M14 47L50 13L86 47H67V85H33V47Z', '#b85c34'))
asset(
  'floor.refuge',
  P('M12 11H88V49Q81 80 50 95Q19 80 12 49Z', '#287667', white, 5) +
    P('M50 25L58 43L76 47L58 54L50 73L42 54L24 47L42 43Z', white),
)
asset(
  'floor.spinner',
  slab + O(50, 50, 45, 45, '#1d685f', '#ffcd5d', 5) + O(50, 50, 36, 36, '#183d49', '#528c8a'),
)
asset(
  'wall.spinner',
  R(0, 29, 100, 44, 6, night) +
    R(2, 31, 96, 33, 5, '#9f542b', gold, 4) +
    pair(R(9, 26, 12, 47, 4, '#7790a0', ink) + O(15, 49, 4, 4, white)) +
    O(50, 50, 29, 29, '#116e66', gold, 5) +
    P('M24 51L50 19L76 51H62V73H38V51Z', '#d7ffbe', night, 4),
)
asset(
  'effect.boulder',
  gradient('stone', ['#e1c8ad', '#9e7463', '#4f393f', '#241b29'], true) +
    O(50, 50, 47, 47, 'url(#stone)', night, 5) +
    line(
      'M12 30L37 24L70 34L82 17M71 34L62 63L36 77L32 93M62 63L89 73M37 24L29 50L36 77M29 50L3 54',
      '#49333b',
      4,
    ) +
    line('M39 31L64 39M15 37L25 34M36 53L41 68', '#efd5ac', 4) +
    O(51, 49, 6, 6, '#604849'),
)
// Overhead armour, hinged pauldrons, blue-steel great helm and red crest.
asset(
  'chaser.knight.body',
  gradient('steel', ['#ffffff', '#a2d9ff', '#5783ac', '#364361'], true) +
    brass +
    P('M22 40H78L87 89L50 79L13 89Z', red, night, 4) +
    P('M79 64V17L86 4L93 17V64Z', '#efffff', night, 4) +
    R(73, 53, 26, 7, 2, gold, ink) +
    pair(O(19, 48, 15, 24, 'url(#steel)', night, 5) + O(19, 55, 5, 6, gold, night, 2)) +
    O(50, 48, 31, 33, 'url(#steel)', night, 5) +
    P('M21 42Q50 22 79 42L79 53Q50 34 21 53Z', 'url(#metal)', ink, 3) +
    P('M45 19L50 14L55 19V62H45Z', gold, ink) +
    O(50, 50, 10, 10, gold, ink) +
    P('M48 52Q81 53 70 97L55 86L52 95Q31 73 48 52Z', '#d62547', night, 4) +
    line('M51 58Q62 62 63 81', '#ff806b', 5),
)
const fur =
  O(50, 55, 14, 23, '#392448', night, 4) +
  pair(P('M39 44L35 21L48 33Z', '#ed94ba', ink, 3)) +
  O(50, 40, 13, 12, '#704581', night, 3) +
  line('M45 37L52 34', '#da9fdc', 3)
asset(
  'chaser.bat.body',
  pair(
    P('M46 40Q28 12 3 15Q16 32 5 51Q25 44 26 65Q37 57 44 80Z', '#87459a', night, 4) +
      line('M44 44Q23 22 6 17M42 44L10 49M42 42L27 62', '#ea91db', 3),
  ) + fur,
)
asset(
  'chaser.bat.rest',
  pair(P('M50 38L19 19Q15 67 50 86Z', '#7c498e', night, 4) + line('M23 26L42 68', '#dd92ce', 3)) + fur,
)
writeFileSync(new URL('manifest.json', out), JSON.stringify(manifest, null, 2) + '\n')
