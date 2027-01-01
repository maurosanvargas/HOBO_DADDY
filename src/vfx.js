(function () {
  window.HoboGame = window.HoboGame || {};

  // ============================================================================
  // MULTI-LAYER PROCEDURAL 2D ARCADE VFX ENGINE (Zero PNGs — Pure Canvas Layers!)
  // ============================================================================
  // Every combo attack is built from 4-6 artistically stacked visual layers:
  //   Layer 1: Ground contact decals / shadows / pressure rings
  //   Layer 2: Deep atmospheric back-plumes, trails, or acoustic distortion waves
  //   Layer 3: Organic oscillating mid-body geometry with bold comic ink outlines
  //   Layer 4: Translucent inner gradients, swirling vortices & kinetic cores
  //   Layer 5: Glossy wet specular highlights, bubbles, stink tendrils & chunks
  //   Layer 6: Foreground shock-cones, spray droplets & reactive impact bursts
  // ============================================================================

  const INK = '#120a1c';

  class MultiLayerVFX {
    constructor() {
      this.decals = [];      // Ground-plane puddles, craters, slime splats (drawn UNDER entities)
      this.bursts = [];      // Layered foreground shockwaves, belly rings, launch pops, splats
      this.screenFlash = null; // Optional brief tinted radial screen pulse
    }

    clear() {
      this.decals.length = 0;
      this.bursts.length = 0;
      this.screenFlash = null;
    }

    // Spawn a ground-level decal (puke_puddle, slime_splat, belly_crater, fart_ring)
    spawnDecal(kind, x, y, opts = {}) {
      if (this.decals.length > 28) this.decals.shift();
      const dur = opts.duration || (kind === 'belly_crater' ? 4.2 : kind === 'puke_puddle' ? 3.8 : 2.6);
      this.decals.push({
        kind,
        x,
        y,
        facing: opts.facing || 1,
        radius: opts.radius || 46,
        seed: Math.random() * 100,
        life: dur,
        maxLife: dur
      });
    }

    // Spawn a multi-layer foreground burst (belly_wave, spit_launch, slime_splat_air, fart_blast, burp_blast, puke_crown, hit_slash, boss_slam)
    spawnBurst(kind, x, y, z = 40, opts = {}) {
      if (this.bursts.length > 42) this.bursts.shift();
      const dur = opts.duration || (kind === 'belly_wave' ? 0.56 : kind === 'fart_blast' ? 0.45 : 0.34);
      this.bursts.push({
        kind,
        x,
        y,
        z,
        facing: opts.facing || 1,
        color: opts.color || '#a8ff3e',
        scale: opts.scale || 1,
        seed: Math.random() * 100,
        life: dur,
        maxLife: dur
      });
    }

    triggerScreenFlash(color, alpha = 0.28, duration = 0.24) {
      this.screenFlash = { color, alpha, life: duration, maxLife: duration };
    }

    update(dt) {
      for (let i = this.decals.length - 1; i >= 0; i--) {
        this.decals[i].life -= dt;
        if (this.decals[i].life <= 0) this.decals.splice(i, 1);
      }
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        this.bursts[i].life -= dt;
        if (this.bursts[i].life <= 0) this.bursts.splice(i, 1);
      }
      if (this.screenFlash) {
        this.screenFlash.life -= dt;
        if (this.screenFlash.life <= 0) this.screenFlash = null;
      }
    }

    // =========================================================================
    // PASS 1: GROUND DECALS (drawn on walkable floor BEFORE characters)
    // =========================================================================
    drawGroundDecals(ctx, time) {
      for (let i = 0; i < this.decals.length; i++) {
        const d = this.decals[i];
        const fadeIn = Math.min(1, (d.maxLife - d.life) / 0.16);
        const fadeOut = Math.min(1, d.life / 0.75);
        const alpha = fadeIn * fadeOut;

        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.globalAlpha = alpha;

        if (d.kind === 'belly_crater') {
          this._drawBellyCraterDecal(ctx, d, time);
        } else if (d.kind === 'puke_puddle') {
          this._drawPukePuddleDecal(ctx, d, time);
        } else if (d.kind === 'slime_splat') {
          this._drawSlimeSplatDecal(ctx, d, time);
        } else if (d.kind === 'fart_ring') {
          this._drawFartGroundMist(ctx, d, time);
        }
        ctx.restore();
      }
    }

    _drawBellyCraterDecal(ctx, d, time) {
      const r = d.radius;
      // Layer 1: Dark impact depression shadow
      const depGrad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
      depGrad.addColorStop(0, 'rgba(10, 6, 18, 0.72)');
      depGrad.addColorStop(0.65, 'rgba(26, 16, 36, 0.35)');
      depGrad.addColorStop(1, 'rgba(26, 16, 36, 0)');
      ctx.fillStyle = depGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.25, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      // Layer 2: Radiating jagged asphalt fissure cracks
      ctx.strokeStyle = '#0a0612';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let k = 0; k < 9; k++) {
        const ang = (k / 9) * Math.PI * 2 + (d.seed % 1.2);
        const len = r * (0.72 + ((k * 37) % 10) * 0.045);
        const midX = Math.cos(ang + 0.12) * len * 0.52;
        const midY = Math.sin(ang + 0.12) * len * 0.19;
        const endX = Math.cos(ang) * len;
        const endY = Math.sin(ang) * len * 0.34;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(midX, midY);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        // Layer 3: Subtle warm rim highlight along crack lip
        ctx.strokeStyle = 'rgba(255, 195, 95, 0.38)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(midX, midY - 1.2);
        ctx.lineTo(endX, endY - 1.2);
        ctx.stroke();
        ctx.strokeStyle = '#0a0612';
        ctx.lineWidth = 2.8;
      }

      // Layer 4: Inner hot ember glow fading quickly right after slam
      const age = d.maxLife - d.life;
      if (age < 0.7) {
        const glowA = (1 - age / 0.7) * 0.55;
        ctx.fillStyle = `rgba(255, 155, 36, ${glowA.toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.65, r * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawPukePuddleDecal(ctx, d, time) {
      const r = d.radius;
      // Layer 1: Dark acid stain under-shadow
      ctx.fillStyle = 'rgba(18, 46, 8, 0.68)';
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const wobble = 1 + Math.sin(a * 4 + d.seed) * 0.16 + Math.cos(a * 3 - d.seed) * 0.1;
        const px = Math.cos(a) * r * 1.45 * wobble;
        const py = Math.sin(a) * r * 0.36 * wobble;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      // Layer 2: Rich toxic emerald puddle body with dark ink edge
      const pGrad = ctx.createRadialGradient(-r * 0.2, -3, 4, 0, 0, r * 1.35);
      pGrad.addColorStop(0, '#c8ff42');
      pGrad.addColorStop(0.55, '#68d924');
      pGrad.addColorStop(1, '#2a6b10');
      ctx.fillStyle = pGrad;
      ctx.strokeStyle = '#183d08';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const wobble = 1 + Math.sin(a * 4 + d.seed + time * 1.8) * 0.12 + Math.cos(a * 5 + d.seed) * 0.08;
        const px = Math.cos(a) * r * 1.32 * wobble;
        const py = Math.sin(a) * r * 0.31 * wobble;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Layer 3: Glossy wet specular crescent on surface
      ctx.fillStyle = 'rgba(245, 255, 196, 0.52)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.28, -r * 0.08, r * 0.45, r * 0.075, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Layer 4: Live sizzling & popping acid bubbles + rising vapor wisps!
      for (let b = 0; b < 6; b++) {
        const phase = (time * 1.8 + d.seed + b * 0.37) % 1;
        const bx = Math.cos(b * 2.1 + d.seed) * r * 0.85;
        const by = Math.sin(b * 1.7 + d.seed) * r * 0.16;
        const br = 2.5 + phase * 5.2;
        if (phase < 0.82) {
          ctx.fillStyle = '#dfff6e';
          ctx.strokeStyle = '#1f4d0a';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(bx, by - phase * 6, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(bx - br * 0.32, by - phase * 6 - br * 0.32, br * 0.28, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Pop ring
          ctx.strokeStyle = 'rgba(220, 255, 120, 0.7)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(bx, by - 5, br * 1.25, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    _drawSlimeSplatDecal(ctx, d, time) {
      const r = d.radius;
      ctx.fillStyle = '#7ce622';
      ctx.strokeStyle = '#1a4208';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const l = 0.75 + Math.sin(a * 5 + d.seed) * 0.32;
        const px = Math.cos(a) * r * l;
        const py = Math.sin(a) * r * 0.36 * l;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glossy highlight
      ctx.fillStyle = 'rgba(245, 255, 200, 0.65)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.2, -r * 0.06, r * 0.32, r * 0.08, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawFartGroundMist(ctx, d, time) {
      const r = d.radius * (1 + (1 - d.life / d.maxLife) * 0.45);
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
      grad.addColorStop(0, 'rgba(130, 224, 42, 0.44)');
      grad.addColorStop(0.55, 'rgba(72, 130, 20, 0.26)');
      grad.addColorStop(1, 'rgba(52, 92, 16, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(Math.sin(time * 4 + d.seed) * 6, 0, r * 1.25, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // =========================================================================
    // PASS 2: LAYERED COMBO & BOSS PROJECTILES (Replaces flat shapes!)
    // =========================================================================
    drawProjectile(ctx, p, time) {
      if (p.kind === 'spit') return this._drawLayeredSpit(ctx, p, time);
      if (p.kind === 'booger') return this._drawLayeredBooger(ctx, p, time);
      if (p.kind === 'burp') return this._drawLayeredBurp(ctx, p, time);
      if (p.kind === 'fart') return this._drawLayeredFart(ctx, p, time);
      if (p.kind === 'puke') return this._drawLayeredPuke(ctx, p, time);
      if (p.kind === 'bullet') return this._drawLayeredBullet(ctx, p, time);
      if (p.kind === 'mic_wave') return this._drawLayeredMicWave(ctx, p, time);
      if (p.kind === 'ghibli_orb') return this._drawLayeredGhibliOrb(ctx, p, time);
      return false;
    }

    // -------------------------------------------------------------------------
    // COMBO 1: ESCUPITAJO CERTERO (5-Layer Viscous Aerodynamic Spit)
    // -------------------------------------------------------------------------
    _drawLayeredSpit(ctx, p, time) {
      const dir = p.vx >= 0 ? 1 : -1;
      const sx = p.x;
      const sy = p.y - p.z;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(dir, 1);

      // Layer 1: Outer translucent neon-lime speed aura
      const aura = ctx.createRadialGradient(0, 0, 3, -6, 0, 26);
      aura.addColorStop(0, 'rgba(204, 255, 110, 0.52)');
      aura.addColorStop(1, 'rgba(140, 235, 50, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(-6, 0, 26, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Layer 2: Trailing elastic saliva ribbon + detached flying droplets
      const wave = Math.sin(time * 42) * 3.5;
      ctx.fillStyle = '#9be832';
      ctx.strokeStyle = '#183d08';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.quadraticCurveTo(-24, -6 + wave, -44, wave * 0.5);
      ctx.quadraticCurveTo(-24, 6 + wave, -6, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      for (let d = 0; d < 3; d++) {
        const dx = -22 - d * 13 + Math.sin(time * 28 + d * 2) * 3;
        const dy = Math.sin(time * 32 + d * 2.5) * 6;
        const dr = 3.2 - d * 0.7;
        ctx.fillStyle = '#d9ff70';
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Layer 3: Organic wobbling liquid droplet silhouette + crisp comic ink outline
      const stretch = 1 + Math.sin(time * 38) * 0.1;
      const bodyGrad = ctx.createRadialGradient(5, -3, 2, 0, 0, 17);
      bodyGrad.addColorStop(0, '#f4ffb5');
      bodyGrad.addColorStop(0.55, '#b6f53b');
      bodyGrad.addColorStop(1, '#4ca818');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#133006';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(16 * stretch, 0);
      ctx.bezierCurveTo(14, -10, -4, -11, -13, -5);
      ctx.bezierCurveTo(-18, -1, -18, 1, -13, 5);
      ctx.bezierCurveTo(-4, 11, 14, 10, 16 * stretch, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Layer 4: Internal translucent foam bubbles
      ctx.fillStyle = 'rgba(255, 255, 230, 0.58)';
      ctx.beginPath();
      ctx.arc(-3, 2.5, 2.4, 0, Math.PI * 2);
      ctx.arc(4, 3.2, 1.7, 0, Math.PI * 2);
      ctx.fill();

      // Layer 5: Crisp curved white wet specular highlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(5, -4, 6.2, 2.3, -0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      return true;
    }

    // -------------------------------------------------------------------------
    // COMBO 2: ERUCTO TÓXICO (5-Layer Expanding Acoustic Toxic Cone)
    // -------------------------------------------------------------------------
    _drawLayeredBurp(ctx, p, time) {
      const prog = 1 - Math.max(0, p.life / p.maxLife);
      const alpha = Math.min(1, p.life / (p.maxLife * 0.35));
      const maxR = 32 + prog * 124;

      ctx.save();
      ctx.translate(p.x, p.y - p.z);
      ctx.scale(p.facing, 1);
      ctx.globalAlpha = alpha;

      // Layer 1: Outer expanding acoustic sound-pressure shock arcs
      for (let w = 0; w < 3; w++) {
        const wr = Math.max(12, maxR * (0.62 + w * 0.24));
        ctx.strokeStyle = w === 2 ? 'rgba(218, 255, 92, 0.85)' : 'rgba(96, 240, 48, 0.45)';
        ctx.lineWidth = 4.5 - w;
        ctx.beginPath();
        ctx.arc(0, 0, wr, -0.68, 0.68);
        ctx.stroke();
      }

      // Layer 2: Deep toxic olive billowing back-cloud cone
      const coneGrad = ctx.createRadialGradient(8, 0, 6, 12, 0, maxR);
      coneGrad.addColorStop(0, 'rgba(225, 255, 102, 0.92)');
      coneGrad.addColorStop(0.45, 'rgba(116, 224, 38, 0.68)');
      coneGrad.addColorStop(0.82, 'rgba(58, 138, 20, 0.46)');
      coneGrad.addColorStop(1, 'rgba(34, 82, 12, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR * 1.06, -0.62, 0.62);
      ctx.closePath();
      ctx.fill();

      // Layer 3: Overlapping organic metaball toxic puffs along the blast cone with comic outlines
      const puffs = 7;
      for (let i = 0; i < puffs; i++) {
        const frac = (i + 0.5) / puffs;
        const ang = (frac - 0.5) * 1.08 + Math.sin(time * 22 + i * 1.9) * 0.06;
        const dist = maxR * (0.48 + (i % 3) * 0.17);
        const pr = (13 + (i % 2) * 7) * (0.65 + prog * 0.55);
        const px = Math.cos(ang) * dist;
        const py = Math.sin(ang) * dist;

        ctx.fillStyle = i % 2 === 0 ? '#74db25' : '#9df536';
        ctx.strokeStyle = '#1c4709';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Layer 4: Inner bright acid-yellow crescent highlight on each puff
        ctx.fillStyle = 'rgba(236, 255, 130, 0.65)';
        ctx.beginPath();
        ctx.arc(px - pr * 0.22, py - pr * 0.22, pr * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }

      // Layer 5: Radiating comic speed-streaks + fizz droplets + mouth-blast core flash
      ctx.strokeStyle = '#ecff96';
      ctx.lineWidth = 2.2;
      for (let s = 0; s < 5; s++) {
        const a = -0.48 + s * 0.24;
        const r1 = 14 + ((time * 240 + s * 23) % (maxR * 0.4));
        const r2 = Math.min(maxR, r1 + 26);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }

      // Mouth-blast bright yellow core
      if (prog < 0.45) {
        ctx.fillStyle = `rgba(255, 255, 185, ${(1 - prog / 0.45).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(8, 0, 18 * (1 - prog), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      return true;
    }

    // -------------------------------------------------------------------------
    // COMBO 3: NUBE TÓXICA / PEDO ATÓMICO (6-Layer Stacked Billowing Swamp Plume!)
    // -------------------------------------------------------------------------
    _drawLayeredFart(ctx, p, time) {
      const age = p.maxLife - p.life;
      const expand = Math.min(1, age / 0.28);
      const fadeOut = Math.min(1, p.life / 0.65);
      const scale = (0.45 + expand * 0.62) * (1 + age * 0.06);
      const bob = Math.sin(time * 4.5 + p.x * 0.05) * 4;

      ctx.save();
      ctx.translate(p.x, p.y - p.z + bob);
      ctx.globalAlpha = fadeOut;

      // LAYER 1: Outer atmospheric radioactive swamp haze
      const outerR = 72 * scale;
      const haze = ctx.createRadialGradient(0, 0, 12, 0, 0, outerR);
      haze.addColorStop(0, 'rgba(160, 245, 52, 0.42)');
      haze.addColorStop(0.6, 'rgba(84, 150, 24, 0.24)');
      haze.addColorStop(1, 'rgba(42, 74, 12, 0)');
      ctx.fillStyle = haze;
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.fill();

      // Initial Mach blast shock-cone right as Big Daddy lets it rip!
      if (age < 0.34) {
        const bp = age / 0.34;
        ctx.save();
        ctx.scale(-p.facing, 1);
        ctx.strokeStyle = `rgba(220, 255, 110, ${(1 - bp).toFixed(2)})`;
        ctx.lineWidth = 4 * (1 - bp);
        ctx.beginPath();
        ctx.ellipse(-10 + bp * 32, 0, 12 + bp * 16, 28 + bp * 26, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // LAYER 2: Deep murky olive/swamp-brown back-cloud lobes (creates real 3D volume!)
      ctx.save();
      ctx.scale(scale, scale);
      const backPuffs = [
        { x: -30, y: 12, r: 24, ph: 0.4 },
        { x: 28, y: 14, r: 23, ph: 1.8 },
        { x: -20, y: -18, r: 25, ph: 3.1 },
        { x: 22, y: -16, r: 24, ph: 4.5 },
        { x: 0, y: 20, r: 22, ph: 2.3 }
      ];
      ctx.fillStyle = '#3c6114';
      ctx.strokeStyle = '#182b07';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      backPuffs.forEach((pf) => {
        const ox = pf.x + Math.cos(time * 2.8 + pf.ph) * 4;
        const oy = pf.y + Math.sin(time * 3.1 + pf.ph) * 3.5;
        ctx.moveTo(ox + pf.r, oy);
        ctx.arc(ox, oy, pf.r, 0, Math.PI * 2);
      });
      ctx.fill();
      ctx.stroke();

      // LAYER 3: Mid-layer toxic emerald cauliflower lobes with crisp dark cartoon ink outlines
      const midPuffs = [
        { x: -22, y: 6, r: 24, ph: 0.0 },
        { x: 20, y: 7, r: 23, ph: 1.4 },
        { x: 0, y: -16, r: 28, ph: 2.8 },
        { x: -12, y: -6, r: 22, ph: 4.0 },
        { x: 14, y: -4, r: 21, ph: 5.2 }
      ];
      midPuffs.forEach((pf) => {
        const ox = pf.x + Math.cos(time * 3.5 + pf.ph) * 3.2;
        const oy = pf.y + Math.sin(time * 3.8 + pf.ph) * 3;
        const mg = ctx.createRadialGradient(ox - 5, oy - 6, 3, ox, oy, pf.r);
        mg.addColorStop(0, '#a6f538');
        mg.addColorStop(0.68, '#66c91c');
        mg.addColorStop(1, '#397d10');
        ctx.fillStyle = mg;
        ctx.strokeStyle = '#1a3808';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(ox, oy, pf.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // LAYER 4: High-energy nuclear chartreuse inner swirling core pockets
      const corePuffs = [
        { x: -8, y: -6, r: 15, ph: 0.7 },
        { x: 10, y: 1, r: 13, ph: 2.6 },
        { x: 1, y: -14, r: 12, ph: 4.2 }
      ];
      corePuffs.forEach((pf) => {
        const ox = pf.x + Math.sin(time * 5 + pf.ph) * 3;
        const oy = pf.y + Math.cos(time * 4.6 + pf.ph) * 2.5;
        ctx.fillStyle = 'rgba(215, 255, 92, 0.78)';
        ctx.beginPath();
        ctx.arc(ox, oy, pf.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // LAYER 5: Animated rising wavy stink-fume ribbons curling upward
      ctx.strokeStyle = '#c8ff52';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      for (let w = -1; w <= 1; w++) {
        const wx = w * 18;
        const rise = (time * 32 + (w + 1) * 14) % 30;
        ctx.globalAlpha = fadeOut * (1 - rise / 30) * 0.88;
        ctx.beginPath();
        ctx.moveTo(wx, -24 - rise * 0.4);
        ctx.bezierCurveTo(
          wx - 9, -34 - rise * 0.7,
          wx + 10, -44 - rise * 0.9,
          wx - 3, -54 - rise
        );
        ctx.stroke();
      }
      ctx.globalAlpha = fadeOut;

      // LAYER 6: Glossy popping toxic bubbles + bold glowing cartoon biohazard emblem
      for (let b = 0; b < 5; b++) {
        const bPhase = (time * 1.9 + b * 0.41) % 1;
        const bx = Math.cos(b * 1.9 + 0.6) * (24 + bPhase * 18);
        const by = Math.sin(b * 2.3) * 18 - bPhase * 22;
        const br = 3 + Math.sin(bPhase * Math.PI) * 4.2;
        ctx.fillStyle = '#dfff66';
        ctx.strokeStyle = '#1e4208';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx - br * 0.3, by - br * 0.3, br * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }

      // Stylized cartoon skull/biohazard pulse at heart of cloud
      const iconPulse = 1 + Math.sin(time * 12) * 0.08;
      ctx.save();
      ctx.scale(iconPulse, iconPulse);
      ctx.font = '900 22px "Lilita One", Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#163306';
      ctx.strokeText('☣', 0, 7);
      ctx.fillStyle = '#f2ff8a';
      ctx.fillText('☣', 0, 7);
      ctx.restore();

      ctx.restore();
      ctx.restore();
      return true;
    }

    // -------------------------------------------------------------------------
    // COMBO 4: MOCO BALA (5-Layer Heavy Piercing Spinning Slime Cannonball)
    // -------------------------------------------------------------------------
    _drawLayeredBooger(ctx, p, time) {
      const dir = p.vx >= 0 ? 1 : -1;
      ctx.save();
      ctx.translate(p.x, p.y - p.z);

      // Layer 1: Aerodynamic lime wind-cone & glowing motion wake
      ctx.save();
      ctx.scale(dir, 1);
      const wakeGrad = ctx.createLinearGradient(14, 0, -56, 0);
      wakeGrad.addColorStop(0, 'rgba(182, 255, 62, 0.72)');
      wakeGrad.addColorStop(0.55, 'rgba(116, 224, 34, 0.34)');
      wakeGrad.addColorStop(1, 'rgba(84, 180, 20, 0)');
      ctx.fillStyle = wakeGrad;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-56, -18);
      ctx.lineTo(-42, 0);
      ctx.lineTo(-56, 18);
      ctx.closePath();
      ctx.fill();

      // Layer 2: Trailing detached gooey droplets flying behind
      for (let i = 0; i < 4; i++) {
        const dx = -18 - i * 11 + Math.sin(time * 24 + i) * 3;
        const dy = Math.sin(time * 28 + i * 2.1) * (5 + i * 2);
        const dr = 4.6 - i * 0.85;
        ctx.fillStyle = '#a8f232';
        ctx.strokeStyle = '#193d07';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Layer 3: Wobbling 7-lobe organic spinning snot ball with heavy comic outline
      ctx.save();
      ctx.rotate(time * 11 * dir);
      const blobGrad = ctx.createRadialGradient(-5, -5, 3, 0, 0, 21);
      blobGrad.addColorStop(0, '#ecff7a');
      blobGrad.addColorStop(0.52, '#99eb26');
      blobGrad.addColorStop(1, '#3b820e');
      ctx.fillStyle = blobGrad;
      ctx.strokeStyle = '#153305';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      const pts = 24;
      for (let i = 0; i <= pts; i++) {
        const a = (i / pts) * Math.PI * 2;
        const r = 16.5 + Math.sin(a * 5 + time * 14) * 3.4 + Math.cos(a * 3 - time * 9) * 2.2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Layer 4: Internal dense green chunks & translucent air bubbles
      ctx.fillStyle = '#336b0c';
      ctx.beginPath();
      ctx.arc(5, 4, 3.8, 0, Math.PI * 2);
      ctx.arc(-6, 5, 2.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(236, 255, 165, 0.72)';
      ctx.beginPath();
      ctx.arc(6, -5, 3.2, 0, Math.PI * 2);
      ctx.arc(-3, -7, 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Layer 5: Glossy wet cartoon specular highlight crescent
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-6, -6, 6.2, 2.8, -0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
      return true;
    }

    // -------------------------------------------------------------------------
    // COMBO 6: CHORRO VOMITIVO (6-Layer High-Pressure Ultimate Acid Torrent!)
    // -------------------------------------------------------------------------
    _drawLayeredPuke(ctx, p, time) {
      const age = p.maxLife - p.life;
      const extend = Math.min(1, age / 0.14);
      const fadeOut = Math.min(1, p.life / 0.22);
      const len = 252 * extend;

      ctx.save();
      ctx.translate(p.x, p.y - p.z);
      ctx.scale(p.facing, 1);
      ctx.globalAlpha = fadeOut;

      // LAYER 1: Wide glowing emerald-lime atmospheric aura along full stream
      const glowGrad = ctx.createLinearGradient(0, 0, len + 25, 0);
      glowGrad.addColorStop(0, 'rgba(198, 255, 72, 0.48)');
      glowGrad.addColorStop(0.65, 'rgba(92, 232, 34, 0.34)');
      glowGrad.addColorStop(1, 'rgba(62, 180, 20, 0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(len + 22, -48);
      ctx.lineTo(len + 22, 48);
      ctx.lineTo(0, 18);
      ctx.closePath();
      ctx.fill();

      // LAYER 2: Outer undulating fluid torrent ribbon with heavy dark comic ink outline
      const segs = 12;
      const topPts = [];
      const botPts = [];
      for (let i = 0; i <= segs; i++) {
        const f = i / segs;
        const x = f * len;
        const halfH = 8 + f * 24 + Math.sin(f * 10 - time * 38) * (3 + f * 4.5);
        const drop = f * f * 18; // subtle high-pressure gravity arc!
        const wave = Math.sin(f * 8 - time * 34) * (4 + f * 5);
        topPts.push({ x, y: drop - halfH + wave });
        botPts.push({ x, y: drop + halfH + wave });
      }

      const streamGrad = ctx.createLinearGradient(0, -28, 0, 44);
      streamGrad.addColorStop(0, '#c8ff4a');
      streamGrad.addColorStop(0.42, '#6be622');
      streamGrad.addColorStop(0.82, '#3a9c12');
      streamGrad.addColorStop(1, '#23610a');
      ctx.fillStyle = streamGrad;
      ctx.strokeStyle = '#143606';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      topPts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      for (let i = botPts.length - 1; i >= 0; i--) ctx.lineTo(botPts[i].x, botPts[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // LAYER 3: Inner neon-yellow rushing core bands flowing forward rapidly
      ctx.strokeStyle = '#e8ff78';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const f = i / segs;
        const x = f * len * 0.96;
        const y = f * f * 18 + Math.sin(f * 12 - time * 44) * (3 + f * 6);
        if (i === 0) ctx.moveTo(x, y - 2);
        else ctx.lineTo(x, y - 2);
      }
      ctx.stroke();

      // LAYER 4: Tumbling comic chunks & swirling foam streaks racing inside the torrent
      for (let c = 0; c < 9; c++) {
        const f = ((time * 3.6 + c * 0.13) % 1);
        const cx = f * len;
        const cy = f * f * 18 + Math.sin(c * 2.4 + time * 18) * (4 + f * 16);
        const cr = 3.2 + (c % 3) * 1.6;
        ctx.fillStyle = c % 2 === 0 ? '#2b5e0c' : '#e6ff66';
        ctx.strokeStyle = '#143005';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // LAYER 5: Glossy top foam sheen highlight + roaring mouth-burst crown
      ctx.strokeStyle = 'rgba(255, 255, 232, 0.78)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 1; i <= segs - 1; i++) {
        const pt = topPts[i];
        if (i === 1) ctx.moveTo(pt.x, pt.y + 4.5);
        else ctx.lineTo(pt.x, pt.y + 4.5);
      }
      ctx.stroke();

      // Roaring splash crown at mouth origin
      ctx.fillStyle = '#f0ff94';
      ctx.strokeStyle = '#183d08';
      ctx.lineWidth = 2.4;
      for (let s = -2; s <= 2; s++) {
        const ang = s * 0.32 + Math.sin(time * 35 + s) * 0.08;
        ctx.beginPath();
        ctx.ellipse(10 + Math.cos(ang) * 8, Math.sin(ang) * 14, 9, 4.5, ang, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // LAYER 6: Explosive mist & spray wall at the tip of the torrent
      const tipX = len;
      const tipY = 18 * extend * extend;
      for (let k = 0; k < 6; k++) {
        const phase = (time * 5 + k * 0.33) % 1;
        const ang = -1.2 + k * 0.48;
        const dx = tipX + Math.cos(ang) * (10 + phase * 26);
        const dy = tipY + Math.sin(ang) * (18 + phase * 26);
        const dr = (6.5 - phase * 4);
        ctx.fillStyle = k % 2 === 0 ? '#ccff4d' : '#7ae824';
        ctx.strokeStyle = '#193d07';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(dx, dy, Math.max(1.5, dr), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
      return true;
    }

    // -------------------------------------------------------------------------
    // BOSS PROJECTILE UPGRADES (Layered AK Tracer, Sonic Mic Wave, Ghibli Orb)
    // -------------------------------------------------------------------------
    _drawLayeredBullet(ctx, p, time) {
      const dir = p.vx >= 0 ? 1 : -1;
      ctx.save();
      ctx.translate(p.x, p.y - p.z);
      ctx.scale(dir, 1);

      // Layer 1: Fiery tracer ribbon tail
      const tailGrad = ctx.createLinearGradient(12, 0, -48, 0);
      tailGrad.addColorStop(0, 'rgba(255, 224, 92, 0.92)');
      tailGrad.addColorStop(0.5, 'rgba(255, 112, 24, 0.55)');
      tailGrad.addColorStop(1, 'rgba(255, 52, 18, 0)');
      ctx.fillStyle = tailGrad;
      ctx.beginPath();
      ctx.moveTo(10, -4);
      ctx.lineTo(-48, -1.5);
      ctx.lineTo(-48, 1.5);
      ctx.lineTo(10, 4);
      ctx.closePath();
      ctx.fill();

      // Layer 2: Hot orange-gold plasma halo
      const halo = ctx.createRadialGradient(4, 0, 2, 4, 0, 18);
      halo.addColorStop(0, 'rgba(255, 245, 168, 0.85)');
      halo.addColorStop(1, 'rgba(255, 110, 24, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(4, 0, 18, 0, Math.PI * 2);
      ctx.fill();

      // Layer 3: Crisp brass-white hot bullet slug
      ctx.fillStyle = '#fff5b5';
      ctx.strokeStyle = '#3d1404';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(4, 0, 13, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(7, -1, 6, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      return true;
    }

    _drawLayeredMicWave(ctx, p, time) {
      const dir = p.vx >= 0 ? 1 : -1;
      ctx.save();
      ctx.translate(p.x, p.y - p.z);
      ctx.scale(dir, 1);

      // Layer 1: Cyan-violet acoustic energy glow
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 42);
      glow.addColorStop(0, 'rgba(56, 217, 255, 0.55)');
      glow.addColorStop(0.6, 'rgba(83, 252, 24, 0.25)');
      glow.addColorStop(1, 'rgba(56, 217, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.fill();

      // Layer 2-4: Triple vibrating stacked acoustic EQ arcs
      const pulse = Math.sin(time * 30) * 3;
      const arcs = [
        { x: 6, r: 30 + pulse, w: 6, c: '#38d9ff' },
        { x: -3, r: 22 - pulse * 0.6, w: 4.5, c: '#53fc18' },
        { x: -12, r: 14 + pulse * 0.4, w: 3, c: '#ffffff' }
      ];
      ctx.lineCap = 'round';
      arcs.forEach((a) => {
        ctx.strokeStyle = '#0c1829';
        ctx.lineWidth = a.w + 3;
        ctx.beginPath();
        ctx.arc(a.x, 0, a.r, -0.95, 0.95);
        ctx.stroke();

        ctx.strokeStyle = a.c;
        ctx.lineWidth = a.w;
        ctx.beginPath();
        ctx.arc(a.x, 0, a.r, -0.95, 0.95);
        ctx.stroke();
      });

      ctx.restore();
      return true;
    }

    _drawLayeredGhibliOrb(ctx, p, time) {
      ctx.save();
      ctx.translate(p.x, p.y - p.z);

      // Layer 1: Ethereal emerald-cyan aura
      const r = 16 + Math.sin(time * 18) * 2;
      const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, r * 2.1);
      aura.addColorStop(0, 'rgba(210, 255, 232, 0.85)');
      aura.addColorStop(0.45, 'rgba(83, 252, 168, 0.48)');
      aura.addColorStop(1, 'rgba(56, 217, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Layer 2: Rotating mystical energy ring
      ctx.save();
      ctx.rotate(time * 7);
      ctx.strokeStyle = '#38d9ff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.35, r * 0.65, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Layer 3: Glowing spirit pearl core + specular shine
      const core = ctx.createRadialGradient(-4, -4, 2, 0, 0, r);
      core.addColorStop(0, '#ffffff');
      core.addColorStop(0.55, '#9effd2');
      core.addColorStop(1, '#1fa67a');
      ctx.fillStyle = core;
      ctx.strokeStyle = '#0c3329';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
      return true;
    }

    // =========================================================================
    // PASS 3: LAYERED FOREGROUND BURSTS (Belly Slam Shockwave, Launch Pops, Splats)
    // =========================================================================
    drawForegroundBursts(ctx, time) {
      for (let i = 0; i < this.bursts.length; i++) {
        const b = this.bursts[i];
        const prog = 1 - Math.max(0, b.life / b.maxLife);
        const alpha = Math.max(0, 1 - prog * prog);

        ctx.save();
        ctx.translate(b.x, b.y - b.z);
        ctx.globalAlpha = alpha;

        if (b.kind === 'belly_wave' || b.kind === 'boss_slam') {
          this._drawBellyShockwaveBurst(ctx, b, prog);
        } else if (b.kind === 'slime_splat_air') {
          this._drawSlimeSplatBurst(ctx, b, prog);
        } else if (b.kind === 'spit_launch' || b.kind === 'burp_blast') {
          this._drawMouthBlastBurst(ctx, b, prog);
        } else if (b.kind === 'fart_blast') {
          this._drawFartBlastBurst(ctx, b, prog);
        } else if (b.kind === 'hit_slash') {
          this._drawHitSlashBurst(ctx, b, prog);
        }
        ctx.restore();
      }
    }

    _drawBellyShockwaveBurst(ctx, b, prog) {
      const isPink = b.kind === 'boss_slam';
      const maxR = (175 * b.scale) * (0.22 + prog * 0.88);
      const col1 = isPink ? '#ff4fa3' : '#ff6b14';
      const col2 = isPink ? '#ffd1ec' : '#ffd83b';

      // Layer 1: Wide perspective seismic ground wave ellipse
      ctx.strokeStyle = col1;
      ctx.lineWidth = Math.max(1.5, 11 * (1 - prog));
      ctx.beginPath();
      ctx.ellipse(0, 0, maxR, maxR * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Layer 2: Inner hot Mach ring
      ctx.strokeStyle = col2;
      ctx.lineWidth = Math.max(1, 6 * (1 - prog));
      ctx.beginPath();
      ctx.ellipse(0, 0, maxR * 0.78, maxR * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Layer 3: Vertical supersonic dome flash on early frames
      if (prog < 0.55) {
        const dp = prog / 0.55;
        ctx.fillStyle = isPink
          ? `rgba(255, 110, 180, ${(0.42 * (1 - dp)).toFixed(2)})`
          : `rgba(255, 212, 68, ${(0.46 * (1 - dp)).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(0, 0, 32 + dp * 86, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
      }

      // Layer 4: Radial comic sunburst shock spikes
      const spikes = 10;
      ctx.fillStyle = '#fff9c4';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i * Math.PI) / spikes + b.seed;
        const r = i % 2 === 0 ? (28 + prog * 68) : (12 + prog * 24);
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r * 0.42;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    _drawSlimeSplatBurst(ctx, b, prog) {
      // Multi-lobe gooey splash ring exploding on enemy impact!
      const r = 16 + prog * 48;
      ctx.fillStyle = '#a8f532';
      ctx.strokeStyle = '#183d08';
      ctx.lineWidth = 2.4;
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2 + b.seed;
        const dist = r * (0.65 + (k % 2) * 0.35);
        const dr = Math.max(2, (8 - prog * 5.5) * (k % 2 === 0 ? 1.15 : 0.8));
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist, dr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Expanding splash ring
      ctx.strokeStyle = '#ecff80';
      ctx.lineWidth = Math.max(1, 4 * (1 - prog));
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    }

    _drawMouthBlastBurst(ctx, b, prog) {
      ctx.scale(b.facing, 1);
      const r = 14 + prog * 44;
      ctx.strokeStyle = '#e6ff70';
      ctx.lineWidth = Math.max(1.2, 5 * (1 - prog));
      ctx.beginPath();
      ctx.ellipse(prog * 22, 0, r * 0.38, r * 0.85, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    _drawFartBlastBurst(ctx, b, prog) {
      ctx.scale(-b.facing, 1);
      const r = 18 + prog * 62;
      // Layered atomic launch rings
      ctx.strokeStyle = '#c8ff4d';
      ctx.lineWidth = Math.max(1.5, 6 * (1 - prog));
      ctx.beginPath();
      ctx.ellipse(prog * 28, 0, r * 0.35, r * 0.85, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#5bb81a';
      ctx.lineWidth = Math.max(1, 4 * (1 - prog));
      ctx.beginPath();
      ctx.ellipse(prog * 14, 0, r * 0.25, r * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    _drawHitSlashBurst(ctx, b, prog) {
      const r = 18 + prog * 42 * b.scale;
      // Expanding impact ring
      ctx.strokeStyle = b.color;
      ctx.lineWidth = Math.max(1.2, 4.5 * (1 - prog));
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
      ctx.stroke();

      // Diagonal arcade cross-slash flare
      ctx.rotate(b.seed);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.15, Math.max(1.5, 5.5 * (1 - prog)), 0, 0, Math.PI * 2);
      ctx.ellipse(0, 0, Math.max(1.5, 4.5 * (1 - prog)), r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // PASS 4: Optional screen-space radial combo flash
    drawScreenFlash(ctx, width, height) {
      if (!this.screenFlash) return;
      const f = this.screenFlash;
      const a = f.alpha * Math.max(0, f.life / f.maxLife);
      ctx.save();
      const grad = ctx.createRadialGradient(width / 2, height / 2, width * 0.22, width / 2, height / 2, width * 0.65);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, f.color.replace('ALPHA', a.toFixed(3)));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  window.HoboGame.VFX = new MultiLayerVFX();
})();
