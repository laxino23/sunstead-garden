import { GardenAudioEngine } from './audio.js';
import { renderHud } from './hud.js';
import { bindGardenControls } from './input.js';
import { GardenRenderer } from './renderer.js';
import {
  advanceNightAndGrow,
  buyMarketItem,
  harvestGardenBed,
  refillWateringCan,
  selectTool,
  useActiveToolOnBed,
} from './simulation.js';
import { createInitialGardenState, getCropGrowthStage } from './state.js';
import { buildShowcaseState } from './simulation.js';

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

function actOnBed(bedId) {
  const bed = state.beds[bedId];
  if (bed && bed.cropId && getCropGrowthStage(bed) === 5 && state.activeTool === 'water') {
    // Allow quick harvest when clicking a ripe bed if user wasn't trying to water dry soil
    const res = harvestGardenBed(state, bedId);
    if (res.ok) {
      audio.playHarvestChime();
      syncUi();
      return;
    }
  }
  const prevTool = state.activeTool;
  const res = useActiveToolOnBed(state, bedId);
  if (res.ok) {
    if (prevTool === 'water') audio.playWaterPour();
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
  onBedClick(bedId) {
    actOnBed(bedId);
  },
  onActSelectedBed() {
    actOnBed(state.selectedBed);
  },
  onMoveSelection(dx, dy) {
    const col = (state.selectedBed % 3 + dx + 3) % 3;
    const row = (Math.floor(state.selectedBed / 3) + dy + 2) % 2;
    state.selectedBed = row * 3 + col;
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

// Expose read-only test handle for automated gameplay verification
window.__SUNSTEAD_DEBUG__ = {
  getState: () => state,
  callbacks,
};
