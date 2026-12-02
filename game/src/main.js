import { GardenAudioEngine } from './audio.js';
import { renderHud } from './hud.js';
import { bindGardenControls } from './input.js';
import { GardenRenderer } from './renderer.js';
import {
  advanceNightAndGrow,
  buildShowcaseState,
  enterVillageContest,
  harvestGardenBed,
  pollinatePlot,
  pumpWellToPond,
  selectTool,
  sellBasketAtMarket,
  sprayPesticideAll,
  tendWeedsAndPests,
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
  if (state.fairResult || state.helpOpen) return;
  const plot = state.beds[plotId];
  if (!plot) return;

  if (state.activeTool === 'water') {
    if (plot.cropId && (getCropGrowthStage(plot) === 5 || plot.rotten)) {
      if (harvestGardenBed(state, plotId).ok) audio.playHarvestChime();
      syncUi();
      return;
    }
    if (plot.pest || plot.disease || plot.weeds > 0) {
      if (tendWeedsAndPests(state, plotId).ok) audio.playTendPluck();
      syncUi();
      return;
    }
  } else if (state.activeTool.startsWith('seed:') && plot.cropId && (getCropGrowthStage(plot) === 5 || plot.rotten)) {
    if (harvestGardenBed(state, plotId).ok) audio.playHarvestChime();
    syncUi();
    return;
  }

  const prevTool = state.activeTool;
  const res = prevTool === 'pollinate' ? pollinatePlot(state, plotId) : useActiveToolOnBed(state, plotId);
  if (res.ok) {
    if (prevTool === 'water') audio.playWaterPour();
    else if (prevTool === 'pollinate') audio.playPollinate();
    else audio.playPlant();
  }
  syncUi();
}

const callbacks = {
  onFirstGesture() {
    if (!state.showMode && audio.unlockOnGesture()) {
      state.muted = false;
      syncUi();
    }
  },
  canDragWater() {
    return state.activeTool === 'water' && !state.fairResult && !state.helpOpen && state.phase === 'playing';
  },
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
  onPumpWell() {
    if (pumpWellToPond(state).ok) audio.playWaterPour();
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
    if (enterVillageContest(state, true).ok) audio.playFairFanfare();
    syncUi();
  },
  onDismissFair() {
    state.fairResult = null;
    syncUi();
  },
  onDismissModal() {
    if (state.fairResult) state.fairResult = null;
    else if (state.helpOpen) state.helpOpen = false;
    syncUi();
  },
  onSell() {
    const res = sellBasketAtMarket(state);
    if (res.ok) {
      if (res.fine > 0) audio.playFineAlarm();
      else audio.playMarketRegister();
    }
    syncUi();
  },
  onEndDay() {
    const res = advanceNightAndGrow(state);
    if (res.ok) {
      if (res.bankrupt || res.runoffFine > 0) audio.playFineAlarm();
      else audio.playNightBell();
    }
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
