// Original vector masters for the Himalayan pack. Run with node art/himalaya.mjs.
import { writeFileSync, mkdirSync } from 'node:fs'
import { random } from '../src/levels.js'
const out = new URL('../assets/himalaya/', import.meta.url)
mkdirSync(out, { recursive: true })
const manifest = {},
  rand = random(6082)
const ink = '#273454',
  white = '#fffefa',
  snow = '#e7f3ff'
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const P = (d, f, s = 'none', w = 3) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
const O = (x, y, w, h, f, s = 'none', k = 3) =>
  `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${f}" stroke="${s}" stroke-width="${k}"/>`
const G = (t, d) => `<g transform="${t}">${d}</g>`
const pair = (body) => body + G('translate(100 0) scale(-1 1)', body)
const grad = (id, ...colors) =>
  `<linearGradient id="${id}" x1=".25" x2=".6" y2="1">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
const defs =
  grad('ice', '#ffffff', '#edf5ff', '#b0cbed') +
  grad('rock', '#aabbd3', '#65799a', '#35486c') +
  grad('gold', '#fff290', '#ffbe36', '#e96722') +
  grad('lake', '#146ba9', '#17bed2', '#9cfcf3') +
  grad('leaf', '#d5ed84', '#549c71', '#227166')
const save = (key, body, w = 100, h = 100) => {
  const src = key + '.svg'
  manifest[key] = { src, forward: 'up', scale: 1, anchor: [0.5, 0.5], frames: 1 }
  writeFileSync(
    new URL(src, out),
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}" stroke-linejoin="round" stroke-linecap="round"><defs>${defs}</defs>${body}</svg>`,
  )
}
const stone = (x, y, s) =>
  G(
    `translate(${x} ${y}) scale(${s})`,
    O(0, 4, 10, 4, '#25396140') +
      P('M-9 2L-6 -4L2 -7L7 -4L10 2L5 6L-6 6Z', 'url(#rock)', ink, 1) +
      P('M-8 1L-5 -4L2 -6L6 -4L1 0Z', snow),
  )
const leaves = pair(
  P('M50 84Q18 92 4 58Q39 52 50 84', 'url(#leaf)', '#2d6659', 3) + P('M44 81L20 66', 'none', '#1d685c', 2),
)
function lotus(colour) {
  return (
    leaves +
    repeat(8, (i) =>
      G(
        `rotate(${i * 45} 50 46)`,
        P('M50 52Q29 35 50 5Q72 31 50 52', colour, '#433665', 2.5) +
          P('M44 30Q45 19 51 13L49 28Z', '#ffffff9c'),
      ),
    ) +
    O(50, 46, 15, 15, 'url(#gold)', '#914a40', 3) +
    O(46, 42, 6, 5, white)
  )
}
for (const [name, col] of Object.entries({ yellow: '#fff4a3', pink: '#ff669d', blue: '#5e9bff' }))
  save('decor.flower.' + name, lotus(col))
save('ui.sprout', lotus('#6b9dff'))
save('effect.exit_bloom', lotus('#fff3a3'))
save('effect.grass_growth', leaves + P('M50 83Q19 48 52 9Q85 46 50 83', 'url(#leaf)', ink))
save(
  'effect.leaf_burst',
  repeat(6, (i) =>
    G(
      `rotate(${i * 60} 50 50)`,
      P('M50 50V6M35 18L50 33L65 18', 'none', '#9ed9fc', 8) +
        P('M50 50V6M35 18L50 33L65 18', 'none', white, 4),
    ),
  ),
)
const tile = (fill) => `<rect width="100" height="100" fill="${fill}"/>`
const scatter = (n, body) =>
  repeat(n, (i) =>
    G(
      `translate(${Math.floor(rand() * 96) + 2} ${Math.floor(rand() * 96) + 2}) rotate(${Math.round(rand() * 50) - 25})`,
      body(i),
    ),
  )
