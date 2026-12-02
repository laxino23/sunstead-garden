import {
  CROP_CATALOG,
  CROP_ORDER,
  SEASON_CONTRACTS,
  TOTAL_DAYS,
  getDaySchedule,
} from './crops.js';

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
    const active = d === state.day ? 'is-active' : d < state.day ? 'is-past' : '';
    return `<div class="cal-pill ${active}" title="${info.season.name} Day ${info.seasonDay} (${info.weather.label})">
      <span class="cal-day">D${d}</span>
      <span class="cal-icon">${WEATHER_GLYPHS[info.weather.icon] ?? '☀'}</span>
    </div>`;
  }).join('');

  statsEl.innerHTML = `
    <span class="stat-chip season-chip">${today.season.name} · Day ${today.seasonDay}/4</span>
    <span class="stat-chip gold-chip">🪙 ${state.gold}g</span>
    <span class="stat-chip can-chip">🚿 ${state.canCharges}/${state.canMax}</span>
    <button class="btn-ghost" data-action="toggle-sound">${state.muted ? 'Sound Off' : 'Sound On'}</button>
    <button class="btn-ghost" data-action="toggle-help">Guide</button>
  `;

  const seedButtons = CROP_ORDER.map((cropId, index) => {
    const crop = CROP_CATALOG[cropId];
    const count = state.seeds[cropId] ?? 0;
    const isSelected = state.activeTool === `seed:${cropId}`;
    return `<div class="seed-row ${isSelected ? 'is-selected' : ''}">
      <button class="seed-pick" data-tool="seed:${cropId}">
        <span class="dot" style="background:${crop.accent}"></span>
        <span class="seed-meta">
          <strong>[${index + 1}] ${crop.shortName}</strong>
          <small>${crop.nights}n · ${crop.baseValue}g</small>
        </span>
        <span class="seed-qty">×${count}</span>
      </button>
      <button class="seed-buy" data-buy="${cropId}" title="Buy 1 seed (${crop.seedCost}g)">+${crop.seedCost}g</button>
    </div>`;
  }).join('');

  const harvestList = CROP_ORDER.map((cropId) => {
    const crop = CROP_CATALOG[cropId];
    const count = state.harvested[cropId] ?? 0;
    return `<span class="basket-item"><i style="background:${crop.accent}"></i>${crop.shortName} <b>${count}</b></span>`;
  }).join('');

  const contractsHtml = SEASON_CONTRACTS.map((c) => {
    const done = state.completedContracts.includes(c.id);
    const reqStr = Object.entries(c.reqs)
      .map(([id, n]) => `${CROP_CATALOG[id].shortName} ${Math.min(state.harvested[id] ?? 0, n)}/${n}`)
      .join(' · ');
    return `<div class="contract-row ${done ? 'is-done' : ''}">
      <span>${done ? '✓' : '○'} ${c.title} (+${c.bonus}g)</span>
      <small>${reqStr}</small>
    </div>`;
  }).join('');

  dockEl.innerHTML = `
    <div class="panel-section">
      <div class="section-head">Tools</div>
      <div class="tool-grid">
        <button class="tool-btn ${state.activeTool === 'water' ? 'is-selected' : ''}" data-tool="water">🚿 Water [W]</button>
        <button class="tool-btn ${state.activeTool === 'harvest' ? 'is-selected' : ''}" data-tool="harvest">🧺 Harvest [H]</button>
        <button class="tool-btn ${state.activeTool === 'compost' ? 'is-selected' : ''}" data-tool="compost">🌱 Compost (${state.compost}) [C]</button>
        <button class="tool-btn" data-action="refill">🪣 Refill Well [F]</button>
      </div>
      <div class="supply-row">
        <button class="btn-mini" data-buy="compost">+1 Compost (8g)</button>
        <button class="btn-mini" data-buy="upgrade-can" ${state.canTier >= 2 ? 'disabled' : ''}>
          ${state.canTier >= 2 ? 'Master Can ✓' : 'Copper Can+ (42g)'}
        </button>
      </div>
    </div>

    <div class="panel-section">
      <div class="section-head">Seed Pouch</div>
      <div class="seed-list">${seedButtons}</div>
    </div>

    <div class="panel-section">
      <div class="section-head">Harvest Basket & Contracts</div>
      <div class="basket-grid">${harvestList}</div>
      <div class="contracts-list">${contractsHtml}</div>
    </div>

    <button class="btn-end-day" data-action="end-day" ${state.phase !== 'playing' ? 'disabled' : ''}>
      ${state.day >= TOTAL_DAYS ? 'Finish Harvest Festival [E]' : 'End Day & Grow Overnight [E]'}
    </button>
  `;

  noticeEl.textContent = state.notice;

  if (state.phase === 'finished') {
    const totalCount = Object.values(state.harvested).reduce((a, b) => a + b, 0);
    const tier = state.totalRevenue >= 340 ? 'Grand Botanical Laureate' : state.totalRevenue >= 200 ? 'Master Gardener' : 'Sunstead Grower';
    modalEl.classList.remove('hidden');
    modalEl.innerHTML = `
      <div class="modal-card">
        <div class="ribbon">Harvest Festival Complete</div>
        <h2>${tier}</h2>
        <p class="modal-score">Total Harvest Revenue: <strong>${state.totalRevenue}g</strong> · Crops Picked: <strong>${totalCount}</strong> · Contracts: <strong>${state.completedContracts.length}/3</strong></p>
        <div class="modal-basket">${harvestList}</div>
        <button class="btn-end-day" data-action="restart">Play Another Season [R]</button>
      </div>
    `;
  } else if (state.helpOpen) {
    modalEl.classList.remove('hidden');
    modalEl.innerHTML = `
      <div class="modal-card">
        <h2>How to Tend Sunstead Garden</h2>
        <ul class="help-list">
          <li><strong>Water & Moisture:</strong> Crops grow 1 stage each night their bed has ≥ 35% moisture. Showers water all beds and refill the stone well.</li>
          <li><strong>Companion Marigolds:</strong> Blooming Golden Marigolds grant +35% value to orthogonally adjacent beds.</li>
          <li><strong>Seasonal Stars:</strong> Radishes surge in Spring, Tomatoes in Summer, and Crown Pumpkins in Autumn.</li>
          <li><strong>Controls:</strong> Click beds/well, or use <code>WASD</code>/Arrows + <code>Space</code>, <code>W/H/C/F</code>, <code>1–6</code>, <code>E</code> End Day, <code>R</code> Restart.</li>
        </ul>
        <button class="btn-end-day" data-action="toggle-help">Back to Garden</button>
      </div>
    `;
  } else {
    modalEl.classList.add('hidden');
  }

  // Bind delegated panel clicks cleanly once per render
  dockEl.onclick = (e) => handlePanelClick(e, callbacks);
  statsEl.onclick = (e) => handlePanelClick(e, callbacks);
  modalEl.onclick = (e) => handlePanelClick(e, callbacks);
}

function handlePanelClick(event, callbacks) {
  const target = event.target.closest('button');
  if (!target) return;
  if (target.dataset.tool) callbacks.onSelectTool(target.dataset.tool);
  else if (target.dataset.buy) callbacks.onBuy(target.dataset.buy);
  else if (target.dataset.action === 'refill') callbacks.onRefill();
  else if (target.dataset.action === 'end-day') callbacks.onEndDay();
  else if (target.dataset.action === 'restart') callbacks.onRestart();
  else if (target.dataset.action === 'toggle-help') callbacks.onToggleHelp();
  else if (target.dataset.action === 'toggle-sound') callbacks.onToggleSound();
}
