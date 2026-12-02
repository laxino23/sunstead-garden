export const VILLAGE_CONTESTS = [
  {
    id: 'sweetest',
    day: 3,
    title: 'Sweetest Harvest Fair',
    shortLabel: 'Sweetest',
    glyph: '🍯',
    color: '#e0485e',
    metric: 'sweetness',
    prize: 45,
    minScore: 10,
    hint: 'Sun-sweetened, pollinated & bagged berries, radishes, or lotus.',
  },
  {
    id: 'reddest',
    day: 6,
    title: 'Reddest Tomato Show',
    shortLabel: 'Reddest',
    glyph: '🍅',
    color: '#d93829',
    metric: 'vividHue',
    prize: 65,
    minScore: 58,
    hint: 'Organic bagged Heirloom Tomatoes, Sunburst Hybrids, or Radishes.',
  },
  {
    id: 'worst_tasting',
    day: 9,
    title: 'Worst-Tasting Crop Fair',
    shortLabel: 'Worst Taste!',
    glyph: '🤢',
    color: '#7e57c2',
    metric: 'weirdness',
    prize: 85,
    minScore: 40,
    hint: 'Bug-bitten, mildewed, weed-choked, or sprayed oddities win top prize!',
  },
  {
    id: 'giant_pumpkin',
    day: 12,
    title: 'Giant Pumpkin Championship',
    shortLabel: 'Giant Gourd',
    glyph: '🎃',
    color: '#e68a1e',
    metric: 'weightKg',
    prize: 120,
    minScore: 5,
    hint: 'Heaviest Crown Pumpkin or rare Frostmoon Pumpkin hybrid.',
  },
];

export function getContestForDay(day) {
  return VILLAGE_CONTESTS.find((c) => c.day === day) ?? null;
}

export function getNextContest(day) {
  return VILLAGE_CONTESTS.find((c) => c.day >= day) ?? null;
}

export function computeProduceTraits(plot, crop, organicScore, weatherId) {
  const isSweetCrop = ['strawberry', 'ruby_dewberry', 'tomato', 'sunburst_tomato', 'lotus'].includes(crop.id);
  const isRedCrop = ['tomato', 'sunburst_tomato', 'radish', 'strawberry', 'ruby_dewberry'].includes(crop.id);
  const isGourd = ['pumpkin', 'frostmoon_pumpkin'].includes(crop.id);

  let sweetness = isSweetCrop ? 12.5 : 7.2;
  if (plot.pollinated) sweetness += 3.2;
  if (plot.bagged) sweetness += 3.6;
  if (weatherId === 'sunny' || weatherId === 'heatwave') sweetness += 1.4;
  if (crop.isHybrid) sweetness += 2.5;
  if (plot.pest || plot.disease) sweetness -= 3.0;

  let vividHue = isRedCrop ? 74 : 42;
  if (plot.bagged) vividHue += 14;
  if (organicScore >= 85) vividHue += 8;
  if (plot.pest || plot.disease) vividHue -= 18;

  let weightKg = isGourd ? 10.4 : crop.id.includes('tomato') || crop.id === 'lotus' ? 2.4 : 0.9;
  if (plot.pollinated) weightKg *= 1.25;
  if (plot.bagged) weightKg *= 1.18;
  if (crop.id === 'frostmoon_pumpkin') weightKg *= 1.35;
  if (plot.moisture >= 70) weightKg *= 1.1;

  let weirdness = 12;
  if (plot.pest) weirdness += 42;
  if (plot.disease) weirdness += 34;
  if (plot.weeds > 0) weirdness += plot.weeds * 12;
  if (organicScore < 85) weirdness += Math.round((90 - organicScore) * 0.7);
  if (plot.moisture < 35) weirdness += 16;
  if (crop.isHybrid) weirdness += 14;

  return {
    sweetness: Number(Math.max(4, Math.min(24, sweetness)).toFixed(1)),
    vividHue: Math.round(Math.max(20, Math.min(100, vividHue))),
    weightKg: Number(Math.max(0.3, Math.min(22, weightKg)).toFixed(1)),
    weirdness: Math.round(Math.max(5, Math.min(100, weirdness))),
  };
}

export function scoreLotForContest(lot, contest) {
  const traits = lot.traits ?? { sweetness: 8, vividHue: 50, weightKg: 1, weirdness: 15 };
  if (contest.id === 'reddest') {
    const okRed = ['tomato', 'sunburst_tomato', 'radish', 'strawberry', 'ruby_dewberry'].includes(lot.cropId);
    if (!okRed) return { score: 0, eligible: false, summary: 'Needs red crop' };
    return { score: traits.vividHue, eligible: traits.vividHue >= contest.minScore, summary: `${traits.vividHue}% Crimson` };
  }
  if (contest.id === 'giant_pumpkin') {
    const okGourd = ['pumpkin', 'frostmoon_pumpkin'].includes(lot.cropId);
    if (!okGourd) return { score: 0, eligible: false, summary: 'Needs Pumpkin' };
    return { score: traits.weightKg, eligible: traits.weightKg >= contest.minScore, summary: `${traits.weightKg} kg Gourd` };
  }
  if (contest.id === 'worst_tasting') {
    return { score: traits.weirdness, eligible: traits.weirdness >= contest.minScore, summary: `${traits.weirdness}% Bitter & Weird` };
  }
  return { score: traits.sweetness, eligible: traits.sweetness >= contest.minScore, summary: `${traits.sweetness}° Brix` };
}