save(
  'tile.lawn',
  tile('#e2ecff') + scatter(44, (i) => P('M-15 6Q-3 -6 12 -5Q-5 1 -15 6', i % 3 ? '#fff6' : '#b4c7e84a')),
)
for (let k = 0; k < 4; k++) {
  const suffix = k ? '.' + k : ''
  save(
    'tile.path.dirt' + suffix,
    tile('#dccabe') +
      scatter(42, (i) => O(0, 0, rand() * 4 + 1, rand() * 2 + 1, i % 2 ? '#fff5ee63' : '#916d6d37')) +
      scatter(5, (i) =>
        G(
          'scale(' + (0.35 + rand() * 0.38) + ')',
          O(0, 3, 9, 5, '#78636964') +
            P('M-9 1L-4 -6L4 -5L9 1L5 5H-6Z', i % 2 ? '#bca6a0' : '#faf3ec') +
            P('M-7 -1L-4 -6H5L0 0', '#fffd'),
        ),
      ),
  )
  save(
    'tile.path.grass' + suffix,
    tile('#8ed3ab') +
      scatter(20, (i) => O(0, 0, 6, 3, i % 2 ? '#c7efaa69' : '#5da79d42')) +
      scatter(8, (i) => P('M-4 4Q-6 -3 -9 -4L-2 0Q-3 -5 1 -8L1 0L7 -5L3 4', i % 2 ? '#55a68c' : '#cef7a9')),
  )
}
const crest =
  P(
    'M4 45Q0 20 18 12Q22 3 43 6Q57 0 68 6Q91 2 97 21Q103 44 92 42Q84 32 72 36L62 43Q55 48 50 39Q36 35 27 46Q13 61 4 45',
    'url(#ice)',
    '#748eb9',
    2,
  ) + P('M9 31Q14 13 31 13Q44 5 55 10Q68 8 75 13Q51 12 44 19Q22 15 9 31', white)
for (const [k, name] of ['straight', 'corner', 'end', 'junction'].entries()) {
  const split = [64, 37, 51, 72][k]
  const rock =
    P('M3 40L12 19L72 13L91 25L98 49L96 81Q95 95 79 97L20 97Q2 95 3 82Z', 'url(#rock)', '#354765', 3) +
    P(`M4 70L19 53L${split} 29L${split - 9} 58L19 84L4 82Z`, '#a4b0c083') +
    P(`M7 78L${split} 41L${split - 6} 64L42 91L16 92Z`, 'url(#rock)') +
    P(`M20 96L${split - 6} 68L${split} 43L76 30L${split + 3} 62L86 51L${split + 6} 72L45 95Z`, '#2c416268') +
    P('M48 84L67 56L87 47L95 73L78 87L58 91Z', 'url(#rock)') +
    P('M51 80L68 57L85 49L77 62Z', '#d4d9ea6b') +
    P('M12 61L25 46L38 47M41 76L49 68', 'none', '#cfdbed7a', 2) +
    (k % 2 ? G('translate(49 37) scale(.49 .53)', crest) : G('translate(4 34) scale(.38 .4)', crest)) +
    (k === 2 || k === 0 ? stone(27, 84, 1.05) + stone(14, 87, 0.55) : '') +
    crest
  save('wall.hedge.' + name, k % 2 ? G('translate(100 0) scale(-1 1)', rock) : rock)
}
const flags =
  P('M2 28Q50 49 98 28', 'none', ink, 4) +
  ['#3c7ff1', white, '#fa545a', '#37c792', '#ffce34']
    .map((col, i) =>
      G(
        `translate(${7 + i * 18} ${[30, 36, 38, 36, 30][i]}) rotate(${[17, 8, 0, -8, -17][i]})`,
        P('M0 0H15V26L8 24L0 27Z', col, '#5a4557', 1.8) + P('M4 6H11M4 10H9', 'none', '#fff9', 2),
      ),
    )
    .join('')
save('safe.thorns.closed', flags)
save(
  'interactive.bloom_gate.closed',
  pair(
    P('M6 86Q14 57 3 28L25 36L19 6L51 40L42 84Z', 'url(#leaf)', ink, 4) +
      G('translate(0 38) scale(.56 .65)', crest),
  ) + O(50, 45, 13, 20, 'url(#ice)', ink),
)
save(
  'interactive.bloom_gate.open',
  pair(
    G('translate(0 30) scale(.38)', lotus('#ff94bd')) + G('translate(6 53) scale(.34)', lotus('#fff6b3')),
  ) + flags,
)
for (const side of ['left', 'right'])
  for (const open of [false, true]) {
    const gate =
      P('M5 90L8 48L3 29L22 35L30 3L44 33L61 16L69 45L88 37L82 58L98 68L95 92Z', '#486b78', ink, 4) +
      G('translate(0 25) scale(.81 .58)', crest) +
      G('translate(0 59) scale(.98 .49)', crest) +
      (open
        ? G('translate(12 15) scale(.67)', lotus('#ff6897')) +
          G('translate(48 47) scale(.46)', lotus('#ffed9a'))
        : '')
    save(
      'exit.thorns.' + side + '.' + (open ? 'blooming' : 'closed'),
      side === 'left' ? gate : G('translate(100 0) scale(-1 1)', gate),
    )
  }
