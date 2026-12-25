// Development only. The menu switch enables the same shortcut for one session.
export const UNLOCK_ALL = false
export const HZ = 30
export const SPEED = 4.65
export const RADIUS = 0.28
// Simulation ticks, grid cells and speed relative to the existing level curve.
export const ENEMIES = {
  knight: { role: 'patrol', speed: 0.8 },
  bat: { role: 'flight', speed: 0.5 },
  gunner: {
    role: 'pursuer',
    speed: 1,
    charge: 10,
    cooldown: 3 * HZ,
    junctionChance: 0.23,
    crossingChance: 0.7,
  },
  mummy: { role: 'pursuer', speed: 0.86, hideChance: 0.16, waitLimit: 10 * HZ, run: 6 },
  beetle: { role: 'pursuer', speed: 1, switchAdvantage: 2 },
  caterpillar: {
    role: 'scout',
    speed: 0.86,
    chaseMultiplier: 1.6, //1.4
    sight: 7,
    viewDegrees: 155,
    senseTicks: 3,
    memoryTicks: 4 * HZ,
    boostTicks: 2 * HZ,
    searchTicks: 1.5 * HZ,
    alertTicks: 18,
  },
  cat: { role: 'predict', speed: 1.1, predictChance: 0.6 },
  crow: { role: 'patrol', speed: 1, cycle: 270, patrolTicks: 95 },
  raven: {
    role: 'raven',
    speed: 1,
    leaderTicks: 150,
    cycle: 210,
    firstHop: 3 * HZ,
    cooldown: 10 * HZ,
    hopChance: 0.6, //0.17
    prepare: 18,
    ascent: 9,
    perch: 5,
    descent: 9,
    landingGrace: 5,
    investigate: 3 * HZ,
    minDetour: 6,
  },
}
// Distances count traversed grid edges. Five cells take about 1.1 seconds to
// retrace, enough for the fastest normal chaser to advance about three cells.
export const FAIRNESS = {
  maxDeadEnd: 5,
  reviewFrom: 4,
  preferredSpacing: 4,
  maxUnprotectedRetreat: 5,
  maxExtraHedges: 5,
  maxHedgeFraction: 0.085,
  maxZoneSize: 6,
  minExits: 2,
  preferredExits: 3,
  expandedStartChance: 0.48,
  additionalZoneChance: 0.38,
  maxZones: 2,
  shortcutChance: 0.45,
  minDetour: 8,
  maxRepairs: 10,
}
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
  'Snowline',
  'Prayer Flag Pass',
  'Juniper Ridge',
  'Glacier Basin',
  'Yak Meadow',
  'Sapphire Tarn',
  'Marmot Hollow',
  'Echo Gorge',
  'Monal Crossing',
  'Cloud Terrace',
  'Copper Moraine',
  'Hanging Valley',
  'Pika Run',
  'Moonstone Lake',
  'Wind Carved Steps',
  'Snow Lotus Vale',
  'Amber Spires',
  'Blue Poppy Pass',
  'Thaw Creek',
  'Icefall',
  'Sky Monastery',
  'Rhododendron Way',
  'Crystal Col',
  'Pangolin Path',
  'Pinnacle Pool',
  'Starfall Ledge',
  'Sunrise Ridge',
  'The Last Glacier',
  'Above the Clouds',
  'Roof of the World',
  'First Landing',
  'Lunar Lagoon',
  'Meteor Meadow',
  'Comet Crossing',
  'Orbital Orchard',
  'Starfall Station',
  'Saturn Rings',
  'Aurora Belt',
  'Gravity Well',
  'Nebula Nursery',
  'Solar Flare',
  'Cosmic Currents',
  'Violet Moon',
  'Twin Suns',
  'Crater Gardens',
  'Signal Ridge',
  'Polaris Pool',
  'Tidal Lock',
  'Golden Orbit',
  'Stardust Drift',
  'Pulsar Peak',
  'Diamond Planet',
  'Midnight Transit',
  'Nova Grove',
  'Eclipse Valley',
  'Andromeda',
  'Quasar Quay',
  'The Last Outpost',
  'Event Horizon',
  'Garden of Stars',
  'Sunrise Cay',
  'Palm Passage',
  'Twin Turtles',
  'Crab Claw Cove',
  'Castaway Point',
  'Saltwind Sound',
  'Mango Strait',
  'Three Sisters',
  'Pearl Divers',
  'Pelican Reach',
  'Lantern Shoals',
  'Calypso Keys',
  'Rumrunner Bay',
  'Hibiscus Haven',
  'Fiddler Flats',
  'Coral Compass',
  'Buccaneer Bend',
  'Starfish Sands',
  'Driftwood Delta',
  'Macaw Lagoon',
  'Skeleton Coast',
  'Sunken Crown',
  'Siren Straits',
  'Mariner’s Knot',
  'Jolly Roger',
  'The Lost Chart',
  'King Tide',
  'Treasure Narrows',
  'Last Anchorage',
  'Paradise Found',
  'The First Seal',
  'Twin Chambers',
  'Scarab Steps',
  'The Split Hall',
  'Sun Disk Court',
  'Scribes’ Crossing',
  'The Copper Key',
  'Vault of Reeds',
  'The Hidden Spring',
  'Shifting Sands',
  'Jackal Watch',
  'The False Door',
  'Lapis Labyrinth',
  'Hall of Echoes',
  'Moonlit Mastaba',
  'The Four Seals',
  'King’s Passage',
  'The Silent Guard',
  'Ankh of Gold',
  'Halls of Balance',
  'The Sealed Scroll',
  'Obelisk Court',
  'Scarab Swarm',
  'The Turning Key',
  'The Solar Barge',
  'The Lost Cartouche',
  'The Inner Shrine',
  'Gates of Dawn',
  'The Last Sentinel',
  'Heart of the Pyramid',
  'The Drawbridge',
  'Guardhouse',
  'The Red Pennant',
  'Vaulted Passage',
  'The First Watch',
  'Prison Row',
  'The Falcon Court',
  'Breached Tower',
  'The Chapel Vault',
  'Shattered Shields',
  'Midnight Muster',
  'The Sunken Hall',
  'Crown and Key',
  'The West Bailey',
  'Converging Stones',
  'The Queen’s Walk',
  'Ironclad',
  'The Silent Belfry',
  'Under the Portcullis',
  'The Black Standard',
  'The Stone Mill',
  'Candlelit Crossing',
  'The Inner Ward',
  'Prisoners’ Run',
  'The Siege Engines',
  'Keep of Thorns',
  'The Final Watch',
  'The King’s Gauntlet',
  'The Last Rampart',
  'Crown of the Citadel',
]
export const GARDEN_LEVELS = 30
export const HIMALAYA_END = 60
export const SPACE_END = 90
export const ARCHIPELAGO_END = 120
export const PYRAMIDS_END = 150
export const LEVEL_COUNT = LEVEL_NAMES.length

