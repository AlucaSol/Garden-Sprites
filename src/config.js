// Development only. The menu switch enables the same shortcut for one session.
export const UNLOCK_ALL = false
export const HZ = 30
export const SPEED = 4.65
export const RADIUS = 0.28
export const TURN = 14,
  FLOW = 7,
  BLOOM = 51,
  TUNNEL = 14
export const SCORE = {
  cell: 10,
  shared: 5,
  water: 75,
  mechanic: 25,
  exit: 100,
  first: 25,
  clean: 200,
  catch: -100,
}
export const GAIT = {
  colors: ['#ab3a23', '#34369a'],
  paw: '#442b39',
  leg: '#381c39',
  spacing: 0.18,
  width: 0.091,
  length: 0.132,
  stride: 0.29,
  step: 6.4,
  legWidth: 0.045,
  reach: 0.45,
}
export const LEVEL_NAMES = [
  'First Steps',
  'Daisy Lane',
  'Buttercup Bend',
  'Timber Turn',
  'Logwood Loop',
  'Orchard Walk',
  'Wellspring',
  'Lily Crossing',
  'Rosewater',
  'Pebble Pond',
  'Briar Lane',
  'Wild Arrows',
  'Thorn Run',
  'Hollow Oak',
  'Root Trails',
  'Hidden Grove',
  'Sweet Pea',
  'Pollen Drift',
  'Lavender Hill',
  'Mill Stream',
  'Waterwheel',
  'Driftwood',
  'Briar Brook',
  'Willow Lake',
  'Old Timber',
  'Twisted Roots',
  'Lotus Mist',
  'Blackberry Way',
  'Honeywood',
  'The Royal Garden',
]
export function progression(n) {
  const families =
    n < 4
      ? []
      : n < 7
        ? ['log']
        : n < 11
          ? ['water']
          : n < 14
            ? ['bramble']
            : n < 17
              ? ['stump']
              : n < 20
                ? ['scent']
                : n < 23
                  ? ['log', 'water']
                  : n < 25
                    ? ['water', 'bramble']
                    : n < 27
                      ? ['log', 'stump']
                      : n === 27
                        ? ['water', 'scent']
                        : n === 28
                          ? ['log', 'bramble']
                          : n === 29
                            ? ['stump', 'scent']
                            : ['log', 'water']
  const width = n === 1 ? 13 : n < 4 ? 13 : n < 11 ? 15 : n < 20 ? 17 : n < 28 ? 19 : 21
  const count = n === 1 ? 0 : n < 10 ? 1 : n < 23 ? 2 : 3
  const types = ['beetle', 'caterpillar', 'cat', 'crow', 'raven']
  const enemies =
    n === 30
      ? ['raven', 'cat', 'beetle']
      : Array.from({ length: count }, (_, i) => types[(n - 2 + i * 2) % 5])
  return {
    width,
    height: n === 1 ? 9 : n < 4 ? 9 : n < 11 ? 11 : n < 20 ? 11 : 13,
    families,
    enemies,
    speed: 1.47 + n * 0.049,
    delay: Math.round((30 - n) / 8),
    error: 0.31 - 0.009 * n,
  }
}
