(function () {
  window.HoboGame = window.HoboGame || {};

  // Authentic Hobo-style unlockable combos!
  // Keys use canonical 'A' (Punch/Grab) and 'S' (Kick/Throw).
  // (Players can press A/J for 'A' and S/K for 'S'.)
  window.HoboGame.COMBOS = [
    {
      id: 'spit',
      name: 'ESCUPITAJO CERTERO',
      seq: ['A', 'A', 'S'],
      desc: 'Escupe un proyectil rápido que aturde y corta ataques a distancia.',
      bannerSub: '¡Nuevo combo asqueroso!',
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
      bannerSub: '¡Arma química callejera!',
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

  window.HoboGame.getComboById = function (id) {
    return window.HoboGame.COMBOS.find((c) => c.id === id) || null;
  };

  window.HoboGame.matchCombo = function (inputBuffer, unlockedSet) {
    // Check longest unlocked combos first so 4-key combos beat 3-key suffixes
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
