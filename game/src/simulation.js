import {
  CROP_CATALOG,
  DISEASE_CATALOG,
  PEST_CATALOG,
  SEASON_CONTRACTS,
  TOTAL_DAYS,
  getDaySchedule,
  getHybridForPair,
  getMarketUnitPrice,
} from './crops.js';
import {
  computeProduceTraits,
  getContestForDay,
  scoreLotForContest,
} from './contests.js';
import {
  createInitialGardenState,
  getCropGrowthStage,
  refreshCompanionAuras,
  rollMarketTrend,
} from './state.js';

export function selectTool(state, toolId) {
  state.activeTool = toolId;
}

export function spawnParticles(state, bedId, kind, count = 10) {
  for (let i = 0; i < count; i++) {
    const angle = state.rng() * Math.PI * 2;
    const speed = 18 + state.rng() * 48;
    state.particles.push({
      bedId,
      kind,
      dx: (state.rng() - 0.5) * 40,
      dy: -8 - state.rng() * 14,
      vx: Math.cos(angle) * speed * 0.55,
      vy: -26 - state.rng() * 42,
      life: 0.7 + state.rng() * 0.5,
      maxLife: 1.2,
      size: 2.2 + state.rng() * 3.2,
    });
  }
}

export function spawnPopup(state, bedId, text, color = '#233329') {
  state.popups.push({ bedId, text, color, life: 1.8, maxLife: 1.8 });
}

function plotLabel(plot) {
  return plot.habitat === 'pond' ? `Pond P${plot.id - 5}` : `Bed ${plot.id + 1}`;
}

export function plantSeedInBed(state, plotId, cropId) {
  if (state.phase !== 'playing') return { ok: false };
  const plot = state.beds[plotId];
  const crop = CROP_CATALOG[cropId];
  if (!plot || !crop) return { ok: false };
  state.selectedBed = plotId;
  state.gardener.bedId = plotId;

  if (crop.habitat !== plot.habitat) {
    state.notice = crop.habitat === 'pond'
      ? `${crop.name} grows in the Stone Pond (P1–P2)!`
      : `${crop.name} needs a raised Cedar Bed (1–6), not the pond.`;
    return { ok: false };
  }
  if (plot.cropId) {
    state.notice = `${plotLabel(plot)} already grows ${CROP_CATALOG[plot.cropId].name}.`;
    return { ok: false };
  }
  if ((state.seeds[cropId] ?? 0) <= 0) {
    state.notice = `Out of ${crop.shortName} seeds — click + next to its packet to restock.`;
    return { ok: false };
  }

  state.seeds[cropId] -= 1;
  plot.cropId = cropId;
  plot.growth = 0;
  plot.pollinated = crop.pollination === 'self' ? 'self' : false;
  plot.bagged = false;
  state.gardener.action = 'plant';
  state.gardener.actionTimer = 0.8;
  refreshCompanionAuras(state);
  spawnParticles(state, plotId, plot.habitat === 'pond' ? 'water' : 'soil', 10);
  spawnPopup(state, plotId, `Planted ${crop.shortName}`, '#355e3b');
  state.notice = `Planted ${crop.name} in ${plotLabel(plot)} (${crop.pollination}-pollinated).`;
  return { ok: true };
}

export function waterGardenBed(state, plotId) {
  if (state.phase !== 'playing') return { ok: false };
  const plot = state.beds[plotId];
  if (!plot) return { ok: false };
  state.selectedBed = plotId;
  state.gardener.bedId = plotId;
  if (state.canCharges <= 0) {
    state.notice = 'Watering can is empty! Click the stone well or press [F] to refill.';
    return { ok: false };
  }
  state.canCharges -= 1;
  const gain = state.canTier >= 2 ? 70 : 54;
  if (plot.habitat === 'pond') {
    state.pondLevel = Math.min(100, state.pondLevel + 20);
    plot.moisture = state.pondLevel;
    spawnPopup(state, plotId, `Pond ${state.pondLevel}%`, '#2472a4');
    state.notice = `Topped up the Stone Lotus Pond (${state.pondLevel}% water level).`;
  } else {
    plot.moisture = Math.min(100, plot.moisture + gain);
    spawnPopup(state, plotId, `+${gain}% Moisture`, '#2472a4');
    state.notice = `Watered ${plotLabel(plot)} (${plot.moisture}% moisture).`;
  }
  state.gardener.action = 'water';
  state.gardener.actionTimer = 1.05;
  spawnParticles(state, plotId, 'water', 12);
  return { ok: true };
}

