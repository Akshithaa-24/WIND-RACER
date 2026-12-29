(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});

  /**
   * High-precision requestAnimationFrame game loop with:
   * - Delta time clamping (prevents spiral of death on tab switch)
   * - Fixed-timestep physics accumulator
   * - Smoothed FPS & frame-time telemetry
   * - Clean start / stop / pause / resume lifecycle
   */
  class GameLoop {
    constructor(options) {
      const cfg = WindRacer.CONFIG;
      this.onUpdate = options.onUpdate || function () {};
      this.onRender = options.onRender || function () {};
      this.fixedStep = options.fixedStep || cfg.FIXED_STEP;
      this.maxFrameDt = options.maxFrameDt || cfg.MAX_FRAME_DT;
      this.fpsSmoothing = options.fpsSmoothing || cfg.FPS_SMOOTHING;

      this.rafId = null;
      this.running = false;
      this.paused = false;
      this.lastTimestamp = 0;
      this.accumulator = 0;

      // Telemetry
      this.fps = 60;
      this.frameTimeMs = 16.67;
      this.totalFrames = 0;

      this._tick = this._tick.bind(this);
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.paused = false;
      this.lastTimestamp = performance.now();
      this.accumulator = 0;
      this.rafId = requestAnimationFrame(this._tick);
    }

    stop() {
      if (!this.running) return;
      this.running = false;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    setPaused(isPaused) {
      this.paused = Boolean(isPaused);
      // Reset timestamp on resume so paused duration never leaks into dt
      this.lastTimestamp = performance.now();
      this.accumulator = 0;
    }

    getTelemetry() {
      return {
        fps: this.fps,
        frameTimeMs: this.frameTimeMs,
        totalFrames: this.totalFrames
      };
    }

    _tick(timestamp) {
      if (!this.running) return;

      const rawDtMs = timestamp - this.lastTimestamp;
      this.lastTimestamp = timestamp;

      // Smooth frame timing stats (guard against 0ms delta on first frame)
      if (rawDtMs > 0) {
        const instantFps = Math.min(240, 1000 / rawDtMs);
        this.fps = this.fps + (instantFps - this.fps) * this.fpsSmoothing;
        this.frameTimeMs = this.frameTimeMs + (rawDtMs - this.frameTimeMs) * this.fpsSmoothing;
      }

      const clampedDt = Math.min(this.maxFrameDt, Math.max(0, rawDtMs / 1000));

      // Fixed-step update accumulation
      this.accumulator += clampedDt;
      let steps = 0;
      const maxSteps = 5;
      while (this.accumulator >= this.fixedStep && steps < maxSteps) {
        this.onUpdate(this.fixedStep, this.paused);
        this.accumulator -= this.fixedStep;
        steps += 1;
      }

      const alpha = this.accumulator / this.fixedStep;
      this.onRender(alpha, clampedDt);

      this.totalFrames += 1;
      this.rafId = requestAnimationFrame(this._tick);
    }
  }

  WindRacer.GameLoop = GameLoop;
})(window);
