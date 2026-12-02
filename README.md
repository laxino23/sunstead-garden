# Sunstead Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/laxino23/sunstead-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/laxino23/sunstead-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Twelve days across **Spring, Summer, and Autumn** on six terraced garden beds. Manage rainwater, companion marigolds, compost fertility, and seasonal market contracts before the Day 12 Harvest Festival.

## Play Locally

Requires Node.js 22.18+ (standard library only, zero build step):

```sh
node serve.ts
```

Open `http://127.0.0.1:8147` in a desktop browser.

### Controls
- **Mouse**: Select tools (`Watering Can`, `Harvest Basket`, `Compost`) or seed packets in the dock, click a garden bed to act, or click the stone rainwater well to refill your can.
- **Keyboard**: `W` Watering Can · `H` Harvest Basket · `C` Compost · `1–6` Seed Packets · `WASD` / `Arrows` Move bed selection · `Space` / `Enter` Use tool on selected bed · `E` End Day · `R` Restart · `M` Mute/Unmute Web Audio.

## Game Architecture
- `game/src/crops.js` — Seasonal calendar, weather schedule, companion aura rules, crop payoff curves, and contracts.
- `game/src/state.js` — Deterministic PRNG, 6-bed soil/moisture state model, and inventory structures.
- `game/src/simulation.js` — Planting, watering, composting, harvesting, market upgrades, overnight growth simulation, and deterministic showcase progression.
- `game/src/art-crops.js` — Multi-stage procedural botanical artwork for all 6 crops.
- `game/src/renderer.js` — Layered gouache-style seasonal sky, meadow, potting cottage, rain barrel, 2×3 cedar beds, straw-hatted gardener with copper watering can, weather, and particles.
- `game/src/hud.js` — Top calendar ribbon, bottom/side compact tool & seed dock, harvest contracts, and Harvest Festival scorecard.
- `game/src/input.js` — Unified pointer hit-testing and keyboard shortcuts.
- `game/src/audio.js` — Zero-asset Web Audio synthesizer.

## Build Dossier

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR="$PWD/out" node main.ts
```

Licensed under the MIT License (`LICENSE`). `vendor/makefun-game.ts` is kept verbatim from the official competition kit.