export function pollinatePlot(state, plotId) {
  if (state.phase !== 'playing') return { ok: false };
  const plot = state.beds[plotId];
  if (!plot || !plot.cropId) {
    state.notice = `Nothing planted in ${plotLabel(plot)} to pollinate.`;
    return { ok: false };
  }
  state.selectedBed = plotId;
  state.gardener.bedId = plotId;
  const stage = getCropGrowthStage(plot);
  const crop = CROP_CATALOG[plot.cropId];
  if (stage < 2) {
    state.notice = `${crop.shortName} has no flower buds yet (needs stage 2+).`;
    return { ok: false };
  }

  state.gardener.action = 'pollinate';
  state.gardener.actionTimer = 0.9;

  if (state.pollenBrush && state.pollenBrush !== plot.cropId) {
    const hybridId = getHybridForPair(state.pollenBrush, plot.cropId);
    if (hybridId) {
      const hybrid = CROP_CATALOG[hybridId];
      plot.cropId = hybridId;
      plot.pollinated = 'hand';
      plot.pest = null;
      state.pollenBrush = null;
      state.hybridsBred += 1;
      refreshCompanionAuras(state);
      spawnParticles(state, plotId, 'gold', 16);
      spawnPopup(state, plotId, `★ Bred ${hybrid.shortName}!`, '#9e5316');
      state.notice = `Rare Hybrid bred! ${hybrid.name} is now growing in ${plotLabel(plot)}!`;
      return { ok: true, hybridId };
    }
  }

  const prevBrush = state.pollenBrush;
  state.pollenBrush = plot.cropId;
  plot.pollinated = 'hand';
  spawnParticles(state, plotId, 'gold', 10);
  spawnPopup(state, plotId, `Pollinated ✓`, '#b37a12');
  state.notice = prevBrush && prevBrush !== plot.cropId
    ? `Hand-pollinated ${crop.shortName} & loaded ${crop.shortName} pollen (no hybrid match with ${CROP_CATALOG[prevBrush].shortName}).`
    : `Pollinated ${crop.shortName} (+40% yield) & loaded pollen brush. Brush a partner bloom to breed a Hybrid!`;
  return { ok: true };
}

export function bagFruitInPlot(state, plotId) {
  if (state.phase !== 'playing') return { ok: false };
  const plot = state.beds[plotId];
  if (!plot || !plot.cropId) return { ok: false };
  state.selectedBed = plotId;
  state.gardener.bedId = plotId;
  const crop = CROP_CATALOG[plot.cropId];
  const stage = getCropGrowthStage(plot);
  if (!crop.baggable) {
    state.notice = `${crop.shortName} does not take fruit bags (bag Berry, Tomato, Pumpkin, or Hybrids).`;
    return { ok: false };
  }
  if (stage < 3) {
    state.notice = `Wait until ${crop.shortName} sets fruit (stage 3+) before bagging.`;
    return { ok: false };
  }
  if (plot.bagged) {
    state.notice = `${plotLabel(plot)} already wears a protective Kraft Paper Bag.`;
    return { ok: false };
  }
  if (state.paperBags <= 0) {
    state.notice = 'Out of Kraft Paper Bags — buy +2 Bags (10g) in the dock.';
    return { ok: false };
  }
  state.paperBags -= 1;
  plot.bagged = true;
  plot.pest = null;
  plot.disease = null;
  state.gardener.action = 'bag';
  state.gardener.actionTimer = 0.85;
  spawnParticles(state, plotId, 'gold', 9);
  spawnPopup(state, plotId, 'Bagged Grade-A!', '#7d5022');
  state.notice = `Slipped a Kraft Paper Bag onto ${crop.shortName}: pest-proof & +60% market value!`;
  return { ok: true };
}

