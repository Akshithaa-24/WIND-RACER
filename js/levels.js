(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});

  /**
   * Five unlocked racing levels with environment, difficulty, and mission details.
   */
  const LEVELS = [
    {
      id: 'urban_breeze',
      number: '01',
      name: 'URBAN BREEZE',
      environment: 'City Boulevard (Cones, Barricades & Manholes)',
      difficulty: 'EASY',
      mission: 'Finish the 60s city race (160 km/h max) with ≤ 2 collisions.',
      unlocked: true,
      durationSeconds: 60,
      maxSpeedKmh: 160,
      maxCollisions: 2,
      windScale: 0.55,
      accent: '#0ea5e9',
      badgeBg: 'rgba(224, 242, 254, 0.95)',
      badgeColor: '#0369a1'
    },
    {
      id: 'desert_escape',
      number: '02',
      name: 'DESERT ESCAPE',
      environment: 'Desert Canyon (Boulders, Tumbleweeds & Sand Patches)',
      difficulty: 'MEDIUM',
      mission: 'Collect 15 coins in the 75s desert race (200 km/h max).',
      unlocked: true,
      durationSeconds: 75,
      maxSpeedKmh: 200,
      targetCoins: 15,
      windScale: 1.35,
      accent: '#f59e0b',
      badgeBg: 'rgba(254, 243, 199, 0.95)',
      badgeColor: '#b45309'
    },
    {
      id: 'thunder_chase',
      number: '03',
      name: 'THUNDER CHASE',
      environment: 'Stormy Highway (Trucks, Puddles & Fallen Poles)',
      difficulty: 'HARD',
      mission: 'Activate 3 Nitro boosts in the 90s storm race (240 km/h max).',
      unlocked: true,
      durationSeconds: 90,
      maxSpeedKmh: 240,
      targetNitro: 3,
      windScale: 1.45,
      accent: '#8b5cf6',
      badgeBg: 'rgba(237, 233, 254, 0.95)',
      badgeColor: '#6d28d9'
    },
    {
      id: 'frozen_fury',
      number: '04',
      name: 'FROZEN FURY',
      environment: 'Snowy Alpine Pass (Ice Blocks, Snow Banks & Sliding Logs)',
      difficulty: 'EXPERT',
      mission: 'Collect 2 Shields in the 120s icy race (200 km/h max).',
      unlocked: true,
      durationSeconds: 120,
      maxSpeedKmh: 200,
      targetShield: 2,
      windScale: 1.55,
      steerDampScale: 0.45,
      accent: '#38bdf8',
      badgeBg: 'rgba(224, 242, 254, 0.95)',
      badgeColor: '#0284c7'
    },
    {
      id: 'cosmic_overdrive',
      number: '05',
      name: 'COSMIC OVERDRIVE',
      environment: 'Deep Space Track (Meteors, Laser Gates & Plasma Barriers)',
      difficulty: 'EXTREME',
      mission: 'Collect 3 Cosmic Crystals in the 150s race (340 km/h max).',
      unlocked: true,
      durationSeconds: 150,
      maxSpeedKmh: 340,
      overdriveSpeed: true,
      targetCrystals: 3,
      windScale: 1.8,
      accent: '#ec4899',
      badgeBg: 'rgba(252, 231, 243, 0.95)',
      badgeColor: '#be185d'
    }
  ];

  WindRacer.LEVELS = LEVELS;
  WindRacer.DEFAULT_LEVEL_ID = 'urban_breeze';

  WindRacer.getLevelById = function (id) {
    for (let i = 0; i < LEVELS.length; i += 1) {
      if (LEVELS[i].id === id) return LEVELS[i];
    }
    return LEVELS[0];
  };
})(window);
