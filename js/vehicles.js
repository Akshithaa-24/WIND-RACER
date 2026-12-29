(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});

  /**
   * All 6 unlocked vehicles with unique shapes, colour palettes, speed, and handling.
   */
  const VEHICLES = [
    {
      id: 'thunder_gt',
      name: 'THUNDER GT',
      shape: 'gt',
      tagline: 'Balanced aero grand tourer',
      unlocked: true,
      colors: {
        body: '#ffffff',
        wing: '#38bdf8',
        accent: '#14b8a6',
        trim: '#0284c7',
        cockpit: '#0c4a6e',
        outline: '#0f2d47',
        ribbonA: 'rgba(20, 184, 166, ',
        ribbonB: 'rgba(56, 189, 248, '
      },
      stats: {
        maxSpeed: 780,      // 234 km/h
        accelRate: 540,
        brakeRate: 760,
        steerAccel: 8.6,
        steerDamping: 10.5,
        maxSteerVel: 1.55,
        maxBankAngle: 0.24,
        halfWidthBase: 33
      },
      ratings: { speed: 78, accel: 76, handling: 82 }
    },
    {
      id: 'red_phantom',
      name: 'RED PHANTOM',
      shape: 'interceptor',
      tagline: 'High-velocity needle interceptor',
      unlocked: true,
      colors: {
        body: '#ef4444',
        wing: '#991b1b',
        accent: '#fef2f2',
        trim: '#f97316',
        cockpit: '#450a0a',
        outline: '#450a0a',
        ribbonA: 'rgba(239, 68, 68, ',
        ribbonB: 'rgba(249, 115, 22, '
      },
      stats: {
        maxSpeed: 840,      // 252 km/h
        accelRate: 575,
        brakeRate: 780,
        steerAccel: 9.1,
        steerDamping: 10.8,
        maxSteerVel: 1.62,
        maxBankAngle: 0.26,
        halfWidthBase: 31
      },
      ratings: { speed: 92, accel: 82, handling: 84 }
    },
    {
      id: 'desert_phantom',
      name: 'DESERT PHANTOM',
      shape: 'dune_aero',
      tagline: 'Agile sun-gold delta glider',
      unlocked: true,
      colors: {
        body: '#fef3c7',
        wing: '#f59e0b',
        accent: '#d97706',
        trim: '#0ea5e9',
        cockpit: '#78350f',
        outline: '#451a03',
        ribbonA: 'rgba(245, 158, 11, ',
        ribbonB: 'rgba(251, 191, 36, '
      },
      stats: {
        maxSpeed: 810,      // 243 km/h
        accelRate: 560,
        brakeRate: 770,
        steerAccel: 9.6,
        steerDamping: 11.2,
        maxSteerVel: 1.72,
        maxBankAngle: 0.27,
        halfWidthBase: 34
      },
      ratings: { speed: 84, accel: 80, handling: 94 }
    },
    {
      id: 'desert_beast',
      name: 'DESERT BEAST',
      shape: 'beast',
      tagline: 'Heavy-armored torque cruiser',
      unlocked: true,
      colors: {
        body: '#d97706',
        wing: '#78350f',
        accent: '#fde68a',
        trim: '#b45309',
        cockpit: '#292524',
        outline: '#292524',
        ribbonA: 'rgba(217, 119, 6, ',
        ribbonB: 'rgba(180, 83, 9, '
      },
      stats: {
        maxSpeed: 720,      // 216 km/h
        accelRate: 610,
        brakeRate: 840,
        steerAccel: 7.4,
        steerDamping: 12.0,
        maxSteerVel: 1.38,
        maxBankAngle: 0.18,
        halfWidthBase: 36
      },
      ratings: { speed: 68, accel: 88, handling: 72 }
    },
    {
      id: 'shadow_x',
      name: 'SHADOW X',
      shape: 'stealth',
      tagline: 'Twin-fin stealth speedster',
      unlocked: true,
      colors: {
        body: '#334155',
        wing: '#1e293b',
        accent: '#a855f7',
        trim: '#c084fc',
        cockpit: '#090d16',
        outline: '#0f172a',
        ribbonA: 'rgba(168, 85, 247, ',
        ribbonB: 'rgba(99, 102, 241, '
      },
      stats: {
        maxSpeed: 870,      // 261 km/h
        accelRate: 590,
        brakeRate: 790,
        steerAccel: 9.4,
        steerDamping: 11.0,
        maxSteerVel: 1.68,
        maxBankAngle: 0.28,
        halfWidthBase: 32
      },
      ratings: { speed: 98, accel: 86, handling: 88 }
    },
    {
      id: 'cyber_volt',
      name: 'CYBER VOLT',
      shape: 'cyber',
      tagline: 'Electric-pulse hyper-launch craft',
      unlocked: true,
      colors: {
        body: '#ecfeff',
        wing: '#06b6d4',
        accent: '#84cc16',
        trim: '#0891b2',
        cockpit: '#164e63',
        outline: '#083344',
        ribbonA: 'rgba(132, 204, 22, ',
        ribbonB: 'rgba(6, 182, 212, '
      },
      stats: {
        maxSpeed: 820,      // 246 km/h
        accelRate: 650,
        brakeRate: 820,
        steerAccel: 9.8,
        steerDamping: 11.6,
        maxSteerVel: 1.74,
        maxBankAngle: 0.25,
        halfWidthBase: 33
      },
      ratings: { speed: 86, accel: 98, handling: 92 }
    }
  ];

  WindRacer.VEHICLES = VEHICLES;
  WindRacer.DEFAULT_VEHICLE_ID = 'thunder_gt';

  WindRacer.getVehicleById = function (id) {
    for (let i = 0; i < VEHICLES.length; i += 1) {
      if (VEHICLES[i].id === id) return VEHICLES[i];
    }
    return VEHICLES[0];
  };
})(window);
