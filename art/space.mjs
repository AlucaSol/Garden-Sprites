// Original vector masters for Outer Space. Run with node art/space.mjs.
import { writeFileSync, mkdirSync } from 'node:fs'
import { random } from '../src/levels.js'
const out = new URL('../assets/space/', import.meta.url)
mkdirSync(out, { recursive: true })
const manifest = {},
  rand = random(3926)
const ink = '#191239',
  white = '#fffefa',
  cyan = '#61fff6'
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const P = (d, f, s = 'none', w = 3) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
const O = (x, y, w, h, f, s = 'none', k = 3) =>
  `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${f}" stroke="${s}" stroke-width="${k}"/>`
const G = (t, d) => `<g transform="${t}">${d}</g>`
const pair = (body) => body + G('translate(100 0) scale(-1 1)', body)
const grad = (id, ...colors) =>
  `<linearGradient id="${id}" x1=".2" x2=".45" y2="1">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
const defs =
  grad('metal', '#fbffff', '#bbc9f1', '#6775ae') +
  grad('hull', '#8582c8', '#514b95', '#292552') +
  grad('orange', '#fff187', '#ff9332', '#e74b30') +
  grad('glass', '#bbffff', '#25c8e8', '#2776cc', '#372278') +
  grad('mint', '#f5ff9b', '#88ee50', '#35a78a') +
  grad('berry', '#ffb6fa', '#f353be', '#84299e')
const save = (key, body, w = 100, h = 100) => {
  const src = key + '.svg'
  manifest[key] = { src, forward: 'up', scale: 1, anchor: [0.5, 0.5], frames: 1 }
  writeFileSync(
    new URL(src, out),
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}" stroke-linejoin="round" stroke-linecap="round"><defs>${defs}</defs>${body}</svg>`,
  )
}
const tile = (f) => `<rect width="100" height="100" fill="${f}"/>`
const scatter = (n, body) =>
  repeat(n, (i) => G(`translate(${Math.floor(rand() * 94) + 3} ${Math.floor(rand() * 94) + 3})`, body(i)))
const flash = P('M50 2L59 38L94 50L59 60L50 98L41 60L6 50L41 38Z', white)
save('tile.lawn', tile('#120f34') + scatter(13, (i) => O(0, 0, 1, 1, i % 2 ? '#cce8ff99' : '#7871c8')))
save('decor.star', G('translate(24 24) scale(.52)', flash))
save(
  'decor.planet',
  O(50, 50, 34, 34, 'url(#berry)') + G('rotate(-30 50 50)', O(50, 50, 47, 9, 'none', '#ffc5b1', 6)),
)
for (let k = 0; k < 4; k++) {
  const suffix = k ? '.' + k : ''
  const specks = scatter(20, (i) => O(0, 0, 1 + rand() * 2, 1 + rand(), i % 2 ? '#fff4e797' : '#8b5b8d42'))
  save(
    'tile.path.dirt' + suffix,
    tile('#d9b3b5') +
      specks +
      scatter(4, (i) =>
        G(
          `scale(${0.35 + rand() * 0.72})`,
          O(0, 1, 8, 5, '#fff2df9d') + O(0, -1, 8, 5, '#af7b956b') + O(1, 0, 6, 3, '#d2a5a9'),
        ),
      ),
  )
  save(
    'tile.path.grass' + suffix,
    tile('#5dd9ad') +
      scatter(15, (i) => O(0, 0, 5, 3, i % 2 ? '#96ffbd70' : '#35ab9760')) +
      scatter(8, (i) => P('M-6 3L-9 -4L-2 0L1 -9L2 -1L9 -5L5 3Z', i % 2 ? '#9afaaf' : '#39bd92')),
  )
}
const rim =
  tile('#251f4b') +
  P('M1 18L16 4H84L99 18V82L84 96H16L1 82Z', 'url(#hull)', ink, 4) +
  P('M8 29L23 14H77L92 29V66L77 82H23L8 66Z', '#484383', ink, 3) +
  P('M12 27L24 15H76L88 27', 'none', '#abaaf2', 4) +
  P('M30 46H70', 'none', ink, 13) +
  P('M34 45H66', 'none', cyan, 5) +
  pair(O(15, 79, 4, 4, '#171837'))
save('wall.rim', rim)
const crystal = (x, y, s, angle, f) =>
  G(
    `translate(${x} ${y}) rotate(${angle}) scale(${s})`,
    P('M-10 0L-13 -30L0 -54L12 -29L10 0Z', f, ink, 3) +
      P('M-12 -28L0 -51V-19L-9 -3Z', '#ffffff91') +
      P('M1 -17L11 -28L8 0H1Z', '#37177646'),
  )