// North and south dividers, number of coupled left/right pivots, and
// whether the offset between dividers carries an extra diagonal pass.
export const PASS_LAYOUTS = {
  23: [8, 10, 2, 1, false],
  26: [12, 8, 1, 2, true],
  29: [10, 14, 3, 2, true],
  31: [8, 8, 1, 1, false],
  33: [6, 12, 1, 1, true],
  35: [10, 8, 2, 1, false],
  37: [12, 6, 1, 2, false],
  39: [6, 10, 1, 1, true],
  41: [10, 10, 2, 2, false],
  43: [14, 8, 2, 1, true],
  45: [8, 12, 1, 2, true],
  47: [12, 12, 3, 1, false],
  49: [6, 14, 1, 1, true],
  51: [10, 6, 1, 3, true],
  53: [14, 10, 2, 2, true],
  55: [8, 8, 2, 3, false],
  57: [12, 6, 1, 2, true],
  59: [8, 12, 3, 3, true],
  83: [10, 12, 1, 2, false],
  86: [8, 12, 2, 1, true],
  89: [8, 12, 2, 3, true],
}

export function progression(n) {
  const passes = n in PASS_LAYOUTS
  if (n > PYRAMIDS_END) {
    const level = n - PYRAMIDS_END
    return {
      castle: true,
      level,
      width: 25,
      height: 17,
      families: ['turnstiles', 'boulders'],
      enemies: level <= 3 ? ['knight', 'bat', 'bat'] : ['knight', 'knight', 'bat', 'bat'],
      speed: SPEED,
    }
  }
  if (n > ARCHIPELAGO_END) {
    const level = n - ARCHIPELAGO_END
    return {
      pyramids: true,
      shifting: level % 2 === 0,
      width: 21,
      height: 13,
      families: ['plates', 'spikes'],
      enemies: level <= 4 ? ['beetle', 'mummy'] : ['beetle', 'mummy', level % 3 === 0 ? 'mummy' : 'beetle'],
      speed: 2.36 + level * 0.02,
      delay: 0,
      error: 0.06,
    }
  }
  if (n > SPACE_END) {
    const i = n - SPACE_END - 1
    return {
      archipelago: true,
      width: 21,
      height: 13,
      families: ['tide', 'bridge'],
      enemies: ['beetle', i % 3 === 1 ? 'crow' : 'cat', 'raven'],
      speed: 2.38 + i * 0.021,
      delay: 1,
      error: 0.1 - i * 0.002,
      lowTicks: (15 - Math.floor(i / 6)) * HZ,
    }
  }
  if (n > HIMALAYA_END) {
    const level = n - HIMALAYA_END
    const base = progression(level)
    const kinds = ['gunner', 'caterpillar', 'raven']
    const count = Math.max(1, base.enemies.length)
    return {
      ...base,
      space: true,
      passes,
      width: 21,
      height: 13,
      families: progression(20 + (((level - 1) * 7) % 11)).families,
      enemies: Array.from({ length: count }, (_, i) => kinds[(level - 1 + i) % 3]),
    }
  }
  if (n > GARDEN_LEVELS) {
    const i = n - GARDEN_LEVELS - 1
    // New seeds with late-garden mechanics throughout. Ramp from the last garden's pace.
    const pairs = [
      ['water', 'log'],
      ['bramble', 'stump'],
      ['scent', 'water'],
      ['log', 'water'],
      ['log', 'stump'],
      ['water', 'bramble'],
      ['scent', 'log'],
      ['bramble', 'scent'],
      ['stump', 'water'],
      ['water', 'scent'],
      ['log', 'bramble'],
      ['stump', 'scent'],
    ]
    const base = progression(30)
    const kinds = ['beetle', 'crow', 'cat', 'raven', 'caterpillar']
    return {
      mountain: true,
      passes,
      width: i < 10 ? 19 : 21,
      height: 13,
      families: pairs[i === 29 ? 0 : (i + Math.floor(i / 12)) % pairs.length],
      enemies: [kinds[i % 5], kinds[(i + 1 + Math.floor(i / 10)) % 5], kinds[(i + 4) % 5]],
      speed: base.speed * (1.05 + (0.1 * i) / 29),
      delay: 0,
      error: base.error * 0.75,
    }
  }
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
    passes,
    height: n === 1 ? 9 : n < 4 ? 9 : n < 11 ? 11 : n < 20 ? 11 : 13,
    families,
    enemies,
    speed: 1.47 + n * 0.049,
    delay: Math.round((30 - n) / 8),
    error: 0.31 - 0.009 * n,
  }
}
