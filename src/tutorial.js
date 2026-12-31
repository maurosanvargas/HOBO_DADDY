(function () {
  window.HoboGame = window.HoboGame || {};

  // Interactive Enforced-Step Tutorial with Crisp 3D Arcade Button Sprites!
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
          subtitle: 'Muévete por la calle y haz DOBLE TOQUE lateral para CORRER',
          getButtons: (S) => [
            { label: S.getLabel('left'), style: 'dir' },
            { label: S.getLabel('up'), style: 'dir' },
            { label: S.getLabel('down'), style: 'dir' },
            { label: S.getLabel('right'), style: 'dir' },
            { sep: '·' },
            { label: `${S.getLabel('right')}${S.getLabel('right')}`, style: 'gold', caption: 'CORRER' }
          ],
          check: (f) => f.moved && f.sprinted
        },
        {
          id: 'attacks',
          title: '2. GOLPE Y PATADA',
          subtitle: 'Acércate al muñeco y conecta un Golpe y una Patada',
          getButtons: (S) => [
            { label: S.getLabel('punch'), style: 'gold', caption: 'GOLPE' },
            { sep: '+' },
            { label: S.getLabel('kick'), style: 'pink', caption: 'PATADA' }
          ],
          check: (f) => f.punched && f.kicked
        },
        {
          id: 'dodge',
          title: '3. ESQUIVE VICE (DASH)',
          subtitle: 'Esquiva con invulnerabilidad (clave contra disparos de jefes)',
          getButtons: (S) => [
            { label: S.getLabel('dash'), style: 'cyan', caption: 'ESQUIVE' }
          ],
          check: (f) => f.dodged
        },
        {
          id: 'grab_throw',
          title: '4. AGARRE Y LANZAMIENTO',
          subtitle: 'Agarra al muñeco (o el bote de basura) y lánzalo',
          getButtons: (S) => [
            { label: S.getLabel('punch'), style: 'gold', caption: 'AGARRAR' },
            { sep: '→' },
            { label: S.getLabel('kick'), style: 'pink', caption: 'LANZAR' }
          ],
          check: (f) => f.grabbedAndThrew
        },
        {
          id: 'combo',
          title: '5. COMBO ESPECIAL (ANTI-SPAM)',
          subtitle: 'Encadena rápido para lanzar ESCUPITAJO (¡varía ataques para subir rango!)',
          getButtons: (S) => [
            { label: S.getLabel('punch'), style: 'gold' },
            { sep: '→' },
            { label: S.getLabel('punch'), style: 'gold' },
            { sep: '→' },
            { label: S.getLabel('kick'), style: 'pink', caption: 'ESCUPITAJO' }
          ],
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
          return true;
        }
      }
      return false;
    }

    update(dt) {
      if (this.stepFlash > 0) this.stepFlash -= dt;
    }

    // Draws a crisp 3D beveled arcade keycap / button sprite!
    _drawKeycapSprite(ctx, x, y, label, style, time, caption) {
      ctx.save();
      ctx.font = '900 14px "Lilita One", Impact, sans-serif';
      const textW = ctx.measureText(label).width;
      const w = Math.max(30, textW + 16);
      const h = 28;
      const pressBob = Math.sin(time * 5 + x * 0.05) > 0.7 ? 1.5 : 0;

      const palettes = {
        gold: { top: '#fff27a', mid: '#ffaa1d', side: '#a64d08', text: '#210a04' },
        pink: { top: '#ff9ad2', mid: '#ff3d9a', side: '#8f124c', text: '#fff7fb' },
        cyan: { top: '#8ef5ff', mid: '#26b8f2', side: '#0f5c87', text: '#091826' },
        green: { top: '#a8ff78', mid: '#53fc18', side: '#1e7a08', text: '#0b1f05' },
        dir: { top: '#594a78', mid: '#362a52', side: '#181129', text: '#fff5e0' }
      };
      const pal = palettes[style] || palettes.dir;

      // 3D base / extruded keycap shadow
      ctx.fillStyle = '#0a0612';
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(x - 2, y - 1, w + 4, h + 7, 7);
      else ctx.rect(x - 2, y - 1, w + 4, h + 7);
      ctx.fill();

      // 3D colored bevel side
      ctx.fillStyle = pal.side;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y + 3, w, h + 1, 6);
      else ctx.rect(x, y + 3, w, h + 1);
      ctx.fill();

      // Top keycap face
      const grad = ctx.createLinearGradient(x, y + pressBob, x, y + h - 2 + pressBob);
      grad.addColorStop(0, pal.top);
      grad.addColorStop(1, pal.mid);
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#140b1f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y + pressBob, w, h - 2, 6);
      else ctx.rect(x, y + pressBob, w, h - 2);
      ctx.fill();
      ctx.stroke();

      // Specular top bevel sheen
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(x + 4, y + 2 + pressBob, w - 8, 3);

      // Key label
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w / 2, y + 19 + pressBob);

      // Optional micro-caption under button
      if (caption) {
        ctx.font = '800 9.5px "Fredoka", "Trebuchet MS", sans-serif';
        ctx.fillStyle = '#ffe4a3';
        ctx.fillText(caption, x + w / 2, y + h + 15);
      }

      ctx.restore();
      return w;
    }

    draw(ctx, settings, time) {
      if (!this.active) return;
      const step = this.steps[this.stepIndex];
      if (!step) return;

      const W = 960;
      const bw = 515;
      const bh = 112;
      const bx = (W - bw) / 2;
      const by = 92;

      ctx.save();
      // Main arcade tutorial frame
      ctx.fillStyle = 'rgba(15, 10, 28, 0.94)';
      ctx.strokeStyle = this.stepFlash > 0 ? '#53fc18' : '#ffaa1d';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(bx, by, bw, bh, 12);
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

      // Fiery title
      ctx.textAlign = 'left';
      ctx.font = '900 17px "Lilita One", Impact, sans-serif';
      ctx.fillStyle = '#ffd23f';
      ctx.fillText(`TUTORIAL — ${step.title}`, bx + 114, by + 26);

      // Subtitle
      ctx.font = '700 12.5px "Fredoka", "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#f2e8ff';
      ctx.fillText(step.subtitle, bx + 20, by + 48);

      // Draw crisp 3D arcade keycap button sprites!
      const buttons = step.getButtons(settings);
      let cursorX = bx + 22;
      const btnY = by + 58;
      buttons.forEach((b) => {
        if (b.sep) {
          ctx.fillStyle = '#ff9ad2';
          ctx.font = '900 16px "Lilita One", Impact, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(b.sep, cursorX + 9, btnY + 19);
          cursorX += 20;
        } else {
          const w = this._drawKeycapSprite(ctx, cursorX, btnY, b.label, b.style, time || 0, b.caption);
          cursorX += w + 8;
        }
      });

      // Non-blocking HYPE Bar Tip Card with its own 3D keycap sprite!
      const tx = W - 284;
      const ty = 426;
      const tw = 268;
      const th = 78;
      ctx.fillStyle = 'rgba(20, 13, 36, 0.9)';
      ctx.strokeStyle = '#ff6eb4';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(tx, ty, tw, th, 10);
      else ctx.rect(tx, ty, tw, th);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = '900 13px "Lilita One", Impact, sans-serif';
      ctx.fillStyle = '#ff85c8';
      ctx.fillText('💡 CONSEJO: BARRA DE HYPE', tx + 12, ty + 20);
      ctx.font = '700 11px "Fredoka", "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#e5daf5';
      ctx.fillText('Varía tus combos para llenarla al 100%.', tx + 12, ty + 38);
      ctx.fillText('Luego activa Modo Big Daddy:', tx + 12, ty + 56);
      this._drawKeycapSprite(ctx, tx + 196, ty + 40, settings.getLabel('hype'), 'gold', time || 0, null);

      ctx.restore();
    }
  }

  window.HoboGame.Tutorial = new TutorialManager();
})();
