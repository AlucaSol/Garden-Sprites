// Original vector masters. Rebuild with node art/archipelago.mjs.
import { writeFileSync, mkdirSync } from 'node:fs'
import { random } from '../src/levels.js'
const out = new URL('../assets/archipelago/', import.meta.url)
mkdirSync(out, { recursive: true })
const rand = random(7812),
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
const skull =
  O(50, 46, 32, 29, white, ink, 4) +
  R(32, 59, 36, 20, 7, white, ink, 4) +
  R(35, 52, 30, 14, 3, white) +
  pair(O(36, 46, 9, 10, ink) + P('M44 70v7', 'none', ink, 3)) +
  P('M46 59l4-7 5 7Z', ink)
const sword =
  P('M13 68Q-4 28 15 8 Q11 33 23 61Z', '#e1ffff', ink, 3) +
  P('M6 69L27 60M16 67l4 12', 'none', ink, 10) +
  P('M6 69L27 60M16 67l4 12', 'none', gold, 4)
asset(
  'chaser.beetle.body',
  O(51, 66, 34, 26, '#a12636', ink, 4) +
    pair(O(20, 64, 10, 14, '#e34439', ink, 4) + R(14, 54, 14, 8, 3, gold, ink)) +
    sword +
    O(51, 45, 29, 30, '#f7aa68', ink, 4) +
    P('M23 48Q31 64 43 55L50 59L60 54Q78 58 80 42Q86 83 52 87Q17 83 23 48', '#683139', ink, 4) +
    P('M42 50Q23 67 34 76L49 64L69 73Q79 63 55 49Z', '#b85431', ink) +
    O(50, 50, 8, 6, '#fc9360', '#8f3834', 2) +
    O(39, 39, 4, 6, ink) +
    O(38, 37, 1.5, 2, white) +
    P('M38 26L74 48', 'none', ink, 5) +
    O(63, 40, 10, 10, ink) +
    P('M16 34L11 12L29 18Q50 -9 71 18L91 10L85 35Q51 27 16 34Z', '#303046', ink, 4) +
    P('M15 15L20 29Q51 22 81 29L87 15', 'none', gold, 4) +
    G('translate(36 1) scale(.28)', skull),
)
for (const [kind, scarf, shade] of [
  ['cat', '#9b55ca', '#492576'],
  ['crow', '#15b7ba', '#075171'],
]) {
  const bone = G(
    'rotate(20 16 58)',
    P('M15 39V71', 'none', ink, 13) +
      P('M15 39V71', 'none', white, 6) +
      [34, 75]
        .map((y) => O(11, y, 6, 6, white, ink) + O(19, y, 6, 6, white, ink) + O(15, y, 5, 5, white))
        .join(''),
  )
  asset(
    'chaser.' + kind + '.body',
    O(50, 67, 24, 25, shade, ink, 4) +
      pair(bone) +
      [75, 84].map((y) => P(`M35 ${y}Q50 ${y + 7} 65 ${y}`, 'none', white, 5)).join('') +
      G('translate(-3 -4) scale(1.06)', skull) +
      pair(O(35, 44, 3, 3, scarf)) +
      P('M73 27Q98 21 96 9L82 9L69 21L68 15L89 3L91 15L83 29Z', scarf, ink) +
      P('M17 32Q19 3 51 5Q79 7 83 34Q47 22 17 32Z', scarf, ink, 4) +
      P('M21 27Q55 16 79 29', 'none', shade, 6) +
      pair(O(30, 19, 2, 2, white)),
  )
}
asset(
  'chaser.raven.body',
  P('M37 59L35 89L46 81L51 98L64 82L65 59Z', '#1d83cf', ink, 4) +
    O(50, 51, 26, 34, '#c8213a', ink, 4) +
    pair(
      P('M32 28Q2 30 4 78L16 69L20 79Q40 62 32 28Z', '#166cc5', ink, 4) +
        P('M31 28Q6 30 7 61L16 55L19 62Q34 53 31 28', gold, ink, 3) +
        P('M30 28Q10 27 7 47L21 41L22 46L34 37Z', '#ff4837', ink),
    ) +
    O(50, 38, 27, 31, '#ff3d2e', ink, 4) +
    pair(O(34, 29, 10, 14, white) + O(33, 28, 5, 7, ink) + O(32, 26, 2, 2, white)) +
    P('M39 18Q50 -2 63 12L53 33Q47 38 39 18', '#ffb636', ink, 4) +
    P('M49 28L63 12Q67 22 54 34Z', ink) +
    P('M35 51Q50 63 66 51Q58 71 44 63Z', '#c81a36'),
)
for (const [k, petal, edge] of [
  ['yellow', '#ffce28', '#be5a14'],
  ['pink', '#ff5596', '#b62650'],
  ['blue', '#64c2ff', '#2549ac'],
]) {
  asset(
    'decor.flower.' + k,
    rep(5, (i) =>
      G(
        'rotate(' + i * 72 + ' 50 50)',
        O(50, 27, 20, 24, petal, edge, 4) + P('M45 15L50 43L54 21', '#ffffff68'),
      ),
    ) +
      O(50, 50, 13, 13, gold, '#a54919', 4) +
      O(48, 48, 6, 6, white),
  )
}
for (let i = 0; i < 4; i++) {
  const suffix = i ? '.' + i : ''
  asset(
    'tile.path.dirt' + suffix,
    rep(12, () =>
      O(
        4 + rand() * 92,
        4 + rand() * 92,
        rand() * 2 + 1,
        rand() + 1,
        rand() < 0.42 ? '#fff5c7' : '#d9944994',
      ),
    ) +
      (i === 1
        ? G(
            'translate(15 67) rotate(-25) scale(.24)',
            P('M40 77Q-16 17 13 23Q18 -1 42 7Q65 -6 75 14Q109 13 88 48L66 79Z', '#ffa772', '#b85c45', 5) +
              P('M50 69L24 25M55 69L48 17M59 70L77 25', 'none', white, 5),
          )
        : ''),
  )
  asset(
    'tile.path.grass' + suffix,
    R(0, 0, 100, 100, 10, '#89d957') +
      rep(7, () =>
        G(
          `translate(${8 + rand() * 84} ${8 + rand() * 84})`,
          P('M0 5L-6 -2L0 0L3 -6L5 -1L10 -3L5 5', rand() > 0.5 ? '#52bc59' : '#b7ed60'),
        ),
      ),
  )
}
const leaf =
  P('M49 51Q24 17 49 2Q63 6 68 27L55 19L63 36L53 32L50 53Z', '#18ad70', '#075a52', 3) +
  P('M49 47Q34 14 49 4Q42 20 49 47', '#93e85b')
