export function logo({ grad, leaf, flower }) {
  // Hand-lettered paths on two gently arcing baselines.
  const letters = {
    G: 'M76 20C62 -2 12 3 11 49S64 108 78 75L78 54H51',
    a: 'M58 34L58 89M57 46C44 19 7 31 8 63S47 103 58 72',
    r: 'M11 35L11 90M12 64Q19 27 44 34',
    d: 'M59 4V89M58 49C49 19 7 32 8 63S46 103 58 73',
    e: 'M13 63L58 56C57 15 5 18 8 61Q10 108 57 88',
    n: 'M10 36V90M10 60C21 21 58 28 58 54V90',
    S: 'M71 19C54 -2 12 4 12 28C12 53 74 43 73 71S23 103 8 81',
    p: 'M10 34V116M11 49C31 14 64 35 62 63S24 102 12 75',
    i: 'M13 36L13.1 89M13 5V6',
    t: 'M25 12V73Q25 96 50 87M6 37H47',
    s: 'M52 33C31 21 7 29 10 45S57 58 54 80Q49 104 7 88',
  }
  const word = (str, xs, ys) =>
    Array.from(
      str,
      (c, i) =>
        `<path transform="translate(${xs[i]} ${ys[i]}) rotate(${(i - (str.length - 1) / 2) * 3} 30 55)" d="${letters[c]}"/>`,
    ).join('')
  const top = word('Garden', [57, 161, 241, 303, 384, 464], [43, 29, 23, 22, 28, 43])
  const bottom = word('Sprites', [52, 148, 232, 294, 334, 400, 480], [162, 150, 142, 138, 142, 150, 163])
  const ink = '#1b523e'
  return (
    grad('ivory', '#fffef1', '#fff1bc') +
    grad('sun', '#ffee75', '#ffb934') +
    leaf(279, 48, -54, 1.9, '#194b38') +
    leaf(280, 52, 49, 1.85, '#194b38') +
    leaf(275, 44, -54, 1.51, '#90d33a') +
    leaf(283, 49, 49, 1.46, '#5abb3b') +
    [
      [52, ink, 9],
      [51, ink, 0],
      [42, '#37814a', 4],
      [34, ink, 1],
      [28, '#e7ae56', 3],
      [28, 'url(#ivory)', 0],
      [23, 'url(#ivory)', -2],
    ]
      .map(
        ([w, c, y]) =>
          `<g transform="translate(0 ${y})" fill="none" stroke-width="${w > 30 ? w : w - 6}"><g stroke="${c}">${top}</g><g stroke="${y === 3 ? '#e07921' : typeof c === 'string' && c.startsWith('url') ? 'url(#sun)' : c}">${bottom}</g></g>`,
      )
      .join('') +
    flower(308, 144, 20, '#fff8ed') +
    flower(308, 144, 17, '#ff7e77') +
    leaf(54, 153, -64, 1.48, '#1c6843') +
    leaf(54, 151, -61, 1.24, '#8ec940') +
    leaf(542, 173, 64, 1.62, ink) +
    leaf(542, 171, 64, 1.34, '#9ad944')
  )
}
export function scene({ path: p, oval: o, leaf, flower: f, grad, repeat: r, group: g, rand }) {
  const hill = (d, c) => p(d + 'V920H0Z', c)
  const cluster = (x, y, s, c) =>
    g(
      `translate(${x} ${y}) scale(${s})`,
      o(0, 0, 110, 71, c) +
        o(-80, 8, 66, 53, c) +
        o(72, -13, 62, 55, c) +
        o(-34, -43, 66, 52, c) +
        o(27, -32, 60, 50, c),
    )
  const cloud = (x, y, s) =>
    g(
      `translate(${x} ${y}) scale(${s})`,
      p(
        'M-240 3Q-239 -24 -168 -30Q-167 -58 -129 -58Q-106 -165 0 -116Q57 -104 62 -52Q111 -80 144 -26Q222 -25 229 3',
        '#ffffed',
      ) +
        o(-12, 5, 243, 9, '#fffdea') +
        o(98, 32, 90, 5, '#fffdea'),
    )
  const tree = (x, y, s) =>
    g(
      `translate(${x} ${y}) scale(${s})`,
      p('M-13 5L-3 -166L13 5', '#6e7951') +
        o(0, -124, 44, 99, '#5ca659') +
        o(-8, -146, 37, 72, '#80bf5b') +
        o(-17, -169, 23, 40, '#aad558'),
    )
  const fence = (x, y, tilt) =>
    g(
      `translate(${x} ${y}) rotate(${tilt})`,
      p('M0 0H480V20H0M0 46H480V64H0', '#dba872', '#a06a49', 3) +
        r(10, (i) =>
          g(
            `translate(${i * 51} 0)`,
            p('M0 86V-17L14 -32L29 -17V86', '#fff1c3', '#b07551', 3) +
              p('M23 -15V86H29V-16', '#ecbb7e') +
              o(14, 10, 3, 3, '#c18a5c'),
          ),
        ),
    )
  const cottage = g(
    'translate(310 493) rotate(-4)',
    p('M-99 15L-102 -118L0 -202L96 -105V20Z', '#ffe8af', '#91523e', 6) +
      p('M-92 -10H90V22H-92M-95 -85H93V-64L-13 -150L-94 -43', '#f0b677') +
      p('M-86 -137L-83 -237H-49L-48 -147', '#bd6954', '#87463a', 5) +
      p('M-93 -219V-244H-39V-224Z', '#f7b05e', '#87463a', 5) +
      p(
        'M-146 -76Q-98 -97 -50 -196Q-18 -262 10 -246C41 -239 73 -101 142 -94Q129 -58 75 -79Q25 -105 1 -163Q-80 -26 -146 -76',
        '#d64f38',
        '#963a30',
        7,
      ) +
      p(
        'M-141 -79Q-85 -99 -43 -200Q-4 -276 21 -224Q48 -144 102 -109Q68 -118 27 -173Q6 -192 -4 -185Q-83 -60 -141 -79',
        '#ff8454',
      ) +
      p('M-99 -113Q-76 -119 -33 -202Q-19 -233 3 -232', 'none', '#ffbd76', 9) +
      p('M-41 22V-24A34 37 0 0 1 27 -24V22', '#5dafa1', '#ac6548', 6) +
      o(13, -8, 6, 6, '#ffe38c', '#b27841', 2) +
      o(-2, -100, 24, 24, '#6abad0', '#98553c', 6) +
      p('M-21 -100H17M-2 -118V-81', 'none', '#ffeca1', 5) +
      p('M45 -48H84V-10H45Z', '#74b8b2', '#96563e', 5) +
      p('M64 -47V-11M47 -29H82', 'none', '#fff7c7', 4) +
      r(4, (i) => f(45 + i * 13, -6, 10, i % 2 ? '#ff9d9b' : '#ffd648')),
  )
  const arch = g(
    'translate(1290 522)',
    p('M-110 0V-145A110 110 0 0 1 110 -145V0', 'none', '#83523a', 39) +
      p('M-110 0V-145A110 110 0 0 1 110 -145V0', 'none', '#f5bb79', 24) +
      r(18, (i) => {
        const angle = (Math.PI * i) / 17
        const x = -112 * Math.cos(angle),
          y = -144 - Math.sin(angle) * 113
        return (
          cluster(x, y, 0.28, i % 2 ? '#3b984f' : '#58ac47') +
          leaf(x, y, i * 73, 1.5, '#a1d342') +
          f(x, y, 11 + (i % 4) * 3, i % 3 ? '#ff8495' : '#fff2c4')
        )
      }) +
      r(
        8,
        (i) =>
          cluster(i % 2 ? -115 : 115, -i * 18, 0.25, '#4a953b') +
          f(i % 2 ? -116 : 116, -i * 18, 12, '#ff91aa'),
      ),
  )
  const shrub = (x, y, s, color, highlight) =>
    g(
      `translate(${x} ${y}) scale(${s})`,
      cluster(0, 0, 1, color) +
        r(21, (i) => {
          const a = i * 0.3
          return leaf(
            Math.round(Math.cos(a) * 110),
            Math.round(Math.sin(a) * 57),
            i * 41,
            1.3,
            i % 3 ? highlight : color,
          )
        }),
    )
  let out =
    grad('sky', '#67cef3', '#fff7cb') +
    grad('grass', '#cfe95f', '#71bd43') +
    grad('lane', '#ffe19d', '#f4ad65') +
    `<rect width="1600" height="900" fill="url(#sky)"/>` +
    cloud(340, 190, 0.94) +
    cloud(1073, 130, 0.56) +
    cloud(1397, 240, 0.87) +
    cloud(40, 287, 0.7) +
    hill('M0 315Q312 256 527 365Q982 151 1250 357Q1420 262 1600 316', '#81c7ad') +
    hill('M0 405Q300 296 728 392Q1269 236 1600 388', '#8dd087') +
    r(29, (i) => tree(i * 61, 449 + Math.round(rand() * 35), 0.31 + rand() * 0.42)) +
    hill('M0 419Q602 360 1064 425Q1339 365 1600 409', 'url(#grass)') +
    p(
      'M1283 476Q1041 543 763 510L324 466Q345 522 457 551C531 592 710 567 672 640Q478 757 391 930H1250C1231 731 916 633 969 584Q1370 527 1326 472',
      'url(#lane)',
    ) +
    r(250, (i) => {
      const x = Math.floor(rand() * 1600),
        y = Math.floor(524 + rand() * 360)
      return o(x, y, 4 + (i % 8), 2, x < 490 || x > 1120 ? (i % 2 ? '#e7f072' : '#92ca43') : '#ffd887')
    }) +
    tree(129, 502, 1.6) +
    tree(471, 467, 1.05) +
    tree(1151, 485, 1.16) +
    tree(1460, 488, 1.65) +
    fence(-124, 477, 5) +
    fence(1324, 487, -5) +
    cottage +
    arch +
    r(12, (i) =>
      shrub(
        i < 6 ? i * 87 - 75 : 1200 + (i - 6) * 94,
        550 + Math.round(44 * rand()),
        0.45 + rand() * 0.5,
        '#5aa73e',
        '#86c944',
      ),
    ) +
    r(90, (i) =>
      f(
        i < 45 ? Math.round(rand() * 458) : 1154 + Math.round(rand() * 456),
        520 + Math.round(rand() * 94),
        5 + rand() * 9,
        ['#ff94a1', '#fffbd3', '#ffc744'][i % 3],
      ),
    )
  for (const flip of [false, true]) {
    out += g(
      flip ? 'translate(1600 0) scale(-1 1)' : '',
      p('M-40 610Q106 383 60 178L272 -24H-65', '#865339') +
        p('M-15 490Q51 223 21 130L128 28L-40 20', '#aa6940') +
        r(10, (i) => {
          const x = rand() * 530 - 130,
            y = -85 + rand() * 177 - x * 0.2
          return shrub(x, y, 1.28, '#308252', '#459c47') + shrub(x, y - 64, 1.28, '#58ad42', '#94cd34')
        }) +
        r(4, (i) => shrub(-70, i * 95, 1.56 - i * 0.14, '#358446', '#61af3f')) +
        r(8, (i) => leaf(50 + i * 42, 124 - i * 15, 166 + (i % 3) * 27, 1 + (i % 3) * 0.6, '#5aae45')) +
        r(10, (i) => shrub(i * 66 - 91, 667 + i * 25, 1, '#338c48', '#66b73e')) +
        r(10, (i) => shrub(i * 66 - 112, 763 + i * 21, 1.4, '#176b4a', '#358c44')) +
        r(35, (i) => {
          const x = Math.round(rand() * 644),
            y = 598 + Math.round(rand() * 212) + x * 0.36
          const s = (y - 410) * 0.089
          return g(
            `translate(${x} ${y}) rotate(${rand() * 40 - 20})`,
            p('M0 146Q-20 58 0 0', 'none', '#468d32', 8) +
              leaf(-7, 68, -53, 1.8, '#81c53c') +
              leaf(-7, 90, 57, 2.1, '#5fa834') +
              f(0, 0, s, ['#ff6b71', '#ffe051', '#fffadc', '#fb9bc4', '#fff8d9'][i % 5], i % 2 ? 6 : 9),
          )
        }) +
        r(32, (i) => leaf(i * 20, 938, i % 2 ? -30 : 42, 2 + rand() * 2, i % 2 ? '#246f44' : '#459f38')),
    )
  }
  return out
}
