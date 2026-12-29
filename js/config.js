(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});

  WindRacer.CONFIG = {
    GAME_ID: 'G0061',
    GAME_TITLE: 'WIND RACER',
    STAGE_LABEL: 'Stage 1 · Phase 03',

    // Logical simulation coordinate space (rendered scaled cleanly to viewport)
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,

    // Game loop timing
    FIXED_STEP: 1 / 60,
    MAX_FRAME_DT: 0.05, // Clamp delta time to 50ms to prevent huge jumps
    FPS_SMOOTHING: 0.12,

    // Atmospheric wind-tunnel parameters
    WIND: {
      IDLE_SPEED: 140,
      ACTIVE_SPEED: 420,
      STREAK_COUNT: 48,
      CLOUD_COUNT: 15,
      RIBBON_SEGMENTS: 22
    },

    // Light daytime sky palette
    COLORS: {
      SKY_TOP: '#5cc4f5',
      SKY_MID: '#a8e0fc',
      SKY_HORIZON: '#eff9ff',
      SUN_GLOW_CORE: 'rgba(255, 247, 204, 0.75)',
      SUN_GLOW_MID: 'rgba(186, 230, 253, 0.35)',
      GRID_LINE: 'rgba(14, 116, 144, 0.09)',
      HORIZON_LINE: 'rgba(14, 165, 233, 0.32)',
      HORIZON_TICK: 'rgba(2, 132, 199, 0.16)',
      CLOUD_FAR: 'rgba(255, 255, 255, 0.56)',
      CLOUD_NEAR: 'rgba(255, 255, 255, 0.82)',
      CLOUD_SHADOW: 'rgba(125, 190, 224, 0.24)',
      STREAK_RGB: '14, 116, 144',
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