export function tendWeedsAndPests(state, plotId) {
  if (state.phase !== 'playing') return { ok: false };
  const plot = state.beds[plotId];
  if (!plot) return { ok: false };
  state.selectedBed = plotId;
  state.gardener.bedId = plotId;
  if (plot.weeds === 0 && !plot.pest && !plot.disease) {
    state.notice = `${plotLabel(plot)} is already clean of weeds, pests, and mildew.`;
    return { ok: false };
  }

  const fixed = [];
  if (plot.weeds > 0) { fixed.push(`${plot.weeds} weed(s)`); plot.weeds = 0; }
  if (plot.pest) { fixed.push(PEST_CATALOG[plot.pest].name); plot.pest = null; }
  if (plot.disease) { fixed.push(DISEASE_CATALOG[plot.disease].name); plot.disease = null; }
  state.organicScore = Math.min(100, state.organicScore + 4);
  state.gardener.action = 'tend';
  state.gardener.actionTimer = 0.8;
  spawnParticles(state, plotId, 'soil', 10);
  spawnPopup(state, plotId, 'Organic Tend +4%', '#3a7a42');
  state.notice = `Hand-cleared ${fixed.join(' & ')} in ${plotLabel(plot)}! Organic rating ${state.organicScore}%.`;
  return { ok: true };
}

export function sprayPesticideAll(state) {
  if (state.phase !== 'playing') return { ok: false };
  if (state.gold < 6) {
    state.notice = 'Need 6g to spray chemical pesticide.';
    return { ok: false };
  }
  let cleared = 0;
  for (const plot of state.beds) {
    if (plot.pest || plot.disease) cleared++;
    plot.pest = null;
    plot.disease = null;
  }
  state.gold -= 6;
  state.pesticideUses += 1;
  state.organicScore = Math.max(15, state.organicScore - 18);
  state.beeCount = Math.max(0, state.beeCount - 1);
  state.notice = `Sprayed chemical pesticide (${cleared} plots cleared). Warning: Organic dropped to ${state.organicScore}% & 1 bee left!`;
  return { ok: true };
}

