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

export function createGardenBed(id) {
  return {
    id,
    row: Math.floor(id / 3),
    col: id % 3,
    cropId: null,
    growth: 0,
    moisture: 42,
    compostDays: 0,
    wateredToday: false,
    plantedDay: 0,
    companionBoost: false,
  };
}

export function getCropGrowthStage(bed) {
  if (!bed.cropId) return 0;
  const crop = CROP_CATALOG[bed.cropId];
  if (!crop) return 0;
  const ratio = Math.min(1, bed.growth / crop.nights);
  if (ratio >= 1) return 5;
  if (ratio >= 0.72) return 4;
  if (ratio >= 0.45) return 3;
  if (ratio >= 0.2) return 2;
  return 1;
}

export function refreshCompanionAuras(state) {
  for (const bed of state.beds) {
    bed.companionBoost = false;
  }
  for (const bed of state.beds) {
    if (bed.cropId === 'marigold' && getCropGrowthStage(bed) >= 3) {
      for (const nId of getAdjacentBedIds(bed.id)) {
        state.beds[nId].companionBoost = true;
      }
    }
  }
}

export function createInitialGardenState(seed = 2026) {
  const schedule = getDaySchedule(1);
  return {
    seed,
    rng: createRng(seed),
    day: 1,
    seasonId: schedule.season.id,
    weatherId: schedule.weather.id,
    phase: 'playing', // 'playing' | 'finished'
    gold: 56,
    totalRevenue: 0,
    canCharges: 6,
    canMax: 6,
    canTier: 1,
    wellWater: 8,
    wellMax: 10,
    compost: 2,
    activeTool: 'water',
    selectedBed: 0,
    beds: Array.from({ length: 6 }, (_, i) => createGardenBed(i)),
    seeds: {
      radish: 3,
      lettuce: 2,
      marigold: 2,
      strawberry: 1,
      tomato: 1,
      pumpkin: 1,
    },
    harvested: {
      radish: 0,
      lettuce: 0,
      marigold: 0,
      strawberry: 0,
      tomato: 0,
      pumpkin: 0,
    },
    completedContracts: [],
    gardener: {
      bedId: 1,
      action: 'idle',
      actionTimer: 0,
      facing: 1,
    },
    particles: [],
    popups: [],
    notice: 'Spring Day 1: Plant fast radishes or long-season crowns, water beds, and pair crops beside Golden Marigolds.',
    history: [],
    helpOpen: false,
    muted: true,
    showMode: false,
  };
}
