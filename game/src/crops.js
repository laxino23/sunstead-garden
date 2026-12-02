export const TOTAL_DAYS = 12;

export const SEASONS = {
  spring: {
    id: 'spring',
    name: 'Spring',
    days: [1, 2, 3, 4],
    featuredCrop: 'radish',
    skyTop: '#cbe6f2',
    skyBottom: '#f8eed9',
    hillFar: '#9ebca0',
    hillNear: '#79a473',
    meadow: '#68935f',
    foliage: '#f4b5c4',
    foliageHighlight: '#fde2ea',
  },
  summer: {
    id: 'summer',
    name: 'Summer',
    days: [5, 6, 7, 8],
    featuredCrop: 'tomato',
    skyTop: '#8cc5e3',
    skyBottom: '#e9f2dc',
    hillFar: '#7fa884',
    hillNear: '#5b8f5c',
    meadow: '#4c7e4d',
    foliage: '#4f8b4b',
    foliageHighlight: '#7fb96b',
  },
  autumn: {
    id: 'autumn',
    name: 'Autumn',
    days: [9, 10, 11, 12],
    featuredCrop: 'pumpkin',
    skyTop: '#d7c4b0',
    skyBottom: '#f7ddb5',
    hillFar: '#a89474',
    hillNear: '#8f7d52',
    meadow: '#756f45',
    foliage: '#d1783c',
    foliageHighlight: '#eba84c',
  },
};

export const WEATHER_TYPES = {
  sunny: { id: 'sunny', label: 'Sunny', icon: 'sun', evap: 24, rainMoisture: 0, wellGain: 0 },
  breeze: { id: 'breeze', label: 'Breeze', icon: 'wind', evap: 28, rainMoisture: 0, wellGain: 1 },
  shower: { id: 'shower', label: 'Shower', icon: 'rain', evap: 0, rainMoisture: 65, wellGain: 4 },
  heatwave: { id: 'heatwave', label: 'Warm Sun', icon: 'heat', evap: 38, rainMoisture: 0, wellGain: 0 },
  frost: { id: 'frost', label: 'Early Frost', icon: 'frost', evap: 20, rainMoisture: 0, wellGain: 1 },
};

const WEATHER_CALENDAR = [
  'sunny',    // Day 1 Spring
  'breeze',   // Day 2 Spring
  'shower',   // Day 3 Spring
  'sunny',    // Day 4 Spring
  'heatwave', // Day 5 Summer
  'sunny',    // Day 6 Summer
  'shower',   // Day 7 Summer
  'heatwave', // Day 8 Summer
  'breeze',   // Day 9 Autumn
  'sunny',    // Day 10 Autumn
  'shower',   // Day 11 Autumn
  'frost',    // Day 12 Autumn (Festival Finale)
];

export const CROP_ORDER = ['radish', 'lettuce', 'marigold', 'strawberry', 'tomato', 'pumpkin'];

export const CROP_CATALOG = {
  radish: {
    id: 'radish',
    name: 'Crimson Radish',
    shortName: 'Radish',
    nights: 2,
    seedCost: 6,
    baseValue: 16,
    favoriteSeason: 'spring',
    accent: '#d64545',
    frostHardy: true,
    note: '2 wet nights · 2x in Spring',
  },
  lettuce: {
    id: 'lettuce',
    name: 'Butter Lettuce',
    shortName: 'Lettuce',
    nights: 3,
    seedCost: 9,
    baseValue: 24,
    favoriteSeason: 'spring',
    accent: '#78b856',
    frostHardy: false,
    note: '3 wet nights · Crisp rosette',
  },
  marigold: {
    id: 'marigold',
    name: 'Golden Marigold',
    shortName: 'Marigold',
    nights: 3,
    seedCost: 10,
    baseValue: 22,
    favoriteSeason: 'autumn',
    accent: '#e8a229',
    companionAura: true,
    frostHardy: true,
    note: '3 nights · +35% adjacent bed value',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Starlight Berry',
    shortName: 'Berry',
    nights: 4,
    seedCost: 14,
    baseValue: 38,
    favoriteSeason: 'summer',
    accent: '#e0485e',
    frostHardy: false,
    note: '4 wet nights · Sweet summer runner',
  },
  tomato: {
    id: 'tomato',
    name: 'Heirloom Tomato',
    shortName: 'Tomato',
    nights: 4,
    seedCost: 16,
    baseValue: 44,
    favoriteSeason: 'summer',
    accent: '#d94832',
    frostHardy: false,
    note: '4 wet nights · Bamboo trellis · 2x Summer',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Crown Pumpkin',
    shortName: 'Pumpkin',
    nights: 5,
    seedCost: 22,
    baseValue: 74,
    favoriteSeason: 'autumn',
    accent: '#de7826',
    frostHardy: true,
    note: '5 wet nights · 2x Autumn · Frost-hardy',
  },
};

export const SEASON_CONTRACTS = [
  {
    id: 'spring-market',
    title: 'Spring Herb & Root Crate',
    reqs: { radish: 2, lettuce: 1 },
    bonus: 30,
  },
  {
    id: 'summer-stand',
    title: 'Midsummer Sun Stand',
    reqs: { tomato: 1, strawberry: 1, marigold: 1 },
    bonus: 55,
  },
  {
    id: 'autumn-festival',
    title: 'Grand Harvest Crown',
    reqs: { pumpkin: 2, tomato: 1, marigold: 1 },
    bonus: 95,
  },
];

export function getSeasonForDay(day) {
  if (day <= 4) return SEASONS.spring;
  if (day <= 8) return SEASONS.summer;
  return SEASONS.autumn;
}

export function getDaySchedule(day) {
  const clamped = Math.max(1, Math.min(TOTAL_DAYS, day));
  const weatherId = WEATHER_CALENDAR[clamped - 1] ?? 'sunny';
  const season = getSeasonForDay(clamped);
  return {
    day: clamped,
    season,
    seasonDay: ((clamped - 1) % 4) + 1,
    weather: WEATHER_TYPES[weatherId],
  };
}

export function getAdjacentBedIds(bedIndex) {
  const row = Math.floor(bedIndex / 3);
  const col = bedIndex % 3;
  const neighbors = [];
  if (col > 0) neighbors.push(row * 3 + (col - 1));
  if (col < 2) neighbors.push(row * 3 + (col + 1));
  if (row > 0) neighbors.push((row - 1) * 3 + col);
  if (row < 1) neighbors.push((row + 1) * 3 + col);
  return neighbors;
}

export function getCropValue(cropId, seasonId, hasCompanion) {
  const crop = CROP_CATALOG[cropId];
  if (!crop) return 0;
  let value = crop.baseValue;
  if (crop.favoriteSeason === seasonId) {
    value = Math.round(value * 1.45);
  }
  if (hasCompanion) {
    value = Math.round(value * 1.35);
  }
  return value;
}
