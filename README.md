# Meteor Engineer

**Meteor Engineer** is a complete 2D space-survival strategy and tower-defense browser game built with HTML5 Canvas, CSS3, and Vanilla ES6+ JavaScript—with zero external frameworks or backend dependencies.

## Features

- **6 Progressive Campaign Levels** with distinct orbital environments, critical station modules, escalating meteor formations, restricted hazard sectors, solar gravity anomalies, and a final boss encounter.
- **5 Unlockable Barrier Types:**
  - `[1]` **Basic Barrier** — Balanced orbital alloy defense plate.
  - `[2]` **Reinforced Barrier** — High-durability heavy plating for Medium and Heavy meteors.
  - `[3]` **Energy Barrier** — Absorbs impact wear and resists solar instability.
  - `[4]` **Reflective Barrier** — Deflects meteor and fragment trajectories away from the station.
  - `[5]` **Repairable Barrier** — Modular frame with reduced repair material cost.
- **7 Meteor Threats:** Small, Medium, Heavy, Cluster (mid-air and impact fragmentation), Burning (extra thermal wear), Armored (resists basic shields), and the **Apocalypse Core** final boss.
- **Resource & Repair Management:** Limited construction materials per level, wave material bonuses, full refund on current-wave removal before launch, and capped repair intervals (`F` / Repair button).
- **3-Star Rating & Persistent Progression:** LocalStorage save system preserving unlocked sectors, best scores, star ratings (`18 ★` total), audio preferences, and a confirmation-gated progress reset.
- **Procedural Audio & Visual FX:** Zero-asset Web Audio API synthesizer (SFX + ambient space pad), animated starfield, particle bursts, shockwave rings, floating score popups, and toggleable screen shake.
- **Desktop & Responsive Touch Controls:** HiDPI-scaled 1280×720 logical canvas supporting desktop, landscape, and portrait mobile layouts.

## Campaign Levels

1. **Level 1 – First Contact (Easy):** Protect the central hub across 2 predictable waves (≥ 50% health).
2. **Level 2 – Multiple Impacts (Easy-Medium):** Defend the Central Hub and Comms Array across 3 multi-angle waves introducing Medium Meteors and Reinforced Barriers (≥ 60% health).
3. **Level 3 – The Heavy Storm (Medium):** Guard the Fusion Reactor in a tighter build perimeter across 4 waves with Heavy Meteors and Energy Barriers (≥ 50% health).
4. **Level 4 – Fragmentation Zone (Medium-Hard):** Protect Comms Array and Power Grid over 4 waves against splitting Cluster Meteors using Reflective Barriers (≥ 40% health).
5. **Level 5 – Solar Chaos (Hard):** Defend Fusion Reactor and Navigation across 5 waves under pulsing solar gravity wells, restricted flare sectors, shield instability, and Burning Meteors (≥ 35% health).
6. **Level 6 – The Final Apocalypse (Expert):** Protect Reactor, Navigation, and Life Support across 6 waves against Armored Meteors and defeat/deflect the **Apocalypse Core** boss (≥ 30% health).

## Controls

### Desktop
- **Mouse Move:** Preview barrier placement
- **Left Click:** Place barrier (or repair barrier in Repair mode)
- **R / Mouse Wheel:** Rotate selected barrier
- **Right Click / Esc:** Cancel preview or remove barrier placed in current build phase
- **1–5:** Select unlocked barrier type
- **F:** Toggle Repair mode
- **Space:** Launch next meteor wave
- **P:** Pause / Resume

### Mobile & Touch
- **Tap / Drag:** Move barrier preview and release on valid zone to deploy
- **Bottom Palette & Action Buttons:** Select barrier, **Rotate**, **Cancel**, **Repair**, **Launch Wave**, and **Pause**

## Running Locally

### Option 1: Direct Browser Launch
Open `index.html` directly in any modern browser (Chrome, Edge, Firefox, Safari).

### Option 2: Local Static Server
```bash
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.

## Automated Verification

Run the Node.js verification test suite (requires Node.js):

```bash
node tests/verify.js
```

## Project Structure

```text
Meteor-Engineer/
├── index.html
├── style.css
├── README.md
├── .gitignore
├── assets/
│   ├── audio/
│   ├── icons/
│   │   └── favicon.svg
│   └── images/
├── js/
│   ├── storage.js
│   ├── audio.js
│   ├── particles.js
│   ├── station.js
│   ├── meteor.js
│   ├── barrier.js
│   ├── physics.js
│   ├── player.js
│   ├── levels.js
│   ├── ui.js
│   ├── game.js
│   └── main.js
└── tests/
    └── verify.js
```
