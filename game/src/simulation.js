import {
  CROP_CATALOG,
  SEASON_CONTRACTS,
  TOTAL_DAYS,
  getCropValue,
  getDaySchedule,
} from './crops.js';
import {
  createInitialGardenState,
  getCropGrowthStage,
  refreshCompanionAuras,
} from './state.js';

export function selectTool(state, toolId) {
  state.activeTool = toolId;
}

export function spawnParticles(state, bedId, kind, count = 10) {
  for (let i = 0; i < count; i++) {
    const angle = state.rng() * Math.PI * 2;
    const speed = 18 + state.rng() * 52;
    state.particles.push({
      bedId,
      kind,
      dx: (state.rng() - 0.5) * 44,
      dy: -10 - state.rng() * 18,
      vx: Math.cos(angle) * speed * 0.55,
      vy: -28 - state.rng() * 44,
      life: 0.7 + state.rng() * 0.55,
      maxLife: 1.25,
      size: 2.5 + state.rng() * 3.5,
    });
  }
}

export function spawnPopup(state, bedId, text, color = '#233329') {
  state.popups.push({
    bedId,
    text,
    color,
    life: 1.8,
    maxLife: 1.8,
  });
}

export function plantSeedInBed(state, bedId, cropId) {
  if (state.phase !== 'playing') return { ok: false, reason: 'season-ended' };
  const bed = state.beds[bedId];
  const crop = CROP_CATALOG[cropId];
  if (!bed || !crop) return { ok: false, reason: 'invalid' };
  state.selectedBed = bedId;
  state.gardener.bedId = bedId;
  if (bed.cropId) {
    state.notice = `Bed ${bedId + 1} already grows ${CROP_CATALOG[bed.cropId].name}.`;
    return { ok: false, reason: 'occupied' };
  }
  if ((state.seeds[cropId] ?? 0) <= 0) {
    state.notice = `Out of ${crop.shortName} seeds — click + next to its packet to restock.`;
    return { ok: false, reason: 'no-seed' };
  }
  state.seeds[cropId] -= 1;
  bed.cropId = cropId;
  bed.growth = 0;
  bed.plantedDay = state.day;
  state.gardener.action = 'plant';
  state.gardener.actionTimer = 0.8;
  refreshCompanionAuras(state);
  spawnParticles(state, bedId, 'soil', 10);
  spawnPopup(state, bedId, `Planted ${crop.shortName}`, '#355e3b');
  state.notice = `Planted ${crop.name} in Bed ${bedId + 1}. Keep moisture above 35% overnight to grow.`;
  return { ok: true };
}

export function waterGardenBed(state, bedId) {
  if (state.phase !== 'playing') return { ok: false, reason: 'season-ended' };
  const bed = state.beds[bedId];
  if (!bed) return { ok: false, reason: 'invalid' };
  state.selectedBed = bedId;
  state.gardener.bedId = bedId;
  if (state.canCharges <= 0) {
    state.notice = 'Watering can is empty! Click the stone rainwater well or press F to refill.';
    return { ok: false, reason: 'empty-can' };
  }
  state.canCharges -= 1;
  const gain = state.canTier >= 2 ? 70 : 54;
  bed.moisture = Math.min(100, bed.moisture + gain);
  bed.wateredToday = true;
  state.gardener.action = 'water';
  state.gardener.actionTimer = 1.1;
  spawnParticles(state, bedId, 'water', 14);
  spawnPopup(state, bedId, `+${gain}% Moisture`, '#2472a4');
  state.notice = `Watered Bed ${bedId + 1} (${bed.moisture}% moisture, ${state.canCharges}/${state.canMax} can left).`;
  return { ok: true };
}

export function applyCompostToBed(state, bedId) {
  if (state.phase !== 'playing') return { ok: false, reason: 'season-ended' };
  const bed = state.beds[bedId];
  if (!bed) return { ok: false, reason: 'invalid' };
  state.selectedBed = bedId;
  state.gardener.bedId = bedId;
  if (state.compost <= 0) {
    state.notice = 'No compost left — buy a Compost bag in the supply bar.';
    return { ok: false, reason: 'no-compost' };
  }
  state.compost -= 1;
  bed.compostDays = Math.max(bed.compostDays, 3);
  state.gardener.action = 'plant';
  state.gardener.actionTimer = 0.7;
  spawnParticles(state, bedId, 'gold', 10);
  spawnPopup(state, bedId, 'Rich Compost!', '#8f5f14');
  state.notice = `Top-dressed Bed ${bedId + 1} with compost (+1 bonus growth on watered nights).`;
  return { ok: true };
}