for (const [k, name] of ['straight', 'corner', 'end', 'junction'].entries()) {
  const rock =
    P('M3 30L14 14L37 4L73 8L94 23L98 63L88 87L71 96L21 94L4 77Z', 'url(#hull)', ink, 4) +
    P('M4 33L19 13L49 7L35 30L10 47Z', '#9c8bdb') +
    P('M16 52L37 27L70 16L89 32L63 49L37 45L18 66Z', '#7763b5') +
    P('M7 69L21 48L34 42L19 76L11 76Z', '#454077') +
    P('M33 83L66 57L95 44L84 77L68 89Z', '#2b275f') +
    P('M48 70L61 54L80 49L76 67Z', '#584894') +
    O(42, 41, 10, 8, '#35285f70') +
    O(30, 67, 5, 4, '#302256') +
    O(67, 25, 6, 4, '#49378e') +
    P('M13 24L27 13L40 11M63 13L75 15', 'none', '#c6b9ff', 3)
  const cluster =
    crystal(71, 72, 0.74, 23, 'url(#glass)') +
    crystal(68, 74, 0.93, -7, k === 2 ? 'url(#berry)' : 'url(#glass)') +
    crystal(64, 75, 0.55, -32, 'url(#glass)') +
    G('translate(59 21) scale(.18)', flash)
  save(
    'wall.hedge.' + name,
    k % 2
      ? G('translate(100 0) scale(-1 1)', rock + (k === 1 ? cluster : ''))
      : rock + (k === 2 ? cluster : ''),
  )
}
const flower = (colour) =>
  pair(P('M50 89Q17 93 6 64Q37 58 50 89', 'url(#mint)', ink, 3)) +
  repeat(5, (i) =>
    G(
      'rotate(' + i * 72 + ' 50 45)',
      P('M50 52Q13 30 45 15L50 3L55 15Q87 30 50 52', colour, ink, 3) + O(47, 22, 4, 6, '#fffd'),
    ),
  ) +
  O(50, 45, 14, 14, 'url(#orange)', ink) +
  O(45, 41, 5, 5, white)
for (const [key, col] of Object.entries({ blue: '#5d99ff', pink: '#ff71b7', yellow: '#fff798' }))
  save('decor.flower.' + key, flower(col))
save('ui.sprout', flower('#b098ff'))
save('effect.leaf_burst', flash)
save('effect.exit_bloom', flower('#ffffac'))
save('effect.grass_growth', flower('#abffd1'))
const shield =
  pair(P('M4 22H17L23 39V64L17 78H4Z', 'url(#metal)', ink, 4) + O(13, 50, 6, 10, cyan, ink, 2)) +
  P('M20 42H80M20 59H80', 'none', '#194880', 8) +
  P('M20 42H80M20 59H80', 'none', cyan, 4) +
  G('translate(33 32) scale(.35)', flash)
save('safe.thorns.closed', shield)
const ring =
  O(50, 50, 47, 47, 'url(#metal)', ink, 4) +
  O(50, 50, 37, 37, 'url(#hull)', ink, 4) +
  repeat(8, (i) => G(`rotate(${i * 45} 50 50)`, O(50, 8, 6, 2, cyan)))
save(
  'exit.portal',
  ring + O(50, 50, 32, 32, '#1b153f') + P('M31 49L50 30L69 49M31 67L50 48L69 67', 'none', '#fff29e', 7),
)
save(
  'exit.active',
  O(50, 50, 44, 44, 'url(#glass)', cyan, 5) +
    repeat(4, (i) => G(`rotate(${90 * i} 50 50)`, P('M50 50Q22 41 41 17L51 11Q30 35 50 50', '#c4fff9'))) +
    G('translate(29 29) scale(.42)', flash),
)
save(
  'interactive.stump.entrance',
  ring +
    O(50, 50, 34, 34, '#170b39', '#ff88eb', 5) +
    O(50, 54, 24, 22, 'none', '#a84cef', 4) +
    O(50, 58, 14, 12, 'none', '#613098', 4),
)
save('interactive.scent_blossom', flower('url(#berry)'))
save(
  'interactive.bloom_gate.closed',
  pair(crystal(32, 89, 1.35, -14, 'url(#berry)')) + crystal(50, 94, 1.62, 0, 'url(#hull)'),
)
save(
  'interactive.bloom_gate.open',
  pair(
    G('translate(3 33) scale(.43)', flower('#ff9cce')) + G('translate(9 2) scale(.35)', flower('#ffde8a')),
  ) + G('translate(0 35)', shield),
)
save(
  'interactive.bramble.one_way',
  P('M50 4L94 55H69V89H31V55H6Z', 'url(#orange)', ink, 5) + P('M28 46L50 23L72 46', 'none', white, 6),
)
const pool =
  ring + O(50, 50, 35, 35, 'url(#glass)') + P('M18 52Q35 45 50 53T82 51M30 64Q45 59 62 66', 'none', cyan, 4)
