(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});
  const CFG = WindRacer.CONFIG;

  function createCloudShadows() {
    const items = [];
    for (let i = 0; i < CFG.WIND.CLOUD_SHADOW_COUNT; i += 1) {
      items.push({
        nx: 0.1 + Math.random() * 0.8,
        ny: Math.random(),
        rx: 0.14 + Math.random() * 0.12,
        ry: 0.08 + Math.random() * 0.06,
        speedFactor: 0.18 + Math.random() * 0.12
      });
    }
    return items;
  }

  function createStreaks() {
    const streaks = [];
    for (let i = 0; i < CFG.WIND.STREAK_COUNT; i += 1) {
      streaks.push({
        nx: Math.random(),
        ny: Math.random(),
        len: 36 + Math.random() * 78,
        speedFactor: 0.85 + Math.random() * 1.15,
        alpha: 0.14 + Math.random() * 0.24,
        width: 1.1 + Math.random() * 1.6
      });
    }
    return streaks;
  }

  function createInitialState() {
    const trail = [];
    for (let i = 0; i < CFG.WIND.RIBBON_SEGMENTS; i += 1) {
      trail.push({ normX: 0 });
    }

    return {
      mode: CFG.STATES.MENU,
      activePanel: CFG.PANELS.NONE,
      launchAfterRegister: false,
      cameFromLevels: false,
      countdownRemaining: 0,
      countdownPurpose: 'start', // 'start' | 'resume'
      worldTime: 0,
      runTime: 0,
      sessionDistance: 0,
      scrollDistance: 0,
      windSpeed: CFG.WIND.IDLE_SPEED,
      showDebug: false,
      cloudShadows: createCloudShadows(),
      streaks: createStreaks(),
      windZones: [],
      obstacles: [],
      collectibles: [],
      hull: CFG.OBSTACLES.MAX_HULL,
      collisions: 0,
      boostersCollected: 0,
      nitroActivations: 0,
      shieldCollections: 0,
      crystalCollections: 0,
      raceTimeLeft: 0,
      missionPassed: false,
      coins: 0,
      score: 0,
      powerUps: {
        nitro: 0,
        shield: 0,
        magnet: 0,
        doubleScore: 0
      },
      level: WindRacer.getLevelById(WindRacer.DEFAULT_LEVEL_ID),
      vehicle: WindRacer.getVehicleById(WindRacer.DEFAULT_VEHICLE_ID),
      activeWind: {
        active: false,
        id: null,
        type: 'NONE',
        label: 'CALM AIR',
        shortLabel: 'CALM',
        speedAccel: 0,
        maxSpeedBonus: 0,
        lateralForce: 0
      },
      craft: {
        normX: 0,
        steerVel: 0,
        speed: CFG.WIND.IDLE_SPEED,
        bank: 0,
        accelerating: false,
        braking: false,
        boundaryHit: 0, // -1 left curb, 0 clear, +1 right curb
        invulnTimer: 0,
        trail: trail
      }
    };
  }

  function formatElapsed(seconds) {
    const safe = Math.max(0, Number(seconds) || 0);
    const mins = Math.floor(safe / 60);
    const secs = Math.floor(safe % 60);
    const tenths = Math.floor((safe % 1) * 10);
    return (
      String(mins).padStart(2, '0') +
      ':' +
      String(secs).padStart(2, '0') +
      '.' +
      String(tenths)
    );
  }

  function formatDistance(meters) {
    const m = Math.max(0, Math.round(Number(meters) || 0));
    if (m >= 1000) {
      return (m / 1000).toFixed(2) + ' km';
    }
    return m + ' m';
  }

  function init() {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) {
      console.error('[G0061 Wind Racer] Missing #gameCanvas element.');
      return;
    }

    const dom = {
      menuOverlay: document.getElementById('menuOverlay'),
      levelOverlay: document.getElementById('levelOverlay'),
      garageOverlay: document.getElementById('garageOverlay'),
      playerOverlay: document.getElementById('playerOverlay'),
      howToPlayOverlay: document.getElementById('howToPlayOverlay'),
      progressOverlay: document.getElementById('progressOverlay'),
      scoreboardOverlay: document.getElementById('scoreboardOverlay'),
      countdownOverlay: document.getElementById('countdownOverlay'),
      resultsOverlay: document.getElementById('resultsOverlay'),
      pauseOverlay: document.getElementById('pauseOverlay'),
      hudBottom: document.getElementById('hudBottom'),
      hudPilot: document.getElementById('hudPilot'),
      btnHudPilot: document.getElementById('btnHudPilot'),
      hudState: document.getElementById('hudState'),
      hudFps: document.getElementById('hudFps'),
      powerupBar: document.getElementById('powerupBar'),
      missionTag: document.getElementById('missionTag'),
      hitsTag: document.getElementById('hitsTag'),
      coinTag: document.getElementById('coinTag'),
      scoreTag: document.getElementById('scoreTag'),
      hullTag: document.getElementById('hullTag'),
      windTag: document.getElementById('windTag'),
      speedTag: document.getElementById('speedTag'),
      runtimeTag: document.getElementById('runtimeTag'),
      menuRankSummary: document.getElementById('menuRankSummary'),
      menuStatusDot: document.getElementById('menuStatusDot'),

      btnStart: document.getElementById('btnStart'),
      btnGarage: document.getElementById('btnGarage'),
      btnHowToPlay: document.getElementById('btnHowToPlay'),
      btnProgress: document.getElementById('btnProgress'),
      btnScoreboard: document.getElementById('btnScoreboard'),
      btnPlayers: document.getElementById('btnPlayers'),
      btnFullscreen: document.getElementById('btnFullscreen'),
      btnPause: document.getElementById('btnPause'),

      // Level Selection modal
      levelGrid: document.getElementById('levelGrid'),
      levelActivePill: document.getElementById('levelActivePill'),
      btnCloseLevels: document.getElementById('btnCloseLevels'),
      btnNextToGarage: document.getElementById('btnNextToGarage'),

      // Garage modal
      garageGrid: document.getElementById('garageGrid'),
      garageActivePill: document.getElementById('garageActivePill'),
      btnCloseGarage: document.getElementById('btnCloseGarage'),
      btnBackToLevels: document.getElementById('btnBackToLevels'),
      btnPlayFromGarage: document.getElementById('btnPlayFromGarage'),

      // Countdown overlay
      countdownLevel: document.getElementById('countdownLevel'),
      countdownNumber: document.getElementById('countdownNumber'),
      countdownSub: document.getElementById('countdownSub'),

      // Player Registration & Switching modal
      playerModalLead: document.getElementById('playerModalLead'),
      registerForm: document.getElementById('registerForm'),
      playerNameInput: document.getElementById('playerNameInput'),
      btnRegisterSubmit: document.getElementById('btnRegisterSubmit'),
      playerError: document.getElementById('playerError'),
      playerNotice: document.getElementById('playerNotice'),
      profileCount: document.getElementById('profileCount'),
      profileList: document.getElementById('profileList'),
      btnClosePlayers: document.getElementById('btnClosePlayers'),
      btnPlayFromPlayers: document.getElementById('btnPlayFromPlayers'),

      // How to Play modal
      btnCloseHowToPlay: document.getElementById('btnCloseHowToPlay'),
      btnPlayFromHelp: document.getElementById('btnPlayFromHelp'),

      // Progress modal
      progPilotEyebrow: document.getElementById('progPilotEyebrow'),
      btnSwitchFromProgress: document.getElementById('btnSwitchFromProgress'),
      btnCloseProgress: document.getElementById('btnCloseProgress'),
      btnPlayFromProgress: document.getElementById('btnPlayFromProgress'),
      btnResetProgress: document.getElementById('btnResetProgress'),

      // Scoreboard modal
      scoreboardEyebrow: document.getElementById('scoreboardEyebrow'),
      scoreboardTotalPill: document.getElementById('scoreboardTotalPill'),
      scoreboardLead: document.getElementById('scoreboardLead'),
      scoreboardBody: document.getElementById('scoreboardBody'),
      btnExportCsv: document.getElementById('btnExportCsv'),
      btnCloseScoreboard: document.getElementById('btnCloseScoreboard'),
      btnPlayAgainScoreboard: document.getElementById('btnPlayAgainScoreboard'),

      // Results modal
      resultsEyebrow: document.getElementById('resultsEyebrow'),
      resultsTitle: document.getElementById('resultsTitle'),
      resultsSubtitle: document.getElementById('resultsSubtitle'),
      resCollisions: document.getElementById('resCollisions'),
      resScore: document.getElementById('resScore'),
      resCoins: document.getElementById('resCoins'),
      resTime: document.getElementById('resTime'),
      btnRetryLevel: document.getElementById('btnRetryLevel'),
      btnResultsMenu: document.getElementById('btnResultsMenu'),

      // Pause modal
      btnResume: document.getElementById('btnResume'),
      btnRestart: document.getElementById('btnRestart'),
      btnPauseFullscreen: document.getElementById('btnPauseFullscreen'),
      btnMainMenu: document.getElementById('btnMainMenu'),

      // Progress fields
      progRankName: document.getElementById('progRankName'),
      progRankNext: document.getElementById('progRankNext'),
      progRankBar: document.getElementById('progRankBar'),
      progRuns: document.getElementById('progRuns'),
      progCompleted: document.getElementById('progCompleted'),
      progAbandoned: document.getElementById('progAbandoned'),
      progBestScore: document.getElementById('progBestScore'),
      progBestTime: document.getElementById('progBestTime'),
      progTotalTime: document.getElementById('progTotalTime'),
      progDistance: document.getElementById('progDistance'),
      progHistory: document.getElementById('progHistory'),
      progBadges: document.getElementById('progBadges')
    };

    const state = createInitialState();
    const renderer = new WindRacer.Renderer(canvas);
    const profiles = new WindRacer.ProfileStore();
    const input = new WindRacer.InputController();
    const windManager = new WindRacer.WindZoneManager();
    const obstacleManager = new WindRacer.ObstacleManager();
    const collectibleManager = new WindRacer.CollectibleManager();
    state.windZones = windManager.getZones();
    state.obstacles = obstacleManager.getObstacles();
    state.collectibles = collectibleManager.getItems();
    input.attach();
    let lastHudUpdate = 0;
    let confirmResetArmed = false;
    let pendingDeleteId = null;

    function clearMessages() {
      dom.playerError.textContent = '';
      dom.playerError.classList.add('hidden');
      dom.playerNotice.textContent = '';
      dom.playerNotice.classList.add('hidden');
    }

    function showError(msg) {
      dom.playerNotice.classList.add('hidden');
      dom.playerError.textContent = msg;
      dom.playerError.classList.remove('hidden');
    }

    function showNotice(msg) {
      dom.playerError.classList.add('hidden');
      dom.playerNotice.textContent = msg;
      dom.playerNotice.classList.remove('hidden');
    }

    function clearResetConfirm() {
      confirmResetArmed = false;
      if (dom.btnResetProgress) {
        dom.btnResetProgress.classList.remove('confirming');
        dom.btnResetProgress.textContent = 'RESET STATS';
      }
    }

    function commitActiveSession() {
      if (state.runTime > 0 || state.sessionDistance > 0) {
        profiles.commitSession(state.runTime, state.sessionDistance);
        state.runTime = 0;
        state.sessionDistance = 0;
      }
    }

    function renderProfileList() {
      const list = dom.profileList;
      if (!list) return;

      const all = profiles.getAllPlayers();
      const active = profiles.getActivePlayer();
      dom.profileCount.textContent = String(all.length);

      while (list.firstChild) {
        list.removeChild(list.firstChild);
      }

      if (all.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'profile-empty';
        empty.textContent = 'No pilots registered yet. Enter a pilot name above to create your first profile.';
        list.appendChild(empty);
        return;
      }

      for (let i = 0; i < all.length; i += 1) {
        const p = all[i];
        const isActive = active && active.id === p.id;
        const rank = profiles.getRankForDistance(p.progress.totalDistance);

        const row = document.createElement('div');
        row.className = 'profile-row' + (isActive ? ' active' : '');
        row.setAttribute('data-player-id', p.id);

        const meta = document.createElement('div');
        meta.className = 'profile-meta';

        const avatar = document.createElement('div');
        avatar.className = 'profile-avatar';
        avatar.textContent = p.name.charAt(0).toUpperCase();

        const text = document.createElement('div');
        text.className = 'profile-text';

        const nameLine = document.createElement('div');
        nameLine.className = 'profile-name-line';

        const nameEl = document.createElement('span');
        nameEl.className = 'profile-name';
        nameEl.textContent = p.name;
        nameLine.appendChild(nameEl);

        if (isActive) {
          const activeTag = document.createElement('span');
          activeTag.className = 'active-tag';
          activeTag.textContent = 'ACTIVE';
          nameLine.appendChild(activeTag);
        }

        const sub = document.createElement('div');
        sub.className = 'profile-sub';
        sub.textContent =
          rank.name +
          ' · ' +
          p.progress.runs +
          (p.progress.runs === 1 ? ' flight' : ' flights') +
          ' · ' +
          formatDistance(p.progress.totalDistance);

        text.appendChild(nameLine);
        text.appendChild(sub);
        meta.appendChild(avatar);
        meta.appendChild(text);

        const actions = document.createElement('div');
        actions.className = 'profile-actions';

        if (!isActive) {
          const btnSelect = document.createElement('button');
          btnSelect.type = 'button';
          btnSelect.className = 'btn-select-profile';
          btnSelect.textContent = 'SELECT';
          btnSelect.addEventListener('click', function () {
            handleSwitchPlayer(p.id);
          });
          actions.appendChild(btnSelect);
        }

        const btnDelete = document.createElement('button');
        btnDelete.type = 'button';
        const armed = pendingDeleteId === p.id;
        btnDelete.className = 'btn-delete-profile' + (armed ? ' confirming' : '');
        btnDelete.textContent = armed ? 'CONFIRM?' : 'DELETE';
        btnDelete.addEventListener('click', function () {
          handleDeletePlayer(p.id);
        });
        actions.appendChild(btnDelete);

        row.appendChild(meta);
        row.appendChild(actions);
        list.appendChild(row);
      }
    }

    function syncActiveLevel() {
      const lvlId = profiles.getSelectedLevelId();
      state.level = WindRacer.getLevelById(lvlId);
    }

    function syncActiveVehicle() {
      const vehId = profiles.getSelectedVehicleId();
      state.vehicle = WindRacer.getVehicleById(vehId);
    }

    function renderLevelGrid() {
      const grid = dom.levelGrid;
      if (!grid) return;

      const levels = WindRacer.LEVELS || [];
      const activeId = state.level ? state.level.id : WindRacer.DEFAULT_LEVEL_ID;
      if (dom.levelActivePill && state.level) {
        dom.levelActivePill.textContent = 'LEVEL ' + state.level.number + ' · ' + state.level.name;
      }

      while (grid.firstChild) {
        grid.removeChild(grid.firstChild);
      }

      for (let i = 0; i < levels.length; i += 1) {
        const lvl = levels[i];
        const isSelected = lvl.id === activeId;

        const card = document.createElement('div');
        card.className = 'level-card' + (isSelected ? ' selected' : '');
        card.style.borderTopColor = lvl.accent;
        card.setAttribute('data-level-id', lvl.id);

        const head = document.createElement('div');
        head.className = 'level-card-head';

        const num = document.createElement('span');
        num.className = 'level-num';
        num.textContent = 'LEVEL ' + lvl.number + ' · UNLOCKED';

        const diff = document.createElement('span');
        diff.className = 'level-diff-badge';
        diff.style.background = lvl.badgeBg;
        diff.style.color = lvl.badgeColor;
        diff.textContent = lvl.difficulty;

        head.appendChild(num);
        head.appendChild(diff);

        const title = document.createElement('h3');
        title.className = 'level-name';
        title.textContent = lvl.name;

        const meta = document.createElement('div');
        meta.className = 'level-meta-block';

        const envLine = document.createElement('div');
        const envLbl = document.createElement('span');
        envLbl.className = 'level-meta-label';
        envLbl.textContent = 'Environment: ';
        envLine.appendChild(envLbl);
        envLine.appendChild(document.createTextNode(lvl.environment));

        const misLine = document.createElement('div');
        const misLbl = document.createElement('span');
        misLbl.className = 'level-meta-label';
        misLbl.textContent = 'Mission: ';
        misLine.appendChild(misLbl);
        misLine.appendChild(document.createTextNode(lvl.mission));

        meta.appendChild(envLine);
        meta.appendChild(misLine);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-vehicle-select';
        btn.disabled = isSelected;
        btn.textContent = isSelected ? 'SELECTED' : 'SELECT LEVEL';
        btn.addEventListener('click', function () {
          profiles.setSelectedLevel(lvl.id);
          syncActiveLevel();
          renderLevelGrid();
        });

        card.appendChild(head);
        card.appendChild(title);
        card.appendChild(meta);
        card.appendChild(btn);
        grid.appendChild(card);
      }
    }

    function renderGarageGrid() {
      const grid = dom.garageGrid;
      if (!grid) return;

      const vehicles = WindRacer.VEHICLES || [];
      const activeId = state.vehicle ? state.vehicle.id : WindRacer.DEFAULT_VEHICLE_ID;
      if (dom.garageActivePill && state.vehicle) {
        dom.garageActivePill.textContent = 'ACTIVE: ' + state.vehicle.name;
      }

      while (grid.firstChild) {
        grid.removeChild(grid.firstChild);
      }

      for (let i = 0; i < vehicles.length; i += 1) {
        const v = vehicles[i];
        const isSelected = v.id === activeId;

        const card = document.createElement('div');
        card.className = 'vehicle-card' + (isSelected ? ' selected' : '');
        card.setAttribute('data-vehicle-id', v.id);

        const head = document.createElement('div');
        head.className = 'vehicle-card-head';

        const swatch = document.createElement('span');
        swatch.className = 'vehicle-swatch';
        swatch.style.background =
          'linear-gradient(135deg, ' + v.colors.body + ' 0%, ' + v.colors.wing + ' 60%, ' + v.colors.accent + ' 100%)';

        const tag = document.createElement('span');
        tag.className = 'vehicle-unlocked-tag';
        tag.textContent = 'UNLOCKED';

        head.appendChild(swatch);
        head.appendChild(tag);

        const nameEl = document.createElement('h3');
        nameEl.className = 'vehicle-name';
        nameEl.textContent = v.name;

        const taglineEl = document.createElement('p');
        taglineEl.className = 'vehicle-tagline';
        taglineEl.textContent = v.tagline;

        const bars = document.createElement('div');
        bars.className = 'vehicle-bars';
        const metrics = [
          { label: 'SPEED', val: v.ratings.speed },
          { label: 'ACCEL', val: v.ratings.accel },
          { label: 'HANDLE', val: v.ratings.handling }
        ];
        for (let m = 0; m < metrics.length; m += 1) {
          const row = document.createElement('div');
          row.className = 'vbar-row';
          const lbl = document.createElement('span');
          lbl.textContent = metrics[m].label;
          const track = document.createElement('div');
          track.className = 'vbar-track';
          const fill = document.createElement('div');
          fill.className = 'vbar-fill';
          fill.style.width = metrics[m].val + '%';
          track.appendChild(fill);
          row.appendChild(lbl);
          row.appendChild(track);
          bars.appendChild(row);
        }

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-vehicle-select';
        btn.disabled = isSelected;
        btn.textContent = isSelected ? 'SELECTED' : 'SELECT';
        btn.addEventListener('click', function () {
          profiles.setSelectedVehicle(v.id);
          syncActiveVehicle();
          renderGarageGrid();
        });

        card.appendChild(head);
        card.appendChild(nameEl);
        card.appendChild(taglineEl);
        card.appendChild(bars);
        card.appendChild(btn);
        grid.appendChild(card);
      }
    }

    function renderScoreboard() {
      const body = dom.scoreboardBody;
      if (!body) return;
      const data = profiles.getFinalScoreboardRows();
      if (dom.scoreboardTotalPill) {
        dom.scoreboardTotalPill.textContent = 'TOTAL SCORE: ' + data.totalScore;
      }
      if (dom.scoreboardEyebrow) {
        dom.scoreboardEyebrow.textContent = data.allCompleted
          ? 'ALL 5 LEVELS COMPLETED!'
          : 'BEST SUCCESSFUL LEVEL RUNS';
      }
      while (body.firstChild) {
        body.removeChild(body.firstChild);
      }
      for (let i = 0; i < data.rows.length; i += 1) {
        const r = data.rows[i];
        const tr = document.createElement('tr');
        if (!r.completed) tr.className = 'pending-row';
        const cells = [
          r.levelName,
          r.player,
          r.vehicle,
          String(r.attempts),
          String(r.coins),
          r.completed ? formatElapsed(r.time) : '--',
          String(r.collisions),
          String(r.boosters),
          String(r.score)
        ];
        for (let c = 0; c < cells.length; c += 1) {
          const td = document.createElement('td');
          td.textContent = cells[c];
          tr.appendChild(td);
        }
        body.appendChild(tr);
      }
    }

    function exportScoreboardCsv() {
      const data = profiles.getFinalScoreboardRows();
      const header = 'Level,Player,Vehicle,Attempts,Coins,Time,Collisions,Boosters,Score';
      const lines = [header];
      for (let i = 0; i < data.rows.length; i += 1) {
        const r = data.rows[i];
        lines.push([
          r.levelName,
          r.player,
          r.vehicle,
          r.attempts,
          r.coins,
          r.completed ? formatElapsed(r.time) : '00:00.0',
          r.collisions,
          r.boosters,
          r.score
        ].join(','));
      }
      const csv = lines.join('\n');
      if (typeof Blob !== 'undefined' && global.URL && global.URL.createObjectURL) {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = global.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'wind-racer-scoreboard.csv';
        a.click();
        global.URL.revokeObjectURL(url);
      }
      return csv;
    }

    function updateProgressUI() {
      const active = profiles.getActivePlayer();
      const data = profiles.get();
      const rank = profiles.getRankInfo(state.sessionDistance);

      if (active) {
        dom.hudPilot.textContent = active.name.toUpperCase();
        dom.menuRankSummary.textContent = active.name + ' · ' + rank.name;
        dom.menuStatusDot.classList.remove('idle');
        dom.btnPlayers.textContent = 'SWITCH';
        dom.progPilotEyebrow.textContent = 'PILOT LOGBOOK · ' + active.name.toUpperCase();
      } else {
        dom.hudPilot.textContent = 'NEW PILOT';
        dom.menuRankSummary.textContent = 'No pilot registered yet';
        dom.menuStatusDot.classList.add('idle');
        dom.btnPlayers.textContent = 'REGISTER';
        dom.progPilotEyebrow.textContent = 'PILOT LOGBOOK · NO PILOT';
      }

      if (dom.progRankName) dom.progRankName.textContent = rank.name;
      if (dom.progRankNext) {
        dom.progRankNext.textContent = rank.nextName
          ? 'Next: ' + rank.nextName + ' (' + formatDistance(rank.remainingMeters) + ' left)'
          : 'Max Rank Reached';
      }
      if (dom.progRankBar) {
        dom.progRankBar.style.width = rank.percent.toFixed(1) + '%';
      }
      if (dom.progRuns) dom.progRuns.textContent = String(data.runs);
      if (dom.progCompleted) dom.progCompleted.textContent = String(data.completedRaces || 0);
      if (dom.progAbandoned) dom.progAbandoned.textContent = String(data.abandonedRaces || 0);
      if (dom.progBestScore) dom.progBestScore.textContent = String(data.bestScore || 0);
      if (dom.progBestTime) dom.progBestTime.textContent = formatElapsed(data.bestRunTime);
      if (dom.progTotalTime) dom.progTotalTime.textContent = formatElapsed(data.totalFlightTime);
      if (dom.progDistance) dom.progDistance.textContent = formatDistance(data.totalDistance);

      if (dom.progHistory) {
        while (dom.progHistory.firstChild) {
          dom.progHistory.removeChild(dom.progHistory.firstChild);
        }
        const hist = data.raceHistory || [];
        if (hist.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'history-empty';
          empty.textContent = 'No races recorded yet. Launch a race to build your history!';
          dom.progHistory.appendChild(empty);
        } else {
          for (let i = 0; i < hist.length; i += 1) {
            const h = hist[i];
            const row = document.createElement('div');
            row.className = 'history-row';

            const left = document.createElement('span');
            left.textContent = h.levelName + ' · ' + h.vehicleName + ' · ' + h.score + ' pts';

            const badge = document.createElement('span');
            badge.className = 'history-status ' + h.status.toLowerCase();
            badge.textContent = h.status;

            row.appendChild(left);
            row.appendChild(badge);
            dom.progHistory.appendChild(row);
          }
        }
      }

      if (dom.progBadges && dom.progBadges.querySelectorAll) {
        const chips = dom.progBadges.querySelectorAll('.milestone-chip');
        for (let i = 0; i < chips.length; i += 1) {
          const key = chips[i].getAttribute('data-ach');
          chips[i].classList.toggle('unlocked', Boolean(data.achievements[key]));
        }
      }

      if (dom.btnResetProgress) {
        dom.btnResetProgress.disabled = !active;
      }

      dom.btnPlayFromPlayers.classList.toggle('hidden', !active);
      dom.btnRegisterSubmit.textContent = state.launchAfterRegister
        ? 'REGISTER & PLAY'
        : 'REGISTER PILOT';
      dom.playerModalLead.textContent = state.launchAfterRegister
        ? 'Register your pilot name to launch your first flight. Stats are saved locally.'
        : 'Register a new pilot or switch to a returning profile. All stats are saved locally in your browser.';
    }

    function updateCollectibleHUD() {
      if (dom.coinTag) {
        const targetC = state.level && state.level.targetCoins ? state.level.targetCoins : 0;
        dom.coinTag.textContent = targetC > 0 ? 'COINS: ' + state.coins + '/' + targetC : 'COINS: ' + state.coins;
      }
      if (dom.scoreTag) dom.scoreTag.textContent = 'SCORE: ' + Math.max(0, Math.floor(state.score));

      const bar = dom.powerupBar;
      if (!bar) return;
      const activeList = [
        { key: 'nitro', label: 'N', sec: state.powerUps.nitro },
        { key: 'shield', label: 'S', sec: state.powerUps.shield },
        { key: 'magnet', label: 'M', sec: state.powerUps.magnet },
        { key: 'doubleScore', label: '2X', sec: state.powerUps.doubleScore }
      ].filter(function (p) {
        return p.sec > 0;
      });

      bar.classList.toggle('hidden', state.mode !== CFG.STATES.PLAYING || activeList.length === 0);
      while (bar.firstChild) {
        bar.removeChild(bar.firstChild);
      }
      for (let i = 0; i < activeList.length; i += 1) {
        const pill = document.createElement('div');
        pill.className = 'powerup-pill ' + activeList[i].key;
        pill.textContent = activeList[i].label + ' ' + activeList[i].sec.toFixed(1) + 's';
        bar.appendChild(pill);
      }
    }

    function updateMissionHUD() {
      if (!dom.missionTag) return;
      const lvl = state.level;
      if (!lvl) {
        dom.missionTag.classList.add('hidden');
        return;
      }
      dom.missionTag.classList.remove('hidden');
      if (lvl.targetCrystals !== undefined) {
        dom.missionTag.textContent = 'MISSION: ' + state.crystalCollections + '/' + lvl.targetCrystals + ' CRYSTALS';
      } else if (lvl.targetShield !== undefined) {
        dom.missionTag.textContent = 'MISSION: ' + state.shieldCollections + '/' + lvl.targetShield + ' SHIELD';
      } else if (lvl.targetNitro !== undefined) {
        dom.missionTag.textContent = 'MISSION: ' + state.nitroActivations + '/' + lvl.targetNitro + ' NITRO';
      } else if (lvl.targetCoins !== undefined) {
        dom.missionTag.textContent = 'MISSION: ' + state.coins + '/' + lvl.targetCoins + ' COINS';
      } else if (lvl.maxCollisions !== undefined) {
        dom.missionTag.textContent = 'MISSION: ' + state.collisions + '/' + lvl.maxCollisions + ' HITS';
      } else {
        dom.missionTag.classList.add('hidden');
      }
    }

    function updateHullTag() {
      if (dom.hitsTag) {
        const maxC = state.level && state.level.maxCollisions !== undefined ? state.level.maxCollisions : null;
        dom.hitsTag.textContent = maxC !== null ? 'HITS: ' + state.collisions + '/' + maxC : 'HITS: ' + state.collisions;
      }
      updateMissionHUD();
      if (!dom.hullTag) return;
      const maxH = CFG.OBSTACLES.MAX_HULL;
      dom.hullTag.textContent = 'HULL: ' + state.hull + '/' + maxH;
      dom.hullTag.classList.toggle('warn', state.hull === 2);
      dom.hullTag.classList.toggle('crit', state.hull <= 1);
    }

    function updateWindTag() {
      if (!dom.windTag) return;
      const w = state.activeWind;
      const isPlaying = state.mode === CFG.STATES.PLAYING;
      dom.windTag.classList.remove(
        'wind-tailwind',
        'wind-headwind',
        'wind-crosswind-left',
        'wind-crosswind-right'
      );

      if (isPlaying && w && w.active) {
        dom.windTag.textContent = w.shortLabel;
        if (w.type === 'TAILWIND') dom.windTag.classList.add('wind-tailwind');
        else if (w.type === 'HEADWIND') dom.windTag.classList.add('wind-headwind');
        else if (w.type === 'CROSSWIND_LEFT') dom.windTag.classList.add('wind-crosswind-left');
        else if (w.type === 'CROSSWIND_RIGHT') dom.windTag.classList.add('wind-crosswind-right');
      } else {
        dom.windTag.textContent = 'WIND: CALM';
      }
    }

    function updateSpeedTag() {
      if (!dom.speedTag) return;
      const kmh = Math.round(state.craft.speed * CFG.VEHICLE.SPEED_TO_KMH);
      dom.speedTag.textContent = 'SPEED: ' + kmh + ' km/h';
      dom.speedTag.classList.toggle('boosting', state.craft.accelerating && state.mode === CFG.STATES.PLAYING);
      dom.speedTag.classList.toggle('braking', state.craft.braking && state.mode === CFG.STATES.PLAYING);
    }

    function updateRuntimeTag() {
      if (state.level && state.level.durationSeconds) {
        dom.runtimeTag.textContent =
          (state.mode === CFG.STATES.PAUSED ? 'PAUSED · ' : 'TIME: ') +
          Math.max(0, state.raceTimeLeft).toFixed(1) +
          's';
        return;
      }
      dom.runtimeTag.textContent =
        'LOOP: ' +
        (state.mode === CFG.STATES.PAUSED ? 'PAUSED' : 'ACTIVE') +
        ' · ' +
        formatElapsed(state.runTime);
    }

    function syncUI() {
      syncActiveLevel();
      syncActiveVehicle();
      const isMenu = state.mode === CFG.STATES.MENU;
      const isCountdown = state.mode === CFG.STATES.COUNTDOWN;
      const isPlaying = state.mode === CFG.STATES.PLAYING;
      const isPaused = state.mode === CFG.STATES.PAUSED;
      const isResults = state.mode === CFG.STATES.RESULTS;
      const showMainMenu = isMenu && state.activePanel === CFG.PANELS.NONE;
      const showLevels = isMenu && state.activePanel === CFG.PANELS.LEVELS;
      const showGarage = isMenu && state.activePanel === CFG.PANELS.GARAGE;
      const showPlayers = isMenu && state.activePanel === CFG.PANELS.PLAYERS;
      const showHelp = isMenu && state.activePanel === CFG.PANELS.HOW_TO_PLAY;
      const showProgress = isMenu && state.activePanel === CFG.PANELS.PROGRESS;
      const showScoreboard = isMenu && state.activePanel === CFG.PANELS.SCOREBOARD;

      dom.menuOverlay.classList.toggle('hidden', !showMainMenu);
      dom.levelOverlay.classList.toggle('hidden', !showLevels);
      dom.garageOverlay.classList.toggle('hidden', !showGarage);
      dom.playerOverlay.classList.toggle('hidden', !showPlayers);
      dom.howToPlayOverlay.classList.toggle('hidden', !showHelp);
      dom.progressOverlay.classList.toggle('hidden', !showProgress);
      dom.scoreboardOverlay.classList.toggle('hidden', !showScoreboard);
      dom.countdownOverlay.classList.toggle('hidden', !isCountdown);
      dom.resultsOverlay.classList.toggle('hidden', !isResults);
      dom.pauseOverlay.classList.toggle('hidden', !isPaused);
      dom.hudBottom.classList.toggle('hidden', isMenu || isResults);

      if (dom.btnBackToLevels) {
        dom.btnBackToLevels.classList.toggle('hidden', !state.cameFromLevels);
      }

      dom.hudState.textContent = isMenu
        ? 'READY'
        : isCountdown
          ? 'COUNTDOWN'
          : isPlaying
            ? 'ACTIVE'
            : isResults
              ? state.missionPassed
                ? 'COMPLETE'
                : 'FAILED'
              : 'PAUSED';
      dom.btnPause.disabled = isMenu || isCountdown || isResults;
      dom.btnPause.textContent = isPaused ? 'RESUME' : 'PAUSE';
      dom.btnHudPilot.disabled = !isMenu;

      updateProgressUI();
      if (showLevels) {
        renderLevelGrid();
      }
      if (showGarage) {
        renderGarageGrid();
      }
      if (showProgress) {
        updateProgressUI();
      }
      if (showScoreboard) {
        renderScoreboard();
      }
      updateHullTag();
      updateCollectibleHUD();
      updateWindTag();
      updateSpeedTag();
      updateRuntimeTag();
    }

    function openPanel(panel, options) {
      if (state.mode !== CFG.STATES.MENU) return;
      clearResetConfirm();
      pendingDeleteId = null;
      clearMessages();
      state.launchAfterRegister = Boolean(options && options.launchAfterRegister);
      state.activePanel = panel;
      syncUI();

      if (panel === CFG.PANELS.PLAYERS && dom.playerNameInput && dom.playerNameInput.focus) {
        dom.playerNameInput.focus();
      }
    }

    function closePanel() {
      if (state.activePanel === CFG.PANELS.NONE) return;
      clearResetConfirm();
      pendingDeleteId = null;
      clearMessages();
      state.launchAfterRegister = false;
      state.activePanel = CFG.PANELS.NONE;
      syncUI();
    }

    function setMode(nextMode) {
      state.mode = nextMode;
      if (nextMode !== CFG.STATES.MENU) {
        state.activePanel = CFG.PANELS.NONE;
        state.launchAfterRegister = false;
      }
      input.setEnabled(nextMode === CFG.STATES.PLAYING);
      loop.setPaused(nextMode === CFG.STATES.PAUSED);
      syncUI();
    }

    function launchActivePlayer() {
      if (state.mode === CFG.STATES.PLAYING || state.mode === CFG.STATES.PAUSED) {
        profiles.recordRaceOutcome({
          levelId: state.level ? state.level.id : null,
          levelName: state.level ? state.level.name : 'RACE',
          vehicleName: state.vehicle ? state.vehicle.name : 'THUNDER GT',
          score: state.score,
          coins: state.coins,
          time: state.runTime,
          status: 'ABANDONED'
        });
        commitActiveSession();
      }
      clearResetConfirm();
      pendingDeleteId = null;
      state.cameFromLevels = false;
      windManager.reset(renderer.viewHeight);
      state.windZones = windManager.getZones();
      obstacleManager.reset(state.level ? state.level.id : WindRacer.DEFAULT_LEVEL_ID, renderer.viewHeight);
      state.obstacles = obstacleManager.getObstacles();
      collectibleManager.reset(
        renderer.viewHeight,
        state.level ? state.level.id : WindRacer.DEFAULT_LEVEL_ID
      );
      state.collectibles = collectibleManager.getItems();
      state.hull = CFG.OBSTACLES.MAX_HULL;
      state.collisions = 0;
      state.boostersCollected = 0;
      state.nitroActivations = 0;
      state.shieldCollections = 0;
      state.crystalCollections = 0;
      state.raceTimeLeft = state.level && state.level.durationSeconds ? state.level.durationSeconds : 0;
      state.missionPassed = false;
      state.coins = 0;
      state.score = 0;
      state.powerUps = { nitro: 0, shield: 0, magnet: 0, doubleScore: 0 };
      state.craft.invulnTimer = 0;
      state.activeWind = {
        active: false,
        id: null,
        type: 'NONE',
        label: 'CALM AIR',
        shortLabel: 'CALM',
        speedAccel: 0,
        maxSpeedBonus: 0,
        lateralForce: 0
      };
      state.craft.normX = 0;
      state.craft.steerVel = 0;
      state.craft.speed = CFG.VEHICLE.LAUNCH_SPEED;
      state.craft.bank = 0;
      state.craft.accelerating = false;
      state.craft.braking = false;
      state.craft.boundaryHit = 0;
      for (let i = 0; i < state.craft.trail.length; i += 1) {
        state.craft.trail[i].normX = 0;
      }
      state.countdownPurpose = 'start';
      state.countdownRemaining = CFG.COUNTDOWN_SECONDS + 0.55;
      if (dom.countdownLevel && state.level && state.vehicle) {
        dom.countdownLevel.textContent = state.level.name + ' · ' + state.vehicle.name;
      }
      if (dom.countdownNumber) dom.countdownNumber.textContent = String(CFG.COUNTDOWN_SECONDS);
      if (dom.countdownSub) dom.countdownSub.textContent = 'ENGINES READY';
      setMode(CFG.STATES.COUNTDOWN);
    }

    function resumeWithCountdown() {
      if (state.mode !== CFG.STATES.PAUSED) return;
      state.countdownPurpose = 'resume';
      state.countdownRemaining = CFG.COUNTDOWN_SECONDS + 0.55;
      if (dom.countdownLevel && state.level && state.vehicle) {
        dom.countdownLevel.textContent = 'RESUMING · ' + state.level.name;
      }
      if (dom.countdownNumber) dom.countdownNumber.textContent = String(CFG.COUNTDOWN_SECONDS);
      if (dom.countdownSub) dom.countdownSub.textContent = 'GET READY';
      setMode(CFG.STATES.COUNTDOWN);
    }

    function toggleFullscreen() {
      const target = document.getElementById('stageFrame') || document.documentElement;
      if (!document.fullscreenElement) {
        if (target && target.requestFullscreen) {
          Promise.resolve(target.requestFullscreen()).catch(function () {});
        }
      } else if (document.exitFullscreen) {
        Promise.resolve(document.exitFullscreen()).catch(function () {});
      }
    }

    function startGame() {
      if (state.mode === CFG.STATES.PAUSED) {
        resumeWithCountdown();
        return;
      }
      if (!profiles.getActivePlayer()) {
        openPanel(CFG.PANELS.PLAYERS, { launchAfterRegister: true });
        return;
      }
      openPanel(CFG.PANELS.LEVELS);
    }

    function handleRegisterSubmit(event) {
      if (event && event.preventDefault) event.preventDefault();
      pendingDeleteId = null;
      const result = profiles.registerPlayer(dom.playerNameInput.value);
      if (!result.ok) {
        showError(result.error);
        return;
      }

      dom.playerNameInput.value = '';
      if (state.launchAfterRegister) {
        state.launchAfterRegister = false;
        launchActivePlayer();
        return;
      }

      showNotice('Registered and switched to "' + result.player.name + '".');
      syncUI();
    }

    function handleSwitchPlayer(playerId) {
      pendingDeleteId = null;
      const res = profiles.switchPlayer(playerId);
      if (!res.ok) {
        showError(res.error);
        return;
      }
      if (state.launchAfterRegister) {
        state.launchAfterRegister = false;
        launchActivePlayer();
        return;
      }
      showNotice('Welcome back, ' + res.player.name + '! Profile active.');
      syncUI();
    }

    function handleDeletePlayer(playerId) {
      if (pendingDeleteId !== playerId) {
        pendingDeleteId = playerId;
        clearMessages();
        renderProfileList();
        return;
      }
      const prev = profiles.getAllPlayers().find(function (p) {
        return p.id === playerId;
      });
      profiles.deletePlayer(playerId);
      pendingDeleteId = null;
      showNotice(prev ? 'Removed profile "' + prev.name + '".' : 'Profile removed.');
      syncUI();
    }

    function togglePause() {
      if (state.mode === CFG.STATES.COUNTDOWN) {
        state.countdownRemaining -= dt;
        if (state.countdownRemaining <= 0) {
          if (state.countdownPurpose !== 'resume') {
            profiles.recordLaunch(state.level ? state.level.id : null);
          }
          setMode(CFG.STATES.PLAYING);
        } else {
          const secsLeft = Math.ceil(state.countdownRemaining - 0.55);
          if (dom.countdownNumber && dom.countdownSub) {
            if (secsLeft >= 1) {
              dom.countdownNumber.textContent = String(secsLeft);
              dom.countdownSub.textContent = secsLeft === 1 ? 'GET SET...' : 'ENGINES READY';
            } else {
              dom.countdownNumber.textContent = 'GO!';
              dom.countdownSub.textContent = 'FULL THROTTLE!';
            }
          }
        }
        craft.accelerating = false;
        craft.braking = false;
        craft.boundaryHit = 0;
        state.windSpeed = CFG.WIND.IDLE_SPEED;
        state.scrollDistance += state.windSpeed * 0.35 * dt;
        return;
      }

      if (state.mode === CFG.STATES.PLAYING) {
        setMode(CFG.STATES.PAUSED);
      } else if (state.mode === CFG.STATES.PAUSED) {
        setMode(CFG.STATES.PLAYING);
      }
    }

    function resetGame() {
      if (state.mode === CFG.STATES.PLAYING || state.mode === CFG.STATES.PAUSED) {
        profiles.recordRaceOutcome({
          levelId: state.level ? state.level.id : null,
          levelName: state.level ? state.level.name : 'RACE',
          vehicleName: state.vehicle ? state.vehicle.name : 'THUNDER GT',
          score: state.score,
          coins: state.coins,
          time: state.runTime,
          status: 'ABANDONED'
        });
      }
      commitActiveSession();
      clearResetConfirm();
      pendingDeleteId = null;
      input.setEnabled(false);
      const showDebug = state.showDebug;
      const fresh = createInitialState();
      fresh.showDebug = showDebug;
      windManager.reset(renderer.viewHeight);
      fresh.windZones = windManager.getZones();
      obstacleManager.reset(fresh.level ? fresh.level.id : WindRacer.DEFAULT_LEVEL_ID, renderer.viewHeight);
      fresh.obstacles = obstacleManager.getObstacles();
      collectibleManager.reset(
        renderer.viewHeight,
        fresh.level ? fresh.level.id : WindRacer.DEFAULT_LEVEL_ID
      );
      fresh.collectibles = collectibleManager.getItems();
      Object.assign(state, fresh);
      lastHudUpdate = 0;
      loop.setPaused(false);
      syncUI();
    }

    function finishLevel(passed, reason) {
      state.missionPassed = passed;
      profiles.recordRaceOutcome({
        levelId: state.level ? state.level.id : null,
        levelName: state.level ? state.level.name : 'RACE',
        vehicleName: state.vehicle ? state.vehicle.name : 'THUNDER GT',
        score: state.score,
        coins: state.coins,
        time: state.runTime,
        collisions: state.collisions,
        boosters: state.boostersCollected,
        status: passed ? 'COMPLETED' : 'FAILED'
      });
      commitActiveSession();
      if (passed && profiles.areAllLevelsCompleted()) {
        state.mode = CFG.STATES.MENU;
        state.activePanel = CFG.PANELS.SCOREBOARD;
        loop.setPaused(false);
        syncUI();
        return;
      }
      if (dom.resultsEyebrow && state.level) {
        dom.resultsEyebrow.textContent = 'LEVEL ' + state.level.number + ' · ' + state.level.name;
      }
      if (dom.resultsTitle) {
        dom.resultsTitle.textContent = passed ? 'LEVEL COMPLETE!' : 'MISSION FAILED';
      }
      if (dom.resultsSubtitle) {
        dom.resultsSubtitle.textContent = reason;
      }
      if (dom.resCollisions) {
        const maxC = state.level && state.level.maxCollisions !== undefined ? state.level.maxCollisions : 2;
        dom.resCollisions.textContent = state.collisions + ' / ' + maxC;
      }
      if (dom.resScore) dom.resScore.textContent = String(Math.floor(state.score));
      if (dom.resCoins) {
        const targetC = state.level && state.level.targetCoins ? state.level.targetCoins : 0;
        dom.resCoins.textContent = targetC > 0 ? state.coins + ' / ' + targetC : String(state.coins);
      }
      if (dom.resTime) dom.resTime.textContent = formatElapsed(state.runTime);
      setMode(CFG.STATES.RESULTS);
    }

    function returnToMainMenu() {
      resetGame();
    }

    function handleResetProgressClick() {
      if (!profiles.getActivePlayer()) return;
      if (!confirmResetArmed) {
        confirmResetArmed = true;
        dom.btnResetProgress.classList.add('confirming');
        dom.btnResetProgress.textContent = 'CONFIRM RESET?';
        return;
      }
      profiles.reset();
      clearResetConfirm();
      updateProgressUI();
    }

    function toggleDebug() {
      state.showDebug = !state.showDebug;
      if (state.showDebug) {
        profiles.recordTelemetryCheck();
        updateProgressUI();
      }
    }

    function updateSimulation(dt, isPaused) {
      if (isPaused) return;

      const vCfg = CFG.VEHICLE;
      const craft = state.craft;

      state.worldTime += dt;

      if (state.mode === CFG.STATES.COUNTDOWN) {
        state.countdownRemaining -= dt;
        if (state.countdownRemaining <= 0) {
          if (state.countdownPurpose !== 'resume') {
            profiles.recordLaunch(state.level ? state.level.id : null);
          }
          setMode(CFG.STATES.PLAYING);
        } else {
          const secsLeft = Math.ceil(state.countdownRemaining - 0.55);
          if (dom.countdownNumber && dom.countdownSub) {
            if (secsLeft >= 1) {
              dom.countdownNumber.textContent = String(secsLeft);
              dom.countdownSub.textContent = secsLeft === 1 ? 'GET SET...' : 'ENGINES READY';
            } else {
              dom.countdownNumber.textContent = 'GO!';
              dom.countdownSub.textContent = 'FULL THROTTLE!';
            }
          }
        }
        craft.accelerating = false;
        craft.braking = false;
        craft.boundaryHit = 0;
        state.windSpeed = CFG.WIND.IDLE_SPEED;
        state.scrollDistance += state.windSpeed * 0.35 * dt;
        return;
      }

      if (state.mode === CFG.STATES.PLAYING) {
        const ctrl = input.getState();
        const vehStats = state.vehicle && state.vehicle.stats ? state.vehicle.stats : {};
        const vehMaxSpeed = vehStats.maxSpeed || vCfg.MAX_SPEED;
        const vehAccel = vehStats.accelRate || vCfg.ACCEL_RATE;
        const vehBrake = vehStats.brakeRate || vCfg.BRAKE_RATE;
        const vehSteerAccel = vehStats.steerAccel || vCfg.STEER_ACCEL;
        const vehSteerDamp = vehStats.steerDamping || vCfg.STEER_DAMPING;
        const vehMaxSteerV = vehStats.maxSteerVel || vCfg.MAX_STEER_VEL;
        const vehMaxBank = vehStats.maxBankAngle || vCfg.MAX_BANK_ANGLE;

        const roadBounds = renderer.getRoadBounds();
        const metrics = renderer.getVehicleMetrics(state.vehicle);
        const craftX = metrics.centerX + craft.normX * metrics.usableHalfW;
        const craftY = metrics.y;

        // Evaluate active wind zone beneath vehicle
        const windFx = windManager.getEffectAt(craftX, craftY, roadBounds);
        state.activeWind = windFx;

        craft.accelerating = ctrl.throttle > 0 && ctrl.brake === 0;
        craft.braking = ctrl.brake > 0;

        // Tick active power-up timers
        const pKeys = ['nitro', 'shield', 'magnet', 'doubleScore'];
        for (let i = 0; i < pKeys.length; i += 1) {
          const k = pKeys[i];
          if (state.powerUps[k] > 0) {
            state.powerUps[k] = Math.max(0, state.powerUps[k] - dt);
          }
        }

        // 1. Smooth longitudinal acceleration, braking, coast drag, wind & Nitro boost
        const nitroBonus = state.powerUps.nitro > 0 ? CFG.COLLECTIBLES.NITRO_SPEED_BONUS : 0;
        const levelCap =
          state.level && state.level.maxSpeedKmh
            ? state.level.maxSpeedKmh / vCfg.SPEED_TO_KMH
            : vehMaxSpeed;
        const baseCap =
          state.level && state.level.overdriveSpeed ? levelCap : Math.min(vehMaxSpeed, levelCap);
        const windScale = state.level && state.level.windScale !== undefined ? state.level.windScale : 1;
        const effectiveMaxSpeed = Math.max(260, baseCap + windFx.maxSpeedBonus * windScale + nitroBonus);
        if (ctrl.brake > 0) {
          craft.speed -= vehBrake * dt;
        } else if (ctrl.throttle > 0 || state.powerUps.nitro > 0) {
          const boostAccel = state.powerUps.nitro > 0 ? vehAccel * 1.4 : vehAccel;
          if (craft.speed < effectiveMaxSpeed) {
            craft.speed = Math.min(effectiveMaxSpeed, craft.speed + boostAccel * dt);
          }
        } else {
          if (craft.speed > 0) {
            craft.speed = Math.max(0, craft.speed - vCfg.COAST_DRAG * dt);
          }
        }

        // Apply active wind zone push / resistance smoothly (scaled by level windScale)
        if (windFx.speedAccel !== 0) {
          craft.speed += windFx.speedAccel * windScale * dt;
        }

        // Clamp lower bound strictly to 0; decay smoothly above effectiveMaxSpeed (no runaway!)
        if (craft.speed < vCfg.MIN_SPEED) {
          craft.speed = vCfg.MIN_SPEED;
        } else if (craft.speed > effectiveMaxSpeed) {
          if (windFx.type === 'TAILWIND') {
            craft.speed = effectiveMaxSpeed;
          } else {
            craft.speed = Math.max(effectiveMaxSpeed, craft.speed - 320 * dt);
          }
        }

        // 2. Smooth free lateral steering (zero lane snapping) + crosswind drift + ice slip
        const speedNorm = Math.min(1, craft.speed / vehMaxSpeed);
        const steerScale = 0.58 + 0.42 * speedNorm;
        const dampScale =
          state.level && state.level.steerDampScale !== undefined ? state.level.steerDampScale : 1;
        if (ctrl.steer !== 0) {
          craft.steerVel += ctrl.steer * vehSteerAccel * steerScale * dt;
        } else {
          const damp = Math.exp(-vehSteerDamp * dampScale * dt);
          craft.steerVel *= damp;
          if (Math.abs(craft.steerVel) < 0.004) craft.steerVel = 0;
        }

        // Crosswind sideways gust push (player can smoothly counter-steer against it!)
        if (windFx.lateralForce !== 0) {
          craft.steerVel += windFx.lateralForce * windScale * dt;
        }

        const maxSteerV = vehMaxSteerV * steerScale;
        if (craft.steerVel > maxSteerV) craft.steerVel = maxSteerV;
        if (craft.steerVel < -maxSteerV) craft.steerVel = -maxSteerV;

        craft.normX += craft.steerVel * dt;

        // 3. Strict responsive road boundary collision (-1..+1 maps exactly to curb-to-curb usable width)
        craft.boundaryHit = 0;
        if (craft.normX < -1) {
          craft.normX = -1;
          craft.boundaryHit = -1;
          if (craft.steerVel < 0) {
            craft.steerVel = -craft.steerVel * vCfg.BOUNDARY_BOUNCE;
          }
          if ((ctrl.steer < 0 || windFx.lateralForce < 0) && craft.speed > 0) {
            craft.speed = Math.max(0, craft.speed - vCfg.BOUNDARY_SCRUB_RATE * dt);
          }
        } else if (craft.normX > 1) {
          craft.normX = 1;
          craft.boundaryHit = 1;
          if (craft.steerVel > 0) {
            craft.steerVel = -craft.steerVel * vCfg.BOUNDARY_BOUNCE;
          }
          if ((ctrl.steer > 0 || windFx.lateralForce > 0) && craft.speed > 0) {
            craft.speed = Math.max(0, craft.speed - vCfg.BOUNDARY_SCRUB_RATE * dt);
          }
        }

        const targetBank = Math.max(
          -vehMaxBank,
          Math.min(vehMaxBank, craft.steerVel * 0.16)
        );
        craft.bank += (targetBank - craft.bank) * Math.min(1, dt * 12);

        state.windSpeed = craft.speed;
        state.runTime += dt;
        const distStep = craft.speed * dt * 0.08;
        state.sessionDistance += distStep;
        state.score += distStep * (state.powerUps.doubleScore > 0 ? 2 : 1);

        // Scroll & spawn wind zones, obstacles, and collectibles
        windManager.update(dt, state.windSpeed, renderer.viewHeight);
        state.windZones = windManager.getZones();

        obstacleManager.update(dt, state.windSpeed, renderer.viewHeight);
        state.obstacles = obstacleManager.getObstacles();

        collectibleManager.update(
          dt,
          state.windSpeed,
          renderer.viewHeight,
          craftX,
          craftY,
          state.powerUps.magnet > 0,
          roadBounds,
          state.obstacles
        );
        state.collectibles = collectibleManager.getItems();

        // Collect coins & power-ups (single-collection flag prevents duplicate rewards)
        const picked = collectibleManager.checkCollection(
          craftX,
          craftY,
          metrics.halfWidth * 0.85,
          32 * metrics.scale,
          roadBounds
        );
        for (let i = 0; i < picked.length; i += 1) {
          const item = picked[i];
          if (item.kind === 'coin') {
            state.coins += 1;
            state.score += CFG.COLLECTIBLES.COIN_VALUE * (state.powerUps.doubleScore > 0 ? 2 : 1);
          } else if (item.kind === 'crystal') {
            state.crystalCollections += 1;
            state.boostersCollected += 1;
            state.score += 100 * (state.powerUps.doubleScore > 0 ? 2 : 1);
          } else if (item.kind === 'repair') {
            state.hull = Math.min(CFG.OBSTACLES.MAX_HULL, state.hull + 1);
            state.boostersCollected += 1;
            updateHullTag();
          } else if (CFG.COLLECTIBLES.DURATIONS[item.kind]) {
            state.boostersCollected += 1;
            if (item.kind === 'nitro') {
              state.nitroActivations += 1;
            } else if (item.kind === 'shield') {
              state.shieldCollections += 1;
            }
            state.powerUps[item.kind] = CFG.COLLECTIBLES.DURATIONS[item.kind];
          }
        }

        // Single-hit collision detection (Shield absorbs hit cleanly!)
        if (craft.invulnTimer > 0) {
          craft.invulnTimer = Math.max(0, craft.invulnTimer - dt);
        } else {
          const hitObs = obstacleManager.checkCollision(
            craftX,
            craftY,
            metrics.halfWidth * 0.78,
            30 * metrics.scale,
            roadBounds
          );
          if (hitObs && state.powerUps.shield <= 0) {
            craft.invulnTimer = CFG.OBSTACLES.INVULN_DURATION;
            craft.speed = Math.max(
              CFG.OBSTACLES.MIN_POST_HIT_SPEED,
              craft.speed * CFG.OBSTACLES.SPEED_PENALTY_FACTOR
            );
            state.hull = Math.max(0, state.hull - 1);
            state.collisions += 1;
            updateHullTag();
            if (
              state.level &&
              state.level.maxCollisions !== undefined &&
              state.collisions > state.level.maxCollisions
            ) {
              finishLevel(
                false,
                'Exceeded maximum ' + state.level.maxCollisions + ' collisions allowed.'
              );
              return;
            }
          }
        }

        // Timed level completion check (Urban Breeze 60s, Desert Escape 75s, Thunder Chase 90s, Frozen Fury 120s, Cosmic Overdrive 150s)
        if (state.level && state.level.durationSeconds) {
          state.raceTimeLeft = Math.max(0, state.raceTimeLeft - dt);
          if (state.raceTimeLeft <= 0) {
            if (state.level.targetCrystals) {
              const passed = state.crystalCollections >= state.level.targetCrystals;
              finishLevel(
                passed,
                passed
                  ? 'Collected ' + state.crystalCollections + '/' + state.level.targetCrystals + ' Cosmic Crystals!'
                  : 'Collected ' + state.crystalCollections + '/' + state.level.targetCrystals + ' Cosmic Crystals — needed ' + state.level.targetCrystals + '.'
              );
            } else if (state.level.targetShield) {
              const passed = state.shieldCollections >= state.level.targetShield;
              finishLevel(
                passed,
                passed
                  ? 'Collected ' + state.shieldCollections + '/' + state.level.targetShield + ' Shields!'
                  : 'Collected ' + state.shieldCollections + '/' + state.level.targetShield + ' Shields — needed ' + state.level.targetShield + '.'
              );
            } else if (state.level.targetNitro) {
              const passed = state.nitroActivations >= state.level.targetNitro;
              finishLevel(
                passed,
                passed
                  ? 'Activated ' + state.nitroActivations + '/' + state.level.targetNitro + ' Nitro boosts!'
                  : 'Activated ' + state.nitroActivations + '/' + state.level.targetNitro + ' Nitro boosts — needed ' + state.level.targetNitro + '.'
              );
            } else if (state.level.targetCoins) {
              const passed = state.coins >= state.level.targetCoins;
              finishLevel(
                passed,
                passed
                  ? 'Collected ' + state.coins + '/' + state.level.targetCoins + ' coins!'
                  : 'Collected ' + state.coins + '/' + state.level.targetCoins + ' coins — needed ' + state.level.targetCoins + '.'
              );
            } else {
              finishLevel(true, 'Finished the ' + state.level.durationSeconds + 's race within the collision limit!');
            }
            return;
          }
        }
      } else {
        // Gentle idle showcase glide on Main Menu
        craft.accelerating = false;
        craft.braking = false;
        craft.boundaryHit = 0;
        state.activeWind = {
          active: false,
          id: null,
          type: 'NONE',
          label: 'CALM AIR',
          shortLabel: 'CALM',
          speedAccel: 0,
          maxSpeedBonus: 0,
          lateralForce: 0
        };
        craft.speed += (CFG.WIND.IDLE_SPEED - craft.speed) * Math.min(1, dt * 3.5);
        state.windSpeed = craft.speed;

        const prevX = craft.normX;
        craft.normX = Math.sin(state.worldTime * 0.65) * 0.09;
        craft.steerVel = (craft.normX - prevX) / Math.max(0.001, dt);
        craft.bank = Math.max(-0.14, Math.min(0.14, craft.steerVel * 0.25));

        windManager.update(dt, state.windSpeed * 0.55, renderer.viewHeight);
        state.windZones = windManager.getZones();
      }

      state.scrollDistance += state.windSpeed * dt;

      // Soft passing cloud shadows (normalized coordinates stay accurate on resize)
      for (let i = 0; i < state.cloudShadows.length; i += 1) {
        const c = state.cloudShadows[i];
        c.ny += (state.windSpeed * c.speedFactor * dt) / 960;
        if (c.ny > 1.15) {
          c.ny = -0.15;
          c.nx = 0.08 + Math.random() * 0.84;
        }
      }

      // Downward breeze streaks (normalized coordinates stay responsive on resize)
      for (let i = 0; i < state.streaks.length; i += 1) {
        const s = state.streaks[i];
        s.ny += (Math.max(40, state.windSpeed) * s.speedFactor * 1.45 * dt) / 760;
        if (s.ny > 1.1) {
          s.ny = -0.12;
          s.nx = Math.random();
        }
      }

      // Shift slipstream trail history down the road behind the craft
      const trail = craft.trail;
      for (let i = 0; i < trail.length - 1; i += 1) {
        trail[i].normX = trail[i + 1].normX;
      }
      trail[trail.length - 1].normX = craft.normX;
    }

    const loop = new WindRacer.GameLoop({
      onUpdate: updateSimulation,
      onRender: function () {
        const telemetry = loop.getTelemetry();
        renderer.render(state, telemetry);

        const now = performance.now();
        if (now - lastHudUpdate > 100) {
          dom.hudFps.textContent = String(Math.round(telemetry.fps));
          updateHullTag();
          updateCollectibleHUD();
          updateWindTag();
          updateSpeedTag();
          updateRuntimeTag();
          lastHudUpdate = now;
        }
      }
    });

    // Main Menu buttons
    dom.btnStart.addEventListener('click', startGame);
    dom.btnGarage.addEventListener('click', function () {
      state.cameFromLevels = false;
      openPanel(CFG.PANELS.GARAGE);
    });
    dom.btnHowToPlay.addEventListener('click', function () {
      openPanel(CFG.PANELS.HOW_TO_PLAY);
    });
    dom.btnProgress.addEventListener('click', function () {
      openPanel(CFG.PANELS.PROGRESS);
    });
    dom.btnScoreboard.addEventListener('click', function () {
      openPanel(CFG.PANELS.SCOREBOARD);
    });
    dom.btnExportCsv.addEventListener('click', exportScoreboardCsv);
    dom.btnCloseScoreboard.addEventListener('click', closePanel);
    dom.btnPlayAgainScoreboard.addEventListener('click', function () {
      openPanel(CFG.PANELS.LEVELS);
    });
    dom.scoreboardOverlay.addEventListener('click', function (event) {
      if (event.target === dom.scoreboardOverlay) closePanel();
    });
    dom.btnPlayers.addEventListener('click', function () {
      openPanel(CFG.PANELS.PLAYERS);
    });
    dom.btnHudPilot.addEventListener('click', function () {
      if (state.mode === CFG.STATES.MENU) {
        openPanel(CFG.PANELS.PLAYERS);
      }
    });

    // Level Selection modal
    dom.btnCloseLevels.addEventListener('click', closePanel);
    dom.btnNextToGarage.addEventListener('click', function () {
      state.cameFromLevels = true;
      openPanel(CFG.PANELS.GARAGE);
    });
    dom.levelOverlay.addEventListener('click', function (event) {
      if (event.target === dom.levelOverlay) closePanel();
    });

    // Vehicle Garage modal
    dom.btnCloseGarage.addEventListener('click', function () {
      state.cameFromLevels = false;
      closePanel();
    });
    dom.btnBackToLevels.addEventListener('click', function () {
      state.cameFromLevels = false;
      openPanel(CFG.PANELS.LEVELS);
    });
    dom.btnPlayFromGarage.addEventListener('click', launchActivePlayer);
    dom.garageOverlay.addEventListener('click', function (event) {
      if (event.target === dom.garageOverlay) {
        state.cameFromLevels = false;
        closePanel();
      }
    });

    // Player Registration & Switching modal
    dom.registerForm.addEventListener('submit', handleRegisterSubmit);
    dom.btnClosePlayers.addEventListener('click', closePanel);
    dom.btnPlayFromPlayers.addEventListener('click', startGame);
    dom.playerOverlay.addEventListener('click', function (event) {
      if (event.target === dom.playerOverlay) closePanel();
    });

    // How to Play modal
    dom.btnCloseHowToPlay.addEventListener('click', closePanel);
    dom.btnPlayFromHelp.addEventListener('click', startGame);
    dom.howToPlayOverlay.addEventListener('click', function (event) {
      if (event.target === dom.howToPlayOverlay) closePanel();
    });

    // Player Progress modal
    dom.btnSwitchFromProgress.addEventListener('click', function () {
      openPanel(CFG.PANELS.PLAYERS);
    });
    dom.btnCloseProgress.addEventListener('click', closePanel);
    dom.btnPlayFromProgress.addEventListener('click', startGame);
    dom.btnResetProgress.addEventListener('click', handleResetProgressClick);
    dom.progressOverlay.addEventListener('click', function (event) {
      if (event.target === dom.progressOverlay) closePanel();
    });

    // Results modal
    dom.btnRetryLevel.addEventListener('click', launchActivePlayer);
    dom.btnResultsMenu.addEventListener('click', returnToMainMenu);

    // Gameplay / Pause HUD
    dom.btnFullscreen.addEventListener('click', toggleFullscreen);
    dom.btnPauseFullscreen.addEventListener('click', toggleFullscreen);
    dom.btnPause.addEventListener('click', togglePause);
    dom.btnResume.addEventListener('click', resumeWithCountdown);
    dom.btnRestart.addEventListener('click', launchActivePlayer);
    dom.btnMainMenu.addEventListener('click', returnToMainMenu);

    window.addEventListener('resize', function () {
      renderer.resize();
    });

    window.addEventListener('keydown', function (event) {
      if (event.repeat) return;
      const key = event.key.toLowerCase();
      const targetTag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
      const isInteractive = targetTag === 'button' || targetTag === 'input' || targetTag === 'textarea';

      if (key === 'escape') {
        if (state.mode === CFG.STATES.MENU && state.activePanel !== CFG.PANELS.NONE) {
          event.preventDefault();
          closePanel();
          return;
        }
        if (state.mode !== CFG.STATES.MENU) {
          event.preventDefault();
          togglePause();
        }
      } else if (key === 'enter' || key === ' ') {
        if (isInteractive) return;
        if (state.mode === CFG.STATES.MENU && state.activePanel === CFG.PANELS.NONE) {
          event.preventDefault();
          startGame();
        } else if (state.mode === CFG.STATES.PAUSED) {
          event.preventDefault();
          startGame();
        }
      } else if (key === 'p') {
        if (!isInteractive && state.mode !== CFG.STATES.MENU) {
          event.preventDefault();
          togglePause();
        }
      } else if (key === 'r') {
        if (!isInteractive && state.mode !== CFG.STATES.MENU) {
          event.preventDefault();
          resetGame();
        }
      } else if (key === 'f') {
        if (!isInteractive) {
          event.preventDefault();
          toggleFullscreen();
        }
      } else if (key === 't') {
        if (isInteractive) return;
        toggleDebug();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state.mode === CFG.STATES.PLAYING) {
        setMode(CFG.STATES.PAUSED);
      }
    });

    window.addEventListener('beforeunload', function () {
      commitActiveSession();
    });

    syncUI();
    loop.start();
    console.info('[G0061 Wind Racer] Stage 4 Phase 19 Final Scoreboard initialized cleanly.');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