export function evaluateContracts(state) {
  let newlyEarned = 0;
  for (const contract of SEASON_CONTRACTS) {
    if (state.completedContracts.includes(contract.id)) continue;
    const met = Object.entries(contract.reqs).every(
      ([cropId, count]) => (state.harvested[cropId] ?? 0) >= count
    );
    if (met) {
      state.completedContracts.push(contract.id);
      state.gold += contract.bonus;
      state.totalRevenue += contract.bonus;
      newlyEarned += contract.bonus;
      state.notice = `Contract complete: ${contract.title} (+${contract.bonus}g bonus)!`;
    }
  }
  return newlyEarned;
}

export function harvestGardenBed(state, bedId) {
  if (state.phase !== 'playing') return { ok: false, reason: 'season-ended' };
  const bed = state.beds[bedId];
  if (!bed || !bed.cropId) {
    state.notice = `Bed ${bedId + 1} is empty.`;
    return { ok: false, reason: 'empty' };
  }
  state.selectedBed = bedId;
  state.gardener.bedId = bedId;
  const stage = getCropGrowthStage(bed);
  const crop = CROP_CATALOG[bed.cropId];
  if (stage < 5) {
    state.notice = `${crop.name} needs ${Math.max(0, crop.nights - bed.growth)} more wet night(s).`;
    return { ok: false, reason: 'unripe' };
  }
  const payout = getCropValue(bed.cropId, state.seasonId, bed.companionBoost);
  state.harvested[bed.cropId] = (state.harvested[bed.cropId] ?? 0) + 1;
  state.gold += payout;
  state.totalRevenue += payout;
  bed.cropId = null;
  bed.growth = 0;
  bed.plantedDay = 0;
  state.gardener.action = 'harvest';
  state.gardener.actionTimer = 0.9;
  refreshCompanionAuras(state);
  spawnParticles(state, bedId, 'gold', 14);
  spawnPopup(state, bedId, `+${payout}g ${crop.shortName}!`, '#b86214');
  const contractBonus = evaluateContracts(state);
  if (contractBonus === 0) {
    state.notice = `Harvested ${crop.name} for +${payout}g${bed.companionBoost ? ' (Marigold aura)' : ''}!`;
  }
  return { ok: true, payout, contractBonus };
}

export function refillWateringCan(state) {
  if (state.phase !== 'playing') return { ok: false };
  const needed = state.canMax - state.canCharges;
  if (needed <= 0) {
    state.notice = 'Copper Watering Can is already full.';
    return { ok: false };
  }
  if (state.wellWater <= 0) {
    state.notice = 'Stone rainwater well is dry — wait for showers or end the day.';
    return { ok: false };
  }
  const drawn = Math.min(needed, state.wellWater);
  state.wellWater -= drawn;
  state.canCharges += drawn;
  state.notice = `Refilled +${drawn} charges from the stone well (${state.canCharges}/${state.canMax}).`;
  return { ok: true, drawn };
}

export function buyMarketItem(state, itemId) {
  if (state.phase !== 'playing') return { ok: false };
  if (itemId === 'compost') {
    if (state.gold < 8) return { ok: false };
    state.gold -= 8;
    state.compost += 1;
    state.notice = 'Bought 1 Compost bag (8g).';
    return { ok: true };
  }
  if (itemId === 'upgrade-can') {
    if (state.canTier >= 2 || state.gold < 42) return { ok: false };
    state.gold -= 42;
    state.canTier = 2;
    state.canMax = 10;
    state.canCharges = 10;
    state.notice = 'Upgraded to Master Copper Can (10 charges, +70% moisture per pour)!';
    return { ok: true };
  }
  const crop = CROP_CATALOG[itemId];
  if (!crop || state.gold < crop.seedCost) return { ok: false };
  state.gold -= crop.seedCost;
  state.seeds[itemId] = (state.seeds[itemId] ?? 0) + 1;
  state.activeTool = `seed:${itemId}`;
  state.notice = `Purchased ${crop.shortName} seed (${crop.seedCost}g) and selected it.`;
  return { ok: true };
}

