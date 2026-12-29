(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});

  /**
   * HTML5 Canvas 2D renderer with DPR scaling and responsive viewport framing.
   * Renders a bright, airy daytime sky backdrop with parallax clouds,
   * wind-tunnel guide rails, wind streaks, glider craft, slipstream ribbon,
   * and an optional frosted-light telemetry panel.
   */
  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.cfg = WindRacer.CONFIG;

      this.viewWidth = this.cfg.LOGICAL_WIDTH;
      this.viewHeight = this.cfg.LOGICAL_HEIGHT;
      this.dpr = 1;
      this.scale = 1;
      this.offsetX = 0;
      this.offsetY = 0;

      this.skyGradient = null;
      this.resize();
    }

    resize() {
      const parent = this.canvas.parentElement;
      const width = parent ? parent.clientWidth : window.innerWidth;
      const height = parent ? parent.clientHeight : window.innerHeight;

      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.viewWidth = Math.max(320, width);
      this.viewHeight = Math.max(240, height);

      this.canvas.width = Math.round(this.viewWidth * this.dpr);
      this.canvas.height = Math.round(this.viewHeight * this.dpr);
      this.canvas.style.width = this.viewWidth + 'px';
      this.canvas.style.height = this.viewHeight + 'px';

      // Cover scaling keeps the canvas filled edge-to-edge without black bars
      const scaleX = this.viewWidth / this.cfg.LOGICAL_WIDTH;
      const scaleY = this.viewHeight / this.cfg.LOGICAL_HEIGHT;
      this.scale = Math.max(scaleX, scaleY);
      this.offsetX = (this.viewWidth - this.cfg.LOGICAL_WIDTH * this.scale) * 0.5;
      this.offsetY = (this.viewHeight - this.cfg.LOGICAL_HEIGHT * this.scale) * 0.5;

      const ctx = this.ctx;
      const g = ctx.createLinearGradient(0, 0, 0, this.viewHeight);
      g.addColorStop(0, this.cfg.COLORS.SKY_TOP);
      g.addColorStop(0.54, this.cfg.COLORS.SKY_MID);
      g.addColorStop(1, this.cfg.COLORS.SKY_HORIZON);
      this.skyGradient = g;
    }

    render(state, telemetry) {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const W = this.cfg.LOGICAL_WIDTH;
      const H = this.cfg.LOGICAL_HEIGHT;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // 1. Bright daytime sky gradient
      ctx.fillStyle = this.skyGradient || this.cfg.COLORS.SKY_MID;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

      // 2. Logical coordinate transform (1280x720)
      ctx.translate(this.offsetX, this.offsetY);
      ctx.scale(this.scale, this.scale);

      this._drawSunAndHaze(ctx, W, H, state);
      this._drawClouds(ctx, state.clouds);
      this._drawDistantRidges(ctx, W, H, state);
      this._drawWindTunnelGrid(ctx, W, H, state);
      this._drawWindStreaks(ctx, state.streaks, state);
      this._drawSlipstream(ctx, state.craft, state);
      this._drawCraft(ctx, state.craft, state);

      if (state.showDebug) {
        this._drawDebugPanel(ctx, state, telemetry);
      }

      ctx.restore();
    }

    _drawSunAndHaze(ctx, W, H, state) {
      const pulse = 0.94 + Math.sin(state.worldTime * 0.85) * 0.06;
      const sunX = W * 0.8;
      const sunY = H * 0.22;

      const rad = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 320 * pulse);
      rad.addColorStop(0, this.cfg.COLORS.SUN_GLOW_CORE);
      rad.addColorStop(0.32, 'rgba(255, 250, 230, 0.34)');
      rad.addColorStop(0.7, this.cfg.COLORS.SUN_GLOW_MID);
      rad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, W, H);

      // Soft glowing sun disc
      ctx.save();
      ctx.fillStyle = 'rgba(255, 252, 238, 0.82)';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Airy lower-horizon mist band
      const haze = ctx.createLinearGradient(0, H * 0.62, 0, H);
      haze.addColorStop(0, 'rgba(255, 255, 255, 0)');
      haze.addColorStop(1, 'rgba(255, 255, 255, 0.65)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, H * 0.62, W, H * 0.38);
    }

    _drawClouds(ctx, clouds) {
      for (let i = 0; i < clouds.length; i += 1) {
        const c = clouds[i];
        ctx.save();

        // Subtle cool underside shadow
        ctx.fillStyle = this.cfg.COLORS.CLOUD_SHADOW;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y + c.ry * 0.24, c.rx * 0.98, c.ry * 0.78, 0, 0, Math.PI * 2);
        ctx.ellipse(c.x - c.rx * 0.42, c.y + c.ry * 0.34, c.rx * 0.58, c.ry * 0.56, 0, 0, Math.PI * 2);
        ctx.ellipse(c.x + c.rx * 0.44, c.y + c.ry * 0.32, c.rx * 0.52, c.ry * 0.54, 0, 0, Math.PI * 2);
        ctx.fill();

        // Bright sunlit cloud puff
        ctx.fillStyle = c.layer === 0 ? this.cfg.COLORS.CLOUD_FAR : this.cfg.COLORS.CLOUD_NEAR;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
        ctx.ellipse(c.x - c.rx * 0.42, c.y + c.ry * 0.14, c.rx * 0.62, c.ry * 0.72, 0, 0, Math.PI * 2);
        ctx.ellipse(c.x + c.rx * 0.46, c.y + c.ry * 0.12, c.rx * 0.56, c.ry * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    _drawDistantRidges(ctx, W, H, state) {
      ctx.save();
      const baseY = H * 0.86;
      const shift = (state.scrollDistance * 0.08) % 640;

      ctx.fillStyle = 'rgba(125, 195, 228, 0.28)';
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = -640; x <= W + 640; x += 160) {
        const px = x - shift;
        const peak = (Math.sin(x * 0.015) * 28 + 38);
        ctx.quadraticCurveTo(px + 80, baseY - peak - 28, px + 160, baseY - peak * 0.35);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawWindTunnelGrid(ctx, W, H, state) {
      ctx.save();
      ctx.strokeStyle = this.cfg.COLORS.GRID_LINE;
      ctx.lineWidth = 1;

      const laneCount = 6;
      for (let i = 1; i < laneCount; i += 1) {
        const y = (H / laneCount) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      const spacing = 160;
      const offset = ((state.scrollDistance * 0.65) % spacing + spacing) % spacing;
      for (let x = W - offset; x >= -spacing; x -= spacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }

      // Crisp horizon glide rail
      const floorY = H * 0.84;
      ctx.strokeStyle = this.cfg.COLORS.HORIZON_LINE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, floorY);
      ctx.lineTo(W, floorY);
      ctx.stroke();

      ctx.strokeStyle = this.cfg.COLORS.HORIZON_TICK;
      ctx.lineWidth = 1.5;
      const tickSpacing = 96;
      const tickOffset = ((state.scrollDistance * 1.45) % tickSpacing + tickSpacing) % tickSpacing;
      for (let x = W - tickOffset; x >= -tickSpacing; x -= tickSpacing) {
        ctx.beginPath();
        ctx.moveTo(x, floorY);
        ctx.lineTo(x - 140, H);
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawWindStreaks(ctx, streaks, state) {
      ctx.save();
      ctx.lineCap = 'round';
      const speedFactor = Math.max(0.35, state.windSpeed / this.cfg.WIND.ACTIVE_SPEED);

      for (let i = 0; i < streaks.length; i += 1) {
        const s = streaks[i];
        const length = s.len * (0.65 + speedFactor * 0.72);
        const alpha = Math.min(0.45, s.alpha * (0.55 + speedFactor * 0.45));
        ctx.strokeStyle =
          i % 2 === 0
            ? 'rgba(255, 255, 255, ' + Math.min(0.75, alpha * 1.8).toFixed(3) + ')'
            : 'rgba(' + this.cfg.COLORS.STREAK_RGB + ', ' + (alpha * 0.6).toFixed(3) + ')';
        ctx.lineWidth = s.width;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + length, s.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawSlipstream(ctx, craft, state) {
      const trail = craft.trail;
      if (!trail || trail.length < 2) return;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const offsets = [-14, 14];
      for (let o = 0; o < offsets.length; o += 1) {
        const oy = offsets[o];
        for (let i = 1; i < trail.length; i += 1) {
          const prev = trail[i - 1];
          const curr = trail[i];
          const t = i / trail.length;
          ctx.strokeStyle =
            o === 0
              ? 'rgba(20, 184, 166, ' + (t * 0.58).toFixed(3) + ')'
              : 'rgba(14, 165, 233, ' + (t * 0.48).toFixed(3) + ')';
          ctx.lineWidth = 1.4 + t * 3.6;
          ctx.beginPath();
          ctx.moveTo(prev.x - 16, prev.y + oy * (0.85 + Math.sin(state.worldTime * 4 + i) * 0.08));
          ctx.lineTo(curr.x - 16, curr.y + oy * (0.85 + Math.sin(state.worldTime * 4 + i) * 0.08));
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawCraft(ctx, craft, state) {
      ctx.save();
      ctx.translate(craft.x, craft.y);
      ctx.rotate(craft.pitch);

      // Soft ambient drop shadow below glider for bright-sky depth
      ctx.fillStyle = 'rgba(12, 74, 110, 0.14)';
      ctx.beginPath();
      ctx.ellipse(2, 28, 34, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Engine tailwind jet plume
      const flicker = 0.85 + Math.sin(state.worldTime * 34) * 0.15;
      const jetLen = (state.mode === this.cfg.STATES.PLAYING ? 62 : 38) * flicker;
      const jetGrad = ctx.createLinearGradient(-22, 0, -22 - jetLen, 0);
      jetGrad.addColorStop(0, 'rgba(245, 158, 11, 0.92)');
      jetGrad.addColorStop(0.45, 'rgba(20, 184, 166, 0.62)');
      jetGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = jetGrad;
      ctx.beginPath();
      ctx.moveTo(-22, -7);
      ctx.lineTo(-22 - jetLen, 0);
      ctx.lineTo(-22, 7);
      ctx.closePath();
      ctx.fill();

      // Rear stabilizer fin
      ctx.fillStyle = this.cfg.COLORS.CRAFT_ACCENT_ALT;
      ctx.strokeStyle = this.cfg.COLORS.CRAFT_OUTLINE;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-18, -4);
      ctx.lineTo(-35, -23);
      ctx.lineTo(-6, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Swept underside wing
      ctx.fillStyle = this.cfg.COLORS.CRAFT_SHADE;
      ctx.beginPath();
      ctx.moveTo(14, 4);
      ctx.lineTo(-20, 21);
      ctx.lineTo(-29, 12);
      ctx.lineTo(-4, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Main white aerodynamic fuselage
      ctx.fillStyle = this.cfg.COLORS.CRAFT_BODY;
      ctx.beginPath();
      ctx.moveTo(47, 2);
      ctx.quadraticCurveTo(22, -16, -24, -10);
      ctx.lineTo(-30, 0);
      ctx.lineTo(-24, 9);
      ctx.quadraticCurveTo(18, 12, 47, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Racing stripe
      ctx.fillStyle = this.cfg.COLORS.CRAFT_ACCENT;
      ctx.beginPath();
      ctx.moveTo(29, 1);
      ctx.lineTo(-24, -1);
      ctx.lineTo(-26, 3);
      ctx.lineTo(20, 4);
      ctx.closePath();
      ctx.fill();

      // Cockpit glass
      ctx.fillStyle = this.cfg.COLORS.CRAFT_COCKPIT;
      ctx.beginPath();
      ctx.moveTo(24, -2);
      ctx.quadraticCurveTo(10, -13, -4, -6);
      ctx.lineTo(6, -1);
      ctx.closePath();
      ctx.fill();

      // Cockpit specular highlight
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(17, -4);
      ctx.quadraticCurveTo(9, -9.5, 0, -5.5);
      ctx.stroke();

      ctx.restore();
    }

    _drawDebugPanel(ctx, state, telemetry) {
      const panelX = 24;
      const panelY = 76;
      const panelW = 256;
      const panelH = 114;

      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.strokeStyle = 'rgba(14, 116, 144, 0.28)';
      ctx.lineWidth = 1.25;
      this._roundRect(ctx, panelX, panelY, panelW, panelH, 14);
      ctx.fill();
      ctx.stroke();

      ctx.font = '800 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillStyle = '#0284c7';
      ctx.fillText(this.cfg.GAME_ID + ' · LOOP TELEMETRY', panelX + 14, panelY + 24);

      ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillStyle = this.cfg.COLORS.HUD_TEXT;
      const lines = [
        'MODE   : ' + state.mode,
        'FPS    : ' + Math.round(telemetry.fps) + '  (' + telemetry.frameTimeMs.toFixed(1) + ' ms)',
        'WIND   : ' + Math.round(state.windSpeed) + ' kt',
        'FRAMES : ' + telemetry.totalFrames
      ];
      for (let i = 0; i < lines.length; i += 1) {
        ctx.fillText(lines[i], panelX + 14, panelY + 46 + i * 18);
      }

      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  }

  WindRacer.Renderer = Renderer;
})(window);
