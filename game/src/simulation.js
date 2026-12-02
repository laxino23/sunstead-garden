import {
  CROP_CATALOG,
  DISEASE_CATALOG,
  FARMHAND_DAILY_WAGE,
  PEST_CATALOG,
  RENT_SCHEDULE,
  TOTAL_DAYS,
  getDaySchedule,
  getHybridForPair,
  getMarketUnitPrice,
} from './crops.js';
import {
  computeProduceTraits,
  getContestForDay,
  getContestsForDay,
  scoreLotForContest,
} from './contests.js';
import {
  createInitialGardenState,
  getCropGrowthStage,
  refreshBeeCount,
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
  let boughtCost = 0;
  if ((state.seeds[cropId] ?? 0) <= 0) {
    if (state.gold < crop.seedCost) {
      state.notice = `Need ${crop.seedCost}g for ${crop.shortName} seed (have ${state.gold}g).`;
      return { ok: false };
    }
    state.gold -= crop.seedCost;
    boughtCost = crop.seedCost;
  } else {
    state.seeds[cropId] -= 1;
  }

  plot.cropId = cropId;
  plot.growth = 0;
  plot.pollinated = crop.pollination === 'self' ? 'self' : false;
  plot.rotten = false;
  plot.chemicalResidue = false;
  plot.pestAge = 0;
  plot.diseaseAge = 0;
  state.gardener.action = 'plant';
  state.gardener.actionTimer = 0.8;
  refreshCompanionAuras(state);
  refreshBeeCount(state);
  spawnParticles(state, plotId, plot.habitat === 'pond' ? 'water' : 'soil', 10);
  spawnPopup(state, plotId, boughtCost ? `Planted ${crop.shortName} (-${boughtCost}g)` : `Planted ${crop.shortName}`, '#355e3b');
  state.notice = boughtCost
    ? `Bought & planted ${crop.name} (-${boughtCost}g) in ${plotLabel(plot)}.`
    : `Planted ${crop.name} in ${plotLabel(plot)} (${crop.pollination}-pollinated).`;
  return { ok: true, boughtCost };
}

