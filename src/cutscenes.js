(function () {
  window.HoboGame = window.HoboGame || {};

  // Dramatic Anime-Style Pre-Boss VS Cutscene
  // Left: Big Daddy (Goku-like confident excited smile with furrowed battle brows) + frenetic speedlines + dialogue
  // Right: Angry Boss portrait (Palipa / Felicia Smoke / Profesor Ghibli), silent & furious
  class BossCutscene {
    constructor() {
      this.active = false;
      this.bossKey = 'palipa';
      this.bossName = 'PALIPA';
      this.dialogue = '';
      this.timer = 0;
      this.duration = 4.3;
      this.onFinish = null;
    }

    start(bossType, bossName, dialogue, onFinish) {
      this.active = true;
      this.bossKey =
        bossType === 'boss_felicia'
          ? 'felicia'
          : bossType === 'boss_ghibli'
            ? 'ghibli'
            : 'palipa';
      this.bossName = bossName;
      this.dialogue = dialogue;
      this.timer = 0;
      this.duration = 4.4;
      this.onFinish = onFinish;
    }

    skip() {
      if (!this.active) return;
      this.active = false;
      const cb = this.onFinish;
      this.onFinish = null;
      if (cb) cb();
    }

    update(dt) {
      if (!this.active) return;
      this.timer += dt;
      if (this.timer >= this.duration) {
        this.skip();
      }
    }

    draw(ctx, time) {
      if (!this.active) return;
      const W = 960;
      const H = 540;
      const assets = window.HoboGame.Assets;

      const t = this.timer;
      // Fast punchy slide-in
      const enter = Math.min(1, t / 0.34);
      const ease = 1 - Math.pow(1 - enter, 3);
      const exitFade = t > this.duration - 0.35 ? Math.max(0, (this.duration - t) / 0.35) : 1;

      ctx.save();
      ctx.globalAlpha = exitFade;

      // Dark Vice dramatic backdrop
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, 'rgba(18, 12, 32, 0.94)');
      bg.addColorStop(0.5, 'rgba(34, 14, 38, 0.94)');
      bg.addColorStop(1, 'rgba(42, 10, 18, 0.94)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Diagonal comic split clash band
      ctx.fillStyle = 'rgba(255, 208, 66, 0.16)';
      ctx.beginPath();
      ctx.moveTo(0, 115);
      ctx.lineTo(W, 65);
      ctx.lineTo(W, 385);
      ctx.lineTo(0, 425);
      ctx.closePath();
      ctx.fill();

      // Frenetic anime speedlines radiating across screen!
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 232, 140, 0.28)';
      for (let i = 0; i < 28; i++) {
        const y = ((i * 37 + time * 420) % H);
        const len = 140 + (i % 5) * 65;
        const x = ((i * 193 + time * 1450) % (W + 300)) - 150;
        ctx.lineWidth = (i % 3) + 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + len, y - 10);
        ctx.stroke();
      }
      ctx.restore();

      // --- LEFT: BIG DADDY (frenetic aura + excited smile + furrowed brows art) ---
      const heroArt = assets && assets.get('vs_big_daddy');
      const heroX = -260 + ease * 290;
      const freneticX = Math.sin(time * 52) * 2.5;
      const freneticY = Math.cos(time * 47) * 2.0;

      ctx.save();
      // Golden hype aura behind Big Daddy
      const hAura = ctx.createRadialGradient(heroX + 145, 255, 25, heroX + 145, 255, 195);
      hAura.addColorStop(0, 'rgba(255, 212, 68, 0.55)');
      hAura.addColorStop(1, 'rgba(255, 212, 68, 0)');
      ctx.fillStyle = hAura;
      ctx.beginPath();
      ctx.arc(heroX + 145, 255, 195, 0, Math.PI * 2);
      ctx.fill();

      if (heroArt && heroArt.complete && heroArt.naturalWidth > 0) {
        const targetH = 310;
        const sc = targetH / heroArt.naturalHeight;
        const dw = heroArt.naturalWidth * sc;
        ctx.drawImage(heroArt, heroX + freneticX, 392 - targetH + freneticY, dw, targetH);
      }
      ctx.restore();

      // --- RIGHT: ANGRY BOSS (silent & furious) ---
      const bossArt = assets && assets.get('vs_' + this.bossKey);
      const bossX = W + 260 - ease * 560;
      const bossJitter = Math.sin(time * 38) * 1.8;

      ctx.save();
      const bAura = ctx.createRadialGradient(bossX + 145, 255, 25, bossX + 145, 255, 195);
      bAura.addColorStop(0, 'rgba(255, 48, 72, 0.55)');
      bAura.addColorStop(1, 'rgba(255, 48, 72, 0)');
      ctx.fillStyle = bAura;
      ctx.beginPath();
      ctx.arc(bossX + 145, 255, 195, 0, Math.PI * 2);
      ctx.fill();

      if (bossArt && bossArt.complete && bossArt.naturalWidth > 0) {
        const targetH = 310;
        const sc = targetH / bossArt.naturalHeight;
        const dw = bossArt.naturalWidth * sc;
        ctx.drawImage(bossArt, bossX + bossJitter, 392 - targetH, dw, targetH);
      }
      ctx.restore();

      // Center dramatic "VS" lightning emblem
      const vsPulse = 1 + Math.sin(time * 16) * 0.06;
      ctx.save();
      ctx.translate(W / 2, 225);
      ctx.scale(vsPulse, vsPulse);
      ctx.rotate(-0.08);
      ctx.font = '900 76px Impact, "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#0c0814';
      ctx.strokeText('VS', 0, 22);
      ctx.fillStyle = '#ffd23f';
      ctx.fillText('VS', 0, 22);
      ctx.restore();

      // Boss Name Banner top-right (silent angry vibe)
      ctx.save();
      ctx.textAlign = 'right';
      ctx.font = '900 34px Impact, "Arial Black", sans-serif';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#0c0814';
      ctx.strokeText(this.bossName, W - 36, 70);
      ctx.fillStyle = '#ff4b66';
      ctx.fillText(this.bossName, W - 36, 70);

      ctx.textAlign = 'left';
      ctx.strokeText('BIG DADDY', 36, 70);
      ctx.fillStyle = '#ffd23f';
      ctx.fillText('BIG DADDY', 36, 70);
      ctx.restore();

      // Bottom Dialogue Box (Big Daddy speaking ONLY)
      const boxX = 48;
      const boxY = 398;
      const boxW = W - 96;
      const boxH = 104;
      ctx.fillStyle = 'rgba(14, 10, 24, 0.95)';
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(boxX, boxY, boxW, boxH, 12);
      else ctx.rect(boxX, boxY, boxW, boxH);
      ctx.fill();
      ctx.stroke();

      // Speaker tag
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(boxX + 18, boxY - 16, 152, 26);
      ctx.strokeStyle = '#0c0814';
      ctx.lineWidth = 3;
      ctx.strokeRect(boxX + 18, boxY - 16, 152, 26);
      ctx.fillStyle = '#120d1c';
      ctx.font = '900 15px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BIG DADDY', boxX + 94, boxY + 3);

      // Typewriter text
      const chars = Math.min(this.dialogue.length, Math.floor(Math.max(0, t - 0.25) * 42));
      const shown = this.dialogue.slice(0, chars);
      ctx.textAlign = 'left';
      ctx.font = '900 24px "Trebuchet MS", "Arial Black", sans-serif';
      ctx.fillStyle = '#fff9eb';
      ctx.fillText(`"${shown}"`, boxX + 26, boxY + 58);

      // Skip hint
      ctx.textAlign = 'right';
      ctx.font = '800 12px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#cbbde0';
      ctx.fillText('Pulsa ENTER o ESPACIO para continuar ▸', boxX + boxW - 18, boxY + 90);

      ctx.restore();
    }
  }

  window.HoboGame.BossCutscene = new BossCutscene();
})();
