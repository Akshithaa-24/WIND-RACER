# G0061 — Wind Racer

**Stage 1: Project Foundation · Phases 01–05**

Vanilla HTML5, CSS3, and JavaScript game featuring a light daytime theme, responsive high-DPI HTML5 Canvas with a wide **80% canvas-width scrolling racing road**, smooth **free-steering vehicle physics (`WASD` & Arrow keys)** with curb collision boundaries, fixed-timestep `requestAnimationFrame` game loop, Main Menu, How to Play guide, multi-profile Player Registration (`localStorage`), and per-player progress tracking.

## Project Structure

```text
WIND-RACER/
├── index.html          # Main HTML entry, Canvas, HUD, Main Menu & modals
├── css/
│   └── style.css       # Light-themed responsive styling and frosted UI cards
├── js/
│   ├── config.js       # Game constants, vehicle physics, palette & storage keys
│   ├── storage.js      # Multi-profile localStorage store & legacy v1 migration
│   ├── input.js        # Continuous WASD + Arrow key controller with safe clearing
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

## Features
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
