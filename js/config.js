(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});

  WindRacer.CONFIG = {
    GAME_ID: 'G0061',
    GAME_TITLE: 'WIND RACER',
    STAGE_LABEL: 'Stage 1 · Phase 05',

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
      PLAYING: 'PLAYING',
      PAUSED: 'PAUSED'
    },

    PANELS: {
      NONE: 'NONE',
      HOW_TO_PLAY: 'HOW_TO_PLAY',
      PROGRESS: 'PROGRESS',
      PLAYERS: 'PLAYERS'
    }
  };
})(window);
