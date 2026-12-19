# MaiNavi

English · **[简体中文](./README.zh-CN.md)**

[![Deploy to GitHub Pages](https://github.com/RigelNana/mai-navi/actions/workflows/deploy.yml/badge.svg)](https://github.com/RigelNana/mai-navi/actions/workflows/deploy.yml)
[![Sync Song Catalog](https://github.com/RigelNana/mai-navi/actions/workflows/sync-catalog.yml/badge.svg)](https://github.com/RigelNana/mai-navi/actions/workflows/sync-catalog.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg)](./LICENSE)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)

> Shortest-path song navigator for **maimai DX** — compute the exact minimum number of arcade cabinet button presses to move from your current song to your next target.

🔗 **Live App**: [https://rigelnana.github.io/mai-navi/](https://rigelnana.github.io/mai-navi/)

---

## What It Does

On a maimai DX cabinet, songs live inside circular rings across **5 filters** (Genre, Title, Level, Version, All) × **4 sort orders** (Title, Level, Date, BPM). Scrolling one song at a time across a 1,300+ song catalog takes dozens of presses, whereas switching sort order, hopping categories, or leveraging difficulty/chart-type transitions often gets you there in 4–6 presses.

**MaiNavi** models the cabinet's real state transitions as a graph and solves the shortest key sequence locally in your browser:

- **100% client-side** in a Web Worker — zero server dependency, no user data uploaded
- **Offline-capable PWA** — installable to mobile home screens for low-signal arcades

## Features

- **Arcade-Accurate Shortest-Path Engine**
  Runs Dial's bucketed shortest-path algorithm across all filter, sort, difficulty, and STD/DX chart-type layers, respecting real cabinet rules (e.g., MASTER-only songs cannot step up to Re:MASTER, and stepping down from Re:MASTER memory on a MASTER-only song lands directly on EXPERT).
- **CN1.60 & JP/International Catalogs**
  Defaults to **CN1.60** (1,307 songs / 5,611 charts) with one-tap switching to the **JP/International** catalog (1,467 songs / 6,295 charts), showing full chart constants across both regions plus configurable version sort direction and locked-chart filtering.
- **Live Community Alias & Fuzzy Search**
  Dynamically fetches and caches 9,000+ community song nicknames across 1,280+ songs directly from the public **LXNS** and **Yuzuchan** APIs (zero hardcoded alias lists, 24h local cache + manual refresh in Settings). Also supports Simplified/Traditional/Shinjitai CJK folding, automatic Kana → Romaji matching, artist names, CN IDs, `#id`, levels, and chart constants.
- **Step-by-Step Walkthrough**
  Expand any step to inspect intermediate songs and tab positions (with one-click *"Stop here"* relocation), launch the large-type **Walkthrough** in grouped or key-by-key mode, or copy the route as plain text.
- **Automated Data & Pages CI/CD**
  GitHub Actions automatically syncs live song catalogs (LXNS + Diving-Fish) and community alias snapshots, runs 12,000+ independent BFS verification tests, and deploys straight to GitHub Pages.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `S` | Open origin song picker |
| `T` / `/` / `Ctrl + K` | Open target song picker |
| `↑` / `↓` / `Enter` | Navigate and confirm inside song picker |
| `←` / `→` / `Space` / `Enter` | Previous / next step inside Walkthrough |
| `Esc` | Close active dialog |

## Development

Requires **Node.js >= 22.18** (native TypeScript script execution).

```bash
# Install dependencies
npm ci

# Start Vite dev server (http://localhost:5173)
npm run dev

# Full check: typecheck + source integrity + index check + 12,000+ BFS & search tests
npm run check

# Production build (outputs to dist/)
npm run build

# Preview production bundle locally
npm run preview
```

### Live Data Sync Scripts

```bash
# Sync latest LXNS & Diving-Fish CN song catalogs and regenerate src/cn.json
npm run fetch:catalog

# Fetch latest LXNS & Yuzuchan community aliases offline fallback snapshot
npm run fetch:aliases
```

## Project Structure

```text
.
├── .github/workflows/
│   ├── deploy.yml          # CI checks, live snapshot sync, and GitHub Pages deploy
│   └── sync-catalog.yml    # Scheduled weekly song catalog sync PR workflow
├── public/                 # PWA manifest, app icon, and Service Worker
├── data/                   # Source catalog snapshots & observed cabinet traces
├── scripts/                # Catalog builders, live API fetchers, and verification scripts
├── tests/                  # Graph BFS equivalence, CN profile, and search tests
└── src/
    ├── graph.ts            # Dial bucketed shortest-path solver
    ├── engine.worker.ts    # Dedicated Web Worker bridge
    ├── model.ts / order.ts # Cabinet state model and ordering rules
    ├── profiles.ts         # CN / JP-Intl profile builder & relocation
    ├── lib/                # Live alias loader, fuzzy search engine, catalog & theme hooks
    └── components/         # Planner, Route view, Song picker, Walkthrough, Settings & UI primitives
```

## Tech Stack

- **Core**: Vite 8 · React 19 · TypeScript 7
- **UI**: Tailwind CSS 4 · Radix UI · Lucide Icons (GPU-composited CSS transitions)
- **Data**: TanStack Query · TanStack Virtual · Web Worker

## Data Credits & Disclaimer

- Song metadata, ordering traces, and chart references are compiled from [OTOGE DB](https://github.com/zvuc/otoge-db/tree/main/maimai), [LXNS maimai API](https://maimai.lxns.net/), and [Diving-Fish Prober](https://www.diving-fish.com/maimaidx/prober/).
- Community song aliases are fetched live from [LXNS](https://maimai.lxns.net/api/v0/maimai/alias/list) and [Yuzuchan](https://www.yuzuchan.moe/).
- Jacket artwork is loaded on demand from public CDNs and can be toggled off in Settings. No scores or personal unlock states are read or transmitted.
- Third-party license notices are archived in [`notices/`](./notices). This is an unofficial community tool with no affiliation to SEGA or Wahlap.

## License

Released under the [MIT License](./LICENSE).
