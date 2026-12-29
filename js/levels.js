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
      id: 'storm_corridor',
      number: '04',
      name: 'STORM CORRIDOR',
      environment: 'Gale-Force Coastal Causeway',
      difficulty: 'EXPERT',
      mission: 'Power through heavy headwinds and chain tailwind bursts.',
      unlocked: true,
      accent: '#8b5cf6',
      badgeBg: 'rgba(237, 233, 254, 0.95)',
      badgeColor: '#6d28d9'
    },
    {
      id: 'skyline_apex',
      number: '05',
      name: 'SKYLINE APEX',
      environment: 'Stratosphere Wind Tunnel',
      difficulty: 'EXTREME',
      mission: 'Master all wind zones at peak velocity for 2.0 km.',
      unlocked: true,
      accent: '#ef4444',
      badgeBg: 'rgba(254, 226, 226, 0.95)',
      badgeColor: '#b91c1c'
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
