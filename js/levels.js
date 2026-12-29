(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});

  /**
   * Five unlocked racing levels with environment, difficulty, and mission details.
   */
  const LEVELS = [
    {
      id: 'coastal_breeze',
      number: '01',
      name: 'COASTAL BREEZE',
      environment: 'Sunlit Seaside Highway',
      difficulty: 'EASY',
      mission: 'Cruise 600 m and ride your first emerald Tailwind boost.',
      unlocked: true,
      accent: '#0ea5e9',
      badgeBg: 'rgba(224, 242, 254, 0.95)',
      badgeColor: '#0369a1'
    },
    {
      id: 'alpine_pass',
      number: '02',
      name: 'ALPINE PASS',
      environment: 'Highland Ridge & Turbines',
      difficulty: 'MEDIUM',
      mission: 'Hold 200+ km/h through shifting crosswind gusts for 1.0 km.',
      unlocked: true,
      accent: '#14b8a6',
      badgeBg: 'rgba(204, 251, 241, 0.95)',
      badgeColor: '#0f766e'
    },
    {
      id: 'desert_mirage',
      number: '03',
      name: 'DESERT MIRAGE',
      environment: 'Golden Canyon Straightaway',
      difficulty: 'HARD',
      mission: 'Counter-steer strong canyon crosswinds without hitting curbs.',
      unlocked: true,
      accent: '#f59e0b',
      badgeBg: 'rgba(254, 243, 199, 0.95)',
      badgeColor: '#b45309'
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
  WindRacer.DEFAULT_LEVEL_ID = 'coastal_breeze';

  WindRacer.getLevelById = function (id) {
    for (let i = 0; i < LEVELS.length; i += 1) {
      if (LEVELS[i].id === id) return LEVELS[i];
    }
    return LEVELS[0];
  };
})(window);
