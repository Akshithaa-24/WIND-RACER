(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});
  const CFG = WindRacer.CONFIG;

  /**
   * Manages scrolling Tailwind, Headwind, and Crosswind zones across
   * the responsive 80% road using normalized horizontal coordinates (0..1)
   * so zones resize seamlessly on every viewport.
   */
  class WindZoneManager {
    constructor() {
      this.zones = [];
      this.nextId = 1;
      this.spawnCounter = 0;
      this.typeKeys = ['TAILWIND', 'CROSSWIND_RIGHT', 'HEADWIND', 'CROSSWIND_LEFT'];
      this.reset(720);
    }

    reset(viewHeight) {
      this.zones = [];
      this.nextId = 1;
      this.spawnCounter = 0;
      const h = Math.max(480, Number(viewHeight) || 720);

      // Seed a welcoming starter sequence so players immediately experience all wind types
      this.zones.push(this._makeZone('TAILWIND', 0.25, 0.75, h * 0.2, 250));
      this.zones.push(this._makeZone('CROSSWIND_RIGHT', 0.0, 1.0, -320, 260));
      this.zones.push(this._makeZone('HEADWIND', 0.25, 0.75, -880, 250));
      this.zones.push(this._makeZone('CROSSWIND_LEFT', 0.0, 1.0, -1420, 260));
    }

    _makeZone(typeKey, xStartNorm, xEndNorm, y, height) {
      const def = CFG.WIND_ZONES.TYPES[typeKey];
      return {
        id: this.nextId++,
        typeKey: typeKey,
        def: def,
        xStartNorm: xStartNorm,
        xEndNorm: xEndNorm,
        y: y,
        height: height
      };
    }

    _spawnNextAbove(topmostY) {
      const zCfg = CFG.WIND_ZONES;
      const typeKey = this.typeKeys[this.spawnCounter % this.typeKeys.length];
      this.spawnCounter += 1;

      const height = zCfg.HEIGHT_MIN + Math.random() * (zCfg.HEIGHT_MAX - zCfg.HEIGHT_MIN);
      const gap = zCfg.SPAWN_GAP_MIN + Math.random() * (zCfg.SPAWN_GAP_MAX - zCfg.SPAWN_GAP_MIN);

      let xStart = 0;
      let xEnd = 1;
      if (typeKey === 'TAILWIND' || typeKey === 'HEADWIND') {
        // Span 2 contiguous lanes for strategic steering choices
        const startLane = Math.floor(Math.random() * 3); // 0, 1, or 2
        xStart = startLane * 0.25;
        xEnd = xStart + 0.5;
      } else if (Math.random() < 0.35) {
        // Occasional wide 3-lane crosswind gust
        const startLane = Math.random() < 0.5 ? 0 : 1;
        xStart = startLane * 0.25;
        xEnd = xStart + 0.75;
      }

      this.zones.push(this._makeZone(typeKey, xStart, xEnd, topmostY - gap - height, height));
    }

    update(dt, scrollSpeed, viewHeight) {
      const h = Math.max(320, Number(viewHeight) || 720);
      const moveY = Math.max(0, scrollSpeed) * dt;

      for (let i = this.zones.length - 1; i >= 0; i -= 1) {
        this.zones[i].y += moveY;
        if (this.zones[i].y > h + 140) {
          this.zones.splice(i, 1);
        }
      }

      let topmostY = 0;
      if (this.zones.length > 0) {
        topmostY = this.zones[0].y;
        for (let i = 1; i < this.zones.length; i += 1) {
          if (this.zones[i].y < topmostY) topmostY = this.zones[i].y;
        }
      }

      while (topmostY > -1200) {
        this._spawnNextAbove(topmostY);
        topmostY = this.zones[this.zones.length - 1].y;
      }
    }

    /**
     * Evaluates the wind force applied to a vehicle at screen position (craftX, craftY)
     * given the live road bounds.
     */
    getEffectAt(craftX, craftY, roadBounds) {
      const roadLeft = roadBounds.left + roadBounds.curbWidth;
      const innerW = Math.max(1, roadBounds.width - roadBounds.curbWidth * 2);

      for (let i = 0; i < this.zones.length; i += 1) {
        const z = this.zones[i];
        if (craftY < z.y || craftY > z.y + z.height) continue;

        const zLeft = roadLeft + z.xStartNorm * innerW;
        const zRight = roadLeft + z.xEndNorm * innerW;
        if (craftX >= zLeft && craftX <= zRight) {
          return {
            active: true,
            id: z.id,
            type: z.typeKey,
            label: z.def.label,
            shortLabel: z.def.shortLabel,
            speedAccel: z.def.speedAccel,
            maxSpeedBonus: z.def.maxSpeedBonus,
            lateralForce: z.def.lateralForce,
            badgeBg: z.def.badgeBg,
            text: z.def.text
          };
        }
      }

      return {
        active: false,
        id: null,
        type: 'NONE',
        label: 'CALM AIR',
        shortLabel: 'CALM',
        speedAccel: 0,
        maxSpeedBonus: 0,
        lateralForce: 0,
        badgeBg: null,
        text: null
      };
    }

    /**
     * Deterministic helper to add a zone directly (useful in testing or scripted tracks).
     */
    setZonesForTest(list) {
      this.zones = list.map((item) =>
        this._makeZone(item.typeKey, item.xStartNorm, item.xEndNorm, item.y, item.height)
      );
    }

    getZones() {
      return this.zones;
    }
  }

  WindRacer.WindZoneManager = WindZoneManager;
})(window);
