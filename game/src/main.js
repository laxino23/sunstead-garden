import { GardenAudioEngine } from './audio.js';
import { renderHud } from './hud.js';
import { bindGardenControls } from './input.js';
import { GardenRenderer } from './renderer.js';
import {
  advanceNightAndGrow,
  buildShowcaseState,
  buyMarketItem,
  enterVillageContest,
  harvestGardenBed,
  refillWateringCan,
  selectTool,
  sellBasketAtMarket,
  sprayPesticideAll,
  toggleHireFarmhand,
  useActiveToolOnBed,
} from './simulation.js';
import { createInitialGardenState, getCropGrowthStage } from './state.js';

const params = new URLSearchParams(window.location.search);
const sceneParam = params.get('scene');

let state = sceneParam ? buildShowcaseState(sceneParam) : createInitialGardenState(2026);
let hoverTarget = null;

const canvas = document.getElementById('garden-canvas');
const renderer = new GardenRenderer(canvas);
const audio = new GardenAudioEngine();

function syncUi() {
  renderHud(state, callbacks);
}

function actOnBed(plotId) {
  const plot = state.beds[plotId];
  if (plot && plot.cropId && getCropGrowthStage(plot) === 5 && state.activeTool === 'water') {
    const res = harvestGardenBed(state, plotId);
    if (res.ok) {
      audio.playHarvestChime();
      syncUi();
      return;
    }
  }
  const prevTool = state.activeTool;
  const res = useActiveToolOnBed(state, plotId);
  if (res.ok) {
    if (prevTool === 'water') audio.playWaterPour();
    else if (prevTool === 'pollinate') audio.playPollinate();
    else if (prevTool === 'bag') audio.playBagRustle();
    else if (prevTool === 'tend') audio.playTendPluck();
    else if (prevTool === 'harvest') audio.playHarvestChime();
    else audio.playPlant();
  }
  syncUi();
}

const callbacks = {
  onHover(target) {
    hoverTarget = target;
    canvas.style.cursor = target ? 'pointer' : 'default';
  },
  onBedClick(plotId) {
    actOnBed(plotId);
  },
  onActSelectedBed() {
    actOnBed(state.selectedBed);
  },
  onMoveDir(dx, dy) {
    // 2D grid: [6, 0, 1, 2] on row 0; [7, 3, 4, 5] on row 1
    const rows = [[6, 0, 1, 2], [7, 3, 4, 5]];
    let r = 0;
    let c = 1;
    for (let ri = 0; ri < 2; ri++) {
      const ci = rows[ri].indexOf(state.selectedBed);
      if (ci !== -1) { r = ri; c = ci; }
    }
    const nr = (r + dy + 2) % 2;
    const nc = (c + dx + 4) % 4;
    state.selectedBed = rows[nr][nc];
    state.gardener.bedId = state.selectedBed;
    syncUi();
  },
  onSelectTool(toolId) {
    selectTool(state, toolId);
    syncUi();
  },
  onBuy(itemId) {
    if (buyMarketItem(state, itemId).ok) audio.playCoinClink();
    syncUi();
  },
  onRefill() {
    if (refillWateringCan(state).ok) audio.playWaterPour();
    syncUi();
  },
  onSpray() {
    if (sprayPesticideAll(state).ok) audio.playSpray();
    syncUi();
  },
  onToggleFarmhand() {
    if (toggleHireFarmhand(state).ok) audio.playCoinClink();
    syncUi();
  },
  onEnterContest() {
    if (enterVillageContest(state).ok) audio.playMarketRegister();
    syncUi();
  },
  onSell() {
    if (sellBasketAtMarket(state).ok) audio.playMarketRegister();
    syncUi();
  },
  onEndDay() {
    if (advanceNightAndGrow(state).ok) audio.playNightBell();
    syncUi();
  },
  onRestart() {
    state = createInitialGardenState(2026);
    state.muted = audio.muted;
    syncUi();
  },
  onToggleHelp() {
    state.helpOpen = !state.helpOpen;
    syncUi();
  },
  onToggleSound() {
    const nextMuted = !state.muted;
    state.muted = nextMuted;
    audio.setMuted(nextMuted);
    syncUi();
  },
};

renderer.resize();
window.addEventListener('resize', () => renderer.resize());
bindGardenControls(canvas, callbacks);
syncUi();

let lastTs = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;

  if (!state.showMode) {
    if (state.gardener.actionTimer > 0) {
      state.gardener.actionTimer = Math.max(0, state.gardener.actionTimer - dt);
      if (state.gardener.actionTimer === 0) state.gardener.action = 'idle';
    }
    state.particles = state.particles.filter((p) => {
      p.dx += p.vx * dt;
      p.dy += p.vy * dt;
      p.vy += 90 * dt;
      p.life -= dt;
      return p.life > 0;
    });
    state.popups = state.popups.filter((pop) => {
      pop.life -= dt;
      return pop.life > 0;
    });
  }

  renderer.render(state, dt, hoverTarget);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

window.__SUNSTEAD_DEBUG__ = {
  getState: () => state,
  renderer,
  callbacks,
};
