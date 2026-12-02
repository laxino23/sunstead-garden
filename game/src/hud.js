import {
  CROP_CATALOG,
  FARMHAND_DAILY_WAGE,
  RENT_SCHEDULE,
  SEED_ORDER,
  TOTAL_DAYS,
  getDaySchedule,
  getNextRent,
  getOrganicMultiplier,
} from './crops.js';
import { getContestForDay, getContestsForDay, getNextContest } from './contests.js';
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
    const hasRent = Boolean(RENT_SCHEDULE[d]);
    const active = d === state.day ? 'is-active' : d < state.day ? 'is-past' : '';
    const cls = `${fair ? 'is-fair' : ''} ${hasRent ? 'is-rent' : ''}`;
    const tip = `${info.season.name} D${info.seasonDay} (${info.weather.label})${hasRent ? ` · Rent ${RENT_SCHEDULE[d]}g` : ''}${fair ? ` · ${fair.title}` : ''}`;
    return `<div class="cal-pill ${active} ${cls}" title="${tip}">
      <span class="cal-day">D${d}${hasRent ? '•' : ''}</span>
      <span class="cal-icon">${fair ? fair.glyph : (WEATHER_GLYPHS[info.weather.icon] ?? '☀')}</span>
    </div>`;
  }).join('');

  const nextRent = getNextRent(state.day);
  const rentTag = nextRent ? `🏠 D${nextRent.day}:${nextRent.amount}g` : '';
  const orgClass = state.organicScore >= 85 ? 'eco-good' : 'eco-warn';

  statsEl.innerHTML = `
    <span class="stat-chip">${today.season.name} D${today.seasonDay}/4</span>
    <span class="stat-chip gold-chip">🪙 ${state.gold}g</span>
    ${rentTag ? `<span class="stat-chip rent-chip" title="Seasonal rent due at end of day">${rentTag}</span>` : ''}
    <span class="stat-chip">🚿 ${state.canCharges}/${state.canMax}</span>
    <span class="stat-chip ${orgClass}">🌿 ${state.organicScore}%</span>
    <span class="stat-chip">🐝 ${state.beeCount}</span>
    <button class="btn-ghost" data-action="toggle-sound">${state.muted ? '🔇' : '🔊'}</button>
    <button class="btn-ghost" data-action="toggle-help">?</button>
  `;

  const brushLabel = state.pollenBrush ? `Poll: ${CROP_CATALOG[state.pollenBrush].shortName}` : 'Pollinate';
  const seedButtons = SEED_ORDER.map((cropId, index) => {
    const crop = CROP_CATALOG[cropId];
    const count = state.seeds[cropId] ?? 0;
    const isSelected = state.activeTool === `seed:${cropId}`;
    const habTag = crop.habitat === 'pond' ? '🌊' : '🌱';
    const habCls = crop.habitat === 'pond' ? 'is-pond' : 'is-land';
    return `<div class="seed-card ${habCls} ${isSelected ? 'is-selected' : ''}">
      <button class="seed-pick" data-tool="seed:${cropId}" title="${crop.name} (${crop.nights}n · ${crop.baseValue}g)">
        <span class="seed-name">${habTag} ${crop.shortName}</span>
        <span class="seed-sub">[${index + 1}] ×${count}</span>
      </button>
      <button class="seed-buy" data-buy="${cropId}" title="Buy 1 (${crop.seedCost}g)">+${crop.seedCost}g</button>
    </div>`;
  }).join('');

  const basketValue = getBasketTotalValue(state);
  const ecoPct = Math.round((getOrganicMultiplier(state.organicScore) - 1) * 100);
  const ecoTag = ecoPct >= 0 ? `+${ecoPct}%` : `${ecoPct}%`;
  const todayFair = getContestForDay(state.day);
  const dayContests = getContestsForDay(state.day);
  const allTodayJudged = dayContests.length > 0 && dayContests.every((c) => state.enteredContests.includes(c.id));
  const nextFair = getNextContest(state.day);
  const fairHtml = todayFair
    ? `<div class="fair-banner is-live">
        <span>${todayFair.glyph} <b>${todayFair.day === 12 ? 'D12 Double Fair' : todayFair.shortLabel}</b></span>
        <button class="btn-fair" data-action="enter-contest" ${allTodayJudged || state.basketLots.length === 0 ? 'disabled' : ''}>${allTodayJudged ? 'Judged ✓' : 'Enter [J]'}</button>
      </div>`
    : `<div class="fair-banner">
        <span>${nextFair ? `${nextFair.glyph} D${nextFair.day} Fair` : '🏆 Fairs Done'}</span>
        <span>🏅 ${state.wonRibbons.length}</span>
      </div>`;

  dockEl.innerHTML = `
    <div class="panel-section">
      <div class="section-head">Tools</div>
      <div class="tool-grid">
        <button class="tool-btn ${state.activeTool === 'water' ? 'is-selected' : ''}" data-tool="water">🚿 Water</button>
        <button class="tool-btn ${state.activeTool === 'pollinate' ? 'is-selected' : ''}" data-tool="pollinate">🖌 ${brushLabel}</button>
        <button class="tool-btn ${state.activeTool === 'bag' ? 'is-selected' : ''}" data-tool="bag">📦 Bag (${state.paperBags})</button>
        <button class="tool-btn ${state.activeTool === 'tend' ? 'is-selected' : ''}" data-tool="tend">🧤 Tend</button>
        <button class="tool-btn ${state.activeTool === 'harvest' ? 'is-selected' : ''}" data-tool="harvest">🧺 Pick</button>
        <button class="tool-btn btn-warn" data-action="spray" title="Clears pests/mildew (6g), -20% Organic & residue risk">🧪 Spray 6g</button>
      </div>
      <div class="supply-row">
        <button class="btn-mini" data-buy="paper-bags">+2 Bag 10g</button>
        <button class="btn-mini" data-buy="beehive">+2 Bee 28g</button>
        <button class="btn-mini" data-buy="upgrade-can" ${state.canTier >= 2 ? 'disabled' : ''}>${state.canTier >= 2 ? 'Can+ ✓' : 'Can+ 42g'}</button>
      </div>
    </div>

    <div class="panel-section">
      <div class="section-head">Seeds</div>
      <div class="seed-grid">${seedButtons}</div>
    </div>

    <div class="panel-section">
      <div class="section-head">Farm & Market (${ecoTag})</div>
      <button class="btn-helper ${state.farmhandHired ? 'is-hired' : ''}" data-action="toggle-farmhand" title="Waters 3 dry beds & tends 2 plots each morning organically">
        <span>🧑‍🌾 Helper · ${FARMHAND_DAILY_WAGE}g/d</span>
        <b>${state.farmhandHired ? 'Active ✓' : 'Hire [L]'}</b>
      </button>
      ${fairHtml}
      <button class="btn-sell" data-action="sell" ${state.basketLots.length === 0 ? 'disabled' : ''}>
        🏪 Sell (${state.basketLots.length}) · +${basketValue}g [M]
      </button>
    </div>

    <button class="btn-end-day" data-action="end-day" ${state.phase !== 'playing' ? 'disabled' : ''}>
      ${state.day >= TOTAL_DAYS ? 'Finish Festival [E]' : 'Next Day [E]'}
    </button>
  `;

  noticeEl.textContent = state.notice;

  if (state.phase === 'bankrupt') {
    modalEl.classList.remove('hidden');
    modalEl.innerHTML = `
      <div class="modal-card is-bankrupt">
        <div class="ribbon ribbon-red">Farm Foreclosed</div>
        <h2>Bankrupt on Day ${state.day}</h2>
        <p class="modal-score">${state.bankruptReason}</p>
        <div class="modal-basket">
          <span>🪙 Revenue: <b>${state.totalRevenue}g</b></span>
          <span>⚠ Fines: <b>${state.totalFinesPaid}g</b></span>
          <span>🧑‍🌾 Wages: <b>${state.totalWagesPaid}g</b></span>
        </div>
        <button class="btn-end-day" data-action="restart">Try Again [R]</button>
      </div>
    `;
  } else if (state.phase === 'finished') {
    const totalPicked = Object.values(state.harvested).reduce((a, b) => a + b, 0);
    const net = state.totalRevenue - state.totalRentPaid - state.totalWagesPaid - state.totalFinesPaid;
    const tier = state.totalRevenue >= 500 ? 'Grand Botanical Laureate' : state.totalRevenue >= 280 ? 'Master Hybridist' : 'Sunstead Grower';
    const ribbonsHtml = state.wonRibbons.length
      ? state.wonRibbons.map((r) => `<span class="ribbon-tag" style="border-color:${r.color}">${r.glyph} ${r.shortLabel} (${r.cropName})</span>`).join('')
      : '<span class="ribbon-tag">No Fair Ribbons</span>';
    modalEl.classList.remove('hidden');
    modalEl.innerHTML = `
      <div class="modal-card">
        <div class="ribbon">Harvest Festival Almanac</div>
        <h2>${tier}</h2>
        <p class="modal-score">Gross: <strong>${state.totalRevenue}g</strong> · Net Profit: <strong>${net}g</strong> · Organic: <strong>${state.organicScore}%</strong> · Hybrids: <strong>${state.hybridsBred}</strong></p>
        <div class="modal-basket">
          <span>🌱 Harvested: <b>${totalPicked}</b></span>
          <span>🏠 Rent Paid: <b>${state.totalRentPaid}g</b></span>
          <span>⚠ Fines: <b>${state.totalFinesPaid}g</b></span>
        </div>
        <div class="modal-ribbons">${ribbonsHtml}</div>
        <button class="btn-end-day" data-action="restart">Play Another Season [R]</button>
      </div>
    `;
  } else if (state.helpOpen) {
    modalEl.classList.remove('hidden');
    modalEl.innerHTML = `
      <div class="modal-card">
        <h2>Sunstead Quick Guide</h2>
        <ul class="help-list">
          <li><strong>Rent & Cashflow:</strong> Rent due D4 (65g), D8 (150g), D12 (260g) — missing rent bankrupts the farm!</li>
          <li><strong>Hybrids [P]:</strong> Brush <em>Tomato×Marigold</em> → Sunburst, <em>Pumpkin×Lotus</em> → Frostmoon, <em>Berry×Radish</em> → Dewberry.</li>
          <li><strong>Organic vs Spray:</strong> Unattended pests/mildew rot crops after 2 nights. Hand-tend [T] or hire Helper [L]; Spray [X] risks food-safety fines (-50g)!</li>
          <li><strong>6-Day Fairs [J]:</strong> D6 Best-Of (+80g) · D12 Giant Pumpkin (+120g) & Worst-Tasting Oddity (+95g for rotten/bug-bitten crops!).</li>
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
  else if (target.dataset.action === 'toggle-farmhand') callbacks.onToggleFarmhand();
  else if (target.dataset.action === 'enter-contest') callbacks.onEnterContest();
  else if (target.dataset.action === 'sell') callbacks.onSell();
  else if (target.dataset.action === 'refill') callbacks.onRefill();
  else if (target.dataset.action === 'end-day') callbacks.onEndDay();
  else if (target.dataset.action === 'restart') callbacks.onRestart();
  else if (target.dataset.action === 'toggle-help') callbacks.onToggleHelp();
  else if (target.dataset.action === 'toggle-sound') callbacks.onToggleSound();
}