save('decor.pond', pool)
save(
  'decor.stepping_stones',
  O(26, 64, 17, 13, 'url(#metal)', ink) +
    O(47, 34, 16, 13, 'url(#metal)', ink) +
    O(75, 56, 17, 13, 'url(#metal)', ink),
)
save(
  'interactive.water.plugged',
  ring +
    O(50, 50, 34, 34, 'url(#orange)', ink) +
    P('M50 20Q11 67 50 76Q89 67 50 20', 'url(#glass)', white, 4),
)
save('interactive.water.released', pool)
save(
  'interactive.log',
  P('M4 8H196V42H4Z', 'url(#metal)', ink, 5) +
    repeat(7, (i) => P(`M${8 + i * 27} 38l13 -26h12l-13 26Z`, '#eb693b')) +
    O(100, 25, 22, 22, ink) +
    O(100, 25, 14, 14, cyan),
  200,
  50,
)
for (const wet of [false, true])
  save(
    'interactive.channel.' + (wet ? 'flowing' : 'dry'),
    tile(wet ? '#3279e5' : '#453462') +
      P('M0 3H100M0 23H100', 'none', wet ? '#5df9ff' : '#f7c57c', 5) +
      P('M0 12H100', 'none', wet ? '#b9ffff' : '#20183b', 4),
    100,
    26,
  )

// A low saucer with deployed feet, a glass observation dome and a striped hatch.
const feet = pair(
  P('M32 63L23 84H13V91H34L45 67Z', 'url(#metal)', ink, 3) + P('M13 89H34', 'none', '#343056', 6),
)
const hull =
  O(50, 57, 43, 22, 'url(#hull)', ink) +
  P('M4 51Q11 34 50 33Q89 34 96 51Q99 62 80 66Q50 74 20 66Q1 62 4 51Z', 'url(#metal)', ink) +
  P('M5 53Q50 74 95 53', 'none', ink, 8) +
  P('M5 51Q50 72 95 51', 'none', '#ff8437', 5) +
  pair(O(18, 54, 4, 4, cyan, ink, 2) + O(30, 58, 4, 4, cyan, ink, 2))
const dome =
  P('M24 45Q25 10 50 10Q75 10 76 45Q50 58 24 45', 'url(#glass)', ink, 3) +
  P('M33 32Q35 22 46 19', 'none', white, 5) +
  O(57, 20, 3, 3, white) +
  P('M24 44Q50 56 76 44', 'none', ink, 5) +
  P('M24 42Q50 54 76 42', 'none', white, 3)
const hatch =
  P('M42 61H58L62 89H38Z', 'url(#hull)', ink, 2) + P('M43 69H57M42 76H58M41 83H59', 'none', cyan, 2)
save('decor.lander', O(80, 87, 66, 12, '#16073369') + G('scale(1.6 1)', feet + hull + dome + hatch), 160, 100)
const eye = (x, y, r) =>
  O(x, y, r, r, white, ink, 3) +
  O(x, y - r * 0.16, r * 0.64, r * 0.71, ink) +
  O(x - r * 0.22, y - r * 0.46, r * 0.22, r * 0.22, white)
save(
  'chaser.caterpillar.body',
  pair(P('M34 38L22 11', 'none', ink, 5) + O(21, 12, 8, 8, '#ffbd43', ink)) +
    repeat(3, (i) => O(50, 79 - 15 * i, 20 + 5 * i, 17, 'url(#mint)', ink, 4)) +
    O(50, 38, 33, 24, 'url(#mint)', ink, 4) +
    pair(eye(36, 34, 11)) +
    P('M41 51Q50 57 59 51', 'none', ink, 3),
)
save(
  'chaser.raven.body',
  pair(
    P('M32 37Q11 23 5 17L8 67L20 60L28 79L44 56Z', 'url(#berry)', ink, 4) +
      P('M11 37L21 53L26 42', 'none', '#ffefa9', 4),
  ) +
    P('M23 14L39 24H61L77 14L73 63L50 91L27 63Z', 'url(#berry)', ink, 4) +
    eye(50, 44, 18) +
    P('M43 66L50 77L57 66Z', '#ffcc4d', ink),
)
save(
  'chaser.gunner.body',
  pair(P('M33 57L19 38L12 59L31 75Z', 'url(#metal)', ink, 4)) +
    O(50, 63, 30, 29, 'url(#orange)', ink, 4) +
    P('M22 69Q50 85 78 69', 'none', ink, 9) +
    P('M24 67Q50 82 76 67', 'none', cyan, 4) +
    pair(O(19, 45, 12, 12, 'url(#orange)', ink, 4)) +
    O(50, 49, 29, 25, 'url(#orange)', ink, 4) +
    eye(50, 48, 17) +
    P('M41 26V9H59V26Z', 'url(#metal)', ink, 4) +
    P('M36 5H64V15H36Z', '#ff4263', ink, 4) +
    P('M43 7H57', 'none', '#fff6b0', 4),
)
save(
  'effect.ray',
  O(50, 25, 48, 24, '#ff22784f') +
    P('M4 25L62 9Q99 11 99 25Q99 39 62 41Z', '#ff365a', '#a5184f', 3) +
    O(67, 25, 26, 9, '#ffffb7') +
    O(77, 24, 8, 7, white),
  100,
  50,
)
writeFileSync(new URL('manifest.json', out), JSON.stringify(manifest, null, 2) + '\n')
console.log(Object.keys(manifest).length, 'space sprites')
