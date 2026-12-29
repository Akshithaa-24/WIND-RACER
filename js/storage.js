(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});
  const CFG = WindRacer.CONFIG;

  function createDefaultProgress() {
    return {
      runs: 0,
      bestRunTime: 0,
      totalFlightTime: 0,
      totalDistance: 0,
      lastRunTime: 0,
      lastDistance: 0,
      achievements: {
        firstLaunch: false,
        steadyFlight: false,
        distanceRunner: false,
        telemetryCheck: false
      }
    };
  }

  function safeRead() {
    try {
      if (!global.localStorage) return null;
      const raw = global.localStorage.getItem(CFG.STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function safeWrite(data) {
    try {
      if (!global.localStorage) return false;
      global.localStorage.setItem(CFG.STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (_) {
      return false;
    }
  }

  function mergeWithDefaults(raw) {
    const base = createDefaultProgress();
    if (!raw) return base;
    base.runs = Math.max(0, Number(raw.runs) || 0);
    base.bestRunTime = Math.max(0, Number(raw.bestRunTime) || 0);
    base.totalFlightTime = Math.max(0, Number(raw.totalFlightTime) || 0);
    base.totalDistance = Math.max(0, Number(raw.totalDistance) || 0);
    base.lastRunTime = Math.max(0, Number(raw.lastRunTime) || 0);
    base.lastDistance = Math.max(0, Number(raw.lastDistance) || 0);
    if (raw.achievements && typeof raw.achievements === 'object') {
      base.achievements.firstLaunch = Boolean(raw.achievements.firstLaunch);
      base.achievements.steadyFlight = Boolean(raw.achievements.steadyFlight);
      base.achievements.distanceRunner = Boolean(raw.achievements.distanceRunner);
      base.achievements.telemetryCheck = Boolean(raw.achievements.telemetryCheck);
    }
    return base;
  }

  class ProgressStore {
    constructor() {
      this.data = mergeWithDefaults(safeRead());
    }

    get() {
      return this.data;
    }

    recordLaunch() {
      this.data.runs += 1;
      this.data.achievements.firstLaunch = true;
      safeWrite(this.data);
    }

    recordTelemetryCheck() {
      if (!this.data.achievements.telemetryCheck) {
        this.data.achievements.telemetryCheck = true;
        safeWrite(this.data);
      }
    }

    commitSession(runTimeSeconds, distanceMeters) {
      const time = Math.max(0, Number(runTimeSeconds) || 0);
      const dist = Math.max(0, Number(distanceMeters) || 0);
      if (time <= 0 && dist <= 0) return;

      this.data.totalFlightTime += time;
      this.data.totalDistance += dist;
      this.data.lastRunTime = time;
      this.data.lastDistance = dist;

      if (time > this.data.bestRunTime) {
        this.data.bestRunTime = time;
      }
      if (time >= 30 || this.data.bestRunTime >= 30) {
        this.data.achievements.steadyFlight = true;
      }
      if (this.data.totalDistance >= 1000) {
        this.data.achievements.distanceRunner = true;
      }

      safeWrite(this.data);
    }

    getRankInfo(bonusDistance) {
      const total = this.data.totalDistance + Math.max(0, Number(bonusDistance) || 0);
      const ranks = CFG.RANKS;
      let currentIdx = 0;

      for (let i = 0; i < ranks.length; i += 1) {
        if (total >= ranks[i].minDistance) {
          currentIdx = i;
        }
      }

      const current = ranks[currentIdx];
      const next = ranks[currentIdx + 1] || null;
      let pct = 100;
      let remaining = 0;

      if (next) {
        const span = Math.max(1, next.minDistance - current.minDistance);
        pct = Math.max(0, Math.min(100, ((total - current.minDistance) / span) * 100));
        remaining = Math.max(0, next.minDistance - total);
      }

      return {
        name: current.name,
        nextName: next ? next.name : null,
        percent: pct,
        remainingMeters: Math.round(remaining),
        totalMeters: Math.round(total)
      };
    }

    reset() {
      this.data = createDefaultProgress();
      safeWrite(this.data);
      return this.data;
    }
  }

  WindRacer.ProgressStore = ProgressStore;
})(window);