const pool =
  O(50, 51, 45, 41, 'url(#rock)', ink) +
  O(50, 50, 36, 33, 'url(#lake)', snow, 4) +
  P('M26 53Q41 29 61 38T66 63Q48 74 39 59T57 50', 'none', '#b3ffff', 4) +
  stone(18, 25, 1) +
  stone(78, 22, 1.2) +
  stone(70, 84, 1)
save('decor.pond', pool)
save('decor.stepping_stones', stone(27, 62, 1.7) + stone(53, 40, 1.7) + stone(77, 60, 1.5))
save('interactive.water.released', pool)
save(
  'interactive.water.plugged',
  pool + O(50, 51, 24, 23, 'url(#gold)', ink) + P('M50 30Q21 64 50 67Q79 64 50 30', 'url(#lake)', white),
)
save(
  'interactive.stump.entrance',
  O(50, 55, 45, 39, 'url(#rock)', ink) +
    O(50, 58, 32, 25, ink, '#acc6eb', 4) +
    O(50, 63, 24, 16, '#151932') +
    crest +
    stone(19, 82, 1.4) +
    stone(79, 80, 1.6),
)
save('interactive.scent_blossom', lotus('#ff59c4') + O(50, 46, 9, 9, '#fffbbc'))
save(
  'interactive.bramble.one_way',
  pair(P('M4 80L15 61L3 37L23 49L30 17L41 63L25 84Z', 'url(#ice)', ink)) +
    P('M50 9L80 48H62V90H38V48H20Z', 'url(#gold)', ink, 4),
)
save(
  'interactive.log',
  P('M10 4H190Q202 21 190 45H9Q-4 26 10 4Z', '#955147', ink, 4) +
    P('M11 12H185M39 36H165', 'none', '#eca061', 5) +
    P('M5 18Q7 1 28 3H163Q194 -2 194 17Q146 10 127 18Q109 22 98 15Q52 9 5 18', 'url(#ice)') +
    O(100, 25, 16, 16, 'url(#gold)', ink) +
    O(100, 25, 7, 7, ink),
  200,
  50,
)
for (const wet of [false, true])
  save(
    'interactive.channel.' + (wet ? 'flowing' : 'dry'),
    tile(wet ? '#1f8aca' : '#455374') +
      P('M0 4H100M0 22H100', 'none', wet ? '#7efcff' : '#f4daae', 5) +
      P('M0 11H100', 'none', wet ? '#a3ffff' : '#705d69', 4),
    100,
    26,
  )

