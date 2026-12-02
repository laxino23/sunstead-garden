export const TOTAL_DAYS = 12;

export const RENT_SCHEDULE = {
  4: 65,
  8: 150,
  12: 260,
};

export const FARMHAND_DAILY_WAGE = 18;

export function getNextRent(day) {
  for (const d of [4, 8, 12]) {
    if (d >= day) return { day: d, amount: RENT_SCHEDULE[d] };
  }
  return null;
}

export const SEASONS = {
  spring: {
    id: 'spring',
    name: 'Spring',
    days: [1, 2, 3, 4],
    featuredCrop: 'radish',
    skyTop: '#cde5ee',
    skyBottom: '#f7ecda',
    hillFar: '#9eb89c',
    hillNear: '#79a271',
    meadow: '#6a905a',
    foliage: '#f0afc0',
    foliageHighlight: '#fbe0e8',
  },
  summer: {
    id: 'summer',
    name: 'Summer',
    days: [5, 6, 7, 8],
    featuredCrop: 'tomato',
    skyTop: '#96c7df',
    skyBottom: '#e9f0d8',
    hillFar: '#7fa482',
    hillNear: '#5a8c58',
    meadow: '#4d7c4c',
    foliage: '#4c8848',
    foliageHighlight: '#7cb566',
  },
  autumn: {
    id: 'autumn',
    name: 'Autumn',
    days: [9, 10, 11, 12],
    featuredCrop: 'pumpkin',
    skyTop: '#dcc4ab',
    skyBottom: '#f6dbb3',
    hillFar: '#a68f6d',
    hillNear: '#8b774e',
    meadow: '#726a42',
    foliage: '#cf7438',
    foliageHighlight: '#e8a246',
  },
};

export const WEATHER_TYPES = {
  sunny: { id: 'sunny', label: 'Sunny', icon: 'sun', evap: 22, rainMoisture: 0, pondDelta: -6, wellGain: 0, mildewRisk: 0.05 },
  breeze: { id: 'breeze', label: 'Breeze', icon: 'wind', evap: 26, rainMoisture: 0, pondDelta: -8, wellGain: 1, mildewRisk: 0.02 },
  shower: { id: 'shower', label: 'Shower', icon: 'rain', evap: 0, rainMoisture: 65, pondDelta: 22, wellGain: 4, mildewRisk: 0.24 },
  heatwave: { id: 'heatwave', label: 'Warm Sun', icon: 'heat', evap: 36, rainMoisture: 0, pondDelta: -14, wellGain: 0, mildewRisk: 0.04 },
  frost: { id: 'frost', label: 'Early Frost', icon: 'frost', evap: 18, rainMoisture: 0, pondDelta: -4, wellGain: 1, mildewRisk: 0.05 },
};

const WEATHER_CALENDAR = [
  'sunny',    // D1 Spring
  'breeze',   // D2 Spring
  'shower',   // D3 Spring
  'sunny',    // D4 Spring
  'heatwave', // D5 Summer
  'sunny',    // D6 Summer
  'shower',   // D7 Summer
  'heatwave', // D8 Summer
  'breeze',   // D9 Autumn
  'sunny',    // D10 Autumn
  'shower',   // D11 Autumn
  'frost',    // D12 Autumn
];

export const SEED_ORDER = ['radish', 'lettuce', 'marigold', 'strawberry', 'tomato', 'pumpkin', 'watercress', 'lotus'];
export const CROP_ORDER = [...SEED_ORDER, 'sunburst_tomato', 'frostmoon_pumpkin', 'ruby_dewberry'];

