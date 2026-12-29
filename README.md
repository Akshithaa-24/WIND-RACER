# G0061 — Wind Racer

**Stage 4: Game Management · Phase 20 (Deployment Ready)**

Vanilla HTML5, CSS3, and JavaScript game featuring a light daytime theme, responsive high-DPI HTML5 Canvas with a wide **80% canvas-width scrolling racing road**, smooth **free-steering vehicle physics (`WASD` & Arrow keys)** with curb collision boundaries, **Tailwind / Headwind / Crosswind zones**, a **5-level Selection flow** (all unlocked with Environment, Difficulty, and Mission), a **6-vehicle Garage**, **Start Race Countdown (`3 → 2 → 1 → GO!`)**, fixed-timestep `requestAnimationFrame` game loop, Main Menu, How to Play guide, multi-profile Player Registration (`localStorage`), and per-player progress tracking.

## Project Structure

```text
WIND-RACER/
├── index.html          # Main HTML entry, Canvas, HUD, Main Menu & modals
├── css/
│   └── style.css       # Light-themed responsive styling and frosted UI cards
├── js/
│   ├── config.js       # Game constants, vehicle physics, palette & storage keys
│   ├── levels.js       # 5 unlocked racing levels (environment, difficulty, mission)
│   ├── vehicles.js     # 6 unlocked vehicles (shapes, colours, speed & handling)
│   ├── storage.js      # Multi-profile localStorage store & legacy v1 migration
│   ├── input.js        # Continuous WASD + Arrow key controller with safe clearing
│   ├── windZones.js    # Tailwind, Headwind & Crosswind zone spawner + physics forces
│   ├── obstacles.js    # Level-specific obstacle spawner & single-hit collision detection
│   ├── collectibles.js # Coins & Power-Ups (Nitro, Shield, Magnet, Repair, 2X Score)
│   ├── gameLoop.js     # Fixed-timestep requestAnimationFrame loop + FPS telemetry
│   ├── renderer.js     # DPR-scaled HTML5 Canvas 2D renderer & sky backdrop
│   └── main.js         # State manager, registration/switching & keyboard controls
└── README.md
```

## How to Run

### Option 1 — Local HTTP Server
```powershell
python -m http.server 8080
```
Open `http://localhost:8080` in your browser.

### Option 2 — Direct File Open
Open `index.html` directly in any modern browser. (Scripts use the global `window.WindRacer` namespace so it works over both `http://` and `file://`.)

### Option 3 — Manual GitHub Pages Deployment
1. Push your `main` branch to GitHub (`git push origin main`).
2. Open your repository on GitHub → **Settings** → **Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. GitHub Pages will publish your game at `https://<your-username>.github.io/WIND-RACER/`.

## Features
- **Final Scoreboard (Phase 19)**:
  - Displays **Level, Player, Vehicle, Attempts, Coins, Time, Collisions, Boosters, and Score** counting **only best successful level runs**.
  - Appears automatically when all 5 levels are completed, with **Export CSV** (`wind-racer-scoreboard.csv`) and **Play Again** without deleting history.
- **Player Progress & Race History (Phase 18)**:
  - **My Progress Dashboard** tracking Attempts, Completed vs Abandoned races, Personal Best Score, Best Time, Distance, Milestones, and recent **Race History**.
  - Per-level attempts, completions, and best scores persisted in `localStorage`.
- **Gameplay Control & Navigation (Phase 17)**:
  - **Pause**, **Resume Countdown (`3 → 2 → 1 → GO!`)**, **Restart Race**, **Fullscreen (`F`)**, and **Exit to Menu** options.
  - Displays keyboard controls on the Pause overlay and freezes all race/power-up timers during Pause and Countdown without increasing player attempts.
- **HUD & Scoring System (Phase 16)**:
  - Live HUD displaying **Speed**, **Score**, **Coins**, **Time**, **Collisions (`HITS`)**, **Mission Progress**, **Hull**, **Wind Direction**, and **compact Power-Up timers** (`N`, `S`, `M`, `2X`).
  - Accurate non-negative scoring across distance, coins, crystals, and `2X` multiplier.
- **Level 5: Cosmic Overdrive (Phase 15)**:
  - Deep space track with **Meteors**, **Laser Gates**, and **Plasma Barriers**.
  - Extreme wind zones (`1.8×` scale), `340 km/h` overdrive maximum speed, `150 s` race timer, and a **3-Crystal Collection Mission** (`CRYSTALS: X/3`).
- **Level 4: Frozen Fury (Phase 14)**:
  - Snowy alpine track with **Ice Blocks**, **Snow Banks**, and **Sliding Logs**.
  - Slippery steering (`0.45×` damping), strong winds (`1.55×` scale), `200 km/h` speed cap, `120 s` race timer, and a **2-Shield Collection Mission** (`SHIELD: X/2`).
- **Level 3: Thunder Chase (Phase 13)**:
  - Stormy highway track with **Storm Trucks**, **Storm Puddles**, and **Fallen Poles**.
  - Changing wind directions (`1.45×` scale), `240 km/h` maximum speed cap, `90 s` race timer, and a **3-Nitro Activation Mission** (`NITRO: X/3`).
- **Level 2: Desert Escape (Phase 12)**:
  - Desert canyon track with **Desert Boulders**, **Tumbleweeds**, and **Sand Patches**.
  - Stronger crosswinds (`1.35×` scale), `200 km/h` maximum speed cap, `75 s` race timer, and a **15-Coin Collection Mission** (`COINS: X/15`) with coins placed along open track lanes.
