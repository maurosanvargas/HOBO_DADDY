(function () {
  window.HoboGame = window.HoboGame || {};

  // Interactive Enforced-Step Tutorial (with persistent Skip button)
  // Player MUST perform each required move in sequence to advance, plus receives
  // a non-blocking visual tip card explaining the HYPE bar.
  class TutorialManager {
    constructor() {
      this.active = false;
      this.stepIndex = 0;
      this.stepFlash = 0;
      this.flags = {
        moved: false,
        sprinted: false,
        punched: false,
        kicked: false,
        dodged: false,
        grabbedAndThrew: false,
        didCombo: false
      };
      this.steps = [
        {
          id: 'move_run',
          title: '1. MOVIMIENTO Y CARRERA',
          getInstruction: (S) =>
            `Muévete con [${S.getLabel('left')}${S.getLabel('up')}${S.getLabel('down')}${S.getLabel('right')}] y haz DOBLE TOQUE hacia los lados para CORRER.`,
          check: (f) => f.moved && f.sprinted
        },
        {
          id: 'attacks',
          title: '2. GOLPE Y PATADA',
          getInstruction: (S) =>
            `Acércate al muñeco y conecta un Golpe [${S.getLabel('punch')}] y una Patada [${S.getLabel('kick')}].`,
          check: (f) => f.punched && f.kicked
        },
        {
          id: 'dodge',
          title: '3. ESQUIVE VICE (DASH)',
          getInstruction: (S) =>
            `Pulsa [${S.getLabel('dash')}] para esquivar con invulnerabilidad (clave contra balas de jefes).`,
          check: (f) => f.dodged
        },
        {
          id: 'grab_throw',
          title: '4. AGARRE Y LANZAMIENTO',
          getInstruction: (S) =>
            `Aturde o acércate al muñeco (o agarra un bote) con [${S.getLabel('punch')}] y lánzalo con [${S.getLabel('kick')}].`,
          check: (f) => f.grabbedAndThrew
        },
        {
          id: 'combo',
          title: '5. COMBO ESPECIAL (ANTI-SPAM)',
          getInstruction: (S) =>
            `Encadena [${S.getLabel('punch')}] → [${S.getLabel('punch')}] → [${S.getLabel('kick')}] para lanzar ESCUPITAJO. ¡Variar ataques sube tu rango y evita desgaste!`,
          check: (f) => f.didCombo
        }
      ];
    }

    start() {
      this.active = true;
      this.stepIndex = 0;
      this.stepFlash = 0;
      this.flags = {
        moved: false,
        sprinted: false,
        punched: false,
        kicked: false,
        dodged: false,
        grabbedAndThrew: false,
        didCombo: false
      };
    }

    stop() {
      this.active = false;
    }

    record(flagName, audio) {
      if (!this.active) return false;
      const current = this.steps[this.stepIndex];
      if (!current) return false;

      // Enforce current step progression!
      if (this.stepIndex === 0 && (flagName === 'moved' || flagName === 'sprinted')) {
        this.flags[flagName] = true;
      } else if (this.stepIndex === 1 && (flagName === 'punched' || flagName === 'kicked')) {
        this.flags[flagName] = true;
      } else if (this.stepIndex === 2 && flagName === 'dodged') {
        this.flags.dodged = true;
      } else if (this.stepIndex === 3 && flagName === 'grabbedAndThrew') {
        this.flags.grabbedAndThrew = true;
      } else if (this.stepIndex === 4 && flagName === 'didCombo') {
        this.flags.didCombo = true;
      }

      if (current.check(this.flags)) {
        this.stepIndex++;
        this.stepFlash = 0.8;
        if (audio && audio.playSoftPop) audio.playSoftPop();
        if (this.stepIndex >= this.steps.length) {
          this.active = false;
          return true; // Tutorial completed!
        }
      }
      return false;
    }

    update(dt) {
      if (this.stepFlash > 0) this.stepFlash -= dt;
    }

    draw(ctx, settings) {
      if (!this.active) return;
      const step = this.steps[this.stepIndex];
      if (!step) return;

      const W = 960;
      // Main tutorial objective card top-center
      const bw = 490;
      const bh = 86;
      const bx = (W - bw) / 2;
      const by = 82;

      ctx.save();
      ctx.fillStyle = 'rgba(14, 11, 26, 0.92)';
      ctx.strokeStyle = this.stepFlash > 0 ? '#53fc18' : '#ffd23f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(bx, by, bw, bh, 10);
      else ctx.rect(bx, by, bw, bh);
      ctx.fill();
      ctx.stroke();

      // Step progress dots
      for (let i = 0; i < this.steps.length; i++) {
        ctx.fillStyle = i < this.stepIndex ? '#53fc18' : i === this.stepIndex ? '#ffd23f' : '#3a324d';
        ctx.beginPath();
        ctx.arc(bx + 24 + i * 16, by + 20, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.textAlign = 'left';
      ctx.font = '900 15px Impact, "Arial Black", sans-serif';
      ctx.fillStyle = '#ffd23f';
      ctx.fillText(`TUTORIAL — ${step.title}`, bx + 114, by + 25);

      ctx.font = '800 13px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#f6f0ff';
      const txt = step.getInstruction(settings);
      // Simple 2-line wrap if long
      if (txt.length > 64) {
        const splitIdx = txt.lastIndexOf(' ', 64);
        ctx.fillText(txt.slice(0, splitIdx), bx + 18, by + 50);
        ctx.fillText(txt.slice(splitIdx + 1), bx + 18, by + 70);
      } else {
        ctx.fillText(txt, bx + 18, by + 56);
      }

      // Non-blocking HYPE Bar Tip Card (bottom-right)
      const tx = W - 278;
      const ty = 432;
      const tw = 262;
      const th = 72;
      ctx.fillStyle = 'rgba(20, 14, 34, 0.88)';
      ctx.strokeStyle = '#ff6eb4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(tx, ty, tw, th, 9);
      else ctx.rect(tx, ty, tw, th);
      ctx.fill();
      ctx.stroke();

      ctx.font = '900 12px Impact, sans-serif';
      ctx.fillStyle = '#ff6eb4';
      ctx.fillText('💡 CONSEJO: BARRA DE HYPE', tx + 12, ty + 19);
      ctx.font = '700 11px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#e5daf5';
      ctx.fillText('Varía tus combos para llenar HYPE.', tx + 12, ty + 37);
      ctx.fillText(`Al 100%, pulsa [${settings.getLabel('hype')}] para Modo Big Daddy`, tx + 12, ty + 52);
      ctx.fillText('(aura LED dorada + velocidad y poder).', tx + 12, ty + 66);

      ctx.restore();
    }
  }

  window.HoboGame.Tutorial = new TutorialManager();
})();
