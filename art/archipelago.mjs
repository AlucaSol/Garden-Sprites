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
// Seen from the masthead. The crown, folded brim and feather cover the face.
const cutlass=P('M9 57Q0 36 15 4Q12 32 22 50Z','#d4faff',ink,3)+
 P('M6 60L25 50M16 56L20 70','none',ink,9)+P('M6 60L25 50M16 56L20 70','none',gold,4)
asset('chaser.beetle.body',
 O(50,58,33,34,'#912337',ink,4)+
 pair(O(20,55,12,18,'#df3841',ink,4)+R(10,39,19,10,4,gold,ink)+O(19,37,8,7,'#e8a468',ink))+
 cutlass+O(50,55,30,29,'#64342b',ink,3)+
 P('M50 6 Q60 7 71 27 Q77 42 94 59 Q89 84 63 75 Q50 71 36 76 Q10 85 7 59 Q27 37 33 24 Q40 8 50 6Z','#28213b',ink,4)+
 P('M50 11 Q63 18 68 36 L88 59 Q85 74 64 69 Q50 65 35 70 Q14 75 13 59 L34 34 Q40 16 50 11Z','#574264',gold,4)+
 O(50,45,21,21,'#201c37',ink,3)+P('M34 42Q47 18 66 40Q49 31 34 42','#52516e')+
 P('M55 60Q84 52 75 13Q93 23 91 39L86 35L87 46Q77 63 55 60Z','#fb5448',ink,2)+
 P('M53 63Q76 56 81 28','none','#ffe594',3)+O(53,62,6,6,'#18c5c1',gold,3))
for(const [kind,scarf,shade] of [['cat','#9844d0','#53206f'],['crow','#19c4bf','#085782']]){
 const bone=P('M15 22L10 51L27 63','none',ink,14)+P('M15 22L10 51L27 63','none',white,7)+O(11,51,7,7,white,ink)+
 R(6,12,18,15,6,white,ink)+P('M12 14V20M18 14V20','none','#aa876c',2)
 asset('chaser.'+kind+'.body',
 pair(bone)+O(50,57,28,33,shade,ink,4)+
 P('M50 58V92','none',ink,12)+P('M50 58V92','none',white,6)+
 [66,76,86].map((y,i)=>P(`M${25+5*i} ${y-5} Q50 ${y+5} ${75-5*i} ${y-5}`,'none',white,5)).join('')+
 O(50,55,34,18,scarf,ink,4)+P('M73 51L96 69L84 69L90 85L65 62Z',scarf,ink)+
 P('M28 18Q50 5 72 18L80 31Q85 59 62 64Q50 70 38 64Q15 59 20 31Z','#decdb0',ink,4)+
 O(49,36,26,23,white)+P('M43 12L49 25L44 31L55 40L51 47M45 31L35 33L29 29','none','#b59178',2.6)+
 P('M21 43Q32 64 62 56Q73 53 79 43','none',scarf,5))
}
asset(
  'chaser.raven.wings',
  pair(
    P('M46 31Q23 11 2 21L9 32L3 36L12 46L6 51L20 60L16 67L39 77L47 62Z','#1d83cf',ink,3)+
    P('M45 33Q24 16 9 25L18 32L11 36L25 45L19 48L35 60L45 57Z',gold,ink,2)+
    P('M48 32Q35 14 17 24L25 31L20 34L36 44L33 49L47 54Z','#ff4837',ink,2)
  ),
)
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
