(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});
  const CFG = WindRacer.CONFIG;

  function createDefaultProgress() {
    return {
      runs: 0,
      completedRaces: 0,
      abandonedRaces: 0,
      bestScore: 0,
      bestRunTime: 0,
      totalFlightTime: 0,
      totalDistance: 0,
      lastRunTime: 0,
      lastDistance: 0,
      levelStats: {},
      raceHistory: [],
      achievements: {
        firstLaunch: false,
        steadyFlight: false,
        distanceRunner: false,
        telemetryCheck: false
      }
    };
  }

  function mergeProgress(raw) {
    const base = createDefaultProgress();
    if (!raw || typeof raw !== 'object') return base;
    base.runs = Math.max(0, Number(raw.runs) || 0);
    base.completedRaces = Math.max(0, Number(raw.completedRaces) || 0);
    base.abandonedRaces = Math.max(0, Number(raw.abandonedRaces) || 0);
    base.bestScore = Math.max(0, Number(raw.bestScore) || 0);
    base.bestRunTime = Math.max(0, Number(raw.bestRunTime) || 0);
    base.totalFlightTime = Math.max(0, Number(raw.totalFlightTime) || 0);
    base.totalDistance = Math.max(0, Number(raw.totalDistance) || 0);
    base.lastRunTime = Math.max(0, Number(raw.lastRunTime) || 0);
    base.lastDistance = Math.max(0, Number(raw.lastDistance) || 0);
    if (raw.levelStats && typeof raw.levelStats === 'object') {
      base.levelStats = Object.assign({}, raw.levelStats);
    }
    if (Array.isArray(raw.raceHistory)) {
      base.raceHistory = raw.raceHistory.slice(0, 15);
    }
    if (raw.achievements && typeof raw.achievements === 'object') {
      base.achievements.firstLaunch = Boolean(raw.achievements.firstLaunch);
      base.achievements.steadyFlight = Boolean(raw.achievements.steadyFlight);
      base.achievements.distanceRunner = Boolean(raw.achievements.distanceRunner);
      base.achievements.telemetryCheck = Boolean(raw.achievements.telemetryCheck);
    }
    return base;
  }

  function safeReadJson(key) {
    try {
      if (!global.localStorage) return null;
      const raw = global.localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function safeWriteJson(key, value) {
    try {
      if (!global.localStorage) return false;
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function safeRemove(key) {
    try {
      if (global.localStorage) global.localStorage.removeItem(key);
    } catch (_) {
      // Ignore storage access errors in restricted modes
    }
  }

  function normalizeName(input) {
    return String(input || '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function generateId() {
    return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function hasMeaningfulProgress(progress) {
    if (!progress) return false;
    return (
      progress.runs > 0 ||
      progress.bestRunTime > 0 ||
      progress.totalFlightTime > 0 ||
      progress.totalDistance > 0 ||
      Boolean(progress.achievements && progress.achievements.telemetryCheck)
    );
  }

  function sanitizeProfile(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = normalizeName(raw.name);
    if (!name) return null;
    const now = Date.now();
    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : generateId(),
      name: name.slice(0, CFG.PLAYER_NAME_MAX),
      createdAt: Number(raw.createdAt) || now,
      lastPlayedAt: Number(raw.lastPlayedAt) || Number(raw.createdAt) || now,
      selectedVehicleId:
        typeof raw.selectedVehicleId === 'string' && raw.selectedVehicleId
          ? raw.selectedVehicleId
          : WindRacer.DEFAULT_VEHICLE_ID || 'thunder_gt',
      selectedLevelId:
        typeof raw.selectedLevelId === 'string' && raw.selectedLevelId
          ? raw.selectedLevelId
          : WindRacer.DEFAULT_LEVEL_ID || 'coastal_breeze',
      progress: mergeProgress(raw.progress)
    };
  }

  /**
   * Multi-profile localStorage store supporting player registration,
   * returning-player recall, instant profile switching, deletion,
   * and per-player progress/rank/milestone tracking.
   */
  class ProfileStore {
    constructor() {
      this.state = {
        activePlayerId: null,
        fallbackVehicleId: WindRacer.DEFAULT_VEHICLE_ID || 'thunder_gt',
        fallbackLevelId: WindRacer.DEFAULT_LEVEL_ID || 'coastal_breeze',
        profiles: []
      };
      this.legacyProgress = null;
      this._load();
    }

    _load() {
      const raw = safeReadJson(CFG.PROFILES_STORAGE_KEY);
      if (raw && Array.isArray(raw.profiles)) {
        const seenIds = new Set();
        const profiles = [];
        for (let i = 0; i < raw.profiles.length; i += 1) {
          const p = sanitizeProfile(raw.profiles[i]);
          if (p && !seenIds.has(p.id)) {
            seenIds.add(p.id);
            profiles.push(p);
          }
        }
        this.state.profiles = profiles;
        const activeExists = profiles.some(function (p) {
          return p.id === raw.activePlayerId;
        });
        this.state.activePlayerId = activeExists
          ? raw.activePlayerId
          : profiles.length > 0
            ? profiles[0].id
            : null;
      }

      // Preserve any Phase 02 progress so it migrates cleanly to the first registered player
      if (this.state.profiles.length === 0) {
        const legacy = safeReadJson(CFG.STORAGE_KEY);
        if (legacy) {
          const merged = mergeProgress(legacy);
          if (hasMeaningfulProgress(merged)) {
            this.legacyProgress = merged;
          }
        }
      }
    }

    _save() {
      return safeWriteJson(CFG.PROFILES_STORAGE_KEY, this.state);
    }

    getAllPlayers() {
      return this.state.profiles.slice().sort(function (a, b) {
        return (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0);
      });
    }

    getActivePlayer() {
      if (!this.state.activePlayerId) return null;
      for (let i = 0; i < this.state.profiles.length; i += 1) {
        if (this.state.profiles[i].id === this.state.activePlayerId) {
          return this.state.profiles[i];
        }
      }
      return null;
    }

    hasPlayers() {
      return this.state.profiles.length > 0;
    }

    getSelectedVehicleId() {
      const active = this.getActivePlayer();
      if (active && active.selectedVehicleId) {
        return active.selectedVehicleId;
      }
      return this.state.fallbackVehicleId || WindRacer.DEFAULT_VEHICLE_ID || 'thunder_gt';
    }

    setSelectedVehicle(vehicleId) {
      const veh = WindRacer.getVehicleById ? WindRacer.getVehicleById(vehicleId) : null;
      const id = veh ? veh.id : WindRacer.DEFAULT_VEHICLE_ID || 'thunder_gt';
      const active = this.getActivePlayer();
      if (active) {
        active.selectedVehicleId = id;
        this._save();
      } else {
        this.state.fallbackVehicleId = id;
      }
      return id;
    }

    getSelectedLevelId() {
      const active = this.getActivePlayer();
      if (active && active.selectedLevelId) {
        return active.selectedLevelId;
      }
      return this.state.fallbackLevelId || WindRacer.DEFAULT_LEVEL_ID || 'coastal_breeze';
    }

    setSelectedLevel(levelId) {
      const lvl = WindRacer.getLevelById ? WindRacer.getLevelById(levelId) : null;
      const id = lvl ? lvl.id : WindRacer.DEFAULT_LEVEL_ID || 'coastal_breeze';
      const active = this.getActivePlayer();
      if (active) {
        active.selectedLevelId = id;
        this._save();
      } else {
        this.state.fallbackLevelId = id;
      }
      return id;
    }

    get() {
      const active = this.getActivePlayer();
      return active ? active.progress : createDefaultProgress();
    }

    registerPlayer(rawName) {
      const name = normalizeName(rawName);
      if (!name) {
        return { ok: false, error: 'Please enter a pilot name to register.' };
      }
      if (name.length < CFG.PLAYER_NAME_MIN) {
        return {
          ok: false,
          error: 'Pilot name must be at least ' + CFG.PLAYER_NAME_MIN + ' characters.'
        };
      }
      if (name.length > CFG.PLAYER_NAME_MAX) {
        return {
          ok: false,
          error: 'Pilot name must be ' + CFG.PLAYER_NAME_MAX + ' characters or fewer.'
        };
      }
      if (!/^[A-Za-z0-9 _-]+$/.test(name)) {
        return {
          ok: false,
          error: 'Use only letters, numbers, spaces, hyphens, or underscores.'
        };
      }

      const lower = name.toLowerCase();
      const duplicate = this.state.profiles.find(function (p) {
        return p.name.toLowerCase() === lower;
      });
      if (duplicate) {
        return {
          ok: false,
          reason: 'duplicate',
          existing: duplicate,
          error: '"' + duplicate.name + '" is already registered. Click Select below to switch.'
        };
      }

      const now = Date.now();
      const initialProgress = this.legacyProgress
        ? mergeProgress(this.legacyProgress)
        : createDefaultProgress();

      const profile = {
        id: generateId(),
        name: name,
        createdAt: now,
        lastPlayedAt: now,
        selectedVehicleId: this.state.fallbackVehicleId || WindRacer.DEFAULT_VEHICLE_ID || 'thunder_gt',
        selectedLevelId: this.state.fallbackLevelId || WindRacer.DEFAULT_LEVEL_ID || 'coastal_breeze',
        progress: initialProgress
      };

      this.state.profiles.push(profile);
      this.state.activePlayerId = profile.id;

      if (this.legacyProgress) {
        this.legacyProgress = null;
        safeRemove(CFG.STORAGE_KEY);
      }

      this._save();
      return { ok: true, player: profile };
    }

    switchPlayer(playerId) {
      const target = this.state.profiles.find(function (p) {
        return p.id === playerId;
      });
      if (!target) return { ok: false, error: 'Selected pilot profile was not found.' };

      target.lastPlayedAt = Date.now();
      this.state.activePlayerId = target.id;
      this._save();
      return { ok: true, player: target };
    }

    deletePlayer(playerId) {
      const idx = this.state.profiles.findIndex(function (p) {
        return p.id === playerId;
      });
      if (idx === -1) return { ok: false };

      this.state.profiles.splice(idx, 1);
      if (this.state.activePlayerId === playerId) {
        const sorted = this.getAllPlayers();
        this.state.activePlayerId = sorted.length > 0 ? sorted[0].id : null;
      }
      this._save();
      return { ok: true, activePlayer: this.getActivePlayer() };
    }

    recordLaunch(levelId) {
      const active = this.getActivePlayer();
      if (!active) return;
      active.lastPlayedAt = Date.now();
      active.progress.runs += 1;
      active.progress.achievements.firstLaunch = true;
      if (levelId) {
        const ls = active.progress.levelStats[levelId] || { attempts: 0, completed: 0, bestScore: 0 };
        ls.attempts += 1;
        active.progress.levelStats[levelId] = ls;
      }
      this._save();
    }

    areAllLevelsCompleted() {
      const active = this.getActivePlayer();
      if (!active) return false;
      const levels = WindRacer.LEVELS || [];
      if (levels.length === 0) return false;
      for (let i = 0; i < levels.length; i += 1) {
        const ls = active.progress.levelStats[levels[i].id];
        if (!ls || ls.completed < 1) return false;
      }
      return true;
    }

    getFinalScoreboardRows() {
      const active = this.getActivePlayer();
      const levels = WindRacer.LEVELS || [];
      const playerName = active ? active.name : 'PILOT';
      const stats = active ? active.progress.levelStats : {};
      const rows = [];
      let totalScore = 0;

      for (let i = 0; i < levels.length; i += 1) {
        const lvl = levels[i];
        const ls = stats[lvl.id] || {};
        const hasWin = (ls.completed || 0) >= 1;
        const bestScore = hasWin ? ls.bestScore || 0 : 0;
        totalScore += bestScore;
        rows.push({
          levelId: lvl.id,
          levelName: lvl.name,
          player: playerName,
          vehicle: hasWin ? ls.bestVehicle || 'THUNDER GT' : '--',
          attempts: ls.attempts || 0,
          coins: hasWin ? ls.bestCoins || 0 : 0,
          time: hasWin ? ls.bestTime || 0 : 0,
          collisions: hasWin ? ls.bestCollisions || 0 : 0,
          boosters: hasWin ? ls.bestBoosters || 0 : 0,
          score: bestScore,
          completed: hasWin
        });
      }
      return { rows: rows, totalScore: totalScore, allCompleted: this.areAllLevelsCompleted() };
    }

    recordRaceOutcome(entry) {
      const active = this.getActivePlayer();
      if (!active || !entry) return;
      const prog = active.progress;
      const score = Math.max(0, Math.floor(Number(entry.score) || 0));
      const status = entry.status === 'COMPLETED' ? 'COMPLETED' : entry.status === 'FAILED' ? 'FAILED' : 'ABANDONED';

      if (status === 'COMPLETED') {
        prog.completedRaces += 1;
      } else if (status === 'ABANDONED') {
        prog.abandonedRaces += 1;
      }

      if (score > prog.bestScore) {
        prog.bestScore = score;
      }

      if (entry.levelId) {
        const ls = prog.levelStats[entry.levelId] || {
          attempts: 0,
          completed: 0,
          bestScore: 0,
          bestCoins: 0,
          bestTime: 0,
          bestCollisions: 0,
          bestBoosters: 0,
          bestVehicle: entry.vehicleName || 'THUNDER GT'
        };
        if (status === 'COMPLETED') {
          ls.completed += 1;
          // Count ONLY best successful level scores!
          if (score >= ls.bestScore) {
            ls.bestScore = score;
            ls.bestCoins = Math.max(0, Math.floor(Number(entry.coins) || 0));
            ls.bestTime = Math.max(0, Number(entry.time) || 0);
            ls.bestCollisions = Math.max(0, Math.floor(Number(entry.collisions) || 0));
            ls.bestBoosters = Math.max(0, Math.floor(Number(entry.boosters) || 0));
            ls.bestVehicle = entry.vehicleName || 'THUNDER GT';
          }
        }
        prog.levelStats[entry.levelId] = ls;
      }

      prog.raceHistory.unshift({
        levelName: entry.levelName || 'RACE',
        vehicleName: entry.vehicleName || 'THUNDER GT',
        score: score,
        coins: Math.max(0, Math.floor(Number(entry.coins) || 0)),
        time: Math.max(0, Number(entry.time) || 0),
        status: status,
        at: Date.now()
      });
      if (prog.raceHistory.length > 12) {
        prog.raceHistory.length = 12;
      }

      this._save();
    }

    areAllLevelsCompleted() {
      const active = this.getActivePlayer();
      if (!active) return false;
      const levels = WindRacer.LEVELS || [];
      if (levels.length === 0) return false;
      for (let i = 0; i < levels.length; i += 1) {
        const ls = active.progress.levelStats[levels[i].id];
        if (!ls || ls.completed < 1) return false;
      }
      return true;
    }

    getFinalScoreboardRows() {
      const active = this.getActivePlayer();
      const levels = WindRacer.LEVELS || [];
      const playerName = active ? active.name : 'PILOT';
      const stats = active ? active.progress.levelStats : {};
      const rows = [];
      let totalScore = 0;

      for (let i = 0; i < levels.length; i += 1) {
        const lvl = levels[i];
        const ls = stats[lvl.id] || {};
        const hasWin = (ls.completed || 0) >= 1;
        const bestScore = hasWin ? ls.bestScore || 0 : 0;
        totalScore += bestScore;
        rows.push({
          levelId: lvl.id,
          levelName: lvl.name,
          player: playerName,
          vehicle: hasWin ? ls.bestVehicle || 'THUNDER GT' : '--',
          attempts: ls.attempts || 0,
          coins: hasWin ? ls.bestCoins || 0 : 0,
          time: hasWin ? ls.bestTime || 0 : 0,
          collisions: hasWin ? ls.bestCollisions || 0 : 0,
          boosters: hasWin ? ls.bestBoosters || 0 : 0,
          score: bestScore,
          completed: hasWin
        });
      }
      return { rows: rows, totalScore: totalScore, allCompleted: this.areAllLevelsCompleted() };
    }

    recordTelemetryCheck() {
      const active = this.getActivePlayer();
      if (!active) return;
      if (!active.progress.achievements.telemetryCheck) {
        active.progress.achievements.telemetryCheck = true;
        this._save();
      }
    }

    commitSession(runTimeSeconds, distanceMeters) {
      const active = this.getActivePlayer();
      if (!active) return;
      const time = Math.max(0, Number(runTimeSeconds) || 0);
      const dist = Math.max(0, Number(distanceMeters) || 0);
      if (time <= 0 && dist <= 0) return;

      const prog = active.progress;
      active.lastPlayedAt = Date.now();
      prog.totalFlightTime += time;
      prog.totalDistance += dist;
      prog.lastRunTime = time;
      prog.lastDistance = dist;

      if (time > prog.bestRunTime) {
        prog.bestRunTime = time;
      }
      if (time >= 30 || prog.bestRunTime >= 30) {
        prog.achievements.steadyFlight = true;
      }
      if (prog.totalDistance >= 1000) {
        prog.achievements.distanceRunner = true;
      }

      this._save();
    }

    areAllLevelsCompleted() {
      const active = this.getActivePlayer();
      if (!active) return false;
      const levels = WindRacer.LEVELS || [];
      if (levels.length === 0) return false;
      for (let i = 0; i < levels.length; i += 1) {
        const ls = active.progress.levelStats[levels[i].id];
        if (!ls || ls.completed < 1) return false;
      }
      return true;
    }

    getFinalScoreboardRows() {
      const active = this.getActivePlayer();
      const levels = WindRacer.LEVELS || [];
      const playerName = active ? active.name : 'PILOT';
      const stats = active ? active.progress.levelStats : {};
      const rows = [];
      let totalScore = 0;

      for (let i = 0; i < levels.length; i += 1) {
        const lvl = levels[i];
        const ls = stats[lvl.id] || {};
        const hasWin = (ls.completed || 0) >= 1;
        const bestScore = hasWin ? ls.bestScore || 0 : 0;
        totalScore += bestScore;
        rows.push({
          levelId: lvl.id,
          levelName: lvl.name,
          player: playerName,
          vehicle: hasWin ? ls.bestVehicle || 'THUNDER GT' : '--',
          attempts: ls.attempts || 0,
          coins: hasWin ? ls.bestCoins || 0 : 0,
          time: hasWin ? ls.bestTime || 0 : 0,
          collisions: hasWin ? ls.bestCollisions || 0 : 0,
          boosters: hasWin ? ls.bestBoosters || 0 : 0,
          score: bestScore,
          completed: hasWin
        });
      }
      return { rows: rows, totalScore: totalScore, allCompleted: this.areAllLevelsCompleted() };
    }

    getRankForDistance(distanceMeters) {
      const total = Math.max(0, Number(distanceMeters) || 0);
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

    getRankInfo(bonusDistance) {
      const prog = this.get();
      return this.getRankForDistance(prog.totalDistance + Math.max(0, Number(bonusDistance) || 0));
    }

    reset() {
      const active = this.getActivePlayer();
      if (!active) return createDefaultProgress();
      active.progress = createDefaultProgress();
      this._save();
      return active.progress;
    }
  }

  WindRacer.ProfileStore = ProfileStore;
  WindRacer.ProgressStore = ProfileStore;
})(window);
