export const VILLAGE_CONTESTS = [
  {
    id: 'summer_best',
    day: 6,
    title: 'Summer Best-Of Show',
    shortLabel: 'Best-Of',
    glyph: '🍅',
    color: '#d93829',
    metric: 'vividSweet',
    prize: 80,
    minScore: 55,
    hint: 'Sun-ripened, pollinated Tomatoes, Dewberry, Lotus, or Radish.',
    rivalName: "Barnaby's Orchard Melon",
    rivalScore: 58,
    rivalUnit: 'pt',
    judgeQuip: '"Bursting with sun-ripened sweetness — blue ribbon!"',
  },
  {
    id: 'giant_pumpkin',
    day: 12,
    title: 'Giant Pumpkin Crown',
    shortLabel: 'Giant Gourd',
    glyph: '🎃',
    color: '#e68a1e',
    metric: 'weightKg',
    prize: 120,
    minScore: 5,
    hint: 'Heaviest Crown Pumpkin or rare Frostmoon Pumpkin hybrid.',
    rivalName: "Mayor Greta's Prize Squash",
    rivalScore: 8.4,
    rivalUnit: 'kg',
    judgeQuip: '"Nearly bent the brass town scales in half!"',
  },
  {
    id: 'worst_tasting',
    day: 12,
    title: 'Worst-Tasting Oddity Fair',
    shortLabel: 'Worst Taste!',
    glyph: '🤢',
    color: '#7e57c2',
    metric: 'weirdness',
    prize: 95,
    minScore: 42,
    hint: 'Rotten, bug-bitten, mildewed, or sprayed oddities win big!',
    rivalName: "Old Pete's Muddy Turnip",
    rivalScore: 41,
    rivalUnit: '%',
    judgeQuip: '"*Gags* Truly dreadful! First place by a landslide!"',
  },
];

export function getContestsForDay(day) {
  return VILLAGE_CONTESTS.filter((c) => c.day === day);
}

export function getContestForDay(day) {
  return VILLAGE_CONTESTS.find((c) => c.day === day) ?? null;
}

export function getNextContest(day) {
  return VILLAGE_CONTESTS.find((c) => c.day >= day) ?? null;
}

export function computeProduceTraits(plot, crop, organicScore, weatherId) {
  const isSweetOrRed = ['ruby_dewberry', 'tomato', 'sunburst_tomato', 'radish', 'lotus'].includes(crop.id);
  const isGourd = ['pumpkin', 'frostmoon_pumpkin'].includes(crop.id);

  let vividSweet = isSweetOrRed ? 68 : 44;
  if (plot.pollinated) vividSweet += 18;
  if (plot.companionBoost) vividSweet += 10;
  if (organicScore >= 90) vividSweet += 8;
  if (crop.isHybrid) vividSweet += 12;
  if (weatherId === 'sunny' || weatherId === 'heatwave') vividSweet += 6;
  if (plot.pest || plot.disease || plot.rotten) vividSweet -= 26;

  let weightKg = isGourd ? 10.6 : crop.id.includes('tomato') || crop.id === 'lotus' ? 2.4 : 0.9;
  if (plot.pollinated) weightKg *= 1.32;
  if (plot.companionBoost) weightKg *= 1.15;
  if (crop.id === 'frostmoon_pumpkin') weightKg *= 1.38;
  if (plot.moisture >= 70) weightKg *= 1.1;

  let weirdness = 10;
  if (plot.rotten) weirdness += 52;
  if (plot.pest) weirdness += 38;
  if (plot.disease) weirdness += 32;
  if (plot.chemicalResidue) weirdness += 24;
  if (plot.weeds > 0) weirdness += plot.weeds * 10;
  if (organicScore < 85) weirdness += Math.round((90 - organicScore) * 0.5);
  if (crop.isHybrid) weirdness += 12;

  return {
    vividSweet: Math.round(Math.max(15, Math.min(100, vividSweet))),
    weightKg: Number(Math.max(0.3, Math.min(22, weightKg)).toFixed(1)),
    weirdness: Math.round(Math.max(5, Math.min(100, weirdness))),
  };
}

export function scoreLotForContest(lot, contest) {
  const traits = lot.traits ?? { vividSweet: 45, weightKg: 1, weirdness: 15 };
  if (contest.id === 'giant_pumpkin') {
    const okGourd = ['pumpkin', 'frostmoon_pumpkin'].includes(lot.cropId);
    if (!okGourd) return { score: 0, eligible: false, summary: 'Needs Pumpkin' };
    return { score: traits.weightKg, eligible: traits.weightKg >= contest.minScore, summary: `${traits.weightKg} kg Gourd` };
  }
  if (contest.id === 'worst_tasting') {
    return { score: traits.weirdness, eligible: traits.weirdness >= contest.minScore, summary: `${traits.weirdness}% Bitter & Weird` };
  }
  return { score: traits.vividSweet, eligible: traits.vividSweet >= contest.minScore, summary: `${traits.vividSweet} pt Prime` };
}
