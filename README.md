# G0061 — Wind Racer

**Stage 1: Project Foundation · Phases 01–03**

Vanilla HTML5, CSS3, and JavaScript game featuring a light daytime sky theme, responsive high-DPI HTML5 Canvas, fixed-timestep `requestAnimationFrame` game loop, Main Menu, How to Play guide, multi-profile Player Registration with `localStorage` persistence, and per-player progress tracking.

## Project Structure

```text
WIND-RACER/
├── index.html          # Main HTML entry, Canvas, HUD, Main Menu & modals
├── css/
│   └── style.css       # Light-themed responsive styling and frosted UI cards
├── js/
│   ├── config.js       # Game constants, light sky palette, ranks & storage keys
│   ├── storage.js      # Multi-profile localStorage store & legacy v1 migration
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
| `Enter` / `Space` | Start game or resume simulation |
| `P` / `Esc` | Pause / resume (or close open menu modal) |
| `D` | Toggle live Canvas telemetry overlay |
| `R` | Reset simulation and return to menu |
