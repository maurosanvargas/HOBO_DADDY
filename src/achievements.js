(function () {
  window.HoboGame = window.HoboGame || {};

  const STORAGE_KEY = 'big_daddy_achievements_v1';

  const CATALOG = [
    {
      id: 'wake_up',
      icon: '💭',
      title: '¡Déjenme Soñar!',
      desc: 'Despierta de tu sueño con Felicia Smoke e inicia la pelea.'
    },
    {
      id: 'tut_grad',
      icon: '🎓',
      title: 'Escuela Callejera',
      desc: 'Completa el tutorial interactivo paso a paso.'
    },
    {
      id: 'boss_palipa',
      icon: '🌶️',
      title: 'Punta Desmarcada',
      desc: 'Derrota a PALIPA al final del Nivel 1 (Noche Vice).'
    },
    {
      id: 'boss_felicia',
      icon: '🍑',
      title: 'Club Conquistado',
      desc: 'Derrota a FELICIA SMOKE al final del Nivel 2 (Distrito Neón).'
    },
    {
      id: 'boss_ghibli',
      icon: '🎧',
      title: 'Despedido con Honores',
      desc: 'Derrota al PROFESOR GHIBLI en el Nivel 3 (Guarida Gamer).'
    },
    {
      id: 'no_spam',
      icon: '⚡',
      title: 'Sin Spam, Puro Estilo',
      desc: 'Alcanza el rango máximo de racha BIG DADDY! variando combos.'
    },
    {
      id: 'dodge_master',
      icon: '💨',
      title: 'Reflejos Vice',
      desc: 'Esquiva 8 ataques o disparos usando el Dash (Shift).'
    },
    {
      id: 'human_bowling',
      icon: '🎳',
      title: 'Boliche Humano',
      desc: 'Agarra y lanza a un enemigo derribando a otro en el camino.'
    },
    {
      id: 'recycler',
      icon: '🗑️',
      title: 'Reciclador Nocturno',
      desc: 'Noquea a 5 enemigos lanzando objetos del escenario.'
    },
    {
      id: 'all_combos',
      icon: '☣️',
      title: 'Asqueroso Profesional',
      desc: 'Ejecuta los 6 combos especiales de Big Daddy.'
    }
  ];

  class AchievementManager {
    constructor() {
      this.unlocked = this._load();
      this.queue = [];
      this.activeToast = null; // { ach, timer, maxTimer }
      this.sessionCounters = {
        dodges: 0,
        propKOs: 0,
        usedCombos: new Set()
      };
    }

    _load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return new Set();
        return new Set(JSON.parse(raw));
      } catch (e) {
        return new Set();
      }
    }

    _save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.unlocked]));
      } catch (e) {
        // ignore
      }
    }

    getAll() {
      return CATALOG.map((a) => ({
        ...a,
        unlocked: this.unlocked.has(a.id)
      }));
    }

    unlock(id) {
      if (this.unlocked.has(id)) return false;
      const ach = CATALOG.find((a) => a.id === id);
      if (!ach) return false;
      this.unlocked.add(id);
      this._save();
      this.queue.push(ach);
      return true;
    }

    recordDodge() {
      this.sessionCounters.dodges++;
      if (this.sessionCounters.dodges >= 8) this.unlock('dodge_master');
    }

    recordPropKO() {
      this.sessionCounters.propKOs++;
      if (this.sessionCounters.propKOs >= 5) this.unlock('recycler');
    }

    recordComboUsed(comboId) {
      this.sessionCounters.usedCombos.add(comboId);
      if (this.sessionCounters.usedCombos.size >= 6) this.unlock('all_combos');
    }

    update(dt, audio) {
      if (this.activeToast) {
        this.activeToast.timer -= dt;
        if (this.activeToast.timer <= 0) {
          this.activeToast = null;
        }
      }
      if (!this.activeToast && this.queue.length > 0) {
        const next = this.queue.shift();
        this.activeToast = { ach: next, timer: 3.6, maxTimer: 3.6 };
        if (audio && audio.playSoftPop) {
          audio.playSoftPop();
        }
      }
    }

    draw(ctx, width) {
      if (!this.activeToast) return;
      const t = this.activeToast;
      const prog = 1 - t.timer / t.maxTimer;
      let slide = 1;
      if (prog < 0.14) slide = prog / 0.14;
      else if (prog > 0.84) slide = (1 - prog) / 0.16;
      slide = Math.max(0, Math.min(1, slide));

      const w = 290;
      const h = 64;
      const x = width - 16 - w * slide + (1 - slide) * 40;
      const y = 78;

      ctx.save();
      ctx.globalAlpha = Math.min(1, slide * 1.15);
      // Sleek Vice night toast card
      ctx.fillStyle = 'rgba(18, 15, 28, 0.94)';
      ctx.strokeStyle = '#ffd24a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, 10);
      else ctx.rect(x, y, w, h);
      ctx.fill();
      ctx.stroke();

      // Icon badge
      ctx.fillStyle = '#2c2240';
      ctx.beginPath();
      ctx.arc(x + 32, y + 32, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff6eb4';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '22px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.ach.icon, x + 32, y + 40);

      ctx.textAlign = 'left';
      ctx.font = '900 10px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffd24a';
      ctx.fillText('🏆 LOGRO DESBLOQUEADO', x + 62, y + 20);

      ctx.font = '900 15px Impact, "Arial Black", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(t.ach.title, x + 62, y + 38);

      ctx.font = '700 10.5px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#cbbde0';
      const desc = t.ach.desc.length > 39 ? t.ach.desc.slice(0, 38) + '…' : t.ach.desc;
      ctx.fillText(desc, x + 62, y + 54);
      ctx.restore();
    }
  }

  window.HoboGame.Achievements = new AchievementManager();
})();
