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
      worldTime: 0,
      runTime: 0,
      sessionDistance: 0,
      scrollDistance: 0,
      windSpeed: CFG.WIND.IDLE_SPEED,
      showDebug: false,
      cloudShadows: createCloudShadows(),
      streaks: createStreaks(),
      craft: {
        normX: 0,
        bank: 0,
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
      playerOverlay: document.getElementById('playerOverlay'),
      howToPlayOverlay: document.getElementById('howToPlayOverlay'),
      progressOverlay: document.getElementById('progressOverlay'),
      pauseOverlay: document.getElementById('pauseOverlay'),
      hudBottom: document.getElementById('hudBottom'),
      hudPilot: document.getElementById('hudPilot'),
      btnHudPilot: document.getElementById('btnHudPilot'),
      hudState: document.getElementById('hudState'),
      hudFps: document.getElementById('hudFps'),
      runtimeTag: document.getElementById('runtimeTag'),
      menuRankSummary: document.getElementById('menuRankSummary'),
      menuStatusDot: document.getElementById('menuStatusDot'),

      btnStart: document.getElementById('btnStart'),
      btnHowToPlay: document.getElementById('btnHowToPlay'),
      btnProgress: document.getElementById('btnProgress'),
      btnPlayers: document.getElementById('btnPlayers'),
      btnPause: document.getElementById('btnPause'),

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

      // Pause modal
      btnResume: document.getElementById('btnResume'),
      btnMainMenu: document.getElementById('btnMainMenu'),
      btnReset: document.getElementById('btnReset'),

      // Progress fields
      progRankName: document.getElementById('progRankName'),
      progRankNext: document.getElementById('progRankNext'),
      progRankBar: document.getElementById('progRankBar'),
      progRuns: document.getElementById('progRuns'),
      progBestTime: document.getElementById('progBestTime'),
      progTotalTime: document.getElementById('progTotalTime'),
      progDistance: document.getElementById('progDistance'),
      progBadges: document.getElementById('progBadges')
    };

    const state = createInitialState();
    const renderer = new WindRacer.Renderer(canvas);
    const profiles = new WindRacer.ProfileStore();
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
      if (dom.progBestTime) dom.progBestTime.textContent = formatElapsed(data.bestRunTime);
      if (dom.progTotalTime) dom.progTotalTime.textContent = formatElapsed(data.totalFlightTime);
      if (dom.progDistance) dom.progDistance.textContent = formatDistance(data.totalDistance);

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

    function updateRuntimeTag() {
      dom.runtimeTag.textContent =
        'LOOP: ' +
        (state.mode === CFG.STATES.PAUSED ? 'PAUSED' : 'ACTIVE') +
        ' · ' +
        formatElapsed(state.runTime);
    }

    function syncUI() {
      const isMenu = state.mode === CFG.STATES.MENU;
      const isPlaying = state.mode === CFG.STATES.PLAYING;
      const isPaused = state.mode === CFG.STATES.PAUSED;
      const showMainMenu = isMenu && state.activePanel === CFG.PANELS.NONE;
      const showPlayers = isMenu && state.activePanel === CFG.PANELS.PLAYERS;
      const showHelp = isMenu && state.activePanel === CFG.PANELS.HOW_TO_PLAY;
      const showProgress = isMenu && state.activePanel === CFG.PANELS.PROGRESS;

      dom.menuOverlay.classList.toggle('hidden', !showMainMenu);
      dom.playerOverlay.classList.toggle('hidden', !showPlayers);
      dom.howToPlayOverlay.classList.toggle('hidden', !showHelp);
      dom.progressOverlay.classList.toggle('hidden', !showProgress);
      dom.pauseOverlay.classList.toggle('hidden', !isPaused);
      dom.hudBottom.classList.toggle('hidden', isMenu);

      dom.hudState.textContent = isMenu ? 'READY' : isPlaying ? 'ACTIVE' : 'PAUSED';
      dom.btnPause.disabled = isMenu;
      dom.btnPause.textContent = isPaused ? 'RESUME' : 'PAUSE';
      dom.btnHudPilot.disabled = !isMenu;

      updateProgressUI();
      if (showPlayers) {
        renderProfileList();
      }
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
      loop.setPaused(nextMode === CFG.STATES.PAUSED);
      syncUI();
    }

    function launchActivePlayer() {
      clearResetConfirm();
      pendingDeleteId = null;
      profiles.recordLaunch();
      setMode(CFG.STATES.PLAYING);
    }

    function startGame() {
      if (state.mode === CFG.STATES.PAUSED) {
        setMode(CFG.STATES.PLAYING);
        return;
      }
      if (!profiles.getActivePlayer()) {
        openPanel(CFG.PANELS.PLAYERS, { launchAfterRegister: true });
        return;
      }
      launchActivePlayer();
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
      if (state.mode === CFG.STATES.PLAYING) {
        setMode(CFG.STATES.PAUSED);
      } else if (state.mode === CFG.STATES.PAUSED) {
        setMode(CFG.STATES.PLAYING);
      }
    }

    function resetGame() {
      commitActiveSession();
      clearResetConfirm();
      pendingDeleteId = null;
      const showDebug = state.showDebug;
      const fresh = createInitialState();
      fresh.showDebug = showDebug;
      Object.assign(state, fresh);
      lastHudUpdate = 0;
      loop.setPaused(false);
      syncUI();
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

      const targetWind =
        state.mode === CFG.STATES.PLAYING ? CFG.WIND.ACTIVE_SPEED : CFG.WIND.IDLE_SPEED;
      state.windSpeed += (targetWind - state.windSpeed) * Math.min(1, dt * 3.5);

      state.worldTime += dt;
      if (state.mode === CFG.STATES.PLAYING) {
        state.runTime += dt;
        state.sessionDistance += state.windSpeed * dt * 0.08;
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
        s.ny += (state.windSpeed * s.speedFactor * 1.45 * dt) / 760;
        if (s.ny > 1.1) {
          s.ny = -0.12;
          s.nx = Math.random();
        }
      }

      // Gentle cruising sway inside the wide 80% road (normalized -1..1 so resize never clips!)
      const swayAmp = state.mode === CFG.STATES.PLAYING ? 0.16 : 0.09;
      const swayFreq = state.mode === CFG.STATES.PLAYING ? 1.15 : 0.65;
      const prevX = state.craft.normX;
      state.craft.normX = Math.sin(state.worldTime * swayFreq) * swayAmp;
      const dx = state.craft.normX - prevX;
      state.craft.bank = Math.max(-0.14, Math.min(0.14, dx * 18));

      // Shift slipstream trail history down the road behind the craft
      const trail = state.craft.trail;
      for (let i = 0; i < trail.length - 1; i += 1) {
        trail[i].normX = trail[i + 1].normX;
      }
      trail[trail.length - 1].normX = state.craft.normX;
    }

    const loop = new WindRacer.GameLoop({
      onUpdate: updateSimulation,
      onRender: function () {
        const telemetry = loop.getTelemetry();
        renderer.render(state, telemetry);

        const now = performance.now();
        if (now - lastHudUpdate > 120) {
          dom.hudFps.textContent = String(Math.round(telemetry.fps));
          updateRuntimeTag();
          lastHudUpdate = now;
        }
      }
    });

    // Main Menu buttons
    dom.btnStart.addEventListener('click', startGame);
    dom.btnHowToPlay.addEventListener('click', function () {
      openPanel(CFG.PANELS.HOW_TO_PLAY);
    });
    dom.btnProgress.addEventListener('click', function () {
      openPanel(CFG.PANELS.PROGRESS);
    });
    dom.btnPlayers.addEventListener('click', function () {
      openPanel(CFG.PANELS.PLAYERS);
    });
    dom.btnHudPilot.addEventListener('click', function () {
      if (state.mode === CFG.STATES.MENU) {
        openPanel(CFG.PANELS.PLAYERS);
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

    // Gameplay / Pause HUD
    dom.btnPause.addEventListener('click', togglePause);
    dom.btnResume.addEventListener('click', startGame);
    dom.btnMainMenu.addEventListener('click', returnToMainMenu);
    dom.btnReset.addEventListener('click', resetGame);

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
      } else if (key === 'd') {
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
    console.info('[G0061 Wind Racer] Stage 1 Phase 04 Racing Environment initialized cleanly.');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
