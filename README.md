# Sunstead Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/laxino23/sunstead-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/laxino23/sunstead-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A hand-drawn **crayon & watercolor picture-book gardening game** across **Spring, Summer, and Autumn** (12 days), featuring six wide cedar land beds, a two-slot stone lotus pond, and real farm-economy risk & reward.

## Features
- **Seasonal Rent & Bankruptcy Risk**: Pay seasonal rent at the end of Day 4 (`65g`), Day 8 (`150g`), and Day 12 (`260g`). Running out of cash forecloses the farm (`Bankrupt` game over).
- **Dual-Habitat & Rare Hybrids**: Grow 6 land crops (`Radish`, `Lettuce`, `Marigold`, `Berry`, `Tomato`, `Pumpkin`), 2 aquatic pond crops (`Watercress`, `Sacred Lotus`), and cross-pollinate (`[P]`) 3 rare hybrids (`Sunburst Heirloom`, `Frostmoon Pumpkin`, `Ruby Dewberry`).
- **Pests, Crop Rot, Organic Fines & Farmhand**: Unattended pests (`Cabbage Looper`, `Sap Aphids`, `Squash Beetle`) or `Powdery Mildew` rot crops after 2 nights. Hand-tend (`[T]`) or hire the **Organic Farmhand (`18g/day`, `[L]`)** to keep Organic at 100% (`+30%` price); overusing chemical spray (`[X]`) triggers **food-safety customer fines (`-50g`)** and inspector runoff fines (`-40g`).
- **6-Day Village Fairs (`[J]`)**: Day 6 **Summer Best-Of Show** (`+80g`), and Day 12 **Giant Pumpkin Crown** (`+120g`) + **Worst-Tasting Oddity Fair** (`+95g`, where rotten or bug-bitten oddities win!).
- **Icon-First Almanac UI**: Clean `272px` side dock leaves the crayon garden & lotus pond as the hero.

## Play Locally

```sh
node serve.ts
```

Open `http://127.0.0.1:8147` in a desktop browser.

## Build Dossier

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR="$PWD/out" node main.ts
```

Licensed under the MIT License (`LICENSE`). `vendor/makefun-game.ts` is kept verbatim from the official competition kit.
