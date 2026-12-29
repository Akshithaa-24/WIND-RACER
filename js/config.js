(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});

  WindRacer.CONFIG = {
    GAME_ID: 'G0061',
    GAME_TITLE: 'WIND RACER',
    STAGE_LABEL: 'Stage 4 · Phase 19',

    // Reference logical baseline (rendering scales dynamically to any viewport)
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,

    // Road geometry (80% of canvas width, centered with 10% scenic shoulders each side)
    ROAD: {
      WIDTH_RATIO: 0.8,
      LANE_COUNT: 4,
      SHOULDER_RATIO: 0.1,
      DASH_LENGTH: 48,
      DASH_GAP: 44,
      CURB_SEGMENT: 42,
      SECTOR_INTERVAL: 1400,
      CRAFT_Y_RATIO: 0.76
    },

    // Game loop timing
    FIXED_STEP: 1 / 60,
    MAX_FRAME_DT: 0.05, // Clamp delta time to 50ms to prevent huge jumps
    FPS_SMOOTHING: 0.12,

    // Atmospheric wind & scrolling parameters
    WIND: {
      IDLE_SPEED: 165,
      ACTIVE_SPEED: 490,
      STREAK_COUNT: 34,
      CLOUD_SHADOW_COUNT: 4,
      RIBBON_SEGMENTS: 20
    },

    // Coins & Power-Ups (Phase 10)
    COLLECTIBLES: {
      COIN_VALUE: 10,
      MAGNET_PULL_RADIUS: 220,
      MAGNET_PULL_SPEED: 480,
      NITRO_SPEED_BONUS: 240,
      DURATIONS: {
        nitro: 5.0,
        shield: 7.0,
        magnet: 8.0,
        doubleScore: 10.0
      },
      SPAWN_GAP_MIN: 180,
      SPAWN_GAP_MAX: 300,
      TYPES: {
        coin: { kind: 'coin', label: 'COIN', color: '#f59e0b', accent: '#fef08a', radius: 14 },
        nitro: { kind: 'nitro', label: 'NITRO', short: 'N', color: '#f97316', accent: '#ffedd5', radius: 18 },
        shield: { kind: 'shield', label: 'SHIELD', short: 'S', color: '#0ea5e9', accent: '#e0f2fe', radius: 18 },
        magnet: { kind: 'magnet', label: 'MAGNET', short: 'M', color: '#8b5cf6', accent: '#ede9fe', radius: 18 },
        repair: { kind: 'repair', label: 'REPAIR', short: '+', color: '#10b981', accent: '#d1fae5', radius: 18 },
        doubleScore: { kind: 'doubleScore', label: '2X', short: '2X', color: '#ec4899', accent: '#fce7f3', radius: 18 },
        crystal: { kind: 'crystal', label: 'CRYSTAL', short: '◆', color: '#06b6d4', accent: '#cffafe', radius: 18 }
      }
    },

    // Obstacles & collision penalties (Phase 09)
    OBSTACLES: {
      MAX_HULL: 3,
      INVULN_DURATION: 1.25,
      SPEED_PENALTY_FACTOR: 0.45,
      MIN_POST_HIT_SPEED: 80,
      BASE_GAP_MIN: 270,
      BASE_GAP_MAX: 410,
      LEVEL_CONFIG: {
        urban_breeze: {
          gapScale: 1.18,
          types: [
            { kind: 'cone', label: 'Traffic Cone', color: '#f97316', accent: '#ffffff', widthRatio: 0.36, height: 38 },
            { kind: 'barricade', label: 'City Barricade', color: '#eab308', accent: '#1e293b', widthRatio: 0.58, height: 36 },
            { kind: 'manhole', label: 'Manhole', color: '#334155', accent: '#94a3b8', widthRatio: 0.44, height: 42 }
          ]
        },
        desert_escape: {
          gapScale: 1.02,
          types: [
            { kind: 'boulder', label: 'Desert Boulder', color: '#92400e', accent: '#fde68a', widthRatio: 0.5, height: 46 },
            { kind: 'tumbleweed', label: 'Tumbleweed', color: '#b45309', accent: '#fef3c7', widthRatio: 0.42, height: 42 },
            { kind: 'sand_patch', label: 'Sand Patch', color: '#d97706', accent: '#fef08a', widthRatio: 0.64, height: 38 }
          ]
        },
        thunder_chase: {
          gapScale: 0.92,
          types: [
            { kind: 'truck', label: 'Storm Truck', color: '#475569', accent: '#f8fafc', widthRatio: 0.56, height: 64 },
            { kind: 'puddle', label: 'Storm Puddle', color: '#0284c7', accent: '#bae6fd', widthRatio: 0.62, height: 40 },
            { kind: 'fallen_pole', label: 'Fallen Pole', color: '#78350f', accent: '#facc15', widthRatio: 0.68, height: 24 }
          ]
        },
        frozen_fury: {
          gapScale: 0.9,
          types: [
            { kind: 'ice_block', label: 'Ice Block', color: '#7dd3fc', accent: '#f0f9ff', widthRatio: 0.48, height: 44 },
            { kind: 'snow_bank', label: 'Snow Bank', color: '#f8fafc', accent: '#cbd5e1', widthRatio: 0.64, height: 38 },
            { kind: 'sliding_log', label: 'Sliding Log', color: '#78350f', accent: '#d97706', widthRatio: 0.66, height: 28 }
          ]
        },
        cosmic_overdrive: {
          gapScale: 0.84,
          types: [
            { kind: 'meteor', label: 'Meteor', color: '#475569', accent: '#f97316', widthRatio: 0.5, height: 46 },
            { kind: 'laser_gate', label: 'Laser Gate', color: '#dc2626', accent: '#fecaca', widthRatio: 0.68, height: 24 },
            { kind: 'plasma_barrier', label: 'Plasma Barrier', color: '#a855f7', accent: '#38bdf8', widthRatio: 0.62, height: 32 }
          ]
        },
        coastal_breeze: {
          gapScale: 1.2,
          types: [
            { kind: 'buoy', label: 'Buoy', color: '#f97316', accent: '#ffffff', widthRatio: 0.42, height: 42 },
            { kind: 'crate', label: 'Drift Crate', color: '#d97706', accent: '#fef3c7', widthRatio: 0.48, height: 44 }
          ]
        },
        alpine_pass: {
          gapScale: 1.05,
          types: [
            { kind: 'boulder', label: 'Boulder', color: '#64748b', accent: '#cbd5e1', widthRatio: 0.5, height: 46 },
            { kind: 'cone', label: 'Ice Cone', color: '#38bdf8', accent: '#f0f9ff', widthRatio: 0.38, height: 40 }
          ]
        },
        desert_mirage: {
          gapScale: 0.95,
          types: [
            { kind: 'rock', label: 'Sandstone', color: '#b45309', accent: '#fde68a', widthRatio: 0.52, height: 46 },
            { kind: 'barricade', label: 'Barricade', color: '#ea580c', accent: '#ffffff', widthRatio: 0.62, height: 38 }
          ]
        },
        storm_corridor: {
          gapScale: 0.88,
          types: [
            { kind: 'debris', label: 'Storm Debris', color: '#475569', accent: '#a855f7', widthRatio: 0.54, height: 44 },
            { kind: 'pylon', label: 'Storm Pylon', color: '#e11d48', accent: '#ffe4e6', widthRatio: 0.4, height: 42 }
          ]
        },
        skyline_apex: {
          gapScale: 0.82,
          types: [
            { kind: 'drone', label: 'Aero Drone', color: '#1e293b', accent: '#ef4444', widthRatio: 0.52, height: 42 },
            { kind: 'gate', label: 'Laser Gate', color: '#7c3aed', accent: '#f43f5e', widthRatio: 0.66, height: 36 }
          ]
        }
      }
    },

    // Wind zone mechanics (Phase 06)
    WIND_ZONES: {
      SPAWN_GAP_MIN: 240,
      SPAWN_GAP_MAX: 380,
      HEIGHT_MIN: 230,
      HEIGHT_MAX: 340,
      TYPES: {
        TAILWIND: {
          id: 'TAILWIND',
          label: 'TAILWIND ↑',
          shortLabel: 'TAILWIND ↑',
          dirX: 0,
          dirY: -1,
          speedAccel: 300,
          maxSpeedBonus: 160, // Boosts top speed cap up to 940 px/s (~282 km/h)
          lateralForce: 0,
          fill: 'rgba(16, 185, 129, 0.24)',
          border: 'rgba(16, 185, 129, 0.78)',
          arrow: 'rgba(209, 250, 229, 0.94)',
          text: '#ecfdf5',
          badgeBg: 'rgba(5, 150, 105, 0.90)'
        },
        HEADWIND: {
          id: 'HEADWIND',
          label: 'HEADWIND ↓',
          shortLabel: 'HEADWIND ↓',
          dirX: 0,
          dirY: 1,
          speedAccel: -320,
          maxSpeedBonus: -190, // Caps speed down to 590 px/s (~177 km/h) inside headwind
          lateralForce: 0,
          fill: 'rgba(244, 63, 94, 0.23)',
          border: 'rgba(244, 63, 94, 0.78)',
          arrow: 'rgba(255, 228, 230, 0.94)',
          text: '#fff1f2',
          badgeBg: 'rgba(225, 29, 72, 0.90)'
        },
        CROSSWIND_LEFT: {
          id: 'CROSSWIND_LEFT',
          label: 'CROSSWIND ←',
          shortLabel: 'CROSSWIND ←',
          dirX: -1,
          dirY: 0,
          speedAccel: -40,
          maxSpeedBonus: 0,
          lateralForce: -4.2,
          fill: 'rgba(245, 158, 11, 0.25)',
          border: 'rgba(245, 158, 11, 0.82)',
          arrow: 'rgba(254, 243, 199, 0.96)',
          text: '#fffbeb',
          badgeBg: 'rgba(217, 119, 6, 0.92)'
        },
        CROSSWIND_RIGHT: {
          id: 'CROSSWIND_RIGHT',
          label: 'CROSSWIND →',
          shortLabel: 'CROSSWIND →',
          dirX: 1,
          dirY: 0,
          speedAccel: -40,
          maxSpeedBonus: 0,
          lateralForce: 4.2,
          fill: 'rgba(139, 92, 246, 0.24)',
          border: 'rgba(139, 92, 246, 0.82)',
          arrow: 'rgba(237, 233, 254, 0.96)',
          text: '#f5f3ff',
          badgeBg: 'rgba(124, 58, 237, 0.92)'
        }
      }
    },

    // Free-steering vehicle physics (no lane snapping)
    VEHICLE: {
      LAUNCH_SPEED: 180,
      MIN_SPEED: 0,
      MAX_SPEED: 780,
      SPEED_TO_KMH: 0.3, // 780 px/s -> 234 km/h
      ACCEL_RATE: 540,
      BRAKE_RATE: 760,
      COAST_DRAG: 185,
      BOUNDARY_SCRUB_RATE: 220, // Slight speed loss while rubbing the curb
      STEER_ACCEL: 8.6,
      STEER_DAMPING: 10.5,
      MAX_STEER_VEL: 1.55,
      BOUNDARY_BOUNCE: 0.16,
      MAX_BANK_ANGLE: 0.24,
      CRAFT_HALF_WIDTH_BASE: 33 // Wingtip half-width at scale=1
    },

    // Light coastal-alpine racing palette
    COLORS: {
      // Grass shoulders (left/right 10% each)
      GRASS_LIGHT: '#a7e3a1',
      GRASS_MID: '#8bd68f',
      GRASS_STRIPE: 'rgba(255, 255, 255, 0.16)',
      SHOULDER_SAND: '#f1f5dc',
      GUARDRAIL: '#e2e8f0',
      GUARDRAIL_POST: '#94a3b8',

      // Road & curbs (80% width)
      ROAD_EDGE: '#405366',
      ROAD_MID: '#50667a',
      ROAD_CENTER: '#5a7288',
      ROAD_LINE: 'rgba(255, 255, 255, 0.90)',
      ROAD_DASH: 'rgba(255, 255, 255, 0.84)',
      ROAD_CHEVRON: 'rgba(186, 230, 253, 0.24)',
      ROAD_TEXTURE: 'rgba(255, 255, 255, 0.055)',
      CURB_WHITE: '#f8fafc',
      CURB_ACCENT: '#0ea5e9',
      CURB_SHADOW: 'rgba(15, 41, 66, 0.16)',

      // Scenic props
      TREE_SHADOW: 'rgba(15, 41, 66, 0.16)',
      TREE_DARK: '#2f9e66',
      TREE_MID: '#46b97c',
      TREE_LIGHT: '#7ad899',
      TURBINE_POLE: '#e2e8f0',
      TURBINE_BLADE: '#ffffff',
      TURBINE_HUB: '#0284c7',
      FLOWER_A: '#fef08a',
      FLOWER_B: '#bae6fd',

      // Wind Racer craft
      CRAFT_BODY: '#ffffff',
      CRAFT_SHADE: '#38bdf8',
      CRAFT_OUTLINE: '#0f2d47',
      CRAFT_ACCENT: '#0ea5e9',
      CRAFT_ACCENT_ALT: '#14b8a6',
      CRAFT_COCKPIT: '#0c4a6e',
      HUD_TEXT: '#0f2942'
    },

    // Pilot ranks ordered by minimum total distance (meters)
    RANKS: [
      { name: 'Rookie Pilot', minDistance: 0 },
      { name: 'Breeze Runner', minDistance: 400 },
      { name: 'Gale Cruiser', minDistance: 1500 },
      { name: 'Sky Aviator', minDistance: 4000 },
      { name: 'Wind Master', minDistance: 10000 }
    ],

    STORAGE_KEY: 'windRacerProgress_v1',
    PROFILES_STORAGE_KEY: 'windRacerProfiles_v2',
    PLAYER_NAME_MIN: 2,
    PLAYER_NAME_MAX: 20,

    STATES: {
      MENU: 'MENU',
      COUNTDOWN: 'COUNTDOWN',
      PLAYING: 'PLAYING',
      PAUSED: 'PAUSED',
      RESULTS: 'RESULTS'
    },

    COUNTDOWN_SECONDS: 3,

    PANELS: {
      NONE: 'NONE',
      LEVELS: 'LEVELS',
      HOW_TO_PLAY: 'HOW_TO_PLAY',
      PROGRESS: 'PROGRESS',
      PLAYERS: 'PLAYERS',
      GARAGE: 'GARAGE',
      SCOREBOARD: 'SCOREBOARD'
    }
  };
})(window);
