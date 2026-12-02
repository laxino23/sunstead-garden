import {
  CROP_CATALOG,
  SEED_ORDER,
  SEASON_CONTRACTS,
  TOTAL_DAYS,
  getDaySchedule,
  getOrganicMultiplier,
} from './crops.js';
import { getContestForDay, getNextContest } from './contests.js';
import { getBasketTotalValue } from './simulation.js';

const WEATHER_GLYPHS = {
  sun: '☀',
  wind: '🍃',
  rain: '🌧',
  heat: '🔥',
  frost: '❄',
};

export function renderHud(state, callbacks) {
  const calendarEl = document.getElementById('calendar-ribbon');
  const statsEl = document.getElementById('top-stats');
  const dockEl = document.getElementById('side-dock');
  const noticeEl = document.getElementById('notice-bar');
  const modalEl = document.getElementById('finale-modal');

  const today = getDaySchedule(state.day);
  calendarEl.innerHTML = Array.from({ length: TOTAL_DAYS }, (_, idx) => {
    const d = idx + 1;
    const info = getDaySchedule(d);
    const fair = getContestForDay(d);
    const active = d === state.day ? 'is-active' : d < state.day ? 'is-past' : '';
    const fairCls = fair ? 'is-fair' : '';
    const fairTip = fair ? ` · Fair: ${fair.title}` : '';
    return `<div class="cal-pill ${active} ${fairCls}" title="${info.season.name} Day ${info.seasonDay} (${info.weather.label})${fairTip}">
      <span class="cal-day">D${d}${fair ? '★' : ''}</span>
      <span class="cal-icon">${fair ? fair.glyph : (WEATHER_GLYPHS[info.weather.icon] ?? '☀')}</span>
    </div>`;
  }).join('');

  const orgClass = state.organicScore >= 85 ? 'eco-good' : 'eco-warn';
  statsEl.innerHTML = `
    <span class="stat-chip">${today.season.name} D${today.seasonDay}/4</span>
    <span class="stat-chip gold-chip">🪙 ${state.gold}g</span>
    <span class="stat-chip">🚿 ${state.canCharges}/${state.canMax}</span>
    <span class="stat-chip ${orgClass}">🌿 ${state.organicScore}%</span>
    <span class="stat-chip">🐝 ${state.beeCount}</span>
    <button class="btn-ghost" data-action="toggle-sound">${state.muted ? '🔇' : '🔊'}</button>
    <button class="btn-ghost" data-action="toggle-help">Guide</button>
  `;

  const brushLabel = state.pollenBrush ? `(${CROP_CATALOG[state.pollenBrush].shortName})` : '[P]';
  const seedButtons = SEED_ORDER.map((cropId, index) => {
    const crop = CROP_CATALOG[cropId];
    const count = state.seeds[cropId] ?? 0;
    const isSelected = state.activeTool === `seed:${cropId}`;
    const habTag = crop.habitat === 'pond' ? '🌊' : '🌱';
    return `<div class="seed-card ${isSelected ? 'is-selected' : ''}">
      <button class="seed-pick" data-tool="seed:${cropId}" title="${crop.name} (${crop.nights}n, ${crop.baseValue}g)">
        <span class="seed-name">${habTag} [${index + 1}] ${crop.shortName}</span>
        <span class="seed-sub">${crop.nights}n · ${crop.baseValue}g · <b>×${count}</b></span>
      </button>
      <button class="seed-buy" data-buy="${cropId}" title="Buy 1 (${crop.seedCost}g)">+${crop.seedCost}g</button>
    </div>`;
  }).join('');

  const basketValue = getBasketTotalValue(state);
  const ecoPct = Math.round((getOrganicMultiplier(state.organicScore) - 1) * 100);
  const ecoTag = ecoPct >= 0 ? `+${ecoPct}%` : `${ecoPct}%`;
  const hybridTotal = (state.harvested.sunburst_tomato ?? 0) + (state.harvested.frostmoon_pumpkin ?? 0) + (state.harvested.ruby_dewberry ?? 0);

  const contractsHtml = SEASON_CONTRACTS.map((c) => {
    const done = state.completedContracts.includes(c.id);
    const reqStr = Object.entries(c.reqs)
      .map(([k, n]) => {
        const label = k === 'hybridAny' ? 'Hybrid' : CROP_CATALOG[k].shortName;
        const val = k === 'hybridAny' ? hybridTotal : (state.harvested[k] ?? 0);
        return `${label} ${Math.min(val, n)}/${n}`;
      })
      .join(' · ');
    return `<div class="contract-row ${done ? 'is-done' : ''}">
      <span>${done ? '✓' : '○'} ${c.title} (+${c.bonus}g)</span>
      <small>${reqStr}</small>
    </div>`;
  }).join('');

  const todayFair = getContestForDay(state.day);
  const nextFair = getNextContest(state.day);
  const fairHtml = todayFair
    ? `<div class="fair-banner is-live">
        <span>${todayFair.glyph} <b>${todayFair.shortLabel}</b> (+${todayFair.prize}g)</span>
        <button class="btn-fair" data-action="enter-contest" ${state.enteredContests.includes(todayFair.id) || state.basketLots.length === 0 ? 'disabled' : ''}>
          ${state.enteredContests.includes(todayFair.id) ? 'Judged ✓' : 'Enter Fair [J]'}
        </button>
      </div>`
    : `<div class="fair-banner">
        <span>${nextFair ? `${nextFair.glyph} Next: D${nextFair.day} ${nextFair.shortLabel} (+${nextFair.prize}g)` : '🏆 Fairs Complete'}</span>
        <span>Ribbons: <b>${state.wonRibbons.length}/4</b></span>
      </div>`;

  dockEl.innerHTML = `
    <div class="panel-section">
      <div class="section-head">Horticulture Tools</div>
      <div class="tool-grid">
        <button class="tool-btn ${state.activeTool === 'water' ? 'is-selected' : ''}" data-tool="water">🚿 Water [W]</button>
        <button class="tool-btn ${state.activeTool === 'pollinate' ? 'is-selected' : ''}" data-tool="pollinate">🖌 Pollinate ${brushLabel}</button>
        <button class="tool-btn ${state.activeTool === 'bag' ? 'is-selected' : ''}" data-tool="bag">📦 Bag (${state.paperBags}) [B]</button>
        <button class="tool-btn ${state.activeTool === 'tend' ? 'is-selected' : ''}" data-tool="tend">🧤 Weed/Bug [T]</button>
        <button class="tool-btn ${state.activeTool === 'harvest' ? 'is-selected' : ''}" data-tool="harvest">🧺 Harvest [H]</button>
        <button class="tool-btn btn-warn" data-action="spray" title="Clears all pests/mildew for 6g, but -18% Organic & -1 Bee">🧪 Spray (6g) [X]</button>
      </div>
      <div class="supply-row">
        <button class="btn-mini" data-buy="paper-bags">+2 Bags (10g)</button>
        <button class="btn-mini" data-buy="beehive">+2 Bees (28g)</button>
        <button class="btn-mini" data-buy="upgrade-can" ${state.canTier >= 2 ? 'disabled' : ''}>${state.canTier >= 2 ? 'Can+ ✓' : 'Can+ (42g)'}</button>
      </div>
    </div>

    <div class="panel-section">
      <div class="section-head">Seeds (🌱 Land · 🌊 Pond)</div>
      <div class="seed-grid">${seedButtons}</div>
    </div>

    <div class="panel-section">
      <div class="section-head">Market Stall & Village Fairs (Eco ${ecoTag})</div>
      ${fairHtml}
      <div class="market-bar">
        <span>Basket: <b>${state.basketLots.length}</b> · Hybrids: <b>${hybridTotal}</b></span>
        <button class="btn-sell" data-action="sell" ${state.basketLots.length === 0 ? 'disabled' : ''}>Sell +${basketValue}g [M]</button>
      </div>
      <div class="contracts-list">${contractsHtml}</div>
    </div>

    <button class="btn-end-day" data-action="end-day" ${state.phase !== 'playing' ? 'disabled' : ''}>
      ${state.day >= TOTAL_DAYS ? 'Finish Harvest Festival [E]' : 'End Day & Grow Overnight [E]'}
    </button>
  `;

  noticeEl.textContent = state.notice;

  if (state.phase === 'finished') {
    const totalPicked = Object.values(state.harvested).reduce((a, b) => a + b, 0);
    const tier = state.totalRevenue >= 500 ? 'Grand Botanical Laureate' : state.totalRevenue >= 280 ? 'Master Hybridist' : 'Sunstead Grower';
    const ribbonsHtml = state.wonRibbons.length
      ? state.wonRibbons.map((r) => `<span class="ribbon-tag" style="border-color:${r.color}">${r.glyph} ${r.shortLabel} (${r.cropName})</span>`).join('')
      : '<span class="ribbon-tag">No Fair Ribbons Entered</span>';
    modalEl.classList.remove('hidden');
    modalEl.innerHTML = `
      <div class="modal-card">
        <div class="ribbon">Harvest Festival Almanac</div>
        <h2>${tier}</h2>
        <p class="modal-score">Revenue: <strong>${state.totalRevenue}g</strong> · Organic: <strong>${state.organicScore}%</strong> · Hybrids: <strong>${state.hybridsBred}</strong> · Bagged: <strong>${state.baggedHarvests}</strong></p>
        <div class="modal-basket">
          <span>🌱 Harvested: <b>${totalPicked}</b></span>
          <span>🌿 Eco Bonus: <b>${ecoTag}</b></span>
          <span>📜 Contracts: <b>${state.completedContracts.length}/3</b></span>
        </div>
        <div class="modal-ribbons">${ribbonsHtml}</div>
        <button class="btn-end-day" data-action="restart">Play Another Season [R]</button>
      </div>
    `;
  } else if (state.helpOpen) {
    modalEl.classList.remove('hidden');
    modalEl.innerHTML = `
      <div class="modal-card">
        <h2>Sunstead Botanical Guide</h2>
        <ul class="help-list">
          <li><strong>Land & Pond:</strong> Beds 1–6 grow land crops; Pond P1–P2 grow Emerald Watercress & Sacred Lotus.</li>
          <li><strong>Pollination & Hybrids [P]:</strong> Radish/Lettuce/Cress self-pollinate; Bees pollinate Marigolds, Berries & Lotus; brush two compatible parents with <code>[P]</code> to breed 3 Rare Hybrids:
            <br/>• <em>Tomato × Marigold</em> → <strong>Sunburst Heirloom</strong>
            <br/>• <em>Pumpkin × Lotus</em> → <strong>Frostmoon Pumpkin</strong>
            <br/>• <em>Berry × Radish</em> → <strong>Ruby Dewberry</strong></li>
          <li><strong>Bagging [B] & Organic Market [M]:</strong> Paper bags shield fruit from pests/mildew/frost (+60%). Hand-tend weeds & bugs <code>[T]</code> to keep Organic 100% (+30% price); Spraying <code>[X]</code> hurts Organic & bees!</li>
        </ul>
        <button class="btn-end-day" data-action="toggle-help">Back to Garden</button>
      </div>
    `;
  } else {
    modalEl.classList.add('hidden');
  }

  dockEl.onclick = (e) => handlePanelClick(e, callbacks);
  statsEl.onclick = (e) => handlePanelClick(e, callbacks);
  modalEl.onclick = (e) => handlePanelClick(e, callbacks);
}

function handlePanelClick(event, callbacks) {
  const target = event.target.closest('button');
  if (!target) return;
  if (target.dataset.tool) callbacks.onSelectTool(target.dataset.tool);
  else if (target.dataset.buy) callbacks.onBuy(target.dataset.buy);
  else if (target.dataset.action === 'spray') callbacks.onSpray();
  else if (target.dataset.action === 'enter-contest') callbacks.onEnterContest();
  else if (target.dataset.action === 'sell') callbacks.onSell();
  else if (target.dataset.action === 'refill') callbacks.onRefill();
  else if (target.dataset.action === 'end-day') callbacks.onEndDay();
  else if (target.dataset.action === 'restart') callbacks.onRestart();
  else if (target.dataset.action === 'toggle-help') callbacks.onToggleHelp();
  else if (target.dataset.action === 'toggle-sound') callbacks.onToggleSound();
}
