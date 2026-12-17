export function icons({ path: p, oval: o, flower, leaf, group, repeat: r }) {
  const navy = '#254d44',
    line = (d, w = 6) => p(d, 'none', navy, w)
  return {
    local:
      p('M16 44L51 15L84 44V84H17Z', '#ffc858', navy, 6) +
      p('M8 47L50 10L92 47L83 56L50 29L17 56Z', '#ff8564', navy, 6) +
      p('M38 84V63A12 12 0 0 1 62 63V84', '#9e6045', navy, 5) +
      leaf(25, 84, -51, 0.85, '#75bf42') +
      flower(77, 73, 13, '#ff7794'),
    online:
      o(50, 50, 40, 40, '#66d2ef', navy, 6) +
      p(
        'M15 35L28 21L53 16L59 29L42 34L48 49L38 59L22 54M52 60L69 48L85 54L76 75L64 84Z',
        '#9ad950',
        navy,
        4,
      ) +
      line('M71 11Q106 7 91 35M19 89Q-9 87 8 61', 5),
    levels:
      p('M10 24L37 11L64 24L90 11V76L64 89L37 76L10 89Z', '#ffdd86', navy, 6) +
      p('M37 14L64 26V86L37 74Z', '#f8bc54') +
      p('M12 69L35 48L62 67L88 45V75L64 87L37 74L12 87', '#9fce53', navy, 4) +
      p('M61 61Q25 26 48 10Q65 -1 79 16Q90 32 61 61', '#ff7962', navy, 5) +
      o(62, 25, 8, 8, '#fff5bb'),
    settings:
      r(8, (i) => group(`rotate(${i * 45} 50 50)`, p('M40 24L43 6H57L60 24', '#9cc5c9', navy, 6))) +
      o(50, 50, 34, 34, '#99c0c9', navy, 5) +
      o(50, 50, 15, 15, '#fff7d9', navy, 5),
    help:
      p('M8 20Q28 12 50 26Q75 12 92 20V82Q74 76 50 89Q29 76 8 82Z', '#ffae78', navy, 6) +
      p('M14 13Q31 10 50 22Q71 10 86 13V72Q70 67 50 81Q31 67 14 72Z', '#fff8ca', navy, 5) +
      line('M50 23V80M23 32L39 36M23 45L39 49M23 58L39 62', 4) +
      leaf(61, 61, 20, 1, '#6cb64a'),
    debug:
      line('M15 30L83 72M16 72L83 30M9 51H91M33 9L66 45M67 9L34 45', 7) +
      o(50, 32, 18, 19, navy) +
      o(50, 59, 29, 31, '#ff714e', navy, 6) +
      line('M50 28V89') +
      o(35, 51, 6, 6, navy) +
      o(65, 65, 6, 6, navy),
    sound:
      p('M10 35H28L51 15V85L28 65H10Z', navy, navy, 6) + line('M65 33Q80 50 65 67M76 19Q102 50 76 81', 7),
    mute: p('M10 35H28L51 15V85L28 65H10Z', navy, navy, 6) + line('M66 38L90 62M66 62L90 38', 7),
    lock:
      p('M28 44V34A22 22 0 0 1 72 34V44', 'none', navy, 10) +
      p('M17 42H83V87H17Z', navy, navy, 6) +
      o(50, 64, 7, 10, '#fff6da'),
    pause: p('M24 19H39V81H24ZM61 19H76V81H61Z', navy, navy, 7),
    sprout: leaf(51, 77, -44, 2, '#69b836') + leaf(52, 78, 44, 1.8, '#4d9737') + line('M50 86V62', 5),
    solo: o(50, 50, 39, 39, '#f68f58', navy, 6) + line('M40 38L54 27V74M39 74H69', 8),
    duo: o(50, 50, 39, 39, '#87c6ff', navy, 6) + line('M34 39C39 15 80 28 60 51L33 73H69', 8),
  }
}
