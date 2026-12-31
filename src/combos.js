(function () {
  window.HoboGame = window.HoboGame || {};

  // Authentic Big Daddy unlockable combos + Anti-Spam Variety Style Engine
  window.HoboGame.COMBOS = [
    {
      id: 'spit',
      name: 'ESCUPITAJO CERTERO',
      seq: ['A', 'A', 'S'],
      desc: 'Escupe un proyectil rápido que aturde y corta ataques a distancia.',
      bannerSub: '¡Combo inicial desbloqueado!',
      damage: 22,
      knockback: 260,
      color: '#a8f042',
      shout: '¡PTUUU!'
    },
    {
      id: 'burp',
      name: 'ERUCTO TÓXICO',
      seq: ['S', 'S', 'A'],
      desc: 'Onda expansiva de eructo verde que empuja y derriba a todos enfrente.',
      bannerSub: '¡Aliento de 3 semanas!',
      damage: 30,
      knockback: 440,
      color: '#88e62e',
      shout: '¡BUUUURP!'
    },
    {
      id: 'fart',
      name: 'NUBE TÓXICA',
      seq: ['A', 'S', 'A'],
      desc: 'Suelta un gas verde caricaturesco que daña y marea a quien se acerque.',
      bannerSub: '¡Arma química nocturna!',
      damage: 16,
      knockback: 220,
      color: '#7cd929',
      shout: '¡PRRRFT!'
    },
    {
      id: 'booger',
      name: 'MOCO BALA',
      seq: ['A', 'A', 'A', 'S'],
      desc: 'Dispara un moco gigante perforante que atraviesa varios enemigos.',
      bannerSub: '¡Calibre pesado!',
      damage: 34,
      knockback: 420,
      color: '#c2f542',
      shout: '¡SPLAT!'
    },
    {
      id: 'belly',
      name: 'PANZAZO CALLEJERO',
      seq: ['S', 'A', 'S'],
      desc: 'Salta de panza al suelo provocando un temblor que derriba a todos alrededor.',
      bannerSub: '¡Terremoto de barrigón!',
      damage: 38,
      knockback: 500,
      color: '#ffb733',
      shout: '¡KABOOM!'
    },
    {
      id: 'puke',
      name: 'CHORRO VOMITIVO',
      seq: ['A', 'S', 'S', 'A'],
      desc: '¡El clásico definitivo! Rayo verde arrasador que rompe escudos y barre la calle.',
      bannerSub: '¡EL COMBO DEFINITIVO DE BIG DADDY!',
      damage: 48,
      knockback: 560,
      color: '#62e838',
      shout: '¡BLAAAARGH!'
    }
  ];

  // Anti-spam & Variety Style Rank tracker (C -> B -> A -> S -> BIG DADDY!)
  class StyleTracker {
    constructor() {
      this.reset();
    }

    reset() {
      this.recentMoves = []; // Last 6 landed attack keys
      this.stylePoints = 0;
      this.rank = 'C';
      this.decayTimer = 0;
      this.lastWasStale = false;
    }

    // Registers a landed move and returns { dmgMult, hypeGain, isStale, rank }
    registerHit(moveTag) {
      const len = this.recentMoves.length;
      let repeats = 0;
      for (let i = len - 1; i >= Math.max(0, len - 4); i--) {
        if (this.recentMoves[i] === moveTag) repeats++;
      }
      // Also detect alternating 2-move spam loops like punch -> kick -> punch -> kick!
      let altSpam = false;
      if (len >= 3) {
        const m1 = this.recentMoves[len - 1];
        const m2 = this.recentMoves[len - 2];
        const m3 = this.recentMoves[len - 3];
        if (moveTag === m2 && m1 === m3 && moveTag !== m1) {
          altSpam = true;
        }
      }

      this.recentMoves.push(moveTag);
      if (this.recentMoves.length > 6) this.recentMoves.shift();

      const isStale = repeats >= 2 || altSpam;
      this.lastWasStale = isStale;
      this.decayTimer = 3.2;

      let dmgMult = 1.0;
      let hypeGain = 9;
      if (isStale) {
        dmgMult = repeats >= 3 ? 0.45 : 0.7;
        hypeGain = 1.5;
        this.stylePoints = Math.max(0, this.stylePoints - 6);
      } else {
        const isSpecial = moveTag.startsWith('combo_') || moveTag === 'throw_enemy' || moveTag === 'prop';
        dmgMult = isSpecial ? 1.08 : 1.0;
        hypeGain = isSpecial ? 18 : 9;
        this.stylePoints = Math.min(100, this.stylePoints + (isSpecial ? 22 : 11));
      }

      this._recalcRank();
      return { dmgMult, hypeGain, isStale, rank: this.rank };
    }

    update(dt) {
      if (this.decayTimer > 0) {
        this.decayTimer -= dt;
      } else if (this.stylePoints > 0) {
        this.stylePoints = Math.max(0, this.stylePoints - 24 * dt);
        this._recalcRank();
      }
    }

    _recalcRank() {
      const p = this.stylePoints;
      if (p >= 85) this.rank = 'BIG DADDY!';
      else if (p >= 62) this.rank = 'S';
      else if (p >= 40) this.rank = 'A';
      else if (p >= 20) this.rank = 'B';
      else this.rank = 'C';
    }
  }

  window.HoboGame.Style = new StyleTracker();

  window.HoboGame.getComboById = function (id) {
    return window.HoboGame.COMBOS.find((c) => c.id === id) || null;
  };

  window.HoboGame.matchCombo = function (inputBuffer, unlockedSet) {
    const sorted = [...window.HoboGame.COMBOS].sort((a, b) => b.seq.length - a.seq.length);
    for (const combo of sorted) {
      if (!unlockedSet.has(combo.id)) continue;
      if (inputBuffer.length < combo.seq.length) continue;
      let ok = true;
      const offset = inputBuffer.length - combo.seq.length;
      for (let i = 0; i < combo.seq.length; i++) {
        if (inputBuffer[offset + i] !== combo.seq[i]) {
          ok = false;
          break;
        }
      }
      if (ok) return combo;
    }
    return null;
  };
})();