export function useActiveToolOnBed(state, bedId) {
  if (state.activeTool === 'water') return waterGardenBed(state, bedId);
  if (state.activeTool === 'harvest') return harvestGardenBed(state, bedId);
  if (state.activeTool === 'compost') return applyCompostToBed(state, bedId);
  if (state.activeTool.startsWith('seed:')) {
    return plantSeedInBed(state, bedId, state.activeTool.slice(5));
  }
  return { ok: false };
}

export function advanceNightAndGrow(state) {
  if (state.phase !== 'playing') return { ok: false };
  const today = getDaySchedule(state.day);
  let grownCount = 0;
  let ripeCount = 0;
  let frostedCount = 0;

  for (const bed of state.beds) {
    if (today.weather.rainMoisture > 0) {
      bed.moisture = Math.min(100, bed.moisture + today.weather.rainMoisture);
    }
    if (bed.cropId && bed.moisture >= 35) {
      const crop = CROP_CATALOG[bed.cropId];
      const bonus = bed.compostDays > 0 ? 1 : 0;
      const before = getCropGrowthStage(bed);
      bed.growth = Math.min(crop.nights, bed.growth + 1 + bonus);
      if (getCropGrowthStage(bed) > before) grownCount++;
      if (getCropGrowthStage(bed) === 5) ripeCount++;
    }
    if (today.weather.id === 'frost' && bed.cropId && !CROP_CATALOG[bed.cropId].frostHardy && getCropGrowthStage(bed) < 5) {
      frostedCount++;
    }
    bed.moisture = Math.max(8, bed.moisture - today.weather.evap);
    bed.compostDays = Math.max(0, bed.compostDays - 1);
    bed.wateredToday = false;
  }

  refreshCompanionAuras(state);
  state.particles = [];
  state.popups = [];

  if (state.day >= TOTAL_DAYS) {
    state.phase = 'finished';
    state.notice = `Harvest Festival complete! Total earnings: ${state.totalRevenue}g · Purse: ${state.gold}g.`;
    return { ok: true, finished: true };
  }

  state.day += 1;
  const next = getDaySchedule(state.day);
  state.seasonId = next.season.id;
  state.weatherId = next.weather.id;
  state.wellWater = Math.min(state.wellMax, state.wellWater + next.weather.wellGain + 2);
  if (next.weather.rainMoisture > 0) {
    for (const bed of state.beds) {
      bed.moisture = Math.min(100, bed.moisture + next.weather.rainMoisture);
    }
  }
  state.notice = `${next.season.name} Day ${next.seasonDay} (${next.weather.label}): ${grownCount} bed(s) grew, ${ripeCount} ripe to harvest.`;
  state.history.push({ day: state.day, grownCount, ripeCount, frostedCount });
  return { ok: true, finished: false };
}

