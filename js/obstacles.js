(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});
  const CFG = WindRacer.CONFIG;

  /**
   * Manages level-specific obstacles with fair spacing (guaranteed open lanes)
   * and single-hit collision detection.
   */
  class ObstacleManager {
    constructor() {
      this.obstacles = [];
      this.nextId = 1;
      this.levelId = WindRacer.DEFAULT_LEVEL_ID || 'coastal_breeze';
      this.lastLane = -1;
      this.reset(this.levelId, 720);
    }

    reset(levelId, viewHeight) {
      this.levelId = levelId || WindRacer.DEFAULT_LEVEL_ID || 'coastal_breeze';
      this.obstacles = [];
      this.nextId = 1;
      this.lastLane = -1;

      const h = Math.max(480, Number(viewHeight) || 720);
      // Seed initial obstacles well ahead of the craft with fair spacing
      let y = -180;
      for (let i = 0; i < 4; i += 1) {
        y -= this._nextGap();
        this._spawnAt(y, h);
      }
    }

    _getLevelCfg() {
      const map = CFG.OBSTACLES.LEVEL_CONFIG;
      return map[this.levelId] || map.coastal_breeze;
    }

    _nextGap() {
      const oCfg = CFG.OBSTACLES;
      const lCfg = this._getLevelCfg();
      const base = oCfg.BASE_GAP_MIN + Math.random() * (oCfg.BASE_GAP_MAX - oCfg.BASE_GAP_MIN);
      return base * lCfg.gapScale;
    }

    _spawnAt(y) {
      const lCfg = this._getLevelCfg();
      const types = lCfg.types;
      const def = types[Math.floor(Math.random() * types.length)];

      // Pick a lane (0..3) different from the previous obstacle when possible for fair weaving
      let lane = Math.floor(Math.random() * CFG.ROAD.LANE_COUNT);
      if (lane === this.lastLane) {
        lane = (lane + 1 + Math.floor(Math.random() * 2)) % CFG.ROAD.LANE_COUNT;
      }
      this.lastLane = lane;

      const laneCenterNorm = (lane + 0.5) / CFG.ROAD.LANE_COUNT; // 0.125, 0.375, 0.625, 0.875
      this.obstacles.push({
        id: this.nextId++,
        levelId: this.levelId,
        lane: lane,
        xNorm: laneCenterNorm,
        y: y,
        widthRatio: def.widthRatio,
        height: def.height,
        kind: def.kind,
        color: def.color,
        accent: def.accent,
        hit: false
      });
    }

    update(dt, scrollSpeed, viewHeight) {
      const h = Math.max(320, Number(viewHeight) || 720);
      const moveY = Math.max(0, scrollSpeed) * dt;

      for (let i = this.obstacles.length - 1; i >= 0; i -= 1) {
        this.obstacles[i].y += moveY;
        if (this.obstacles[i].y > h + 120) {
          this.obstacles.splice(i, 1);
        }
      }

      let topmostY = 0;
      if (this.obstacles.length > 0) {
        topmostY = this.obstacles[0].y;
        for (let i = 1; i < this.obstacles.length; i += 1) {
          if (this.obstacles[i].y < topmostY) topmostY = this.obstacles[i].y;
        }
      }

      while (topmostY > -1100) {
        topmostY -= this._nextGap();
        this._spawnAt(topmostY);
      }
    }

    /**
     * Checks collision between the vehicle and any unhit obstacle.
     * Marks the obstacle as hit immediately so one obstacle never deals repeated damage.
     */
    checkCollision(craftX, craftY, craftHalfW, craftHalfH, roadBounds) {
      const roadLeft = roadBounds.left + roadBounds.curbWidth;
      const innerW = Math.max(1, roadBounds.width - roadBounds.curbWidth * 2);
      const laneW = innerW / CFG.ROAD.LANE_COUNT;

      for (let i = 0; i < this.obstacles.length; i += 1) {
        const obs = this.obstacles[i];
        if (obs.hit) continue;

        const obsX = roadLeft + obs.xNorm * innerW;
        const obsHalfW = (laneW * obs.widthRatio) * 0.5;
        const obsHalfH = obs.height * 0.5;

        const dx = Math.abs(craftX - obsX);
        const dy = Math.abs(craftY - obs.y);

        if (dx < craftHalfW + obsHalfW && dy < craftHalfH + obsHalfH) {
          obs.hit = true;
          return obs;
        }
      }
      return null;
    }

    setObstaclesForTest(list) {
      this.obstacles = list.map((item, idx) => ({
        id: idx + 1,
        levelId: this.levelId,
        lane: item.lane || 1,
        xNorm: item.xNorm !== undefined ? item.xNorm : 0.375,
        y: item.y,
        widthRatio: item.widthRatio || 0.45,
        height: item.height || 44,
        kind: item.kind || 'boulder',
        color: item.color || '#64748b',
        accent: item.accent || '#cbd5e1',
        hit: Boolean(item.hit)
      }));
    }

    getObstacles() {
      return this.obstacles;
    }
  }

  WindRacer.ObstacleManager = ObstacleManager;
})(window);
