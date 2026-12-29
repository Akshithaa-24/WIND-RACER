(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});
  const CFG = WindRacer.CONFIG;

  function createClouds() {
    const clouds = [];
    for (let i = 0; i < CFG.WIND.CLOUD_COUNT; i += 1) {
      const layer = i < 8 ? 0 : 1;
      clouds.push({
        layer: layer,
        x: Math.random() * CFG.LOGICAL_WIDTH,
        y: layer === 0 ? 70 + Math.random() * 270 : 270 + Math.random() * 290,
        rx: layer === 0 ? 74 + Math.random() * 68 : 98 + Math.random() * 82,
        ry: layer === 0 ? 22 + Math.random() * 18 : 29 + Math.random() * 22,
        speedFactor: layer === 0 ? 0.14 + Math.random() * 0.08 : 0.28 + Math.random() * 0.14
      });
    }
    return clouds;
  }

  function createStreaks() {
    const streaks = [];
    for (let i = 0; i < CFG.WIND.STREAK_COUNT; i += 1) {
      streaks.push({
        x: Math.random() * CFG.LOGICAL_WIDTH,
        y: Math.random() * CFG.LOGICAL_HEIGHT,
        len: 44 + Math.random() * 98,
        speedFactor: 0.7 + Math.random() * 1.15,
        alpha: 0.16 + Math.random() * 0.34,
        width: 1.2 + Math.random() * 1.8
      });
    }
    return streaks;
  }

  function createInitialState() {
    const startX = CFG.LOGICAL_WIDTH * 0.24;
    const startY = CFG.LOGICAL_HEIGHT * 0.48;
    const trail = [];
    for (let i = 0; i < CFG.WIND.RIBBON_SEGMENTS; i += 1) {
      trail.push({
        x: startX - (CFG.WIND.RIBBON_SEGMENTS - i) * 14,
        y: startY
      });
    }

    return {
      mode: CFG.STATES.MENU,
      activePanel: CFG.PANELS.NONE,
      worldTime: 0,
      runTime: 0,
      sessionDistance: 0,
      scrollDistance: 0,
      windSpeed: CFG.WIND.IDLE_SPEED,
      showDebug: false,
      clouds: createClouds(),
      streaks: createStreaks(),
      craft: {
        baseX: startX,
        baseY: startY,
        x: startX,
        y: startY,
        pitch: 0,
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
      howToPlayOverlay: document.getElementById('howToPlayOverlay'),
      progressOverlay: document.getElementById('progressOverlay'),
      pauseOverlay: document.getElementById('pauseOverlay'),
      hudBottom: document.getElementById('hudBottom'),
      hudState: document.getElementById('hudState'),
      hudFps: document.getElementById('hudFps'),
      runtimeTag: document.getElementById('runtimeTag'),
      menuRankSummary: document.getElementById('menuRankSummary'),

      btnStart: document.getElementById('btnStart'),
      btnHowToPlay: document.getElementById('btnHowToPlay'),
      btnProgress: document.getElementById('btnProgress'),
      btnPause: document.getElementById('btnPause'),

      btnCloseHowToPlay: document.getElementById('btnCloseHowToPlay'),
      btnPlayFromHelp: document.getElementById('btnPlayFromHelp'),

      btnCloseProgress: document.getElementById('btnCloseProgress'),
      btnPlayFromProgress: document.getElementById('btnPlayFromProgress'),
      btnResetProgress: document.getElementById('btnResetProgress'),

      btnResume: document.getElementById('btnResume'),
      btnMainMenu: document.getElementById('btnMainMenu'),
      btnReset: document.getElementById('btnReset'),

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
    const progress = new WindRacer.ProgressStore();
    let lastHudUpdate = 0;
    let confirmResetArmed = false;

    function clearResetConfirm() {
      confirmResetArmed = false;
      if (dom.btnResetProgress) {
        dom.btnResetProgress.classList.remove('confirming');
        dom.btnResetProgress.textContent = 'RESET STATS';
      }
    }

    function commitActiveSession() {
      if (state.runTime > 0 || state.sessionDistance > 0) {
        progress.commitSession(state.runTime, state.sessionDistance);
        state.runTime = 0;
        state.sessionDistance = 0;
      }
    }

    function updateProgressUI() {
      const data = progress.get();
      const rank = progress.getRankInfo(state.sessionDistance);

      if (dom.menuRankSummary) {
        dom.menuRankSummary.textContent = 'Pilot Rank: ' + rank.name;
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
      const showHelp = isMenu && state.activePanel === CFG.PANELS.HOW_TO_PLAY;
      const showProgress = isMenu && state.activePanel === CFG.PANELS.PROGRESS;

      dom.menuOverlay.classList.toggle('hidden', !showMainMenu);
      dom.howToPlayOverlay.classList.toggle('hidden', !showHelp);
      dom.progressOverlay.classList.toggle('hidden', !showProgress);
      dom.pauseOverlay.classList.toggle('hidden', !isPaused);
      dom.hudBottom.classList.toggle('hidden', isMenu);

      dom.hudState.textContent = isMenu ? 'READY' : isPlaying ? 'ACTIVE' : 'PAUSED';
      dom.btnPause.disabled = isMenu;
      dom.btnPause.textContent = isPaused ? 'RESUME' : 'PAUSE';

      updateProgressUI();
      updateRuntimeTag();
    }

    function openPanel(panel) {
      if (state.mode !== CFG.STATES.MENU) return;
      clearResetConfirm();
      state.activePanel = panel;
      syncUI();
    }

    function closePanel() {
      if (state.activePanel === CFG.PANELS.NONE) return;
      clearResetConfirm();
      state.activePanel = CFG.PANELS.NONE;
      syncUI();
    }

    function setMode(nextMode) {
      state.mode = nextMode;
      if (nextMode !== CFG.STATES.MENU) {
        state.activePanel = CFG.PANELS.NONE;
      }
      loop.setPaused(nextMode === CFG.STATES.PAUSED);
      syncUI();
    }

    function startGame() {
      clearResetConfirm();
      if (state.mode === CFG.STATES.MENU) {
        progress.recordLaunch();
        setMode(CFG.STATES.PLAYING);
      } else if (state.mode === CFG.STATES.PAUSED) {
        setMode(CFG.STATES.PLAYING);
      }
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
      if (!confirmResetArmed) {
        confirmResetArmed = true;
        dom.btnResetProgress.classList.add('confirming');
        dom.btnResetProgress.textContent = 'CONFIRM RESET?';
        return;
      }
      progress.reset();
      clearResetConfirm();
      updateProgressUI();
    }

    function toggleDebug() {
      state.showDebug = !state.showDebug;
      if (state.showDebug) {
        progress.recordTelemetryCheck();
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

      // Update parallax clouds
      for (let i = 0; i < state.clouds.length; i += 1) {
        const c = state.clouds[i];
        c.x -= state.windSpeed * c.speedFactor * dt;
        if (c.x + c.rx * 1.4 < 0) {
          c.x = CFG.LOGICAL_WIDTH + c.rx * 1.4;
        }
      }

      // Update wind streaks
      for (let i = 0; i < state.streaks.length; i += 1) {
        const s = state.streaks[i];
        s.x -= state.windSpeed * s.speedFactor * 2.15 * dt;
        if (s.x + s.len * 1.8 < 0) {
          s.x = CFG.LOGICAL_WIDTH + Math.random() * 140;
          s.y = Math.random() * CFG.LOGICAL_HEIGHT;
        }
      }

      // Animate glider gently in airflow
      const bobAmp = state.mode === CFG.STATES.PLAYING ? 18 : 11;
      const bobFreq = state.mode === CFG.STATES.PLAYING ? 2.4 : 1.3;
      const prevY = state.craft.y;
      state.craft.x =
        state.craft.baseX +
        (state.mode === CFG.STATES.PLAYING ? 140 : 0) +
        Math.sin(state.worldTime * 0.9) * 10;
      state.craft.y = state.craft.baseY + Math.sin(state.worldTime * bobFreq) * bobAmp;
      const dy = state.craft.y - prevY;
      state.craft.pitch = Math.max(-0.22, Math.min(0.22, dy * 0.08));

      // Shift slipstream trail leftwards to match live wind speed
      const trail = state.craft.trail;
      const stepBack = Math.max(8, state.windSpeed * dt * 1.8);
      for (let i = 0; i < trail.length - 1; i += 1) {
        trail[i].x = trail[i + 1].x - stepBack;
        trail[i].y = trail[i + 1].y;
      }
      trail[trail.length - 1].x = state.craft.x;
      trail[trail.length - 1].y = state.craft.y;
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

    // How to Play modal buttons
    dom.btnCloseHowToPlay.addEventListener('click', closePanel);
    dom.btnPlayFromHelp.addEventListener('click', startGame);
    dom.howToPlayOverlay.addEventListener('click', function (event) {
      if (event.target === dom.howToPlayOverlay) closePanel();
    });

    // Player Progress modal buttons
    dom.btnCloseProgress.addEventListener('click', closePanel);
    dom.btnPlayFromProgress.addEventListener('click', startGame);
    dom.btnResetProgress.addEventListener('click', handleResetProgressClick);
    dom.progressOverlay.addEventListener('click', function (event) {
      if (event.target === dom.progressOverlay) closePanel();
    });

    // Gameplay / Pause HUD buttons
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
      const onButton = targetTag === 'button';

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
        if (onButton) return;
        if (state.mode === CFG.STATES.MENU && state.activePanel === CFG.PANELS.NONE) {
          event.preventDefault();
          startGame();
        } else if (state.mode === CFG.STATES.PAUSED) {
          event.preventDefault();
          startGame();
        }
      } else if (key === 'p') {
        if (state.mode !== CFG.STATES.MENU) {
          event.preventDefault();
          togglePause();
        }
      } else if (key === 'r') {
        if (state.mode !== CFG.STATES.MENU) {
          event.preventDefault();
          resetGame();
        }
      } else if (key === 'd') {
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
    console.info('[G0061 Wind Racer] Stage 1 Phase 02 Main Menu initialized cleanly.');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