export function buildShowcaseState(sceneName) {
  const s = createInitialGardenState(42);
  s.showMode = true;

  // Day 1: plant diverse crops across all 6 beds
  plantSeedInBed(s, 0, 'tomato');
  plantSeedInBed(s, 1, 'marigold');
  plantSeedInBed(s, 2, 'pumpkin');
  plantSeedInBed(s, 3, 'radish');
  plantSeedInBed(s, 4, 'lettuce');
  plantSeedInBed(s, 5, 'strawberry');
  for (let i = 0; i < 6; i++) waterGardenBed(s, i);
  applyCompostToBed(s, 0);
  advanceNightAndGrow(s);

  // Day 2: water & grow
  refillWateringCan(s);
  for (let i = 0; i < 6; i++) waterGardenBed(s, i);
  advanceNightAndGrow(s);

  // Day 3 (Spring Shower): crops show crisp multi-stage variety
  refillWateringCan(s);
  harvestGardenBed(s, 3); // harvest first crisp radish
  buyMarketItem(s, 'radish');
  plantSeedInBed(s, 3, 'radish');
  advanceNightAndGrow(s);

  if (sceneName === 'spring') {
    waterGardenBed(s, 2);
    s.gardener.bedId = 2;
    s.gardener.action = 'water';
    s.gardener.actionTimer = 0.85;
    s.selectedBed = 2;
    s.activeTool = 'water';
    s.particles = [];
    s.popups = [{ bedId: 2, text: '+54% Moisture', color: '#2472a4', life: 1.5, maxLife: 1.8 }];
    s.notice = 'Spring Day 4: Marigolds bloom beside maturing Lettuce, Tomato vines, and Crown Pumpkin.';
    return s;
  }

  // Advance through Summer Day 5 & 6 into Day 7 Shower
  for (let d = 4; d <= 6; d++) {
    refillWateringCan(s);
    if (getCropGrowthStage(s.beds[4]) === 5) {
      harvestGardenBed(s, 4);
      buyMarketItem(s, 'lettuce');
      plantSeedInBed(s, 4, 'lettuce');
    }
    if (getCropGrowthStage(s.beds[1]) === 5) {
      harvestGardenBed(s, 1);
      buyMarketItem(s, 'marigold');
      plantSeedInBed(s, 1, 'marigold');
    }
    if (getCropGrowthStage(s.beds[3]) === 5) {
      harvestGardenBed(s, 3);
      buyMarketItem(s, 'radish');
      plantSeedInBed(s, 3, 'radish');
    }
    for (let i = 0; i < 6; i++) {
      if (s.canCharges > 0) waterGardenBed(s, i);
    }
    advanceNightAndGrow(s);
  }

  if (sceneName === 'summer') {
    buyMarketItem(s, 'upgrade-can');
    waterGardenBed(s, 0);
    s.gardener.bedId = 0;
    s.gardener.action = 'water';
    s.gardener.actionTimer = 0.7;
    s.selectedBed = 0;
    s.activeTool = 'water';
    s.particles = [];
    s.popups = [{ bedId: 0, text: '+70% Moisture', color: '#2472a4', life: 1.5, maxLife: 1.8 }];
    s.notice = 'Summer Day 7 (Shower): Rainwater refills the well while Heirloom Tomatoes ripen on trellises.';
    return s;
  }

  // Advance into Autumn Day 10 with diverse crop stages
  for (let d = 7; d <= 9; d++) {
    refillWateringCan(s);
    const plan = ['tomato', 'marigold', 'pumpkin', 'radish', 'lettuce', 'strawberry'];
    for (let i = 0; i < 6; i++) {
      if (getCropGrowthStage(s.beds[i]) === 5 && !(d === 9 && (i === 0 || i === 2))) {
        harvestGardenBed(s, i);
        const replant = plan[i];
        buyMarketItem(s, replant);
        plantSeedInBed(s, i, replant);
      }
      if (s.canCharges > 0) waterGardenBed(s, i);
    }
    advanceNightAndGrow(s);
  }

  if (sceneName === 'autumn') {
    s.gardener.bedId = 2;
    s.gardener.action = 'harvest';
    s.gardener.actionTimer = 0.8;
    s.selectedBed = 2;
    s.activeTool = 'harvest';
    s.particles = [];
    s.popups = [
      { bedId: 2, text: '+145g Pumpkin!', color: '#b86214', life: 1.5, maxLife: 1.8 },
      { bedId: 0, text: '+86g Tomato!', color: '#b86214', life: 1.5, maxLife: 1.8 },
    ];
    s.notice = 'Autumn Day 10: Golden harvest! Crown Pumpkins and Marigold-boosted beds pay out big.';
    return s;
  }

  // Advance to Day 12 Harvest Festival Finale
  for (let d = 10; d <= 12; d++) {
    refillWateringCan(s);
    for (let i = 0; i < 6; i++) {
      if (getCropGrowthStage(s.beds[i]) === 5) {
        harvestGardenBed(s, i);
        if (d < 12) {
          const replant = i === 2 ? 'pumpkin' : 'radish';
          buyMarketItem(s, replant);
          plantSeedInBed(s, i, replant);
        }
      }
      if (s.canCharges > 0) waterGardenBed(s, i);
    }
    advanceNightAndGrow(s);
  }

  s.selectedBed = 2;
  return s;
}
