(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});
  const CFG = WindRacer.CONFIG;

  /**
   * Manages collectible Coins and Power-Ups (Nitro, Shield, Magnet, Repair, Double Score)
   * with reachable lane placement and single-collection protection.
   */
  class CollectibleManager {
    constructor() {
      this.items = [];
      this.nextId = 1;
      this.powerUpCycle = ['nitro', 'shield', 'magnet', 'repair', 'doubleScore'];
      this.cycleIdx = 0;
      this.levelId = 'urban_breeze';
      this.reset(720, this.levelId);
    }

    reset(viewHeight, levelId) {
      this.levelId = levelId || this.levelId || 'urban_breeze';
      this.items = [];
      this.nextId = 1;
      this.cycleIdx = 0;
      this.powerUpCycle =
        this.levelId === 'cosmic_overdrive'
          ? ['crystal', 'nitro', 'crystal', 'shield', 'magnet', 'crystal', 'repair', 'doubleScore']
          : ['nitro', 'shield', 'magnet', 'repair', 'doubleScore'];
      const h = Math.max(480, Number(viewHeight) || 720);

      let y = h * 0.35;
      for (let i = 0; i < 6; i += 1) {
        y -= 210;
        this._spawnAt(y, []);
      }
    }

    _pickReachableLane(y, obstacles) {
      const laneCount = CFG.ROAD.LANE_COUNT;
      const blocked = new Set();
      if (obstacles && obstacles.length > 0) {
        for (let i = 0; i < obstacles.length; i += 1) {
          const obs = obstacles[i];
          if (Math.abs(obs.y - y) < 90) {
            blocked.add(obs.lane);
          }
        }
      }
      const openLanes = [];
      for (let l = 0; l < laneCount; l += 1) {
        if (!blocked.has(l)) openLanes.push(l);
      }
      const pool = openLanes.length > 0 ? openLanes : [0, 1, 2, 3];
      return pool[Math.floor(Math.random() * pool.length)];
    }

    _spawnAt(y, obstacles) {
      const cCfg = CFG.COLLECTIBLES;
      const lane = this._pickReachableLane(y, obstacles);
      const xNorm = (lane + 0.5) / CFG.ROAD.LANE_COUNT;

      // 70% chance for a 3-coin line, 30% chance for a rotating power-up
      if (Math.random() < 0.7) {
        const def = cCfg.TYPES.coin;
        for (let c = 0; c < 3; c += 1) {
          this.items.push({
            id: this.nextId++,
            kind: 'coin',
            lane: lane,
            xNorm: xNorm,
            y: y - c * 46,
            radius: def.radius,
            color: def.color,
            accent: def.accent,
            short: '',
            collected: false
          });
        }
      } else {
        const pKey = this.powerUpCycle[this.cycleIdx % this.powerUpCycle.length];
        this.cycleIdx += 1;
        const def = cCfg.TYPES[pKey];
        this.items.push({
          id: this.nextId++,
          kind: pKey,
          lane: lane,
          xNorm: xNorm,
          y: y,
          radius: def.radius,
          color: def.color,
          accent: def.accent,
          short: def.short,
          collected: false
        });
      }
    }

    update(dt, scrollSpeed, viewHeight, craftX, craftY, magnetActive, roadBounds, obstacles) {
      const h = Math.max(320, Number(viewHeight) || 720);
      const moveY = Math.max(0, scrollSpeed) * dt;
      const roadLeft = roadBounds.left + roadBounds.curbWidth;
      const innerW = Math.max(1, roadBounds.width - roadBounds.curbWidth * 2);

      for (let i = this.items.length - 1; i >= 0; i -= 1) {
        const item = this.items[i];
        item.y += moveY;

        // Magnet pulls nearby uncollected coins smoothly toward the craft
        if (magnetActive && !item.collected && item.kind === 'coin') {
          const itemX = roadLeft + item.xNorm * innerW;
          const dx = craftX - itemX;
          const dy = craftY - item.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 1 && dist <= CFG.COLLECTIBLES.MAGNET_PULL_RADIUS) {
            const pull = CFG.COLLECTIBLES.MAGNET_PULL_SPEED * dt;
            const nx = itemX + (dx / dist) * pull;
            item.xNorm = Math.max(0.05, Math.min(0.95, (nx - roadLeft) / innerW));
            item.y += (dy / dist) * pull;
          }
        }

        if (item.collected || item.y > h + 100) {
          this.items.splice(i, 1);
        }
      }

      let topmostY = 0;
      if (this.items.length > 0) {
        topmostY = this.items[0].y;
        for (let i = 1; i < this.items.length; i += 1) {
          if (this.items[i].y < topmostY) topmostY = this.items[i].y;
        }
      }

      while (topmostY > -1000) {
        const gap =
          CFG.COLLECTIBLES.SPAWN_GAP_MIN +
          Math.random() * (CFG.COLLECTIBLES.SPAWN_GAP_MAX - CFG.COLLECTIBLES.SPAWN_GAP_MIN);
        topmostY -= gap;
        this._spawnAt(topmostY, obstacles);
      }
    }

    /**
     * Collects any overlapping uncollected items and marks them collected
     * immediately so duplicate rewards are impossible.
     */
    checkCollection(craftX, craftY, craftHalfW, craftHalfH, roadBounds) {
      const roadLeft = roadBounds.left + roadBounds.curbWidth;
      const innerW = Math.max(1, roadBounds.width - roadBounds.curbWidth * 2);
      const picked = [];

      for (let i = 0; i < this.items.length; i += 1) {
        const item = this.items[i];
        if (item.collected) continue;

        const itemX = roadLeft + item.xNorm * innerW;
        const dx = Math.abs(craftX - itemX);
        const dy = Math.abs(craftY - item.y);

        if (dx < craftHalfW + item.radius && dy < craftHalfH + item.radius) {
          item.collected = true;
          picked.push(item);
        }
      }
      return picked;
    }

    setItemsForTest(list) {
      this.items = list.map((item, idx) => {
        const def = CFG.COLLECTIBLES.TYPES[item.kind || 'coin'] || CFG.COLLECTIBLES.TYPES.coin;
        return {
          id: idx + 1,
          kind: item.kind || 'coin',
          lane: item.lane || 1,
          xNorm: item.xNorm !== undefined ? item.xNorm : 0.5,
          y: item.y,
          radius: def.radius,
          color: def.color,
          accent: def.accent,
          short: def.short || '',
          collected: Boolean(item.collected)
        };
      });
    }

    getItems() {
      return this.items;
    }
  }

  WindRacer.CollectibleManager = CollectibleManager;
})(window);