- **Level 1: Urban Breeze (Phase 11)**:
  - City boulevard track with **Traffic Cones**, **City Barricades**, and **Manholes**.
  - Gentle wind zones (`0.55×` scale), `160 km/h` maximum speed cap, `60 s` race timer, and a **maximum 2-collision mission** (`HITS: 0/2`) with Level Complete / Mission Failed results.
- **Coins & Power-Ups (Phase 10)**:
  - Collectible **Coins** (`+10` score, `+20` with 2X Score) and 5 Power-Ups: **Nitro** (`+240` speed boost), **Shield** (absorbs obstacle hits), **Magnet** (pulls nearby coins), **Repair** (`+1` Hull), and **Double Score** (`2X` coin & distance points).
  - Live active power-up countdown timers in the top-right HUD and single-collection protection to prevent duplicate rewards.
- **Obstacles & Collisions (Phase 09)**:
  - Level-specific obstacles (Buoys, Drift Crates, Alpine Boulders, Ice Cones, Sandstone Rocks, Barricades, Storm Debris/Pylons, Aero Drones, Laser Gates) with fair lane spacing.
  - Single-hit collision detection (`obs.hit` flag + `1.25 s` invulnerability flash) prevents repeated damage from one obstacle, applying a speed penalty and `HULL: 3/3` HUD feedback.
- **Level Selection & Start Race Countdown (Phase 08)**:
  - 5 unlocked racing levels (**COASTAL BREEZE**, **ALPINE PASS**, **DESERT MIRAGE**, **STORM CORRIDOR**, **SKYLINE APEX**) showing Environment, Difficulty badge, and Mission before vehicle selection.
  - Guided **Level Selection → Vehicle Garage → `3 · 2 · 1 · GO!` Countdown → Active Race** navigation flow, with per-profile level persistence.
- **Vehicle Garage (Phase 07)**:
  - All 6 vehicles unlocked from the start: **THUNDER GT**, **RED PHANTOM**, **DESERT PHANTOM**, **DESERT BEAST**, **SHADOW X**, and **CYBER VOLT**.
  - Each vehicle has its own Canvas silhouette, colour palette, slipstream ribbon colours, top speed, acceleration, and steering/handling profile.
  - Selected vehicle persists per pilot profile in `localStorage`.
- **Wind Zone Mechanics (Phase 06)**:
  - **Tailwind ↑** (emerald) boosts speed and raises top speed up to `282 km/h`.
  - **Headwind ↓** (coral) applies opposing drag and lowers effective top speed.
  - **Crosswind ←** (amber) & **Crosswind →** (violet) push the craft sideways while allowing smooth counter-steering inside curb boundaries.
  - Live colour-coded `WIND` indicator chip in the bottom HUD and active zone readout in `T` telemetry.
- **Vehicle Movement & Physics (Phase 05)**:
  - Smooth acceleration (`W` / `↑`), braking with tail-light glow (`S` / `↓`), aerodynamic coast drag, and free lateral steering without lane snapping (`A` / `D` or `←` / `→`).
  - Live `SPEED` chip (`km/h`) in the bottom HUD and boost/brake plume feedback.
  - Strict responsive road boundary collision inside the 80% road curbs with gentle rebound, speed scrub, and contact sparks.
  - Telemetry overlay moved to `T` so `D` steers right cleanly.
- **Racing Environment (Phase 04)**:
  - Responsive scrolling highway occupying **exact 80% of canvas width** at every screen size (4 racing lanes, crowned tarmac, scrolling dashes, tailwind chevrons, cerulean/white curbs, and periodic sector gates).
  - Scenic sunlit meadow shoulders (10% each side) with safety guardrails, spinning wind turbines, layered trees, lamp posts, fluttering wind pennants, wildflowers, cloud shadows, and downward breeze streaks.
  - Top-down Wind Racer craft with responsive scaling, subtle cruising sway/bank, glowing jet plume, and dual slipstream ribbons.
  - Live `ROAD` width % and `CANVAS` dimensions displayed in the `D` telemetry overlay.
- **Player Registration & Multi-Profile Switching (Phase 03)**:
  - Register pilot names (2–20 chars, duplicate-protected, validated inline).
  - Create and manage multiple saved pilot profiles in `localStorage` (`windRacerProfiles_v2`).
  - Returning players are remembered automatically across reloads with separate flight time, distance, rank, and milestones.
  - Safe two-step profile deletion and per-player stats reset.
  - Automatically migrates any Phase 02 `windRacerProgress_v1` progress to the first registered player.
- **Main Menu (Phase 02)**: Light sky theme, `WIND RACER` title, **START GAME**, **HOW TO PLAY**, **PLAYER PROGRESS**, and quick **REGISTER / SWITCH** access.
- **Core Foundation (Phase 01)**: Fixed-timestep game loop, DPR-scaled Canvas, FPS/STATE HUD, pause/resume/reset, `D` live Canvas telemetry overlay, and tab auto-pause.

## Controls

| Key | Action |
| --- | --- |
| `W` / `↑` | Accelerate |
| `S` / `↓` | Brake |
| `A` / `←` | Steer left (free steering) |
| `D` / `→` | Steer right (free steering) |
| `Enter` / `Space` | Start game or resume simulation |
| `P` / `Esc` | Pause / resume (or close open menu modal) |
| `T` | Toggle live Canvas telemetry overlay |
| `R` | Reset simulation and return to menu |
