import { SEED_ORDER } from './crops.js';
import { BED_LAYOUT, CANVAS_H, CANVAS_W, STALL_BOX, WELL_BOX } from './renderer.js';

export function bindGardenControls(canvas, handlers) {
  function toCanvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  }

  function hitTest(pt) {
    if (pt.x >= WELL_BOX.x && pt.x <= WELL_BOX.x + WELL_BOX.w && pt.y >= WELL_BOX.y && pt.y <= WELL_BOX.y + WELL_BOX.h + 18) {
      return 'well';
    }
    if (pt.x >= STALL_BOX.x && pt.x <= STALL_BOX.x + STALL_BOX.w && pt.y >= STALL_BOX.y && pt.y <= STALL_BOX.y + STALL_BOX.h) {
      return 'stall';
    }
    for (const bed of BED_LAYOUT) {
      if (pt.x >= bed.x && pt.x <= bed.x + bed.w && pt.y >= bed.y && pt.y <= bed.y + bed.h + 14) {
        return `bed:${bed.id}`;
      }
    }
    return null;
  }

  canvas.addEventListener('mousemove', (event) => handlers.onHover(hitTest(toCanvasPoint(event))));
  canvas.addEventListener('mouseleave', () => handlers.onHover(null));
  canvas.addEventListener('click', (event) => {
    const target = hitTest(toCanvasPoint(event));
    if (!target) return;
    if (target === 'well') handlers.onRefill();
    else if (target === 'stall') handlers.onSell();
    else if (target.startsWith('bed:')) handlers.onBedClick(Number(target.slice(4)));
  });

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === 'w') handlers.onSelectTool('water');
    else if (key === 'p') handlers.onSelectTool('pollinate');
    else if (key === 'b') handlers.onSelectTool('bag');
    else if (key === 't') handlers.onSelectTool('tend');
    else if (key === 'h') handlers.onSelectTool('harvest');
    else if (key === 'x') handlers.onSpray();
    else if (key === 'l') handlers.onToggleFarmhand();
    else if (key === 'j') handlers.onEnterContest();
    else if (key === 'm') handlers.onSell();
    else if (key === 'f') handlers.onRefill();
    else if (key === 'e') handlers.onEndDay();
    else if (key === 'r') handlers.onRestart();
    else if (key === '?') handlers.onToggleHelp();
    else if (key >= '1' && key <= '8') {
      const cropId = SEED_ORDER[Number(key) - 1];
      if (cropId) handlers.onSelectTool(`seed:${cropId}`);
    } else if (key === 'arrowleft' || key === 'a') handlers.onMoveSelection(-1);
    else if (key === 'arrowright' || key === 'd') handlers.onMoveSelection(1);
    else if (key === 'arrowup') handlers.onMoveSelection(-3);
    else if (key === 'arrowdown' || key === 's') handlers.onMoveSelection(3);
    else if (key === ' ' || key === 'enter') {
      event.preventDefault();
      handlers.onActSelectedBed();
    }
  });
}