export const CROP_CATALOG = {
  radish: {
    id: 'radish',
    name: 'Crimson Radish',
    shortName: 'Radish',
    habitat: 'land',
    nights: 2,
    seedCost: 6,
    baseValue: 16,
    favoriteSeason: 'spring',
    pollination: 'self',
    baggable: false,
    pest: 'looper',
    frostHardy: true,
    accent: '#d64545',
  },
  lettuce: {
    id: 'lettuce',
    name: 'Butter Lettuce',
    shortName: 'Lettuce',
    habitat: 'land',
    nights: 3,
    seedCost: 9,
    baseValue: 24,
    favoriteSeason: 'spring',
    pollination: 'self',
    baggable: false,
    pest: 'looper',
    frostHardy: false,
    accent: '#78b856',
  },
  marigold: {
    id: 'marigold',
    name: 'Golden Marigold',
    shortName: 'Marigold',
    habitat: 'land',
    nights: 3,
    seedCost: 10,
    baseValue: 22,
    favoriteSeason: 'autumn',
    pollination: 'bee',
    baggable: false,
    companionAura: true,
    pest: null,
    frostHardy: true,
    accent: '#e8a229',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Starlight Berry',
    shortName: 'Berry',
    habitat: 'land',
    nights: 4,
    seedCost: 14,
    baseValue: 38,
    favoriteSeason: 'summer',
    pollination: 'bee',
    baggable: true,
    pest: 'aphid',
    frostHardy: false,
    accent: '#e0485e',
  },
  tomato: {
    id: 'tomato',
    name: 'Heirloom Tomato',
    shortName: 'Tomato',
    habitat: 'land',
    nights: 4,
    seedCost: 16,
    baseValue: 44,
    favoriteSeason: 'summer',
    pollination: 'hand',
    baggable: true,
    pest: 'aphid',
    frostHardy: false,
    accent: '#d94832',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Crown Pumpkin',
    shortName: 'Pumpkin',
    habitat: 'land',
    nights: 5,
    seedCost: 22,
    baseValue: 74,
    favoriteSeason: 'autumn',
    pollination: 'hand',
    baggable: true,
    pest: 'beetle',
    frostHardy: true,
    accent: '#de7826',
  },
  watercress: {
    id: 'watercress',
    name: 'Emerald Watercress',
    shortName: 'Cress',
    habitat: 'pond',
    nights: 2,
    seedCost: 8,
    baseValue: 22,
    favoriteSeason: 'spring',
    pollination: 'self',
    baggable: false,
    pest: null,
    frostHardy: true,
    accent: '#3fa382',
  },
  lotus: {
    id: 'lotus',
    name: 'Sacred Lotus',
    shortName: 'Lotus',
    habitat: 'pond',
    nights: 4,
    seedCost: 18,
    baseValue: 56,
    favoriteSeason: 'summer',
    pollination: 'bee',
    baggable: false,
    pest: null,
    frostHardy: false,
    accent: '#e47ba3',
  },
  sunburst_tomato: {
    id: 'sunburst_tomato',
    name: 'Sunburst Heirloom',
    shortName: 'Sunburst',
    habitat: 'land',
    nights: 4,
    seedCost: 0,
    baseValue: 108,
    favoriteSeason: 'summer',
    pollination: 'hand',
    baggable: true,
    isHybrid: true,
    pest: 'aphid',
    frostHardy: true,
    accent: '#f29f24',
  },
  frostmoon_pumpkin: {
    id: 'frostmoon_pumpkin',
    name: 'Frostmoon Pumpkin',
    shortName: 'Frostmoon',
    habitat: 'land',
    nights: 5,
    seedCost: 0,
    baseValue: 188,
    favoriteSeason: 'autumn',
    pollination: 'hand',
    baggable: true,
    isHybrid: true,
    pest: null,
    frostHardy: true,
    accent: '#7bc6b7',
  },
  ruby_dewberry: {
    id: 'ruby_dewberry',
    name: 'Ruby Dewberry',
    shortName: 'Dewberry',
    habitat: 'land',
    nights: 4,
    seedCost: 0,
    baseValue: 96,
    favoriteSeason: 'autumn',
    pollination: 'bee',
    baggable: true,
    isHybrid: true,
    pest: 'aphid',
    frostHardy: true,
    accent: '#a9489e',
  },
};

export const HYBRID_RECIPES = {
  'marigold+tomato': 'sunburst_tomato',
  'lotus+pumpkin': 'frostmoon_pumpkin',
  'radish+strawberry': 'ruby_dewberry',
};

export const PEST_CATALOG = {
  looper: { id: 'looper', name: 'Cabbage Looper', color: '#6ba844' },
  aphid: { id: 'aphid', name: 'Sap Aphids', color: '#b5c94d' },
  beetle: { id: 'beetle', name: 'Squash Beetle', color: '#d89b28' },
};

export const DISEASE_CATALOG = {
  mildew: { id: 'mildew', name: 'Powdery Mildew' },
};

export const SEASON_CONTRACTS = [
  {
    id: 'spring-pond-crate',
    title: 'Spring & Pond Fresh Crate',
    reqs: { radish: 1, lettuce: 1, watercress: 1 },
    bonus: 35,
  },
  {
    id: 'summer-pollinated',
    title: 'Pollinated Orchard & Lotus',
    reqs: { tomato: 1, lotus: 1, marigold: 1 },
    bonus: 65,
  },
  {
    id: 'autumn-hybrid-crown',
    title: 'Rare Hybrid Harvest Crown',
    reqs: { pumpkin: 1, hybridAny: 1 },
    bonus: 110,
  },
];

export function getHybridForPair(cropA, cropB) {
  if (!cropA || !cropB || cropA === cropB) return null;
  const key = [cropA, cropB].sort().join('+');
  return HYBRID_RECIPES[key] ?? null;
}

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

export function getAdjacentBedIds(plotIndex) {
  if (plotIndex >= 6) return [];
  const row = Math.floor(plotIndex / 3);
  const col = plotIndex % 3;
  const neighbors = [];
  if (col > 0) neighbors.push(row * 3 + (col - 1));
  if (col < 2) neighbors.push(row * 3 + (col + 1));
  if (row > 0) neighbors.push((row - 1) * 3 + col);
  if (row < 1) neighbors.push((row + 1) * 3 + col);
  return neighbors;
}

export function getOrganicMultiplier(organicScore) {
  if (organicScore >= 90) return 1.3;
  if (organicScore >= 70) return 1.1;
  if (organicScore >= 45) return 0.85;
  return 0.68;
}

export function getMarketUnitPrice(lot, seasonId, organicScore, marketTrend = {}, soldCountThisSeason = 0) {
  if (lot.rotten) return 3;
  const crop = CROP_CATALOG[lot.cropId];
  if (!crop) return 0;
  let value = crop.baseValue;
  if (crop.favoriteSeason === seasonId) value *= 1.35;
  if (lot.pollinated) value *= 1.4;
  if (lot.bagged) value *= 1.6;
  if (lot.companionBoost) value *= 1.25;
  value *= getOrganicMultiplier(organicScore);
  if (!crop.isHybrid && soldCountThisSeason >= 3) value *= 0.75;
  const trendKey = crop.isHybrid ? 'hybrid' : crop.habitat === 'pond' ? 'pond' : 'land';
  value *= marketTrend[trendKey] ?? 1;
  return Math.max(4, Math.round(value));
}