const palm =
  rep(7, (i) => G('rotate(' + (i * 360) / 7 + ' 50 50)', leaf)) +
  O(50, 50, 10, 11, '#a65329', '#552f2a', 3) +
  O(61, 44, 8, 8, '#e29831', '#663123', 3)
const rock =
  P('M7 66L11 31L38 8L74 15L94 49L80 83L51 95L17 85Z', '#44637a', '#1e4056', 4) +
  P('M11 51L14 32L39 11L73 18L88 43L57 62L30 57Z', '#80a7a7') +
  P('M14 33L39 11L73 18L46 23L32 40Z', '#c3d5be') +
  P('M32 58L58 64L51 91L20 82Z', '#607f91')
asset('wall.palm', palm)
asset('wall.reef', rock + G('translate(41 -4) scale(.61)', palm))
asset('wall.rock', rock + G('translate(-3 54) scale(.44)', rock))
asset(
  'wall.bush',
  rep(4, (i) => G(`rotate(${i * 90} 50 50) translate(3 4) scale(.55)`, palm)),
)
asset(
  'tile.planks',
  P('M0 27H100M0 81H100', 'none', '#433335', 12) +
    rep(5, (i) =>
      G(
        `translate(${i * 20} ${(i % 2) * 3})`,
        R(1, 12, 19, 76, 4, i % 2 ? '#c37b40' : '#e49c56', '#633a26', 3) +
          P('M5 19V61', 'none', '#ffc471', 3) +
          O(11, 24, 2, 2, ink) +
          O(11, 77, 2, 2, ink),
      ),
    ),
)
asset(
  'tide.wave',
  P('M7 68Q25 4 63 14Q85 18 91 44Q51 18 52 50Q55 68 93 65L93 81H7Z', '#65f5f2', white, 6) +
    P('M9 88Q24 78 39 87T69 87T92 87', 'none', white, 5),
)
asset(
  'tile.home',
  O(50, 50, 44, 44, '#48bec2', '#264853', 4) +
    O(50, 50, 36, 36, '#117584', white, 3) +
    P('M50 36V79M36 43H64M24 58Q50 97 76 58M23 69L24 58L33 60M68 60L76 58L77 69', 'none', white, 6) +
    O(50, 26, 8, 8, 'none', white, 6),
)
for (const open of [true, false]) {
  asset(
    'exit.' + (open ? 'open' : 'closed'),
    R(8, open ? 4 : 16, 84, 44, 13, '#9e442a', '#4a252b', 5) +
      R(14, open ? 10 : 21, 72, 31, 8, open ? '#442534' : '#e49636', gold, 4) +
      (open ? rep(12, () => O(14 + rand() * 72, 32 + rand() * 19, 8, 7, gold, '#f89524', 2)) : '') +
      R(7, 45, 86, 41, 5, '#af502b', '#542932', 5) +
      P('M11 51H89M20 48V82M80 48V82', 'none', gold, 6) +
      (open
        ? P('M50 4L60 29L86 30L64 47L72 73L50 56L28 73L36 47L14 30L40 29Z', '#ffe43a', white, 4)
        : R(39, 41, 22, 25, 4, gold, '#5b2731', 3) + O(50, 53, 4, 6, ink)),
  )
}
writeFileSync(new URL('manifest.json', out), JSON.stringify(manifest, null, 2) + '\n')