const eyes = pair(O(34, 36, 5, 6, ink) + O(33, 34, 2, 2, white))
for (const [name, light, dark, highlight] of [
  ['one', '#ff5079', '#ae2456', '#ffbc5a'],
  ['two', '#448afa', '#2544a8', '#8df6ff'],
]) {
  const coat =
    O(50, 62, 31, 30, dark, ink, 4) +
    pair(O(15, 57, 11, 18, light, ink, 4) + O(14, 50, 10, 10, highlight, ink)) +
    P('M41 63L28 87L46 96L55 70', highlight, ink) +
    P('M60 63L64 96L83 89L70 59', highlight, ink) +
    O(50, 65, 32, 15, light, ink, 4) +
    P('M23 67Q50 80 77 67', 'none', highlight, 5)
  const hood =
    O(50, 41, 35, 34, white, ink, 4) +
    O(50, 34, 28, 23, '#ffc48e', ink, 3) +
    pair(O(31, 35, 6, 5, '#fe8254')) +
    G('translate(0 6)', eyes) +
    P('M15 45Q6 12 30 9L31 19Q50 10 69 19L70 8Q94 17 85 46L74 38Q47 28 25 39Z', light, ink, 4) +
    P('M18 40Q50 22 82 40', 'none', white, 6) +
    P('M28 25L35 20L41 24L49 17L57 23L63 18L72 25', 'none', highlight, 4) +
    O(50, 11, 11, 10, highlight, ink) +
    O(47, 8, 5, 3, white) +
    P('M43 51Q50 56 57 51', 'none', ink, 3) +
    P('M23 56Q50 67 77 56L70 72Q50 79 30 71Z', dark, ink) +
    P('M31 64Q53 72 69 64', 'none', highlight, 4)
  save('character.gardener.' + name + '.body', coat + hood)
  save('ui.player.' + name, coat + hood)
}
// Alpine stream crab and jumping spider use the two six-leg motion rigs.
// The front pair of the spider's legs lives on the body sprite.
save(
  'chaser.beetle.body',
  pair(
    P('M34 48Q2 43 8 15L19 25L28 7Q42 20 25 35L40 42Z', '#ff7042', ink, 4) +
      P('M13 28L20 33', 'none', '#ffd474', 5),
  ) +
    O(50, 57, 32, 27, '#dc463b', ink, 4) +
    O(50, 49, 28, 19, '#ff8551') +
    pair(O(36, 33, 10, 11, white, ink)) +
    eyes +
    P('M39 63Q50 69 61 63', 'none', ink, 3),
)
save(
  'chaser.caterpillar.body',
  pair(P('M33 49L15 32L24 13', 'none', ink, 7)) +
    O(50, 65, 30, 27, '#6f45bc', ink, 4) +
    P('M29 66L50 77L71 66M34 81L50 86L66 81', 'none', '#ee98fa', 6) +
    O(50, 37, 28, 23, '#b271e3', ink, 4) +
    pair(
      O(39, 31, 10, 11, ink) +
        O(37, 28, 4, 4, white) +
        O(22, 40, 5, 5, ink) +
        P('M40 46L47 48L44 57Z', white),
    ),
)
for (const panda of [false, true]) {
  const fur = panda ? '#f57938' : '#c3cfdf'
  const tail =
    P('M45 73Q83 108 89 63', 'none', ink, 19) +
    P('M45 73Q83 108 89 63', 'none', fur, 13) +
    P('M85 65L94 68M79 75L87 82M66 82L66 91', 'none', panda ? '#76363a' : ink, 5)
  const ears = pair(P('M16 44L13 10Q14 4 35 16L38 30Z', fur, ink, 4) + P('M21 31L19 16L32 23Z', '#9d5761'))
  const face =
    O(50, 41, 36, 30, fur, ink, 4) +
    pair(
      P('M19 40L35 27L48 45L30 54Z', panda ? white : '#65708b') +
        O(35, 40, 5, 5, ink) +
        O(33, 38, 2, 2, white),
    ) +
    O(50, 53, 16, 11, white) +
    P('M42 48Q50 45 58 48L50 56Z', ink) +
    (panda
      ? pair(O(35, 25, 8, 4, white))
      : pair(O(42, 21, 4, 5, ink) + O(27, 53, 4, 3, ink) + O(20, 33, 3, 3, ink)))
  save(
    'chaser.' + (panda ? 'crow' : 'cat') + '.body',
    tail + O(50, 63, 29, 26, fur, ink, 4) + O(50, 68, 26, 10, panda ? '#653442' : '#697494') + ears + face,
  )
}
save(
  'chaser.raven.body',
  P('M35 62L29 94L50 84L71 94L65 62Z', '#70415b', ink, 4) +
    O(50, 57, 25, 30, '#de7034', ink, 4) +
    pair(
      P('M35 33Q6 27 4 79L15 68L19 80L30 61Q42 55 35 33', '#4f567e', ink, 4) +
        P('M27 41L15 58L22 40Z', '#afb4d0'),
    ) +
    O(50, 35, 24, 23, 'url(#gold)', ink, 4) +
    P('M26 28L49 36L74 28L66 45H35Z', ink) +
    pair(O(38, 36, 4, 4, white)) +
    P('M38 22L50 3L62 22L50 32Z', '#ffbd39', ink),
)
writeFileSync(new URL('manifest.json', out), JSON.stringify(manifest, null, 2) + '\n')
console.log('Himalayan sprites:', Object.keys(manifest).length)
