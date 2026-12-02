# Sunstead Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/laxino23/sunstead-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/laxino23/sunstead-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A hand-drawn **crayon & watercolor picture-book gardening game** across **Spring, Summer, and Autumn** (12 days), featuring six raised cedar land beds and a two-slot stone aquatic lotus pond.

## Features
- **Dual-Habitat Cultivation**: Grow 6 land cultivars (`Radish`, `Lettuce`, `Marigold`, `Berry`, `Tomato`, `Pumpkin`) alongside 2 aquatic pond crops (`Emerald Watercress`, `Sacred Lotus`).
- **3 Pollination Modes & Rare Hybrids**: Self-pollinating greens, bee-pollinated blooms, and manual brush cross-pollination (`[P]`) to breed **3 Rare Hybrids**:
  - `Heirloom Tomato × Golden Marigold` → **Sunburst Heirloom**
  - `Crown Pumpkin × Sacred Lotus` → **Frostmoon Pumpkin**
  - `Starlight Berry × Crimson Radish` → **Ruby Dewberry**
- **Kraft Paper Fruit Bagging (`[B]`)**: Shield fruiting crops from pests, powdery mildew, and frost for Grade-A (+60%) value.
- **Organic Ecology vs. Chemical Spray**: Hand-pull weeds and species-specific pests (`Cabbage Looper`, `Sap Aphids`, `Squash Beetle`) or treat `Powdery Mildew` (`[T]`) to preserve **100% Organic (+30% market bonus)**, or spray (`[X]`) for an instant clear at the cost of lower organic rating and fewer bees.
- **Periodic Village "Best-Of" Fairs (`[J]`)**: Every 3 days enter the **Sweetest Fair (D3)**, **Reddest Tomato Show (D6)**, **Worst-Tasting & Ugliest Crop Fair (D9)** (where bug-bitten/odd crops win big!), and **Giant Pumpkin Championship (D12)**.
- **Farmers' Market Stall (`[M]`)**: Watch won Fair ribbons hang from the awning and sell harvested baskets at fluctuating daily prices.

## Play Locally

```sh
node serve.ts
```

Open `http://127.0.0.1:8147` in a desktop browser.

## Architecture
- `game/src/crops.js` — 11 cultivars, hybrid recipes, pests/mildew, organic market pricing.
- `game/src/contests.js` — Periodic Village Fairs & produce trait scoring.
- `game/src/state.js` — 8-plot land/pond state, organic rating, bees, and market basket.
- `game/src/simulation.js` — Dual-habitat growth, hybrid breeding, bagging, tending, and contests.
- `game/src/crayon.js` — Procedural watercolor paper grain & hand-drawn wax-crayon primitives.
- `game/src/art-crops.js` — Multi-stage illustrations, kraft paper bags, pests, and mildew overlays.
- `game/src/renderer.js` — Seasonal landscape, stone lotus pond, market stall with ribbons, and gardener.
- `game/src/hud.js`, `game/src/input.js`, `game/src/audio.js`, `game/src/main.js` — Almanac HUD, keyboard/mouse controls, and Web Audio synthesizer.

## Build Dossier

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR="$PWD/out" node main.ts
```

Licensed under the MIT License (`LICENSE`). `vendor/makefun-game.ts` is kept verbatim from the official competition kit.
