import { CROP_CATALOG, getAdjacentBedIds, getDaySchedule } from './crops.js';

export function createRng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createPlot(id) {
  const habitat = id >= 6 ? 'pond' : 'land';
  return {
    id,
    habitat,
    row: habitat === 'land' ? Math.floor(id / 3) : id - 6,
    col: habitat === 'land' ? id % 3 : -1,
    cropId: null,
    growth: 0,
    moisture: habitat === 'pond' ? 92 : 46,
    compostDays: 0,
    pollinated: false, // false | 'self' | 'bee' | 'hand'
    bagged: false,
    weeds: 0,
    pest: null,
    pestAge: 0,
    disease: null,
    diseaseAge: 0,
    rotten: false,
    chemicalResidue: false,
    companionBoost: false,
  };
}

export function getCropGrowthStage(plot) {
  if (!plot.cropId) return 0;
  const crop = CROP_CATALOG[plot.cropId];
  if (!crop) return 0;
  const ratio = Math.min(1, plot.growth / crop.nights);
  if (ratio >= 1) return 5;
  if (ratio >= 0.72) return 4;
  if (ratio >= 0.44) return 3;
  if (ratio >= 0.2) return 2;
  return 1;
}

export function refreshCompanionAuras(state) {
  for (const plot of state.beds) plot.companionBoost = false;
  for (const plot of state.beds) {
    if (plot.cropId === 'marigold' && getCropGrowthStage(plot) >= 3) {
      for (const nId of getAdjacentBedIds(plot.id)) {
        state.beds[nId].companionBoost = true;
      }
    }
  }
}

export function rollMarketTrend(rng) {
  const step = (min, max) => Number((min + rng() * (max - min)).toFixed(2));
  return {
    land: step(0.92, 1.18),
    pond: step(0.96, 1.24),
    hybrid: step(1.05, 1.32),
  };
}

export function createInitialGardenState(seed = 2026) {
  const rng = createRng(seed);
  const schedule = getDaySchedule(1);
  return {
    seed,
    rng,
    day: 1,
    seasonId: schedule.season.id,
    weatherId: schedule.weather.id,
    phase: 'playing', // 'playing' | 'finished' | 'bankrupt'
    gold: 64,
    totalRevenue: 0,
    totalRentPaid: 0,
    totalWagesPaid: 0,
    totalFinesPaid: 0,
    fineCount: 0,
    bankruptReason: null,
    farmhandHired: false,
    soldThisSeason: {},
    canCharges: 6,
    canMax: 6,
    canTier: 1,
    wellWater: 9,
    wellMax: 10,
    pondLevel: 82,
    compost: 2,
    paperBags: 3,
    organicScore: 100,
    pesticideUses: 0,
    beeCount: 3,
    pollenBrush: null,
    activeTool: 'water',
    selectedBed: 0,
    beds: Array.from({ length: 8 }, (_, i) => createPlot(i)),
    seeds: {
      radish: 2,
      lettuce: 2,
      marigold: 2,
      strawberry: 1,
      tomato: 1,
      pumpkin: 1,
      watercress: 2,
      lotus: 1,
    },
    harvested: {
      radish: 0,
      lettuce: 0,
      marigold: 0,
      strawberry: 0,
      tomato: 0,
      pumpkin: 0,
      watercress: 0,
      lotus: 0,
      sunburst_tomato: 0,
      frostmoon_pumpkin: 0,
      ruby_dewberry: 0,
    },
    basketLots: [],
    stallDisplay: [],
    completedContracts: [],
    wonRibbons: [],
    enteredContests: [],
    hybridsBred: 0,
    baggedHarvests: 0,
    marketTrend: rollMarketTrend(rng),
    gardener: {
      bedId: 0,
      action: 'idle',
      actionTimer: 0,
    },
    particles: [],
    popups: [],
    notice: 'Plant land & pond, mind Day 4 rent (65g), keep Organic high!',
    helpOpen: false,
    muted: true,
    showMode: false,
  };
}