export function waterGardenBed(state, plotId) {
  if (state.phase !== 'playing') return { ok: false };
  const plot = state.beds[plotId];
  if (!plot) return { ok: false };
  state.selectedBed = plotId;
  state.gardener.bedId = plotId;
  const gain = 58;
  if (plot.habitat === 'pond') {
    state.pondLevel = Math.min(100, state.pondLevel + 18);
    for (const p of state.beds) {
      if (p.habitat === 'pond') p.moisture = state.pondLevel;
    }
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
      refreshBeeCount(state);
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
    : `Pollinated ${crop.shortName} (+50% yield) & loaded pollen brush. Brush a partner bloom to breed a Hybrid!`;
  return { ok: true };
}

export function tendWeedsAndPests(state, plotId) {
  if (state.phase !== 'playing') return { ok: false };
  const plot = state.beds[plotId];
  if (!plot) return { ok: false };
  state.selectedBed = plotId;
  state.gardener.bedId = plotId;
  if (plot.weeds === 0 && !plot.pest && !plot.disease) {
    if (plot.rotten && plot.cropId) {
      plot.cropId = null;
      plot.rotten = false;
      plot.growth = 0;
      plot.pollinated = false;
      plot.chemicalResidue = false;
      state.organicScore = Math.min(100, state.organicScore + 2);
      refreshCompanionAuras(state);
      refreshBeeCount(state);
      spawnParticles(state, plotId, 'soil', 10);
      spawnPopup(state, plotId, 'Cleared +2%', '#3a7a42');
      state.notice = `Composted rotten bed (${state.organicScore}% Organic).`;
      return { ok: true };
    }
    state.notice = `${plotLabel(plot)} is already clean of weeds, pests, and mildew.`;
    return { ok: false };
  }

  const fixed = [];
  if (plot.weeds > 0) { fixed.push(`${plot.weeds} weed(s)`); plot.weeds = 0; }
  if (plot.pest) { fixed.push(PEST_CATALOG[plot.pest].name); plot.pest = null; plot.pestAge = 0; }
  if (plot.disease) { fixed.push(DISEASE_CATALOG[plot.disease].name); plot.disease = null; plot.diseaseAge = 0; }
  state.organicScore = Math.min(100, state.organicScore + 4);
  state.gardener.action = 'tend';
  state.gardener.actionTimer = 0.8;
  spawnParticles(state, plotId, 'soil', 10);
  spawnPopup(state, plotId, 'Organic +4%', '#3a7a42');
  state.notice = `Hand-cleared ${fixed.join(' & ')} (${state.organicScore}% Organic).`;
  return { ok: true };
}

export function toggleHireFarmhand(state) {
  if (state.phase !== 'playing') return { ok: false };
  state.farmhandHired = !state.farmhandHired;
  state.notice = state.farmhandHired
    ? `Hired Organic Farmhand (${FARMHAND_DAILY_WAGE}g/day): waters & tends daily!`
    : 'Dismissed Farmhand.';
  return { ok: true, hired: state.farmhandHired };
}

export function sprayPesticideAll(state) {
  if (state.phase !== 'playing') return { ok: false };
  if (state.gold < 6) {
    state.notice = 'Need 6g to spray chemical pesticide.';
    return { ok: false };
  }
  for (const plot of state.beds) {
    plot.pest = null;
    plot.pestAge = 0;
    plot.disease = null;
    plot.diseaseAge = 0;
    if (plot.cropId) plot.chemicalResidue = true;
  }
  state.gold -= 6;
  state.pesticideUses += 1;
  state.organicScore = Math.max(15, state.organicScore - 20);
  refreshBeeCount(state);
  spawnPopup(state, 1, 'Sprayed! -20% Org', '#a83628');
  state.notice = `Sprayed chemical! Organic ${state.organicScore}% (-1 bee, residue risk!).`;
  return { ok: true };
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
  if (stage < 5 && !plot.rotten) {
    state.notice = `${crop.name} needs ${Math.max(0, crop.nights - plot.growth)} more wet night(s).`;
    return { ok: false };
  }

  const traits = computeProduceTraits(plot, crop, state.organicScore, state.weatherId);
  const lot = {
    cropId: plot.cropId,
    pollinated: plot.pollinated,
    companionBoost: plot.companionBoost,
    rotten: plot.rotten,
    chemicalResidue: plot.chemicalResidue,
    traits,
  };
  const soldCount = state.soldThisSeason[plot.cropId] ?? 0;
  const est = getMarketUnitPrice(lot, state.seasonId, state.organicScore, state.marketTrend, soldCount);
  state.harvested[plot.cropId] = (state.harvested[plot.cropId] ?? 0) + 1;
  state.basketLots.push(lot);
  state.stallDisplay.push({ cropId: plot.cropId, accent: lot.rotten ? '#756648' : crop.accent });

  plot.cropId = null;
  plot.growth = 0;
  plot.pollinated = false;
  plot.rotten = false;
  plot.chemicalResidue = false;
  plot.pest = null;
  plot.pestAge = 0;
  plot.disease = null;
  plot.diseaseAge = 0;
  state.gardener.action = 'harvest';
  state.gardener.actionTimer = 0.85;
  refreshCompanionAuras(state);
  refreshBeeCount(state);
  spawnParticles(state, plotId, lot.rotten ? 'soil' : 'gold', 12);
  spawnPopup(state, plotId, lot.rotten ? `Rotten ${crop.shortName} (3g)` : `+1 ${crop.shortName} (~${est}g)`, lot.rotten ? '#70583a' : '#a85a14');
  state.notice = lot.rotten
    ? `Picked rotten ${crop.shortName} (only 3g at stall, or save for Worst-Tasting Fair!).`
    : `Picked ${crop.shortName} (~${est}g). Sell at Market [M]!`;
  return { ok: true, est };
}

export function getBasketTotalValue(state) {
  const tempCounts = { ...state.soldThisSeason };
  return state.basketLots.reduce((sum, lot) => {
    const c = tempCounts[lot.cropId] ?? 0;
    tempCounts[lot.cropId] = c + 1;
    return sum + getMarketUnitPrice(lot, state.seasonId, state.organicScore, state.marketTrend, c);
  }, 0);
}

export function sellBasketAtMarket(state) {
  if (state.basketLots.length === 0) {
    state.notice = 'Basket is empty — pick ripe crops first!';
    return { ok: false, earned: 0 };
  }
  const earned = getBasketTotalValue(state);
  const count = state.basketLots.length;
  const hasResidue = state.basketLots.some((l) => l.chemicalResidue) || state.organicScore < 65;
  for (const lot of state.basketLots) {
    state.soldThisSeason[lot.cropId] = (state.soldThisSeason[lot.cropId] ?? 0) + 1;
  }
  state.gold += earned;
  state.totalRevenue += earned;
  state.basketLots = [];

  if (hasResidue) {
    const fine = Math.min(state.gold, 50);
    state.gold -= fine;
    state.fineCount += 1;
    state.totalFinesPaid += fine;
    state.notice = `Sold ${count} (+${earned}g), BUT Customer fell ill from residue: -${fine}g fine!`;
    return { ok: true, earned, count, fine };
  }

  state.notice = `Sold ${count} item(s) at Stall for +${earned}g (${state.organicScore}% Organic)!`;
  return { ok: true, earned, count, fine: 0 };
}

export function enterVillageContest(state, openModal = true) {
  if (state.phase !== 'playing') return { ok: false };
  const contests = getContestsForDay(state.day).filter((c) => !state.enteredContests.includes(c.id));
  if (contests.length === 0) {
    state.notice = getContestForDay(state.day)
      ? 'Already judged in today\'s Village Fair!'
      : 'No Fair today — Fairs run every 6 days (Day 6 & Day 12).';
    return { ok: false };
  }
  if (state.basketLots.length === 0) {
    state.notice = `Harvest a crop into your Basket first to enter ${contests[0].title}!`;
    return { ok: false };
  }

  const entries = [];
  for (const contest of contests) {
    let bestIdx = -1;
    let bestEval = null;
    state.basketLots.forEach((lot, idx) => {
      const res = scoreLotForContest(lot, contest);
      if (res.eligible && (!bestEval || res.score > bestEval.score)) {
        bestIdx = idx;
        bestEval = res;
      }
    });
    if (bestIdx !== -1) {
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
      spawnParticles(state, 1, 'gold', 14);
      entries.push({
        contest,
        cropName,
        score: bestEval.score,
        detail: bestEval.summary,
        prize: contest.prize,
        rivalName: contest.rivalName,
        rivalScore: contest.rivalScore,
        rivalUnit: contest.rivalUnit,
        judgeQuip: contest.judgeQuip,
      });
    }
  }

  if (entries.length === 0) {
    state.notice = `No crop qualifies for ${contests[0].title} (${contests[0].hint})`;
    return { ok: false };
  }
  if (openModal) {
    state.fairResult = { day: state.day, entries };
  }
  const lead = entries[0];
  state.notice = `${lead.contest.glyph} Won ${lead.contest.shortLabel} (+${entries.reduce((s, e) => s + e.prize, 0)}g)! ${lead.cropName}: ${lead.detail}`;
  return { ok: true, entries, contest: lead.contest, prize: lead.prize, detail: lead.detail, cropName: lead.cropName };
}

export function pumpWellToPond(state) {
  if (state.phase !== 'playing') return { ok: false };
  if (state.pondLevel >= 100) {
    state.notice = 'Stone Lotus Pond is already brimming at 100%.';
    return { ok: false };
  }
  if (state.wellWater < 2) {
    state.notice = 'Stone rainwater well needs rain (under 2 charges left).';
    return { ok: false };
  }
  state.wellWater -= 2;
  state.pondLevel = Math.min(100, state.pondLevel + 25);
  for (const p of state.beds) {
    if (p.habitat === 'pond') p.moisture = state.pondLevel;
  }
  spawnParticles(state, 6, 'water', 10);
  spawnParticles(state, 7, 'water', 10);
  spawnPopup(state, 6, `Pond ${state.pondLevel}%`, '#2472a4');
  state.notice = `Pumped well water into Stone Lotus Pond (${state.pondLevel}% water level)!`;
  return { ok: true };
}

export function useActiveToolOnBed(state, plotId) {
  if (state.activeTool === 'water') return waterGardenBed(state, plotId);
  if (state.activeTool === 'pollinate') return pollinatePlot(state, plotId);
  if (state.activeTool.startsWith('seed:')) return plantSeedInBed(state, plotId, state.activeTool.slice(5));
  return { ok: false };
}

export function advanceNightAndGrow(state) {
  if (state.phase !== 'playing') return { ok: false };
  const today = getDaySchedule(state.day);
  let grown = 0;
  let beePollinated = 0;
  let rotted = 0;
  const rottedBeds = [];

  state.pondLevel = Math.max(25, Math.min(100, state.pondLevel + today.weather.pondDelta));

  for (const plot of state.beds) {
    if (plot.habitat === 'pond') {
      plot.moisture = state.pondLevel;
    } else if (today.weather.rainMoisture > 0) {
      plot.moisture = Math.min(100, plot.moisture + today.weather.rainMoisture);
    }

    if (plot.cropId && !plot.rotten && plot.moisture >= 35) {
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
      if (plot.pest) plot.pestAge += 1;
      if (plot.disease) plot.diseaseAge += 1;
      if (plot.cropId && !plot.rotten && (plot.pestAge >= 2 || plot.diseaseAge >= 2)) {
        plot.rotten = true;
        rotted++;
        rottedBeds.push(plot.id);
      }
      if (plot.weeds < 2 && state.rng() < 0.18) plot.weeds += 1;
      if (plot.cropId && !plot.rotten && !plot.pest) {
        const crop = CROP_CATALOG[plot.cropId];
        if (crop.pest && state.rng() < 0.22) { plot.pest = crop.pest; plot.pestAge = 0; }
      }
      if (plot.cropId && !plot.rotten && !plot.disease && state.rng() < today.weather.mildewRisk) {
        plot.disease = 'mildew';
        plot.diseaseAge = 0;
      }
    }
  }

  refreshCompanionAuras(state);
  refreshBeeCount(state);
  if (getContestsForDay(state.day).length > 0 && state.basketLots.length > 0) {
    enterVillageContest(state, false);
  }
  state.particles = [];
  state.popups = [];
  state.fairResult = null;

  // Inspector runoff fine if chemical pesticide overused
  let runoffFine = 0;
  if (state.pesticideUses >= 2 && state.organicScore < 60 && state.rng() < 0.45) {
    runoffFine = Math.min(state.gold, 40);
    state.gold -= runoffFine;
    state.fineCount += 1;
    state.totalFinesPaid += runoffFine;
  }

  // Seasonal Rent Collection on Days 4, 8, 12
  const rentDue = RENT_SCHEDULE[state.day] ?? 0;
  if (rentDue > 0) {
    if (state.gold < rentDue && state.basketLots.length > 0) {
      sellBasketAtMarket(state);
    }
    if (state.gold < rentDue) {
      state.phase = 'bankrupt';
      state.bankruptReason = `Missed Day ${state.day} Rent (${rentDue}g due, had ${state.gold}g)`;
      state.notice = `Farm Foreclosed! ${state.bankruptReason}.`;
      return { ok: true, bankrupt: true, runoffFine };
    }
    state.gold -= rentDue;
    state.totalRentPaid += rentDue;
  }

  if (state.day >= TOTAL_DAYS) {
    sellBasketAtMarket(state);
    state.phase = 'finished';
    state.notice = `Harvest Festival complete! Revenue ${state.totalRevenue}g · Rent ${state.totalRentPaid}g.`;
    return { ok: true, finished: true, runoffFine };
  }

  state.day += 1;
  const next = getDaySchedule(state.day);
  state.seasonId = next.season.id;
  state.weatherId = next.weather.id;
  if (next.seasonDay === 1) state.soldThisSeason = {};
  state.wellWater = Math.min(state.wellMax, state.wellWater + next.weather.wellGain + 1);
  state.marketTrend = rollMarketTrend(state.rng);
  if (next.weather.rainMoisture > 0) {
    for (const p of state.beds) {
      if (p.habitat === 'land') p.moisture = Math.min(100, p.moisture + next.weather.rainMoisture);
    }
  }

  // Organic Farmhand morning chores & daily wage
  let helperNote = '';
  if (state.farmhandHired) {
    if (state.gold >= FARMHAND_DAILY_WAGE) {
      state.gold -= FARMHAND_DAILY_WAGE;
      state.totalWagesPaid += FARMHAND_DAILY_WAGE;
      let watered = 0;
      let tended = 0;
      let workedBed = state.farmhandBedId;
      for (const p of state.beds) {
        if (p.habitat === 'land' && p.cropId && p.moisture < 55 && watered < 3) {
          p.moisture = Math.min(100, p.moisture + 45);
          watered++;
          workedBed = p.id;
        }
        if ((p.weeds > 0 || p.pest || p.disease) && tended < 2) {
          p.weeds = 0;
          p.pest = null; p.pestAge = 0;
          p.disease = null; p.diseaseAge = 0;
          tended++;
          workedBed = p.id;
        }
      }
      state.farmhandBedId = workedBed;
      helperNote = ` · Helper watered ${watered}, tended ${tended}`;
    } else {
      state.farmhandHired = false;
      helperNote = ' · Helper left (low gold)';
    }
  }

  if (rentDue > 0) spawnPopup(state, 0, `-${rentDue}g Rent`, '#a83628');
  if (runoffFine > 0) spawnPopup(state, 1, `-${runoffFine}g Runoff Fine!`, '#b5281c');
  if (rottedBeds.length > 0) spawnPopup(state, rottedBeds[0], 'Rotted!', '#6e4e2a');

  state.notice = `${next.season.name} D${next.seasonDay} (${next.weather.label}): ${grown} grew${beePollinated ? `, ${beePollinated} bee-pollinated` : ''}${rotted ? `, ${rotted} rotted` : ''}${runoffFine ? `, -${runoffFine}g fine` : ''}${rentDue ? `, -${rentDue}g rent` : ''}${helperNote}.`;
  return { ok: true, finished: false, runoffFine };
}

export function buildShowcaseState(sceneName) {
  const s = createInitialGardenState(77);
  s.showMode = true;

  const layout6 = ['tomato', 'marigold', 'pumpkin', 'radish', 'tomato', 'pumpkin', 'watercress', 'lotus'];
  for (let i = 0; i < 8; i++) plantSeedInBed(s, i, layout6[i]);
  for (let i = 0; i < 6; i++) waterGardenBed(s, i);
  advanceNightAndGrow(s);

  for (let i = 0; i < 6; i++) waterGardenBed(s, i);
  advanceNightAndGrow(s);

  // Day 3: harvest radish & watercress, replant, hire Farmhand
  harvestGardenBed(s, 3);
  harvestGardenBed(s, 6);
  sellBasketAtMarket(s);
  plantSeedInBed(s, 3, 'radish');
  plantSeedInBed(s, 6, 'watercress');
  pollinatePlot(s, 1);
  toggleHireFarmhand(s);
  advanceNightAndGrow(s);

  if (sceneName === 'spring') {
    for (const plot of s.beds) {
      plot.pest = null; plot.disease = null; plot.weeds = 0; plot.rotten = false;
    }
    s.beds[0].growth = 3.6;
    s.beds[4].cropId = 'tomato';
    s.beds[4].growth = 3;
    s.beds[4].pest = 'aphid';
    s.beds[5].cropId = 'radish';
    s.beds[5].growth = 2;
    waterGardenBed(s, 2);
    s.farmhandBedId = 0;
    s.gardener.bedId = 2;
    s.gardener.action = 'water';
    s.gardener.actionTimer = 0.85;
    s.selectedBed = 2;
    s.activeTool = 'water';
    s.particles = [];
    s.popups = [{ bedId: 2, text: '+58% Moisture', color: '#2472a4', life: 1.5, maxLife: 1.8 }];
    s.notice = 'Spring D4: Lush beds, Lotus Pond, Farmhand & 65g rent tonight!';
    return s;
  }

  // Summer Day 5..7 (Day 6 is Summer Fair, Day 7 is Summer Rain Shower!)
  for (let d = 4; d <= 6; d++) {
    for (let i = 0; i < 8; i++) {
      tendWeedsAndPests(s, i);
      if (getCropGrowthStage(s.beds[i]) === 5) {
        harvestGardenBed(s, i);
        plantSeedInBed(s, i, layout6[i]);
      }
      if (i < 6) waterGardenBed(s, i);
    }
    if (d === 6) enterVillageContest(s, false);
    sellBasketAtMarket(s);
    advanceNightAndGrow(s);
  }

  pollinatePlot(s, 1);
  pollinatePlot(s, 0);
  if (sceneName === 'summer') {
    for (const p of s.beds) { p.pest = null; p.disease = null; p.rotten = false; }
    s.beds[0].cropId = 'sunburst_tomato';
    s.beds[0].growth = 4;
    s.beds[0].pollinated = 'hand';
    s.beds[3].cropId = 'ruby_dewberry';
    s.beds[3].growth = 4;
    s.beds[3].pollinated = 'hand';
    s.beds[4].cropId = 'marigold';
    s.beds[4].growth = 3;
    s.beds[5].cropId = 'pumpkin';
    s.beds[5].growth = 4;
    s.beds[2].pest = 'beetle';
    s.farmhandBedId = 2;
    s.gardener.bedId = 0;
    s.gardener.action = 'pollinate';
    s.gardener.actionTimer = 0.7;
    s.selectedBed = 0;
    s.activeTool = 'pollinate';
    s.particles = [];
    s.fairResult = null;
    s.popups = [{ bedId: 0, text: '★ Bred Sunburst!', color: '#9e5316', life: 1.5, maxLife: 1.8 }];
    s.notice = 'Summer D7 Shower: Rain feeds beds & pond while Sunburst & Dewberry hybrids ripen!';
    return s;
  }

  // Autumn Day 7..10
  for (let d = 7; d <= 9; d++) {
    for (let i = 0; i < 8; i++) {
      tendWeedsAndPests(s, i);
      if (getCropGrowthStage(s.beds[i]) === 5 && !(d === 9 && (i === 0 || i === 2 || i === 7))) {
        harvestGardenBed(s, i);
        plantSeedInBed(s, i, layout6[i]);
      }
      if (i < 6) waterGardenBed(s, i);
    }
    sellBasketAtMarket(s);
    advanceNightAndGrow(s);
  }

  pollinatePlot(s, 7);
  pollinatePlot(s, 2);
  s.beds[2].growth = 5;
  if (sceneName === 'autumn') {
    for (const p of s.beds) { p.pest = null; p.disease = null; p.rotten = false; }
    s.beds[0].cropId = 'sunburst_tomato';
    s.beds[0].growth = 4;
    s.beds[0].pollinated = 'hand';
    harvestGardenBed(s, 0); // leaves 1 Sunburst lot in Basket so green Sell button lights up!
    s.beds[0].cropId = 'tomato';
    s.beds[0].growth = 3;
    s.beds[4].cropId = 'radish';
    s.beds[4].growth = 2;
    s.beds[4].rotten = true;
    s.beds[4].pest = 'looper';
    s.farmhandBedId = 5;
    s.gardener.bedId = 2;
    s.gardener.action = 'harvest';
    s.gardener.actionTimer = 0.8;
    s.selectedBed = 2;
    s.activeTool = 'water';
    s.particles = [];
    s.popups = [
      { bedId: 2, text: '★ Frostmoon Ready!', color: '#2b7d6e', life: 1.5, maxLife: 1.8 },
      { bedId: 4, text: 'Rotten → D12 Fair!', color: '#7e57c2', life: 1.5, maxLife: 1.8 },
    ];
    s.notice = 'Autumn D10: Frostmoon Pumpkin ready + rotten Radish saved for Worst-Taste Fair!';
    return s;
  }

  // Day 10..12 Finale (win Giant Gourd + Worst-Tasting double fair!)
  for (let d = 10; d <= 12; d++) {
    for (let i = 0; i < 8; i++) {
      if (d !== 12) tendWeedsAndPests(s, i);
      if (d === 12 && i === 4) {
        s.beds[4].cropId = 'radish';
        s.beds[4].growth = 2;
        s.beds[4].rotten = true;
        s.beds[4].pest = 'looper';
      }
      if (getCropGrowthStage(s.beds[i]) === 5) {
        harvestGardenBed(s, i);
        if (d < 12) plantSeedInBed(s, i, layout6[i]);
      }
      if (i < 6) waterGardenBed(s, i);
    }
    advanceNightAndGrow(s);
  }
  s.selectedBed = 2;
  return s;
}