export function evaluateContracts(state) {
  let newlyEarned = 0;
  const hybridTotal =
    (state.harvested.sunburst_tomato ?? 0) +
    (state.harvested.frostmoon_pumpkin ?? 0) +
    (state.harvested.ruby_dewberry ?? 0);

  for (const contract of SEASON_CONTRACTS) {
    if (state.completedContracts.includes(contract.id)) continue;
    const met = Object.entries(contract.reqs).every(([key, count]) =>
      key === 'hybridAny' ? hybridTotal >= count : (state.harvested[key] ?? 0) >= count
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

export function harvestGardenBed(state, plotId) {
  if (state.phase !== 'playing') return { ok: false };
  const plot = state.beds[plotId];
  if (!plot || !plot.cropId) {
    state.notice = `${plotLabel(plot)} is empty.`;
    return { ok: false };
  }
  state.selectedBed = plotId;
  state.gardener.bedId = plotId;
  const stage = getCropGrowthStage(plot);
  const crop = CROP_CATALOG[plot.cropId];
  if (stage < 5) {
    state.notice = `${crop.name} needs ${Math.max(0, crop.nights - plot.growth)} more wet night(s).`;
    return { ok: false };
  }

  const traits = computeProduceTraits(plot, crop, state.organicScore, state.weatherId);
  const lot = {
    cropId: plot.cropId,
    pollinated: plot.pollinated,
    bagged: plot.bagged,
    companionBoost: plot.companionBoost,
    traits,
  };
  const est = getMarketUnitPrice(lot, state.seasonId, state.organicScore, state.marketTrend);
  state.harvested[plot.cropId] = (state.harvested[plot.cropId] ?? 0) + 1;
  if (plot.bagged) state.baggedHarvests += 1;
  state.basketLots.push(lot);
  state.stallDisplay.push({ cropId: plot.cropId, accent: crop.accent, bagged: plot.bagged });

  plot.cropId = null;
  plot.growth = 0;
  plot.pollinated = false;
  plot.bagged = false;
  plot.pest = null;
  plot.disease = null;
  state.gardener.action = 'harvest';
  state.gardener.actionTimer = 0.85;
  refreshCompanionAuras(state);
  spawnParticles(state, plotId, 'gold', 12);
  spawnPopup(state, plotId, `+1 ${crop.shortName} (~${est}g)`, '#a85a14');
  const contractBonus = evaluateContracts(state);
  if (contractBonus === 0) {
    state.notice = `Picked ${crop.name} into Basket (~${est}g at Stall). Press [M] to sell at market!`;
  }
  return { ok: true, est };
}

export function getBasketTotalValue(state) {
  return state.basketLots.reduce(
    (sum, lot) => sum + getMarketUnitPrice(lot, state.seasonId, state.organicScore, state.marketTrend),
    0
  );
}

export function sellBasketAtMarket(state) {
  if (state.basketLots.length === 0) {
    state.notice = 'Harvest Basket is empty — pick ripe crops first!';
    return { ok: false, earned: 0 };
  }
  const earned = getBasketTotalValue(state);
  const count = state.basketLots.length;
  state.gold += earned;
  state.totalRevenue += earned;
  state.basketLots = [];
  state.notice = `Sold ${count} item(s) at the Farmers' Market Stall for +${earned}g (${state.organicScore}% Organic)!`;
  return { ok: true, earned, count };
}

export function enterVillageContest(state) {
  if (state.phase !== 'playing') return { ok: false };
  const contest = getContestForDay(state.day);
  if (!contest) {
    state.notice = 'No Village Fair today — Fairs run every 3 days (Day 3, 6, 9, 12).';
    return { ok: false };
  }
  if (state.enteredContests.includes(contest.id)) {
    state.notice = `Already judged in today's ${contest.title}!`;
    return { ok: false };
  }
  if (state.basketLots.length === 0) {
    state.notice = `Harvest a crop into your Basket first to enter ${contest.title}!`;
    return { ok: false };
  }

  let bestIdx = -1;
  let bestEval = null;
  state.basketLots.forEach((lot, idx) => {
    const res = scoreLotForContest(lot, contest);
    if (res.eligible && (!bestEval || res.score > bestEval.score)) {
      bestIdx = idx;
      bestEval = res;
    }
  });

  if (bestIdx === -1) {
    state.notice = `No crop in Basket qualifies for ${contest.title} (${contest.hint})`;
    return { ok: false };
  }

  const [entry] = state.basketLots.splice(bestIdx, 1);
  const cropName = CROP_CATALOG[entry.cropId].shortName;
  state.enteredContests.push(contest.id);
  state.wonRibbons.push({
    contestId: contest.id,
    shortLabel: contest.shortLabel,
    glyph: contest.glyph,
    color: contest.color,
    cropName,
    detail: bestEval.summary,
    prize: contest.prize,
  });
  state.gold += contest.prize;
  state.totalRevenue += contest.prize;
  state.notice = `${contest.glyph} Won ${contest.title} (+${contest.prize}g)! ${cropName}: ${bestEval.summary}`;
  return { ok: true, contest, prize: contest.prize, detail: bestEval.summary };
}

export function refillWateringCan(state) {
  if (state.phase !== 'playing') return { ok: false };
  const needed = state.canMax - state.canCharges;
  if (needed <= 0) {
    state.notice = 'Copper Watering Can is already full.';
    return { ok: false };
  }
  if (state.wellWater <= 0) {
    state.notice = 'Stone rainwater well is empty — wait for showers or end day.';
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
  if (itemId === 'paper-bags') {
    if (state.gold < 10) return { ok: false };
    state.gold -= 10;
    state.paperBags += 2;
    state.activeTool = 'bag';
    state.notice = 'Bought 2 Kraft Paper Fruit Bags (10g).';
    return { ok: true };
  }
  if (itemId === 'beehive') {
    if (state.gold < 28) return { ok: false };
    state.gold -= 28;
    state.beeCount += 2;
    state.organicScore = Math.min(100, state.organicScore + 8);
    state.notice = `Added Pollinator Beehive (+2 bees, Organic ${state.organicScore}%)!`;
    return { ok: true };
  }
  if (itemId === 'upgrade-can') {
    if (state.canTier >= 2 || state.gold < 42) return { ok: false };
    state.gold -= 42;
    state.canTier = 2;
    state.canMax = 10;
    state.canCharges = 10;
    state.notice = 'Upgraded to Master Copper Can (10 charges, +70% moisture)!';
    return { ok: true };
  }
  const crop = CROP_CATALOG[itemId];
  if (!crop || !crop.seedCost || state.gold < crop.seedCost) return { ok: false };
  state.gold -= crop.seedCost;
  state.seeds[itemId] = (state.seeds[itemId] ?? 0) + 1;
  state.activeTool = `seed:${itemId}`;
  state.notice = `Bought ${crop.shortName} seed (${crop.seedCost}g).`;
  return { ok: true };
}

export function useActiveToolOnBed(state, plotId) {
  if (state.activeTool === 'water') return waterGardenBed(state, plotId);
  if (state.activeTool === 'pollinate') return pollinatePlot(state, plotId);
  if (state.activeTool === 'bag') return bagFruitInPlot(state, plotId);
  if (state.activeTool === 'tend') return tendWeedsAndPests(state, plotId);
  if (state.activeTool === 'harvest') return harvestGardenBed(state, plotId);
  if (state.activeTool.startsWith('seed:')) return plantSeedInBed(state, plotId, state.activeTool.slice(5));
  return { ok: false };
}

export function advanceNightAndGrow(state) {
  if (state.phase !== 'playing') return { ok: false };
  const today = getDaySchedule(state.day);
  let grown = 0;
  let beePollinated = 0;

  state.pondLevel = Math.max(25, Math.min(100, state.pondLevel + today.weather.pondDelta));

  for (const plot of state.beds) {
    if (plot.habitat === 'pond') {
      plot.moisture = state.pondLevel;
    } else if (today.weather.rainMoisture > 0) {
      plot.moisture = Math.min(100, plot.moisture + today.weather.rainMoisture);
    }

    if (plot.cropId && plot.moisture >= 35) {
      const crop = CROP_CATALOG[plot.cropId];
      const stage = getCropGrowthStage(plot);
      if (crop.pollination === 'bee' && !plot.pollinated && stage >= 2 && state.beeCount > 0) {
        if (state.rng() < Math.min(0.95, 0.35 + state.beeCount * 0.2)) {
          plot.pollinated = 'bee';
          beePollinated++;
        }
      }
      const stallPenalty = plot.pest || plot.disease ? 0.5 : 1;
      const weedPenalty = plot.weeds > 0 ? 0.8 : 1;
      const before = stage;
      plot.growth = Math.min(crop.nights, Number((plot.growth + 1 * stallPenalty * weedPenalty).toFixed(2)));
      if (getCropGrowthStage(plot) > before) grown++;
    }

    if (plot.habitat === 'land') {
      plot.moisture = Math.max(10, plot.moisture - today.weather.evap - plot.weeds * 6);
      if (plot.weeds < 2 && state.rng() < 0.18) plot.weeds += 1;
      if (plot.cropId && !plot.bagged && !plot.pest) {
        const crop = CROP_CATALOG[plot.cropId];
        if (crop.pest && state.rng() < 0.2) plot.pest = crop.pest;
      }
      if (plot.cropId && !plot.bagged && !plot.disease && state.rng() < today.weather.mildewRisk) {
        plot.disease = 'mildew';
      }
    }
  }

  refreshCompanionAuras(state);
  if (getContestForDay(state.day) && !state.enteredContests.includes(getContestForDay(state.day).id) && state.basketLots.length > 0) {
    enterVillageContest(state);
  }
  state.particles = [];
  state.popups = [];

  if (state.day >= TOTAL_DAYS) {
    sellBasketAtMarket(state);
    state.phase = 'finished';
    state.notice = `Harvest Festival complete! Total earnings: ${state.totalRevenue}g · Organic ${state.organicScore}% · Hybrids ${state.hybridsBred}.`;
    return { ok: true, finished: true };
  }

  state.day += 1;
  const next = getDaySchedule(state.day);
  state.seasonId = next.season.id;
  state.weatherId = next.weather.id;
  state.wellWater = Math.min(state.wellMax, state.wellWater + next.weather.wellGain + 2);
  state.marketTrend = rollMarketTrend(state.rng);
  if (next.weather.rainMoisture > 0) {
    for (const p of state.beds) {
      if (p.habitat === 'land') p.moisture = Math.min(100, p.moisture + next.weather.rainMoisture);
    }
  }
  state.notice = `${next.season.name} Day ${next.seasonDay} (${next.weather.label}): ${grown} bed(s) grew${beePollinated ? `, bees pollinated ${beePollinated}` : ''}.`;
  return { ok: true, finished: false };
}

export function buildShowcaseState(sceneName) {
  const s = createInitialGardenState(77);
  s.showMode = true;

  // Day 1: plant land & aquatic pond crops
  plantSeedInBed(s, 0, 'tomato');
  plantSeedInBed(s, 1, 'marigold');
  plantSeedInBed(s, 2, 'pumpkin');
  plantSeedInBed(s, 3, 'radish');
  plantSeedInBed(s, 4, 'lettuce');
  plantSeedInBed(s, 5, 'strawberry');
  plantSeedInBed(s, 6, 'watercress');
  plantSeedInBed(s, 7, 'lotus');
  for (let i = 0; i < 6; i++) waterGardenBed(s, i);
  advanceNightAndGrow(s);

  // Day 2: refill, water, tend weeds
  refillWateringCan(s);
  for (let i = 0; i < 6; i++) waterGardenBed(s, i);
  advanceNightAndGrow(s);

  // Day 3: harvest radish & watercress, enter Sweetest Fair, pollinate marigold, bag tomato
  refillWateringCan(s);
  harvestGardenBed(s, 3);
  harvestGardenBed(s, 6);
  enterVillageContest(s);
  sellBasketAtMarket(s);
  buyMarketItem(s, 'radish');
  buyMarketItem(s, 'watercress');
  plantSeedInBed(s, 3, 'radish');
  plantSeedInBed(s, 6, 'watercress');
  pollinatePlot(s, 1); // load marigold pollen
  bagFruitInPlot(s, 0); // visibly show kraft paper bag on tomato trellis!
  advanceNightAndGrow(s);

  if (sceneName === 'spring') {
    for (const plot of s.beds) {
      plot.pest = null;
      plot.disease = null;
      plot.weeds = 0;
    }
    s.beds[0].growth = 3.2; // show fruiting tomato with kraft paper bag
    s.beds[0].bagged = true;
    s.beds[4].weeds = 1;
    s.beds[4].pest = 'looper'; // show cabbage looper on lettuce cleanly on 1 bed
    waterGardenBed(s, 2);
    s.gardener.bedId = 2;
    s.gardener.action = 'water';
    s.gardener.actionTimer = 0.85;
    s.selectedBed = 2;
    s.activeTool = 'water';
    s.particles = [];
    s.popups = [{ bedId: 2, text: '+54% Moisture', color: '#2472a4', life: 1.5, maxLife: 1.8 }];
    s.notice = 'Spring Day 4: Crayon lotus pond, bagged tomatoes, bees on marigolds & Sweetest Fair ribbon won!';
    return s;
  }

  // Summer Day 5..7
  for (let d = 4; d <= 6; d++) {
    refillWateringCan(s);
    for (let i = 0; i < 8; i++) {
      tendWeedsAndPests(s, i);
      if (getCropGrowthStage(s.beds[i]) === 5) {
        harvestGardenBed(s, i);
        const pick = ['tomato', 'marigold', 'pumpkin', 'radish', 'lettuce', 'strawberry', 'watercress', 'lotus'][i];
        buyMarketItem(s, pick);
        plantSeedInBed(s, i, pick);
      }
      if (s.canCharges > 0 && i < 6) waterGardenBed(s, i);
    }
    if (d === 6) enterVillageContest(s);
    sellBasketAtMarket(s);
    advanceNightAndGrow(s);
  }

  // Breed Sunburst Heirloom in Summer!
  pollinatePlot(s, 1);
  pollinatePlot(s, 0);
  if (sceneName === 'summer') {
    s.beds[0].growth = 4; // ripe golden-crimson Sunburst Heirloom with paper bag!
    s.beds[5].growth = 4;
    buyMarketItem(s, 'paper-bags');
    bagFruitInPlot(s, 0);
    bagFruitInPlot(s, 5);
    s.beds[2].pest = 'beetle';
    s.beds[2].disease = null;
    s.beds[4].pest = null;
    s.beds[4].disease = null;
    s.gardener.bedId = 7;
    s.gardener.action = 'pollinate';
    s.gardener.actionTimer = 0.7;
    s.selectedBed = 7;
    s.activeTool = 'pollinate';
    s.particles = [];
    s.popups = [{ bedId: 0, text: '★ Bred Sunburst!', color: '#9e5316', life: 1.5, maxLife: 1.8 }];
    s.notice = 'Summer Day 7 (Shower): Sacred Lotus blooms while Sunburst Heirloom hybrid tomatoes ripen under paper bags!';
    return s;
  }

  // Autumn Day 8..10: on Day 9 let a bug-bitten lettuce win Worst-Tasting Crop Fair!
  for (let d = 7; d <= 9; d++) {
    refillWateringCan(s);
    for (let i = 0; i < 8; i++) {
      if (d !== 9) tendWeedsAndPests(s, i);
      if (d === 9 && i === 4) {
        s.beds[4].cropId = 'lettuce';
        s.beds[4].growth = 3;
        s.beds[4].pest = 'looper';
        s.beds[4].weeds = 2;
      }
      if (getCropGrowthStage(s.beds[i]) === 5 && !(d === 9 && (i === 0 || i === 2 || i === 7))) {
        harvestGardenBed(s, i);
        const pick = ['tomato', 'marigold', 'pumpkin', 'radish', 'lettuce', 'strawberry', 'watercress', 'lotus'][i];
        buyMarketItem(s, pick);
        plantSeedInBed(s, i, pick);
      }
      if (s.canCharges > 0 && i < 6) waterGardenBed(s, i);
    }
    if (d === 9) enterVillageContest(s);
    sellBasketAtMarket(s);
    advanceNightAndGrow(s);
  }

  pollinatePlot(s, 7); // lotus pollen
  pollinatePlot(s, 2); // breed Frostmoon Pumpkin!
  s.beds[2].growth = 5;
  s.beds[2].bagged = true;
  if (sceneName === 'autumn') {
    for (const p of s.beds) { p.pest = null; p.disease = null; }
    s.beds[0].growth = 4;
    harvestGardenBed(s, 0);
    s.gardener.bedId = 2;
    s.gardener.action = 'harvest';
    s.gardener.actionTimer = 0.8;
    s.selectedBed = 2;
    s.activeTool = 'harvest';
    s.particles = [];
    s.popups = [{ bedId: 2, text: '★ Frostmoon Ready!', color: '#2b7d6e', life: 1.5, maxLife: 1.8 }];
    s.notice = 'Autumn Day 10: Won Worst-Tasting Fair (+85g) with bug-bitten Lettuce & bred Frostmoon Pumpkin!';
    return s;
  }

  // Day 10..12 Finale
  for (let d = 10; d <= 12; d++) {
    refillWateringCan(s);
    for (let i = 0; i < 8; i++) {
      tendWeedsAndPests(s, i);
      if (getCropGrowthStage(s.beds[i]) === 5) {
        harvestGardenBed(s, i);
        if (d < 12) {
          const pick = ['tomato', 'marigold', 'pumpkin', 'radish', 'lettuce', 'strawberry', 'watercress', 'lotus'][i];
          buyMarketItem(s, pick);
          plantSeedInBed(s, i, pick);
        }
      }
      if (s.canCharges > 0 && i < 6) waterGardenBed(s, i);
    }
    advanceNightAndGrow(s);
  }
  s.selectedBed = 2;
  return s;
}
