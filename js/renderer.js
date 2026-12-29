(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});

  /**
   * Responsive HTML5 Canvas 2D renderer for Phase 04 Racing Environment.
   *
   * Layout contract (enforced at every viewport size & aspect ratio):
   * - Total road width = EXACTLY 80% of visible canvas width (CONFIG.ROAD.WIDTH_RATIO)
   * - Left scenic shoulder = 10% canvas width
   * - Right scenic shoulder = 10% canvas width
   * - Zero cropping or black bars on resize (desktop, tablet, mobile)
   */
  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.cfg = WindRacer.CONFIG;

      this.viewWidth = this.cfg.LOGICAL_WIDTH;
      this.viewHeight = this.cfg.LOGICAL_HEIGHT;
      this.dpr = 1;

      this.road = {
        left: 0,
        right: 0,
        width: 0,
        centerX: 0,
        shoulderWidth: 0,
        laneCount: this.cfg.ROAD.LANE_COUNT,
        laneWidth: 0,
        curbWidth: 0
      };

      this.roadGradient = null;
      this.grassGradientLeft = null;
      this.grassGradientRight = null;

      // Deterministic repeating asphalt speckles for crisp motion cues
      this.speckles = this._buildSpeckles(90);

      // Deterministic repeating scenic props along left/right shoulders
      this.propSpacing = 170;
      this.propsPattern = this._buildPropPattern(16);

      this.resize();
    }

    _buildSpeckles(count) {
      const items = [];
      let seed = 48271;
      const rand = function () {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < count; i += 1) {
        items.push({
          nx: rand(), // 0..1 across road width
          ny: rand(), // 0..1 down cycle height
          len: 8 + rand() * 18,
          w: 1 + rand() * 1.4,
          alpha: 0.04 + rand() * 0.06
        });
      }
      return items;
    }

    _buildPropPattern(slots) {
      const pattern = [];
      for (let i = 0; i < slots; i += 1) {
        const leftRoll = (i * 37 + 11) % 10;
        const rightRoll = (i * 53 + 7) % 10;
        pattern.push({
          left: this._classifyProp(leftRoll, i, -1),
          right: this._classifyProp(rightRoll, i, 1)
        });
      }
      return pattern;
    }

    _classifyProp(roll, idx, side) {
      if (roll <= 1) return { kind: 'turbine', offset: 0.5, scale: 0.92 + (idx % 3) * 0.08, side: side };
      if (roll <= 5) return { kind: 'tree', offset: 0.28 + ((idx * 17) % 44) / 100, scale: 0.8 + (idx % 4) * 0.14, side: side };
      if (roll === 6) return { kind: 'lamp', offset: 0.84, scale: 1, side: side };
      if (roll === 7) return { kind: 'pennant', offset: 0.78, scale: 1, side: side };
      return { kind: 'flowers', offset: 0.25 + ((idx * 23) % 50) / 100, scale: 1, side: side };
    }

    getRoadBounds() {
      const r = this.road;
      return {
        left: r.left,
        right: r.right,
        width: r.width,
        centerX: r.centerX,
        shoulderWidth: r.shoulderWidth,
        laneCount: r.laneCount,
        laneWidth: r.laneWidth,
        curbWidth: r.curbWidth,
        getLaneX: function (laneIndex) {
          return r.left + r.laneWidth * (laneIndex + 0.5);
        }
      };
    }

    /**
     * Computes exact responsive vehicle scale and playable horizontal bounds
     * so wingtips always stay strictly inside the 80% road curbs.
     */
    getVehicleMetrics(vehicle) {
      const r = this.road;
      const scale = Math.max(0.68, Math.min(1.18, r.width / 820));
      const edgePad = Math.max(4, Math.min(8, r.width * 0.006));
      const baseHalf =
        vehicle && vehicle.stats && vehicle.stats.halfWidthBase
          ? vehicle.stats.halfWidthBase
          : this.cfg.VEHICLE.CRAFT_HALF_WIDTH_BASE;
      const halfWidth = baseHalf * scale;
      const minX = r.left + r.curbWidth + edgePad + halfWidth;
      const maxX = r.right - r.curbWidth - edgePad - halfWidth;
      const usableHalfW = Math.max(0, (maxX - minX) * 0.5);
      return {
        scale: scale,
        halfWidth: halfWidth,
        minX: minX,
        maxX: maxX,
        centerX: r.centerX,
        usableHalfW: usableHalfW,
        y: this.viewHeight * this.cfg.ROAD.CRAFT_Y_RATIO
      };
    }

    resize() {
      const parent = this.canvas.parentElement;
      const width = parent ? parent.clientWidth : window.innerWidth;
      const height = parent ? parent.clientHeight : window.innerHeight;

      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.viewWidth = Math.max(300, Math.round(width));
      this.viewHeight = Math.max(240, Math.round(height));

      this.canvas.width = Math.round(this.viewWidth * this.dpr);
      this.canvas.height = Math.round(this.viewHeight * this.dpr);
      this.canvas.style.width = this.viewWidth + 'px';
      this.canvas.style.height = this.viewHeight + 'px';

      // Exact 80% road width centered inside viewport
      const roadWidth = this.viewWidth * this.cfg.ROAD.WIDTH_RATIO;
      const shoulderWidth = (this.viewWidth - roadWidth) * 0.5;
      const curbWidth = Math.max(6, Math.min(18, roadWidth * 0.015));

      this.road.width = roadWidth;
      this.road.left = shoulderWidth;
      this.road.right = shoulderWidth + roadWidth;
      this.road.centerX = this.viewWidth * 0.5;
      this.road.shoulderWidth = shoulderWidth;
      this.road.laneCount = this.cfg.ROAD.LANE_COUNT;
      this.road.laneWidth = roadWidth / this.cfg.ROAD.LANE_COUNT;
      this.road.curbWidth = curbWidth;

      this._rebuildGradients();
    }

    _rebuildGradients() {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const r = this.road;

      // Wide crowned road surface gradient
      const rg = ctx.createLinearGradient(r.left, 0, r.right, 0);
      rg.addColorStop(0, this.cfg.COLORS.ROAD_EDGE);
      rg.addColorStop(0.14, this.cfg.COLORS.ROAD_MID);
      rg.addColorStop(0.5, this.cfg.COLORS.ROAD_CENTER);
      rg.addColorStop(0.86, this.cfg.COLORS.ROAD_MID);
      rg.addColorStop(1, this.cfg.COLORS.ROAD_EDGE);
      this.roadGradient = rg;

      // Left sunlit meadow shoulder
      const gl = ctx.createLinearGradient(0, 0, Math.max(1, r.left), 0);
      gl.addColorStop(0, this.cfg.COLORS.GRASS_MID);
      gl.addColorStop(0.8, this.cfg.COLORS.GRASS_LIGHT);
      gl.addColorStop(1, this.cfg.COLORS.SHOULDER_SAND);
      this.grassGradientLeft = gl;

      // Right sunlit meadow shoulder
      const gr = ctx.createLinearGradient(r.right, 0, this.viewWidth, 0);
      gr.addColorStop(0, this.cfg.COLORS.SHOULDER_SAND);
      gr.addColorStop(0.2, this.cfg.COLORS.GRASS_LIGHT);
      gr.addColorStop(1, this.cfg.COLORS.GRASS_MID);
      this.grassGradientRight = gr;
    }

    render(state, telemetry) {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const W = this.viewWidth;
      const H = this.viewHeight;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // 1. Scenic side shoulders (10% each)
      this._drawShoulders(ctx, W, H, state);

      // 2. Wide scrolling road (80% width)
      this._drawRoadSurface(ctx, H, state);
      this._drawCurbsAndGuardrails(ctx, H, state);
      this._drawRoadMarkings(ctx, H, state);
      this._drawWindZones(ctx, H, state);
      this._drawCollectibles(ctx, H, state);
      this._drawObstacles(ctx, H, state);

      // 3. Scenic landmarks anchored inside left & right shoulders
      this._drawRoadsideProps(ctx, H, state);

      // 4. Soft passing cloud shadows & wind streaks for atmospheric depth
      this._drawCloudShadows(ctx, W, H, state);
      this._drawWindStreaks(ctx, W, H, state);

      // 5. Responsive top-down Wind Racer craft & dual slipstream ribbons
      this._drawSlipstreamAndCraft(ctx, H, state);

      // 6. Optional frosted-light telemetry debug panel (D key)
      if (state.showDebug) {
        this._drawDebugPanel(ctx, state, telemetry);
      }

      ctx.restore();
    }

    _drawShoulders(ctx, W, H, state) {
      const r = this.road;
      const bandHeight = 120;
      const scroll = ((state.scrollDistance % (bandHeight * 2)) + bandHeight * 2) % (bandHeight * 2);

      // Base meadow gradients
      ctx.fillStyle = this.grassGradientLeft || this.cfg.COLORS.GRASS_LIGHT;
      ctx.fillRect(0, 0, r.left, H);

      ctx.fillStyle = this.grassGradientRight || this.cfg.COLORS.GRASS_LIGHT;
      ctx.fillRect(r.right, 0, W - r.right, H);

      // Soft scrolling turf mowing stripes for clear speed reading
      ctx.fillStyle = this.cfg.COLORS.GRASS_STRIPE;
      for (let y = -bandHeight * 2 + scroll; y < H + bandHeight; y += bandHeight * 2) {
        ctx.fillRect(0, y, r.left, bandHeight);
        ctx.fillRect(r.right, y, W - r.right, bandHeight);
      }
    }

    _drawRoadSurface(ctx, H, state) {
      const r = this.road;

      // Main 80%-width road body
      ctx.fillStyle = this.roadGradient || this.cfg.COLORS.ROAD_MID;
      ctx.fillRect(r.left, 0, r.width, H);

      // Subtle inner edge shadows under curbs
      const shadowW = Math.min(18, r.width * 0.02);
      ctx.fillStyle = this.cfg.COLORS.CURB_SHADOW;
      ctx.fillRect(r.left, 0, shadowW, H);
      ctx.fillRect(r.right - shadowW, 0, shadowW, H);

      // Scrolling asphalt texture micro-streaks
      const cycleH = Math.max(480, H);
      const offset = ((state.scrollDistance % cycleH) + cycleH) % cycleH;
      ctx.fillStyle = this.cfg.COLORS.ROAD_TEXTURE;
      for (let i = 0; i < this.speckles.length; i += 1) {
        const sp = this.speckles[i];
        const x = r.left + r.curbWidth + sp.nx * (r.width - r.curbWidth * 2);
        const y = ((sp.ny * cycleH + offset) % cycleH) - sp.len;
        ctx.fillRect(x, y, sp.w, sp.len);
      }
    }

    _drawCurbsAndGuardrails(ctx, H, state) {
      const r = this.road;
      const cw = r.curbWidth;
      const seg = this.cfg.ROAD.CURB_SEGMENT;
      const offset = ((state.scrollDistance % (seg * 2)) + seg * 2) % (seg * 2);

      // Crisp alternating cerulean / white racing curbs along outer edges of the 80% road
      const curbSteps = Math.ceil(H / seg) + 2;
      for (let k = -2; k <= curbSteps; k += 1) {
        const y = k * seg + offset;
        const isAccent = (k & 1) === 0;
        ctx.fillStyle = isAccent ? this.cfg.COLORS.CURB_ACCENT : this.cfg.COLORS.CURB_WHITE;
        ctx.fillRect(r.left, y, cw, seg + 0.5);
        ctx.fillRect(r.right - cw, y, cw, seg + 0.5);
      }

      // Subtle metallic safety rail line just outside the curb (if shoulder has room)
      if (r.shoulderWidth >= 18) {
        const railOffset = Math.min(8, r.shoulderWidth * 0.14);
        ctx.fillStyle = this.cfg.COLORS.GUARDRAIL;
        ctx.fillRect(r.left - railOffset - 3, 0, 3, H);
        ctx.fillRect(r.right + railOffset, 0, 3, H);

        // Scrolling rail posts
        const postStep = 96;
        const postScroll = ((state.scrollDistance % postStep) + postStep) % postStep;
        ctx.fillStyle = this.cfg.COLORS.GUARDRAIL_POST;
        for (let y = -postStep + postScroll; y < H + postStep; y += postStep) {
          ctx.fillRect(r.left - railOffset - 5, y, 6, 8);
          ctx.fillRect(r.right + railOffset - 1, y, 6, 8);
        }
      }
    }

    _drawRoadMarkings(ctx, H, state) {
      const r = this.road;
      const cw = r.curbWidth;
      const edgeLineW = Math.max(3, Math.min(6, r.width * 0.0045));
      const dashLen = this.cfg.ROAD.DASH_LENGTH;
      const dashGap = this.cfg.ROAD.DASH_GAP;
      const period = dashLen + dashGap;
      const scrollDash = ((state.scrollDistance % period) + period) % period;

      // Solid white outer edge lines inside the curbs
      ctx.fillStyle = this.cfg.COLORS.ROAD_LINE;
      ctx.fillRect(r.left + cw + 4, 0, edgeLineW, H);
      ctx.fillRect(r.right - cw - 4 - edgeLineW, 0, edgeLineW, H);

      // Periodic faint sector/distance gate strip across the road
      const sectorPeriod = this.cfg.ROAD.SECTOR_INTERVAL;
      const sectorY = ((state.scrollDistance % sectorPeriod) + sectorPeriod) % sectorPeriod - 120;
      if (sectorY > -60 && sectorY < H + 60) {
        const innerLeft = r.left + cw + edgeLineW + 4;
        const innerW = r.width - (cw + edgeLineW + 4) * 2;
        const sq = Math.max(14, Math.min(26, innerW / 32));
        const cols = Math.ceil(innerW / sq);
        ctx.save();
        ctx.globalAlpha = 0.24;
        for (let row = 0; row < 2; row += 1) {
          for (let col = 0; col < cols; col += 1) {
            ctx.fillStyle = (row + col) % 2 === 0 ? '#ffffff' : '#0ea5e9';
            ctx.fillRect(innerLeft + col * sq, sectorY + row * sq, Math.min(sq, innerLeft + innerW - (innerLeft + col * sq)), sq);
          }
        }
        ctx.restore();
      }

      // Dashed lane dividers for 4 crisp racing lanes
      const laneW = r.laneWidth;
      const dashW = Math.max(3, Math.min(6, r.width * 0.004));
      for (let lane = 1; lane < r.laneCount; lane += 1) {
        const lx = r.left + lane * laneW;
        const isCenter = lane === r.laneCount / 2;

        ctx.fillStyle = isCenter ? 'rgba(224, 242, 254, 0.92)' : this.cfg.COLORS.ROAD_DASH;
        for (let y = -period + scrollDash; y < H + period; y += period) {
          ctx.fillRect(lx - dashW * 0.5, y, dashW, dashLen);
        }
      }

      // Subtle painted tailwind chevron arrows scrolling down lanes 1 & 2
      const arrowPeriod = 340;
      const arrowScroll = ((state.scrollDistance % arrowPeriod) + arrowPeriod) % arrowPeriod;
      const arrowW = Math.min(34, laneW * 0.26);
      const arrowH = arrowW * 0.72;
      ctx.save();
      ctx.strokeStyle = this.cfg.COLORS.ROAD_CHEVRON;
      ctx.lineWidth = Math.max(3, arrowW * 0.14);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let lane = 0; lane < r.laneCount; lane += 1) {
        if (lane !== 1 && lane !== 2) continue;
        const cx = r.left + laneW * (lane + 0.5);
        for (let y = -arrowPeriod + arrowScroll; y < H + arrowPeriod; y += arrowPeriod) {
          ctx.beginPath();
          ctx.moveTo(cx - arrowW, y + arrowH);
          ctx.lineTo(cx, y);
          ctx.lineTo(cx + arrowW, y + arrowH);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawWindZones(ctx, H, state) {
      const zones = state.windZones;
      if (!zones || zones.length === 0) return;

      const r = this.road;
      const roadLeft = r.left + r.curbWidth;
      const innerW = Math.max(1, r.width - r.curbWidth * 2);
      const activeId = state.activeWind && state.activeWind.active ? state.activeWind.id : null;

      for (let i = 0; i < zones.length; i += 1) {
        const z = zones[i];
        if (z.y + z.height < -40 || z.y > H + 40) continue;

        const def = z.def;
        const zx = roadLeft + z.xStartNorm * innerW;
        const zw = Math.max(40, (z.xEndNorm - z.xStartNorm) * innerW);
        const zy = z.y;
        const zh = z.height;
        const isActive = activeId === z.id;

        ctx.save();
        this._roundRect(ctx, zx + 3, zy, zw - 6, zh, 14);
        ctx.fillStyle = def.fill;
        ctx.fill();

        // Crisp border glows brighter when player is inside the zone
        ctx.lineWidth = isActive ? 3.5 : 2;
        ctx.strokeStyle = def.border;
        ctx.stroke();

        // Clip animated direction arrows neatly inside the zone bounds
        ctx.clip();

        this._drawZoneArrows(ctx, zx + 3, zy, zw - 6, zh, def, state.worldTime, isActive);

        // Compact colour-coded pill badge at top of zone
        const badgeText = def.label;
        ctx.font = '800 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        const badgeW = Math.min(zw - 20, 128);
        const badgeH = 22;
        const badgeX = zx + (zw - badgeW) * 0.5;
        const badgeY = zy + 10;

        this._roundRect(ctx, badgeX, badgeY, badgeW, badgeH, 11);
        ctx.fillStyle = def.badgeBg;
        ctx.fill();

        ctx.fillStyle = def.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, badgeX + badgeW * 0.5, badgeY + badgeH * 0.5 + 0.5);

        ctx.restore();
      }
    }

    _drawZoneArrows(ctx, x, y, w, h, def, worldTime, isActive) {
      ctx.save();
      ctx.strokeStyle = def.arrow;
      ctx.lineWidth = isActive ? 4.4 : 3.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = isActive ? 0.96 : 0.72;

      const spacingX = Math.max(54, Math.min(96, w / 3));
      const spacingY = 56;
      const anim = worldTime * 115;

      if (def.dirY !== 0) {
        // Vertical arrows (UP for Tailwind, DOWN for Headwind)
        const cols = Math.max(1, Math.floor(w / spacingX));
        const colW = w / cols;
        const size = Math.min(20, colW * 0.28);
        const scroll = ((anim * def.dirY) % spacingY + spacingY) % spacingY;

        for (let c = 0; c < cols; c += 1) {
          const cx = x + colW * (c + 0.5);
          for (let ry = y - spacingY + scroll; ry < y + h + spacingY; ry += spacingY) {
            ctx.beginPath();
            if (def.dirY < 0) {
              // UP chevron (Tailwind)
              ctx.moveTo(cx - size, ry + size * 0.6);
              ctx.lineTo(cx, ry - size * 0.5);
              ctx.lineTo(cx + size, ry + size * 0.6);
            } else {
              // DOWN chevron (Headwind)
              ctx.moveTo(cx - size, ry - size * 0.5);
              ctx.lineTo(cx, ry + size * 0.6);
              ctx.lineTo(cx + size, ry - size * 0.5);
            }
            ctx.stroke();
          }
        }
      } else if (def.dirX !== 0) {
        // Horizontal arrows (LEFT or RIGHT for Crosswinds)
        const rows = Math.max(2, Math.floor((h - 32) / spacingY));
        const rowH = (h - 24) / rows;
        const size = 15;
        const hStep = 64;
        const scroll = ((anim * def.dirX) % hStep + hStep) % hStep;

        for (let rIdx = 0; rIdx < rows; rIdx += 1) {
          const cy = y + 32 + rowH * (rIdx + 0.5);
          for (let rx = x - hStep + scroll; rx < x + w + hStep; rx += hStep) {
            ctx.beginPath();
            if (def.dirX > 0) {
              // RIGHT chevron
              ctx.moveTo(rx - size * 0.5, cy - size * 0.75);
              ctx.lineTo(rx + size * 0.65, cy);
              ctx.lineTo(rx - size * 0.5, cy + size * 0.75);
            } else {
              // LEFT chevron
              ctx.moveTo(rx + size * 0.5, cy - size * 0.75);
              ctx.lineTo(rx - size * 0.65, cy);
              ctx.lineTo(rx + size * 0.5, cy + size * 0.75);
            }
            ctx.stroke();
          }
        }
      }

      ctx.restore();
    }

    _drawCollectibles(ctx, H, state) {
      const items = state.collectibles;
      if (!items || items.length === 0) return;

      const r = this.road;
      const roadLeft = r.left + r.curbWidth;
      const innerW = Math.max(1, r.width - r.curbWidth * 2);

      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.collected || item.y + item.radius < -30 || item.y - item.radius > H + 30) {
          continue;
        }

        const cx = roadLeft + item.xNorm * innerW;
        const cy = item.y;
        const bob = Math.sin(state.worldTime * 5 + item.id) * 2.2;

        ctx.save();
        ctx.translate(cx, cy + bob);

        if (item.kind === 'coin') {
          const spinW = Math.max(0.38, Math.abs(Math.cos(state.worldTime * 4.5 + item.id)));
          ctx.scale(spinW, 1);
          ctx.fillStyle = item.color;
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = item.accent;
          ctx.beginPath();
          ctx.arc(0, 0, item.radius * 0.52, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Power-up orb with crisp badge letter
          ctx.fillStyle = item.accent;
          ctx.beginPath();
          ctx.arc(0, 0, item.radius + 4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = item.color;
          ctx.strokeStyle = '#0f2942';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = '900 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.short, 0, 1);
        }

        ctx.restore();
      }
    }

    _drawObstacles(ctx, H, state) {
      const list = state.obstacles;
      if (!list || list.length === 0) return;

      const r = this.road;
      const roadLeft = r.left + r.curbWidth;
      const innerW = Math.max(1, r.width - r.curbWidth * 2);
      const laneW = innerW / this.cfg.ROAD.LANE_COUNT;

      for (let i = 0; i < list.length; i += 1) {
        const obs = list[i];
        if (obs.y + obs.height < -40 || obs.y - obs.height > H + 40) continue;

        const cx = roadLeft + obs.xNorm * innerW;
        const cy = obs.y;
        const w = Math.max(26, laneW * obs.widthRatio);
        const h = obs.height;

        ctx.save();
        ctx.translate(cx, cy);
        if (obs.hit) {
          ctx.globalAlpha = 0.36;
        }

        // Contact shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
        ctx.beginPath();
        ctx.ellipse(3, 5, w * 0.48, h * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();

        if (obs.kind === 'meteor') {
          // Cratered space meteor with glowing ember core
          ctx.fillStyle = obs.color;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, Math.min(w, h) * 0.46, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = obs.accent;
          ctx.beginPath();
          ctx.arc(-w * 0.1, -h * 0.08, Math.min(w, h) * 0.16, 0, Math.PI * 2);
          ctx.fill();
        } else if (obs.kind === 'laser_gate') {
          // Glowing crimson laser gate
          this._roundRect(ctx, -w * 0.5, -h * 0.36, w, h * 0.72, 4);
          ctx.fillStyle = obs.color;
          ctx.fill();
          ctx.fillStyle = obs.accent;
          ctx.fillRect(-w * 0.44, -3, w * 0.88, 6);
        } else if (obs.kind === 'plasma_barrier') {
          // Electric plasma energy barrier
          this._roundRect(ctx, -w * 0.48, -h * 0.42, w * 0.96, h * 0.84, 8);
          ctx.fillStyle = obs.color;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = obs.accent;
          ctx.stroke();
        } else if (obs.kind === 'ice_block') {
          // Crystalline ice block
          this._roundRect(ctx, -w * 0.46, -h * 0.44, w * 0.92, h * 0.88, 6);
          ctx.fillStyle = obs.color;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#0284c7';
          ctx.stroke();

          ctx.fillStyle = obs.accent;
          ctx.fillRect(-w * 0.3, -h * 0.28, w * 0.35, h * 0.18);
        } else if (obs.kind === 'snow_bank') {
          // Wide snow drift bank
          ctx.fillStyle = obs.color;
          ctx.strokeStyle = obs.accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, w * 0.5, h * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (obs.kind === 'sliding_log') {
          // Timber log across lane
          this._roundRect(ctx, -w * 0.5, -h * 0.42, w, h * 0.84, 6);
          ctx.fillStyle = obs.color;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#292524';
          ctx.stroke();

          ctx.fillStyle = obs.accent;
          ctx.fillRect(-w * 0.36, -3, w * 0.72, 6);
        } else if (obs.kind === 'truck') {
          // Top-down storm cargo truck
          this._roundRect(ctx, -w * 0.44, -h * 0.46, w * 0.88, h * 0.92, 6);
          ctx.fillStyle = obs.color;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#0f172a';
          ctx.stroke();

          // Cab windshield
          ctx.fillStyle = '#0c4a6e';
          ctx.fillRect(-w * 0.34, h * 0.18, w * 0.68, h * 0.18);
          ctx.fillStyle = obs.accent;
          ctx.fillRect(-w * 0.3, -h * 0.36, w * 0.6, h * 0.42);
        } else if (obs.kind === 'puddle') {
          // Reflective storm water puddle
          ctx.fillStyle = 'rgba(2, 132, 199, 0.58)';
          ctx.strokeStyle = '#bae6fd';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(0, 0, w * 0.5, h * 0.44, 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (obs.kind === 'fallen_pole') {
          // Downed utility pole with hazard stripes
          this._roundRect(ctx, -w * 0.5, -h * 0.4, w, h * 0.8, 4);
          ctx.fillStyle = obs.color;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#0f172a';
          ctx.stroke();

          ctx.fillStyle = obs.accent;
          ctx.fillRect(-w * 0.36, -3, w * 0.22, 6);
          ctx.fillRect(w * 0.14, -3, w * 0.22, 6);
        } else if (obs.kind === 'tumbleweed') {
          // Spinning desert tumbleweed
          ctx.rotate(state.worldTime * 4.5 + obs.id);
          ctx.fillStyle = obs.color;
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, Math.min(w, h) * 0.46, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = obs.accent;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-w * 0.28, -h * 0.16);
          ctx.lineTo(w * 0.28, h * 0.16);
          ctx.moveTo(-w * 0.2, h * 0.24);
          ctx.lineTo(w * 0.22, -h * 0.22);
          ctx.stroke();
        } else if (obs.kind === 'sand_patch') {
          // Wide desert sand drift patch
          ctx.fillStyle = 'rgba(217, 119, 6, 0.72)';
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(0, 0, w * 0.5, h * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = obs.accent;
          ctx.beginPath();
          ctx.ellipse(-w * 0.12, -h * 0.08, w * 0.22, h * 0.16, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (obs.kind === 'manhole') {
          // Open / recessed city manhole cover
          ctx.fillStyle = obs.color;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, Math.min(w, h) * 0.46, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = obs.accent;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, Math.min(w, h) * 0.28, 0, Math.PI * 2);
          ctx.stroke();
        } else if (obs.kind === 'buoy' || obs.kind === 'cone' || obs.kind === 'pylon') {
          // Circular hazard marker
          ctx.fillStyle = obs.color;
          ctx.strokeStyle = '#0f2942';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, Math.min(w, h) * 0.46, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = obs.accent;
          ctx.beginPath();
          ctx.arc(0, 0, Math.min(w, h) * 0.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (obs.kind === 'boulder' || obs.kind === 'rock' || obs.kind === 'debris') {
          // Faceted rock / debris
          ctx.fillStyle = obs.color;
          ctx.strokeStyle = '#0f2942';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-w * 0.42, -h * 0.18);
          ctx.lineTo(-w * 0.12, -h * 0.46);
          ctx.lineTo(w * 0.34, -h * 0.32);
          ctx.lineTo(w * 0.44, h * 0.18);
          ctx.lineTo(w * 0.08, h * 0.44);
          ctx.lineTo(-w * 0.36, h * 0.32);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = obs.accent;
          ctx.beginPath();
          ctx.arc(-w * 0.08, -h * 0.1, Math.min(w, h) * 0.12, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Barricade / crate / drone / gate
          this._roundRect(ctx, -w * 0.48, -h * 0.42, w * 0.96, h * 0.84, 8);
          ctx.fillStyle = obs.color;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#0f2942';
          ctx.stroke();

          // Hazard stripe
          ctx.fillStyle = obs.accent;
          ctx.fillRect(-w * 0.36, -4, w * 0.72, 8);
        }

        ctx.restore();
      }
    }

    _drawRoadsideProps(ctx, H, state) {
      const r = this.road;
      if (r.shoulderWidth < 18) return;

      const spacing = this.propSpacing;
      const slots = this.propsPattern.length;
      const baseIndex = Math.floor(state.scrollDistance / spacing);
      const offsetY = state.scrollDistance % spacing;
      const visibleCount = Math.ceil(H / spacing) + 3;
      const shoulderScale = Math.max(0.55, Math.min(1.18, r.shoulderWidth / 95));

      for (let i = -2; i < visibleCount; i += 1) {
        const worldSlot = baseIndex - i;
        const patternIdx = ((worldSlot % slots) + slots) % slots;
        const y = i * spacing + offsetY;
        const entry = this.propsPattern[patternIdx];

        const leftX = entry.left.offset * (r.left - 12);
        const rightX = r.right + 12 + (1 - entry.right.offset) * Math.max(0, r.shoulderWidth - 18);

        this._drawProp(ctx, entry.left, leftX, y, shoulderScale, state);
        this._drawProp(ctx, entry.right, rightX, y, shoulderScale, state);
      }
    }

    _drawProp(ctx, prop, x, y, s, state) {
      const scale = s * prop.scale;
      if (prop.kind === 'tree') {
        this._drawTree(ctx, x, y, scale);
      } else if (prop.kind === 'turbine') {
        this._drawWindTurbine(ctx, x, y, scale, state.worldTime, prop.side);
      } else if (prop.kind === 'lamp') {
        this._drawLampPost(ctx, x, y, scale, prop.side);
      } else if (prop.kind === 'pennant') {
        this._drawWindPennant(ctx, x, y, scale, state.worldTime, prop.side);
      } else {
        this._drawFlowers(ctx, x, y, scale);
      }
    }

    _drawTree(ctx, x, y, scale) {
      const rad = 22 * scale;
      ctx.save();
      ctx.translate(x, y);

      // Soft angled shadow
      ctx.fillStyle = this.cfg.COLORS.TREE_SHADOW;
      ctx.beginPath();
      ctx.ellipse(rad * 0.28, rad * 0.26, rad * 0.96, rad * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();

      // Layered sunlit canopy
      ctx.fillStyle = this.cfg.COLORS.TREE_DARK;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = this.cfg.COLORS.TREE_MID;
      ctx.beginPath();
      ctx.arc(-rad * 0.14, -rad * 0.12, rad * 0.76, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = this.cfg.COLORS.TREE_LIGHT;
      ctx.beginPath();
      ctx.arc(-rad * 0.28, -rad * 0.26, rad * 0.42, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawWindTurbine(ctx, x, y, scale, worldTime, side) {
      const bladeLen = 28 * scale;
      const angle = worldTime * 2.8 + (side > 0 ? 1.1 : 0);

      ctx.save();
      ctx.translate(x, y);

      // Soft base pad & shadow
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.beginPath();
      ctx.arc(0, 0, 9 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = this.cfg.COLORS.TREE_SHADOW;
      ctx.beginPath();
      ctx.ellipse(6 * scale, 6 * scale, 10 * scale, 7 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Spinning 3-blade rotor
      ctx.rotate(angle);
      ctx.fillStyle = this.cfg.COLORS.TURBINE_BLADE;
      ctx.strokeStyle = 'rgba(14, 116, 144, 0.28)';
      ctx.lineWidth = 1;
      for (let b = 0; b < 3; b += 1) {
        ctx.save();
        ctx.rotate((b * Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.moveTo(0, -2.5 * scale);
        ctx.quadraticCurveTo(bladeLen * 0.55, -4.5 * scale, bladeLen, 0);
        ctx.quadraticCurveTo(bladeLen * 0.55, 2.2 * scale, 0, 2.5 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Blue hub cap
      ctx.fillStyle = this.cfg.COLORS.TURBINE_HUB;
      ctx.beginPath();
      ctx.arc(0, 0, 4.5 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawLampPost(ctx, x, y, scale, side) {
      ctx.save();
      ctx.translate(x, y);
      const armDir = side < 0 ? 1 : -1;

      ctx.fillStyle = this.cfg.COLORS.GUARDRAIL_POST;
      ctx.beginPath();
      ctx.arc(0, 0, 4.5 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(armDir * 12 * scale, 0);
      ctx.stroke();

      ctx.fillStyle = '#fef9c3';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(armDir * 12 * scale, 0, 4 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawWindPennant(ctx, x, y, scale, worldTime, side) {
      ctx.save();
      ctx.translate(x, y);
      const sway = Math.sin(worldTime * 7 + y * 0.05) * 4 * scale;

      ctx.fillStyle = side < 0 ? '#0ea5e9' : '#14b8a6';
      ctx.beginPath();
      ctx.moveTo(0, -4 * scale);
      ctx.lineTo(sway - 2 * scale, 18 * scale);
      ctx.lineTo(6 * scale, 2 * scale);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawFlowers(ctx, x, y, scale) {
      ctx.save();
      ctx.translate(x, y);
      const pts = [
        { dx: -7, dy: -4, c: this.cfg.COLORS.FLOWER_A },
        { dx: 5, dy: 4, c: this.cfg.COLORS.FLOWER_B },
        { dx: 2, dy: -9, c: '#ffffff' }
      ];
      for (let i = 0; i < pts.length; i += 1) {
        ctx.fillStyle = pts[i].c;
        ctx.beginPath();
        ctx.arc(pts[i].dx * scale, pts[i].dy * scale, 3.4 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawCloudShadows(ctx, W, H, state) {
      const clouds = state.cloudShadows || [];
      if (clouds.length === 0) return;

      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.075)';
      for (let i = 0; i < clouds.length; i += 1) {
        const c = clouds[i];
        const cx = c.nx * W;
        const cy = c.ny * (H + 260) - 130;
        const rx = c.rx * W;
        const ry = c.ry * H;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, -0.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawWindStreaks(ctx, W, H, state) {
      const streaks = state.streaks || [];
      if (streaks.length === 0) return;

      const speedFactor = Math.max(0.35, state.windSpeed / this.cfg.WIND.ACTIVE_SPEED);
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < streaks.length; i += 1) {
        const s = streaks[i];
        const x = s.nx * W;
        const y = s.ny * H;
        const len = s.len * (0.55 + speedFactor * 0.85);
        const alpha = Math.min(0.42, s.alpha * (0.4 + speedFactor * 0.6));
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + alpha.toFixed(3) + ')';
        ctx.lineWidth = s.width;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + len);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawSlipstreamAndCraft(ctx, H, state) {
      const vehicle =
        state.vehicle ||
        (WindRacer.getVehicleById ? WindRacer.getVehicleById(WindRacer.DEFAULT_VEHICLE_ID) : null);
      const m = this.getVehicleMetrics(vehicle);
      const craft = state.craft;
      const usableHalfW = m.usableHalfW;
      const craftX = m.centerX + craft.normX * usableHalfW;
      const craftY = H * this.cfg.ROAD.CRAFT_Y_RATIO;
      const scale = m.scale;
      const topSpeed = vehicle && vehicle.stats ? vehicle.stats.maxSpeed : this.cfg.VEHICLE.MAX_SPEED;
      const speedNorm = Math.max(0, Math.min(1, craft.speed / topSpeed));
      const colors = vehicle ? vehicle.colors : null;
      const ribA = colors ? colors.ribbonA : 'rgba(20, 184, 166, ';
      const ribB = colors ? colors.ribbonB : 'rgba(56, 189, 248, ';

      // Draw dual aerodynamic wingtip slipstream ribbons trailing down the road
      const trail = craft.trail;
      if (trail && trail.length > 1 && speedNorm > 0.04) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const offsets = [-19 * scale, 19 * scale];
        for (let o = 0; o < offsets.length; o += 1) {
          const ox = offsets[o];
          for (let i = 1; i < trail.length; i += 1) {
            const p0 = trail[i - 1];
            const p1 = trail[i];
            const t = i / trail.length;
            const alpha = t * (0.25 + speedNorm * 0.42);
            const x0 = m.centerX + p0.normX * usableHalfW + ox;
            const x1 = m.centerX + p1.normX * usableHalfW + ox;
            const y0 = craftY + (trail.length - 1 - (i - 1)) * (9 * scale);
            const y1 = craftY + (trail.length - 1 - i) * (9 * scale);

            ctx.strokeStyle = o === 0 ? ribA + alpha.toFixed(3) + ')' : ribB + (alpha * 0.9).toFixed(3) + ')';
            ctx.lineWidth = (1.2 + t * 3.2) * scale;
            ctx.beginPath();
            ctx.moveTo(x0, y0 + 26 * scale);
            ctx.lineTo(x1, y1 + 26 * scale);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Draw subtle curb boundary contact sparks if brushing left/right edge
      if (craft.boundaryHit !== 0 && state.mode === this.cfg.STATES.PLAYING) {
        const edgeX = craft.boundaryHit < 0 ? craftX - m.halfWidth + 2 : craftX + m.halfWidth - 2;
        ctx.save();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.95)';
        ctx.lineCap = 'round';
        for (let s = 0; s < 5; s += 1) {
          const ang = (craft.boundaryHit < 0 ? 0.3 : Math.PI - 0.3) + (Math.sin(state.worldTime * 42 + s * 2.1) * 0.45);
          const len = (10 + ((s * 7) % 14)) * scale;
          ctx.lineWidth = (2.2 - s * 0.25) * scale;
          ctx.beginPath();
          ctx.moveTo(edgeX, craftY + (s - 2) * 5 * scale);
          ctx.lineTo(edgeX + Math.cos(ang) * len, craftY + (s - 2) * 5 * scale + Math.abs(Math.sin(ang)) * len * 1.4 + 6 * scale);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw top-down Wind Racer glider-car pointing straight up the road
      const invulnBlink =
        craft.invulnTimer > 0 && Math.floor(craft.invulnTimer * 16) % 2 === 0;
      ctx.save();
      if (invulnBlink) {
        ctx.globalAlpha = 0.42;
      }
      ctx.translate(craftX, craftY);
      ctx.rotate(craft.bank);
      ctx.scale(scale, scale);

      // Soft contact shadow on road
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.ellipse(6, 10, 26, 44, 0, 0, Math.PI * 2);
      ctx.fill();

      // Active Shield bubble around craft
      if (state.powerUps && state.powerUps.shield > 0 && state.mode === this.cfg.STATES.PLAYING) {
        ctx.save();
        ctx.fillStyle = 'rgba(14, 165, 233, 0.16)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, 44, 56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Subtle active wind aura ring around craft when inside a wind zone
      if (state.activeWind && state.activeWind.active && state.mode === this.cfg.STATES.PLAYING) {
        const zDef = this.cfg.WIND_ZONES.TYPES[state.activeWind.type];
        if (zDef) {
          ctx.save();
          ctx.strokeStyle = zDef.border;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(0, 0, 42 + Math.sin(state.worldTime * 14) * 3, 52, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Rear tailwind boost plume scales with live speed & throttle
      const flicker = 0.85 + Math.sin(state.worldTime * 38) * 0.15;
      const baseJet =
        state.mode === this.cfg.STATES.PLAYING
          ? 12 + speedNorm * 46 + (craft.accelerating ? 26 : 0) - (craft.braking ? 18 : 0)
          : 30;
      const jetLen = Math.max(0, baseJet * flicker);
      if (jetLen > 3) {
        const jetGrad = ctx.createLinearGradient(0, 34, 0, 34 + jetLen);
        jetGrad.addColorStop(0, craft.accelerating ? 'rgba(254, 240, 138, 0.98)' : 'rgba(251, 191, 36, 0.92)');
        jetGrad.addColorStop(0.45, 'rgba(20, 184, 166, 0.68)');
        jetGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = jetGrad;
        ctx.beginPath();
        ctx.moveTo(-9, 34);
        ctx.lineTo(0, 34 + jetLen);
        ctx.lineTo(9, 34);
        ctx.closePath();
        ctx.fill();
      }

      const shape = vehicle ? vehicle.shape : 'gt';
      const c = colors || {
        body: this.cfg.COLORS.CRAFT_BODY,
        wing: this.cfg.COLORS.CRAFT_SHADE,
        accent: this.cfg.COLORS.CRAFT_ACCENT_ALT,
        trim: this.cfg.COLORS.CRAFT_ACCENT,
        cockpit: this.cfg.COLORS.CRAFT_COCKPIT,
        outline: this.cfg.COLORS.CRAFT_OUTLINE
      };

      ctx.strokeStyle = c.outline;
      ctx.lineWidth = 1.8;

      if (shape === 'interceptor') {
        // RED PHANTOM: long needle nose & swept-back interceptor wings
        ctx.fillStyle = c.wing;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(-30, 24);
        ctx.lineTo(-20, 30);
        ctx.lineTo(0, 18);
        ctx.lineTo(20, 30);
        ctx.lineTo(30, 24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.body;
        ctx.beginPath();
        ctx.moveTo(0, -52);
        ctx.lineTo(13, -8);
        ctx.lineTo(11, 34);
        ctx.lineTo(-11, 34);
        ctx.lineTo(-13, -8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.accent;
        ctx.fillRect(-2.5, -42, 5, 72);
      } else if (shape === 'dune_aero') {
        // DESERT PHANTOM: wide delta-wing desert glider
        ctx.fillStyle = c.wing;
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.lineTo(-34, 22);
        ctx.lineTo(-14, 30);
        ctx.lineTo(14, 30);
        ctx.lineTo(34, 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.body;
        ctx.beginPath();
        ctx.moveTo(0, -44);
        ctx.quadraticCurveTo(15, -14, 12, 28);
        ctx.lineTo(-12, 28);
        ctx.quadraticCurveTo(-15, -14, 0, -44);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.trim;
        ctx.fillRect(-3, -30, 6, 54);
      } else if (shape === 'beast') {
        // DESERT BEAST: wide armored hull & twin side pods
        ctx.fillStyle = c.wing;
        ctx.beginPath();
        ctx.rect(-34, -6, 14, 34);
        ctx.rect(20, -6, 14, 34);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.body;
        ctx.beginPath();
        ctx.moveTo(-14, -40);
        ctx.lineTo(14, -40);
        ctx.lineTo(22, -16);
        ctx.lineTo(20, 34);
        ctx.lineTo(-20, 34);
        ctx.lineTo(-22, -16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.accent;
        ctx.fillRect(-5, -34, 10, 62);
      } else if (shape === 'stealth') {
        // SHADOW X: angular faceted stealth dart & split V-tail
        ctx.fillStyle = c.wing;
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.lineTo(-32, 14);
        ctx.lineTo(-24, 34);
        ctx.lineTo(-8, 22);
        ctx.lineTo(8, 22);
        ctx.lineTo(24, 34);
        ctx.lineTo(32, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.body;
        ctx.beginPath();
        ctx.moveTo(0, -48);
        ctx.lineTo(16, -6);
        ctx.lineTo(12, 32);
        ctx.lineTo(-12, 32);
        ctx.lineTo(-16, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.accent;
        ctx.fillRect(-2.5, -34, 5, 62);
      } else if (shape === 'cyber') {
        // CYBER VOLT: split-prong front nose & neon-edged aero blades
        ctx.fillStyle = c.wing;
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(-33, 14);
        ctx.lineTo(-28, 28);
        ctx.lineTo(0, 14);
        ctx.lineTo(28, 28);
        ctx.lineTo(33, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.body;
        ctx.beginPath();
        ctx.moveTo(-8, -46);
        ctx.lineTo(-3, -28);
        ctx.lineTo(3, -28);
        ctx.lineTo(8, -46);
        ctx.lineTo(16, -10);
        ctx.lineTo(12, 34);
        ctx.lineTo(-12, 34);
        ctx.lineTo(-16, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.accent;
        ctx.fillRect(-3.5, -24, 7, 54);
      } else {
        // THUNDER GT (default): sleek curved aero grand tourer
        ctx.fillStyle = c.wing;
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(-32, 18);
        ctx.lineTo(-26, 26);
        ctx.lineTo(0, 14);
        ctx.lineTo(26, 26);
        ctx.lineTo(32, 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.body;
        ctx.beginPath();
        ctx.moveTo(0, -46);
        ctx.quadraticCurveTo(18, -20, 15, 24);
        ctx.lineTo(10, 35);
        ctx.lineTo(-10, 35);
        ctx.lineTo(-15, 24);
        ctx.quadraticCurveTo(-18, -20, 0, -46);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.accent;
        ctx.fillRect(-3.5, -36, 7, 68);
      }

      // Rear spoiler
      ctx.fillStyle = c.trim;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-22, 26, 44, 8, 3) : ctx.rect(-22, 26, 44, 8);
      ctx.fill();
      ctx.stroke();

      // Crisp rear brake lights when braking (S / ArrowDown)
      if (craft.braking && state.mode === this.cfg.STATES.PLAYING) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(-14, 34, 4.2, 0, Math.PI * 2);
        ctx.arc(14, 34, 4.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(239, 68, 68, 0.34)';
        ctx.beginPath();
        ctx.arc(-14, 35, 11, 0, Math.PI * 2);
        ctx.arc(14, 35, 11, 0, Math.PI * 2);
        ctx.fill();
      }

      // Canopy cockpit glass
      ctx.fillStyle = c.cockpit;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.quadraticCurveTo(10, -12, 8, 6);
      ctx.quadraticCurveTo(0, 12, -8, 6);
      ctx.quadraticCurveTo(-10, -12, 0, -24);
      ctx.closePath();
      ctx.fill();

      // Specular glass highlight
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.quadraticCurveTo(0, -19, 4, -12);
      ctx.stroke();

      ctx.restore();
    }

    _drawDebugPanel(ctx, state, telemetry) {
      const panelX = Math.max(16, this.road.left + 14);
      const panelY = 76;
      const panelW = Math.min(296, Math.max(230, this.viewWidth - 32));
      const panelH = 199;
      const roadPct = ((this.road.width / this.viewWidth) * 100).toFixed(0);
      const kmh = Math.round(state.craft.speed * this.cfg.VEHICLE.SPEED_TO_KMH);
      const boundLabel =
        state.craft.boundaryHit < 0 ? 'LEFT CURB' : state.craft.boundaryHit > 0 ? 'RIGHT CURB' : 'CLEAR';
      const windLabel = state.activeWind && state.activeWind.active ? state.activeWind.shortLabel : 'CALM';

      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.strokeStyle = 'rgba(14, 116, 144, 0.30)';
      ctx.lineWidth = 1.25;
      this._roundRect(ctx, panelX, panelY, panelW, panelH, 14);
      ctx.fill();
      ctx.stroke();

      ctx.font = '800 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillStyle = '#0284c7';
      ctx.fillText(this.cfg.GAME_ID + ' · WIND & ROAD TELEMETRY', panelX + 14, panelY + 24);

      ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillStyle = this.cfg.COLORS.HUD_TEXT;
      const lines = [
        'MODE   : ' + state.mode,
        'FPS    : ' + Math.round(telemetry.fps) + '  (' + telemetry.frameTimeMs.toFixed(1) + ' ms)',
        'SPEED  : ' + kmh + ' km/h (' + Math.round(state.craft.speed) + ' px/s)',
        'WIND   : ' + windLabel,
        'STEER  : x=' + state.craft.normX.toFixed(2) + ' vx=' + state.craft.steerVel.toFixed(2),
        'BOUND  : ' + boundLabel,
        'CANVAS : ' + this.viewWidth + ' × ' + this.viewHeight,
        'ROAD   : ' + Math.round(this.road.width) + 'px (' + roadPct + '% width)',
        'FRAMES : ' + telemetry.totalFrames
      ];
      for (let i = 0; i < lines.length; i += 1) {
        ctx.fillText(lines[i], panelX + 14, panelY + 46 + i * 17);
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
