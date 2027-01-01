(function () {
  window.HoboGame = window.HoboGame || {};

  // Dedicated Night Vice Dynamic Lighting Engine
  // Engineered with weighted color blending + strict intensity clamping
  // so overlapping lights (e.g. a 2010 yellow LED streetlamp next to an RGB gamer shop)
  // blend naturally on Big Daddy without ever blowing out or washing out the sprite.
  class LightingEngine {
    constructor() {
      // 2x HiDPI supersampled offscreen buffer so 1920x1080 sprites stay razor-sharp!
      this.resScale = 2;
      this.buffer = document.createElement('canvas');
      this.buffer.width = 768;
      this.buffer.height = 768;
      this.bctx = this.buffer.getContext('2d');
      this.tempLights = []; // Transient flashes (gunfire, fire dash, HYPE aura)
    }

    addTransientLight(x, y, radius, r, g, b, intensity, duration) {
      this.tempLights.push({
        x,
        y,
        radius,
        r,
        g,
        b,
        intensity,
        life: duration,
        maxLife: duration
      });
    }

    update(dt) {
      for (let i = this.tempLights.length - 1; i >= 0; i--) {
        this.tempLights[i].life -= dt;
        if (this.tempLights[i].life <= 0) this.tempLights.splice(i, 1);
      }
    }

    _resolveLightColor(light, time) {
      if (light.type === 'gamer_rgb') {
        // Smooth cycling RGB gamer spill (cyan <-> violet <-> electric blue)
        const phase = time * 1.4 + (light.phase || 0);
        const r = Math.round(90 + Math.sin(phase) * 75);
        const g = Math.round(130 + Math.sin(phase + 2.1) * 95);
        const b = Math.round(235 + Math.cos(phase * 0.7) * 20);
        return { r, g, b };
      }
      return { r: light.r, g: light.g, b: light.b };
    }

    _resolveIntensity(light, time) {
      let mult = 1;
      if (light.flicker) {
        const f = Math.sin(time * 23 + light.x * 0.03) * Math.sin(time * 7.3);
        if (f > 0.88) mult = 0.65;
      } else if (light.pulse) {
        mult = 0.86 + Math.sin(time * 2.8 + (light.phase || 0)) * 0.14;
      }
      return light.intensity * mult;
    }

    // Safely samples all static + dynamic lights at (worldX, worldY)
    // Uses weighted RGB average + strict alpha clamp (<= 0.36) so overlapping lights NEVER overexpose.
    sampleEntityLight(worldX, worldY, levelLights, time) {
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let totalW = 0;
      let dominantDir = 0; // -1 left, +1 right for subtle rim hint
      let maxW = 0;

      const allLights = levelLights ? levelLights.concat(this.tempLights) : this.tempLights;
      for (let i = 0; i < allLights.length; i++) {
        const l = allLights[i];
        const dx = worldX - l.x;
        const dy = (worldY - l.y) * 1.15;
        const dist = Math.hypot(dx, dy);
        if (dist >= l.radius) continue;

        const falloff = 1 - dist / l.radius;
        const lifeFactor = l.maxLife ? Math.max(0, l.life / l.maxLife) : 1;
        const intensity = l.maxLife ? l.intensity * lifeFactor : this._resolveIntensity(l, time);
        const w = falloff * falloff * intensity;
        if (w <= 0.005) continue;

        const col = l.maxLife ? { r: l.r, g: l.g, b: l.b } : this._resolveLightColor(l, time);
        sumR += col.r * w;
        sumG += col.g * w;
        sumB += col.b * w;
        totalW += w;
        if (w > maxW) {
          maxW = w;
          dominantDir = dx >= 0 ? -1 : 1;
        }
      }

      if (totalW <= 0.01) {
        // Subtle cool Vice night shadow when standing far from lamps
        return {
          r: 22,
          g: 18,
          b: 48,
          alpha: 0.17,
          isDark: true,
          dir: 0
        };
      }

      // Soft asymptotic curve: approaches 0.36 max regardless of how many lights overlap!
      const clampedAlpha = 0.36 * (1 - Math.exp(-totalW * 1.25));
      return {
        r: Math.round(sumR / totalW),
        g: Math.round(sumG / totalW),
        b: Math.round(sumB / totalW),
        alpha: clampedAlpha,
        isDark: false,
        dir: dominantDir
      };
    }

    // Draws any sprite with safe dynamic light tinting & optional golden HYPE aura
    drawLitSprite(ctx, img, dx, dy, dw, dh, worldX, worldY, levelLights, time, quality, hitFlash, hypeActive) {
      if (hitFlash) {
        ctx.save();
        ctx.filter = 'brightness(2.2) saturate(1.3)';
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.restore();
        return;
      }

      if (quality === 'low') {
        ctx.drawImage(img, dx, dy, dw, dh);
        return;
      }

      const sample = this.sampleEntityLight(worldX, worldY, levelLights, time);

      // High quality: 2x HiDPI supersampled offscreen masked tinting so light ONLY affects opaque sprite pixels with zero blur!
      if (quality === 'high' && dw <= 360 && dh <= 360) {
        const rs = this.resScale || 2;
        const pad = 2;
        const bw = Math.ceil(dw + pad * 2);
        const bh = Math.ceil(dh + pad * 2);
        const pbw = Math.min(this.buffer.width, bw * rs);
        const pbh = Math.min(this.buffer.height, bh * rs);
        const bctx = this.bctx;

        bctx.setTransform(1, 0, 0, 1, 0, 0);
        bctx.clearRect(0, 0, pbw, pbh);
        bctx.imageSmoothingEnabled = true;
        bctx.imageSmoothingQuality = 'high';

        bctx.globalCompositeOperation = 'source-over';
        bctx.drawImage(img, pad * rs, pad * rs, dw * rs, dh * rs);

        // Apply clamped light color mask ONLY inside sprite silhouette
        bctx.globalCompositeOperation = 'source-atop';
        if (hypeActive) {
          bctx.fillStyle = 'rgba(255, 214, 74, 0.25)';
        } else if (sample.isDark) {
          bctx.fillStyle = `rgba(${sample.r}, ${sample.g}, ${sample.b}, ${sample.alpha.toFixed(3)})`;
        } else {
          // Subtle soft-light/tint blend without washing out crisp cartoon ink outlines
          bctx.fillStyle = `rgba(${sample.r}, ${sample.g}, ${sample.b}, ${(sample.alpha * 0.80).toFixed(3)})`;
        }
        bctx.fillRect(0, 0, pbw, pbh);

        // Subtle directional rim edge from dominant nearby light (LED / gamer RGB)
        if (!sample.isDark && sample.alpha > 0.1) {
          const grad = bctx.createLinearGradient(sample.dir < 0 ? 0 : pbw, 0, sample.dir < 0 ? pbw : 0, 0);
          grad.addColorStop(0, `rgba(${sample.r}, ${sample.g}, ${sample.b}, ${(sample.alpha * 0.48).toFixed(3)})`);
          grad.addColorStop(0.45, 'rgba(0,0,0,0)');
          bctx.fillStyle = grad;
          bctx.fillRect(0, 0, pbw, pbh);
        }

        bctx.globalCompositeOperation = 'source-over';

        if (hypeActive) {
          ctx.save();
          ctx.shadowColor = '#ffd54a';
          ctx.shadowBlur = 16;
          ctx.drawImage(this.buffer, 0, 0, pbw, pbh, dx - pad, dy - pad, bw, bh);
          ctx.restore();
        } else {
          ctx.drawImage(this.buffer, 0, 0, pbw, pbh, dx - pad, dy - pad, bw, bh);
        }
        return;
      }

      // Medium quality fallback: fast draw + subtle ground-tint glow
      ctx.drawImage(img, dx, dy, dw, dh);
    }

    // Draws atmospheric Vice night light pools, 2010 yellow LED cones & neon spills
    drawWorldLighting(ctx, camX, levelLights, time, quality, levelTheme) {
      if (quality === 'low') return;
      const W = 960;
      const H = 540;

      ctx.save();
      // Subtle night tint over the scene (keeps everything crisp & readable)
      const nightTint =
        levelTheme === 'neon_club'
          ? 'rgba(18, 8, 34, 0.24)'
          : levelTheme === 'gamer_lair'
            ? 'rgba(10, 12, 30, 0.26)'
            : 'rgba(12, 10, 26, 0.22)';
      ctx.fillStyle = nightTint;
      ctx.fillRect(0, 0, W, H);

      // Draw volumetric cones & glowing pools in world space using 'screen' (prevents harsh additive clipping!)
      ctx.globalCompositeOperation = 'screen';
      const allLights = levelLights ? levelLights.concat(this.tempLights) : this.tempLights;

      for (let i = 0; i < allLights.length; i++) {
        const l = allLights[i];
        const sx = l.x - camX;
        if (sx < -l.radius - 120 || sx > W + l.radius + 120) continue;

        const col = l.maxLife ? { r: l.r, g: l.g, b: l.b } : this._resolveLightColor(l, time);
        const rawInt = l.maxLife
          ? l.intensity * Math.max(0, l.life / l.maxLife)
          : this._resolveIntensity(l, time);
        // Safe capped pool alpha so crossing cones never turn pure white
        const poolAlpha = Math.min(0.24, rawInt * 0.2);

        if (l.type === 'street_led') {
          // 2010 Warm Yellow LED Streetlamp Volumetric Cone!
          const topY = l.lampY || 86;
          const coneGrad = ctx.createLinearGradient(sx, topY, sx, l.y + 40);
          coneGrad.addColorStop(0, `rgba(${col.r}, ${col.g}, ${col.b}, ${(poolAlpha * 1.15).toFixed(3)})`);
          coneGrad.addColorStop(0.65, `rgba(${col.r}, ${col.g}, ${col.b}, ${(poolAlpha * 0.55).toFixed(3)})`);
          coneGrad.addColorStop(1, 'rgba(0,0,0,0)');

          ctx.fillStyle = coneGrad;
          ctx.beginPath();
          ctx.moveTo(sx - 18, topY);
          ctx.lineTo(sx + 18, topY);
          ctx.lineTo(sx + l.radius * 0.68, l.y + 45);
          ctx.lineTo(sx - l.radius * 0.68, l.y + 45);
          ctx.closePath();
          ctx.fill();

          // Warm ground reflection oval
          const gGrad = ctx.createRadialGradient(sx, l.y, 12, sx, l.y, l.radius * 0.72);
          gGrad.addColorStop(0, `rgba(${col.r}, ${col.g}, ${col.b}, ${(poolAlpha * 0.95).toFixed(3)})`);
          gGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gGrad;
          ctx.beginPath();
          ctx.ellipse(sx, l.y, l.radius * 0.72, 62, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Radial neon / gamer RGB / fire spill
          const radGrad = ctx.createRadialGradient(sx, l.y, 10, sx, l.y, l.radius);
          radGrad.addColorStop(0, `rgba(${col.r}, ${col.g}, ${col.b}, ${poolAlpha.toFixed(3)})`);
          radGrad.addColorStop(0.55, `rgba(${col.r}, ${col.g}, ${col.b}, ${(poolAlpha * 0.42).toFixed(3)})`);
          radGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = radGrad;
          ctx.beginPath();
          ctx.arc(sx, l.y, l.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Soft Vice cinematic vignette on High quality
      if (quality === 'high') {
        ctx.globalCompositeOperation = 'source-over';
        const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.34, W / 2, H / 2, W * 0.68);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(6, 4, 14, 0.42)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
    }
  }

  window.HoboGame.Lighting = new LightingEngine();
})();
