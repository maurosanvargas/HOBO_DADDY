(function () {
  window.HoboGame = window.HoboGame || {};

  const { CONST, audio, COMBOS, getComboById, matchCombo, World, Sprites, Entities } = window.HoboGame;

  class GameEngine {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');

      this.mode = 'title'; // title | intro | playing | paused | gameover | victory
      this.difficulty = 'normal';
      this.controlScheme = 'classic'; // 'classic' (Arrows + A/S/D/Space) | 'wasd' (WASD + J/K/L/Space)

      // Cheats
      this.cheats = {
        allCombos: false,
        godMode: false,
        skipToBoss: false
      };

      // World state
      this.time = 0;
      this.camX = 0;
      this.camLockX = null;
      this.hitstop = 0;
      this.shakeTime = 0;
      this.shakeMag = 0;

      this.player = null;
      this.enemies = [];
      this.props = [];
      this.projectiles = [];
      this.fx = [];
      this.texts = [];

      // Progress & stats
      this.score = 0;
      this.koCount = 0;
      this.maxComboHits = 0;
      this.hitCounter = 0;
      this.hitCounterTimer = 0;
      this.unlockedCombos = new Set();
      this.encountersDone = new Set();
      this.activeEncounter = null;
      this.activeWaveIdx = 0;
      this.goArrowTimer = 0;

      // Combo input buffer
      this.inputBuffer = [];
      this.inputBufferTimer = 0;

      // Unlock banner notification
      this.unlockBanner = null; // { combo, timer }
      // Expressive comic face cut-in (combos & heavy hits)
      this.reactionCutIn = null; // { faceKey, label, bg, timer, maxTimer }
      this.faceOverride = null; // { key, timer }

      // Speech bubbles (intro & boss)
      this.speech = null; // { target, text, timer }
      this.introStep = 0;
      this.introTimer = 0;
      this.introCop = null;

      // Input state
      this.keys = {};
      this.lastTapDir = 0;
      this.lastTapTime = 0;

      this._bindUI();
      this._bindInput();
      this._setupTitleScene();

      this.lastFrame = performance.now();
      requestAnimationFrame((t) => this._loop(t));
    }

    _setupTitleScene() {
      const diff = CONST.DIFFICULTY[this.difficulty];
      this.player = Entities.createPlayer(diff);
      this.player.state = 'idle';
      this.player.x = 220;
      this.player.y = 420;
      this.camX = 0;
      this.enemies = [];
      this.props = Entities.buildInitialStreetProps();
      this.projectiles = [];
      this.fx = [];
      this.texts = [];
    }

    _bindUI() {
      // Difficulty buttons
      document.querySelectorAll('.diff-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.diff-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.difficulty = btn.dataset.diff;
        });
      });

      document.getElementById('btn-play').addEventListener('click', () => {
        audio.init();
        this.startNewGame();
      });

      document.getElementById('btn-how').addEventListener('click', () => {
        this._showOverlay('overlay-controls');
      });

      document.getElementById('btn-cheats').addEventListener('click', () => {
        this._showOverlay('overlay-cheats');
        document.getElementById('cheat-input').focus();
      });

      document.querySelectorAll('.close-modal-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this._showOverlay('overlay-title');
        });
      });

      // Cheats
      const applyCheat = () => {
        const input = document.getElementById('cheat-input');
        const fb = document.getElementById('cheat-feedback');
        const code = (input.value || '').trim().toUpperCase();
        input.value = '';
        if (code === 'COMBOS' || code === 'BASURA' || code === 'FELICIA' || code === 'BIGDADDY') {
          this.cheats.allCombos = true;
          fb.textContent = '✅ ¡Poder por Felicia Smoke! Todos los combos desbloqueados.';
          audio.playUnlock();
        } else if (code === 'INMORTAL' || code === 'DIOS') {
          this.cheats.godMode = true;
          fb.textContent = '✅ ¡Modo INMORTAL activado! Nada puede tumbarte.';
          audio.playUnlock();
        } else if (code === 'JEFE' || code === 'BOSS') {
          this.cheats.skipToBoss = true;
          this.cheats.allCombos = true;
          fb.textContent = '✅ ¡Salto directo al Jefe Final (con todos los combos)!';
          audio.playBossRoar();
        } else if (code === 'RESET') {
          this.cheats = { allCombos: false, godMode: false, skipToBoss: false };
          fb.textContent = '🔄 Todas las claves reiniciadas.';
        } else {
          fb.textContent = '❌ Clave inválida. Prueba FELICIA, COMBOS, INMORTAL o JEFE.';
          audio.playHurt();
        }
      };
      document.getElementById('btn-apply-cheat').addEventListener('click', applyCheat);
      document.getElementById('cheat-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') applyCheat();
      });

      // Top bar controls
      const btnScheme = document.getElementById('btn-scheme');
      btnScheme.addEventListener('click', () => {
        this.controlScheme = this.controlScheme === 'classic' ? 'wasd' : 'classic';
        btnScheme.textContent = this.controlScheme === 'classic' ? '🎮 Flechas+A/S' : '🎮 WASD+J/K';
        btnScheme.blur();
      });

      const btnMusic = document.getElementById('btn-music');
      btnMusic.addEventListener('click', () => {
        audio.musicEnabled = !audio.musicEnabled;
        btnMusic.textContent = audio.musicEnabled ? '🎵 Música: ON' : '🎵 Música: OFF';
        if (!audio.musicEnabled) audio.stopMusic();
        else if (this.mode === 'playing') {
          const isBoss = this.activeEncounter && this.activeEncounter.isBoss;
          audio.startMusic(isBoss ? 'boss' : 'street');
        }
        btnMusic.blur();
      });

      const btnSfx = document.getElementById('btn-sfx');
      btnSfx.addEventListener('click', () => {
        audio.sfxEnabled = !audio.sfxEnabled;
        btnSfx.textContent = audio.sfxEnabled ? '🔊 SFX: ON' : '🔇 SFX: OFF';
        btnSfx.blur();
      });

      document.getElementById('btn-combos-quick').addEventListener('click', () => {
        if (this.mode === 'playing') this.togglePause();
        else if (this.mode === 'paused') this.togglePause();
        else {
          this._renderComboBook();
          this._showOverlay('overlay-pause');
        }
      });

      document.getElementById('btn-fullscreen').addEventListener('click', () => {
        const el = document.getElementById('stage-wrap');
        if (!document.fullscreenElement) {
          el.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      });

      // Pause & End buttons
      document.getElementById('btn-resume').addEventListener('click', () => {
        if (this.mode === 'paused') this.togglePause();
        else this._showOverlay('overlay-title');
      });
      document.getElementById('btn-restart').addEventListener('click', () => this.startNewGame());
      document.getElementById('btn-to-title').addEventListener('click', () => this.returnToTitle());
      document.getElementById('btn-end-retry').addEventListener('click', () => this.startNewGame());
      document.getElementById('btn-end-menu').addEventListener('click', () => this.returnToTitle());
    }

    _showOverlay(id) {
      document.querySelectorAll('.overlay').forEach((el) => el.classList.remove('visible'));
      if (id) document.getElementById(id).classList.add('visible');
    }

    _bindInput() {
      window.addEventListener('keydown', (e) => {
        // Don't hijack typing in cheat input
        if (document.activeElement && document.activeElement.tagName === 'INPUT') return;

        const code = e.code;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
          e.preventDefault();
        }

        if (code === 'KeyP' || code === 'Escape') {
          if (this.mode === 'playing' || this.mode === 'paused') {
            this.togglePause();
          }
          return;
        }
        if (code === 'KeyM') {
          document.getElementById('btn-music').click();
          return;
        }
        if (code === 'KeyF') {
          document.getElementById('btn-fullscreen').click();
          return;
        }

        // Skip intro
        if (this.mode === 'intro' && (code === 'Enter' || code === 'Space')) {
          this._finishIntro();
          return;
        }

        if (this.mode !== 'playing') return;

        const isFirstPress = !this.keys[code];
        this.keys[code] = true;

        if (!isFirstPress) return;

        // Detect double-tap left/right for Sprint!
        const leftKey = this.controlScheme === 'classic' ? 'ArrowLeft' : 'KeyA';
        const rightKey = this.controlScheme === 'classic' ? 'ArrowRight' : 'KeyD';
        if (code === leftKey || code === rightKey) {
          const dir = code === rightKey ? 1 : -1;
          if (this.lastTapDir === dir && this.time - this.lastTapTime < CONST.DOUBLE_TAP_WINDOW) {
            this.player.isRunning = true;
          }
          this.lastTapDir = dir;
          this.lastTapTime = this.time;
        }

        // Attack A (Punch / Grab)
        const isPunch =
          (this.controlScheme === 'classic' && (code === 'KeyA' || code === 'KeyJ')) ||
          (this.controlScheme === 'wasd' && code === 'KeyJ');
        // Attack S (Kick / Throw)
        const isKick =
          (this.controlScheme === 'classic' && (code === 'KeyS' || code === 'KeyK')) ||
          (this.controlScheme === 'wasd' && code === 'KeyK');
        // Jump
        const isJump =
          code === 'Space' ||
          (this.controlScheme === 'classic' && (code === 'KeyD' || code === 'KeyL')) ||
          (this.controlScheme === 'wasd' && code === 'KeyL');

        if (isPunch) this._handlePlayerAction('A');
        else if (isKick) this._handlePlayerAction('S');
        else if (isJump) this._handlePlayerJump();
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
        const leftKey = this.controlScheme === 'classic' ? 'ArrowLeft' : 'KeyA';
        const rightKey = this.controlScheme === 'classic' ? 'ArrowRight' : 'KeyD';
        if (!this.keys[leftKey] && !this.keys[rightKey]) {
          if (this.player) this.player.isRunning = false;
        }
      });
    }

    startNewGame() {
      const diff = CONST.DIFFICULTY[this.difficulty];
      this.player = Entities.createPlayer(diff);
      this.enemies = [];
      this.props = Entities.buildInitialStreetProps();
      this.projectiles = [];
      this.fx = [];
      this.texts = [];
      this.score = 0;
      this.koCount = 0;
      this.maxComboHits = 0;
      this.hitCounter = 0;
      this.hitCounterTimer = 0;
      this.inputBuffer = [];
      this.inputBufferTimer = 0;
      this.unlockedCombos = new Set();
      this.encountersDone = new Set();
      this.activeEncounter = null;
      this.activeWaveIdx = 0;
      this.camX = 0;
      this.camLockX = null;
      this.goArrowTimer = 0;
      this.unlockBanner = null;
      this.reactionCutIn = null;
      this.faceOverride = null;
      this.speech = null;
      this.keys = {};

      if (this.cheats.allCombos) {
        COMBOS.forEach((c) => this.unlockedCombos.add(c.id));
      }

      this._showOverlay(null);

      if (this.cheats.skipToBoss) {
        // Jump straight to boss arena!
        CONST.ENCOUNTERS.forEach((enc) => {
          if (!enc.isBoss) this.encountersDone.add(enc.id);
        });
        this.player.state = 'idle';
        this.player.x = 4120;
        this.player.y = 415;
        this.camX = 3940;
        this.mode = 'playing';
        audio.startMusic('boss');
        return;
      }

      // Start classic Hobo alley wake-up intro!
      this.mode = 'intro';
      this.introStep = 0;
      this.introTimer = 0;
      this.player.x = 128;
      this.player.y = 392;
      this.player.facing = 1;
      this.player.state = 'sleep';
      this.introCop = Entities.createEnemy('cop', 560, 396, diff);
      this.introCop.facing = -1;
      this.enemies.push(this.introCop);
      audio.startMusic('street');
    }

    returnToTitle() {
      audio.stopMusic();
      this.mode = 'title';
      this._setupTitleScene();
      this._showOverlay('overlay-title');
    }

    togglePause() {
      if (this.mode === 'playing') {
        this.mode = 'paused';
        this._renderComboBook();
        this._showOverlay('overlay-pause');
      } else if (this.mode === 'paused') {
        this.mode = 'playing';
        this._showOverlay(null);
      }
    }

    _renderComboBook() {
      const el = document.getElementById('combo-book-list');
      el.innerHTML = '';
      COMBOS.forEach((c) => {
        const unlocked = this.unlockedCombos.has(c.id);
        const card = document.createElement('div');
        card.className = 'combo-card' + (unlocked ? '' : ' locked');
        const keysHtml = c.seq
          .map((k) => {
            const label = this.controlScheme === 'classic' ? k : (k === 'A' ? 'J' : 'K');
            return `<span class="combo-key key-${k}">${label}</span>`;
          })
          .join('');
        card.innerHTML = `
          <div class="combo-card-top">
            <span class="combo-name">${unlocked ? c.name : '??? (BLOQUEADO)'}</span>
            <div class="combo-keys">${unlocked ? keysHtml : '<span class="combo-key">?</span>'}</div>
          </div>
          <div class="combo-desc">${unlocked ? c.desc : 'Avanza y derrota oleadas en la calle para desbloquearlo.'}</div>
        `;
        el.appendChild(card);
      });
    }

    _finishIntro() {
      if (this.mode !== 'intro') return;
      this.mode = 'playing';
      this.player.state = 'idle';
      this.speech = null;
      // Lock into first encounter with that exact cop!
      const enc0 = CONST.ENCOUNTERS[0];
      this.activeEncounter = enc0;
      this.activeWaveIdx = 0;
      this.camLockX = enc0.lockX;
      if (!this.introCop || !this.enemies.includes(this.introCop)) {
        const diff = CONST.DIFFICULTY[this.difficulty];
        this.introCop = Entities.createEnemy('cop', 420, 400, diff);
        this.enemies.push(this.introCop);
      }
      this._spawnFloatingText(this.player.x, this.player.y - 125, '¡POR FELICIA!', '#ff6eb4', 28);
    }

    _updateIntro(dt) {
      this.introTimer += dt;
      const cop = this.introCop;
      if (!cop) {
        this._finishIntro();
        return;
      }

      if (this.introStep === 0) {
        // Cop walks up to sleeping Hobo
        cop.x -= 130 * dt;
        cop.vx = -130;
        if (cop.x <= 215) {
          cop.vx = 0;
          this.introStep = 1;
          this.introTimer = 0;
          this.speech = {
            target: cop,
            text: '¡Ey Big Daddy! ¡Deja de soñar con Felicia y lárgate!',
            timer: 2.1
          };
        }
      } else if (this.introStep === 1) {
        if (this.introTimer > 1.7) {
          // Cop pokes Hobo!
          cop.state = 'attack';
          cop.attackType = 'baton';
          cop.attackProgress = 0.5;
          audio.playPunch(false);
          this._spawnStarburst(this.player.x + 12, this.player.y - 24, '#ffe138');
          this.player.hitFlash = 0.14;
          this.introStep = 2;
          this.introTimer = 0;
        }
      } else if (this.introStep === 2) {
        if (this.introTimer > 0.35) {
          cop.state = 'idle';
          this.player.state = 'idle';
          this.player.vz = 260;
          audio.playJump();
          this.speech = {
            target: this.player,
            text: '¡NADIE INTERRUMPE MI SUEÑO CON FELICIA SMOKE!',
            timer: 2.0
          };
          this.introStep = 3;
          this.introTimer = 0;
        }
      } else if (this.introStep === 3) {
        // Hobo hops up angrily
        if (this.player.z > 0 || this.player.vz > 0) {
          this.player.z += this.player.vz * dt;
          this.player.vz -= CONST.GRAVITY * dt;
          if (this.player.z <= 0) {
            this.player.z = 0;
            this.player.vz = 0;
          }
        }
        if (this.introTimer > 1.55) {
          this._finishIntro();
        }
      }
    }

    _handlePlayerJump() {
      const p = this.player;
      if (p.z > 0 || ['hurt', 'knockback', 'down', 'dead', 'combo'].includes(p.state)) return;
      p.vz = 680;
      p.z = 1;
      audio.playJump();
    }

    _handlePlayerAction(btn) {
      const p = this.player;
      if (['hurt', 'knockback', 'down', 'dead', 'combo'].includes(p.state)) return;

      // If holding a prop, throw it!
      if (p.heldProp) {
        this._throwHeldProp();
        return;
      }

      // If pressing A on ground near a food or prop, pick it up!
      if (btn === 'A' && p.z === 0 && p.state === 'idle') {
        const nearby = this._findNearbyProp(p);
        if (nearby) {
          if (nearby.isFood) {
            this._eatFood(nearby);
            return;
          } else {
            p.heldProp = nearby;
            this.props = this.props.filter((pr) => pr !== nearby);
            audio.playPickup();
            this._spawnFloatingText(p.x, p.y - 105, '¡AGARRADO!', '#ffe259', 18);
            return;
          }
        }
      }

      // Jumping attack!
      if (p.z > 8) {
        if (p.state !== 'attack') {
          p.state = 'attack';
          p.attackType = 'jump_kick';
          p.attackDur = 0.28;
          p.stateTimer = 0.28;
          p.attackProgress = 0;
          p.attackHitDone = false;
          audio.playWhoosh();
        }
        return;
      }

      // Allow cancelling late part of basic attack into combo!
      if (p.state === 'attack' && p.attackProgress < 0.45) return;

      // Push into combo buffer
      this.inputBuffer.push(btn);
      if (this.inputBuffer.length > 5) this.inputBuffer.shift();
      this.inputBufferTimer = CONST.COMBO_WINDOW;

      // Check unlockable Hobo combos!
      const matched = matchCombo(this.inputBuffer, this.unlockedCombos);
      if (matched) {
        this._triggerSpecialCombo(matched);
        this.inputBuffer = [];
        this.inputBufferTimer = 0;
        return;
      }

      // Running attack!
      if (p.isRunning && Math.abs(p.vx) > 120) {
        p.state = 'attack';
        p.attackType = 'dash_kick';
        p.attackDur = 0.34;
        p.stateTimer = 0.34;
        p.attackProgress = 0;
        p.attackHitDone = false;
        p.vx = p.facing * 430;
        p.isRunning = false;
        audio.playWhoosh();
        return;
      }

      // Standard Punch / Kick
      p.state = 'attack';
      p.attackProgress = 0;
      p.attackHitDone = false;
      if (btn === 'A') {
        p.punchStep = (p.punchStep + 1) % 3;
        if (p.punchStep === 0) {
          p.attackType = 'heavy';
          p.attackDur = 0.28;
        } else {
          p.attackType = p.punchStep === 1 ? 'punch1' : 'punch2';
          p.attackDur = 0.21;
        }
      } else {
        p.attackType = 'kick';
        p.attackDur = 0.29;
      }
      p.stateTimer = p.attackDur;
      audio.playWhoosh();
    }

    _triggerSpecialCombo(combo) {
      const p = this.player;
      p.state = 'combo';
      p.activeCombo = combo.id;
      p.comboHitDone = false;
      p.attackProgress = 0;
      p.vx = 0;
      p.vy = 0;

      this._spawnFloatingText(p.x, p.y - 132, combo.shout, combo.color, 26);

      // Show expressive close-up face cut-in & HUD face override!
      const faceMap = {
        spit: { faceKey: 'face_burp', bg: '#7bd62b' },
        burp: { faceKey: 'face_burp', bg: '#6ac41f' },
        fart: { faceKey: 'face_smug', bg: '#63b522' },
        booger: { faceKey: 'face_smug', bg: '#8dd624' },
        belly: { faceKey: 'face_ultimate', bg: '#f59e24' },
        puke: { faceKey: 'face_ultimate', bg: '#4ad620' }
      };
      const fm = faceMap[combo.id] || { faceKey: 'face_angry', bg: '#d94c24' };
      this.reactionCutIn = {
        faceKey: fm.faceKey,
        label: combo.shout,
        bg: fm.bg,
        timer: 1.05,
        maxTimer: 1.05
      };
      this.faceOverride = { key: fm.faceKey, timer: 1.15 };

      if (combo.id === 'spit') {
        p.attackDur = 0.34;
        p.stateTimer = 0.34;
        audio.playSpit();
        this.projectiles.push({
          kind: 'spit',
          x: p.x + p.facing * 28,
          y: p.y,
          z: 86,
          vx: p.facing * 680,
          vy: 0,
          facing: p.facing,
          dmg: combo.damage,
          knockback: combo.knockback,
          pierce: false,
          life: 0.9,
          maxLife: 0.9,
          hitIds: new Set()
        });
      } else if (combo.id === 'burp') {
        p.attackDur = 0.48;
        p.stateTimer = 0.48;
        audio.playBurp();
        this._addShake(0.22, 6);
        this.projectiles.push({
          kind: 'burp',
          x: p.x + p.facing * 24,
          y: p.y,
          z: 84,
          vx: p.facing * 90,
          vy: 0,
          facing: p.facing,
          dmg: combo.damage,
          knockback: combo.knockback,
          pierce: true,
          breaksShield: true,
          life: 0.44,
          maxLife: 0.44,
          hitIds: new Set()
        });
      } else if (combo.id === 'fart') {
        p.attackDur = 0.42;
        p.stateTimer = 0.42;
        audio.playFart();
        this.projectiles.push({
          kind: 'fart',
          x: p.x - p.facing * 32,
          y: p.y,
          z: 42,
          vx: -p.facing * 35,
          vy: 0,
          facing: p.facing,
          dmg: combo.damage,
          knockback: combo.knockback,
          pierce: true,
          breaksShield: true,
          tickRate: 0.38,
          tickTimer: 0,
          life: 2.8,
          maxLife: 2.8,
          hitIds: new Set()
        });
      } else if (combo.id === 'booger') {
        p.attackDur = 0.38;
        p.stateTimer = 0.38;
        audio.playBooger();
        this.projectiles.push({
          kind: 'booger',
          x: p.x + p.facing * 28,
          y: p.y,
          z: 86,
          vx: p.facing * 620,
          vy: 0,
          facing: p.facing,
          dmg: combo.damage,
          knockback: combo.knockback,
          pierce: true,
          breaksShield: true,
          life: 1.15,
          maxLife: 1.15,
          hitIds: new Set()
        });
      } else if (combo.id === 'belly') {
        p.attackDur = 0.58;
        p.stateTimer = 0.58;
        p.vz = 470;
        p.z = 2;
        p.vx = p.facing * 340;
        audio.playJump();
      } else if (combo.id === 'puke') {
        p.attackDur = 0.68;
        p.stateTimer = 0.68;
        audio.playPuke();
        this._addShake(0.35, 7);
        this.projectiles.push({
          kind: 'puke',
          owner: p,
          x: p.x + p.facing * 26,
          y: p.y,
          z: 84,
          vx: 0,
          vy: 0,
          facing: p.facing,
          dmg: combo.damage,
          knockback: combo.knockback,
          pierce: true,
          breaksShield: true,
          life: 0.62,
          maxLife: 0.62,
          hitIds: new Set()
        });
      }
    }

    _findNearbyProp(p) {
      let best = null;
      let bestDist = 66;
      for (const prop of this.props) {
        if (prop.thrown) continue;
        const dx = Math.abs(prop.x - p.x);
        const dy = Math.abs(prop.y - p.y);
        const d = Math.hypot(dx, dy * 1.4);
        if (d < bestDist) {
          bestDist = d;
          best = prop;
        }
      }
      return best;
    }

    _eatFood(food) {
      const p = this.player;
      this.props = this.props.filter((pr) => pr !== food);
      const before = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + food.heal);
      const gained = p.hp - before;
      audio.playEat();
      this._spawnFloatingText(
        p.x,
        p.y - 104,
        gained > 0 ? `+${gained} HP!` : '¡QUÉ RICO!',
        '#7cff54',
        22
      );
      this.score += 100;
    }

    _throwHeldProp() {
      const p = this.player;
      const prop = p.heldProp;
      p.heldProp = null;
      prop.x = p.x + p.facing * 22;
      prop.y = p.y;
      prop.z = 82;
      prop.vx = p.facing * 640;
      prop.vy = 0;
      prop.vz = 150;
      prop.thrown = true;
      prop.thrownBy = 'player';
      prop.hitIds = new Set();
      this.props.push(prop);
      audio.playWhoosh();
      this._spawnFloatingText(p.x, p.y - 110, '¡TOMA BASURA!', '#ffd147', 19);
    }

    _update(dt) {
      this.time += dt;

      if (this.mode === 'title') {
        return;
      }
      if (this.mode === 'paused' || this.mode === 'gameover' || this.mode === 'victory') {
        return;
      }

      if (this.hitstop > 0) {
        this.hitstop -= dt;
        return;
      }

      if (this.shakeTime > 0) {
        this.shakeTime -= dt;
      }

      if (this.speech) {
        this.speech.timer -= dt;
        if (this.speech.timer <= 0) this.speech = null;
      }

      if (this.unlockBanner) {
        this.unlockBanner.timer -= dt;
        if (this.unlockBanner.timer <= 0) this.unlockBanner = null;
      }

      if (this.reactionCutIn) {
        this.reactionCutIn.timer -= dt;
        if (this.reactionCutIn.timer <= 0) this.reactionCutIn = null;
      }

      if (this.faceOverride) {
        this.faceOverride.timer -= dt;
        if (this.faceOverride.timer <= 0) this.faceOverride = null;
      }

      if (this.mode === 'intro') {
        this._updateIntro(dt);
        this._updateFX(dt);
        return;
      }

      // Combo input buffer decay
      if (this.inputBufferTimer > 0) {
        this.inputBufferTimer -= dt;
        if (this.inputBufferTimer <= 0) {
          this.inputBuffer = [];
        }
      }

      if (this.hitCounterTimer > 0) {
        this.hitCounterTimer -= dt;
        if (this.hitCounterTimer <= 0) {
          this.hitCounter = 0;
        }
      }

      if (this.goArrowTimer > 0) {
        this.goArrowTimer -= dt;
      }

      this._updatePlayer(dt);
      this._updateEncounters();
      this._updateEnemies(dt);
      this._updateProps(dt);
      this._updateProjectiles(dt);
      this._updateFX(dt);
      this._updateCamera(dt);
    }

    _updatePlayer(dt) {
      const p = this.player;
      if (p.invulnTimer > 0) p.invulnTimer -= dt;
      if (p.hitFlash > 0) p.hitFlash -= dt;

      // Auto-eat food if walking directly over it!
      if (p.z < 12 && p.state !== 'dead') {
        for (const prop of this.props) {
          if (prop.isFood && prop.z < 15 && Math.abs(prop.x - p.x) < 34 && Math.abs(prop.y - p.y) < 24) {
            this._eatFood(prop);
            break;
          }
        }
      }

      // Gravity
      if (p.z > 0 || p.vz !== 0) {
        p.z += p.vz * dt;
        p.vz -= CONST.GRAVITY * dt;
        if (p.z <= 0) {
          p.z = 0;
          p.vz = 0;
          // Belly flop landing impact!
          if (p.state === 'combo' && p.activeCombo === 'belly' && !p.comboHitDone) {
            p.comboHitDone = true;
            this._executeBellySlamImpact();
          }
          if (p.state === 'knockback') {
            p.state = 'down';
            p.stateTimer = 0.65;
            p.vx = 0;
            this._addShake(0.14, 5);
          }
        }
      }

      if (p.state === 'dead') return;

      if (p.state === 'down') {
        p.stateTimer -= dt;
        if (p.stateTimer <= 0) {
          p.state = 'idle';
          p.invulnTimer = 1.1;
        }
        return;
      }

      if (p.state === 'hurt' || p.state === 'knockback') {
        p.x += p.vx * dt;
        p.vx *= Math.pow(0.05, dt);
        p.stateTimer -= dt;
        if (p.state === 'hurt' && p.stateTimer <= 0) {
          p.state = 'idle';
        }
        this._clampEntityToBounds(p);
        return;
      }

      if (p.state === 'combo') {
        p.stateTimer -= dt;
        p.attackProgress = 1 - Math.max(0, p.stateTimer / p.attackDur);
        if (p.activeCombo === 'belly') {
          p.x += p.vx * dt;
          if (p.z === 0) p.vx *= 0.8;
        }
        if (p.stateTimer <= 0) {
          p.state = 'idle';
          p.activeCombo = null;
          p.vx = 0;
        }
        this._clampEntityToBounds(p);
        return;
      }

      if (p.state === 'attack') {
        p.stateTimer -= dt;
        p.attackProgress = 1 - Math.max(0, p.stateTimer / p.attackDur);
        if (p.attackType === 'dash_kick' || p.attackType === 'jump_kick') {
          p.x += p.vx * dt;
          p.vx *= Math.pow(0.2, dt);
        }
        // Hit frame
        if (!p.attackHitDone && p.attackProgress >= 0.34) {
          p.attackHitDone = true;
          this._checkPlayerMeleeHit();
        }
        if (p.stateTimer <= 0) {
          p.state = 'idle';
          p.attackType = null;
        }
        this._clampEntityToBounds(p);
        return;
      }

      // Movement
      let mx = 0;
      let my = 0;
      if (this.controlScheme === 'classic') {
        if (this.keys['ArrowLeft']) mx -= 1;
        if (this.keys['ArrowRight']) mx += 1;
        if (this.keys['ArrowUp']) my -= 1;
        if (this.keys['ArrowDown']) my += 1;
      } else {
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) mx -= 1;
        if (this.keys['KeyD'] || this.keys['ArrowRight']) mx += 1;
        if (this.keys['KeyW'] || this.keys['ArrowUp']) my -= 1;
        if (this.keys['KeyS'] || this.keys['ArrowDown']) my += 1;
      }

      if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
      if (mx === 0) p.isRunning = false;

      const baseSpeedX = p.heldProp ? 195 : (p.isRunning ? 360 : 235);
      const baseSpeedY = p.heldProp ? 130 : 165;
      p.vx = mx * baseSpeedX;
      p.vy = my * baseSpeedY;

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      this._clampEntityToBounds(p);
    }

    _clampEntityToBounds(e) {
      const minX = this.camLockX !== null ? this.camLockX + 34 : Math.max(34, this.camX + 30);
      const maxX =
        this.camLockX !== null
          ? this.camLockX + CONST.WIDTH - 34
          : CONST.WORLD_LENGTH - 34;
      if (e.x < minX) e.x = minX;
      if (e.x > maxX) e.x = maxX;
      if (e.y < CONST.LANE_MIN_Y) e.y = CONST.LANE_MIN_Y;
      if (e.y > CONST.LANE_MAX_Y) e.y = CONST.LANE_MAX_Y;
    }

    _checkPlayerMeleeHit() {
      const p = this.player;
      const specMap = {
        punch1: { reach: 76, dmg: 13, kb: 120, knock: false, heavy: false, breaksShield: false },
        punch2: { reach: 80, dmg: 15, kb: 150, knock: false, heavy: false, breaksShield: false },
        heavy: { reach: 84, dmg: 22, kb: 340, knock: true, heavy: true, breaksShield: true },
        kick: { reach: 88, dmg: 19, kb: 290, knock: true, heavy: true, breaksShield: true },
        dash_kick: { reach: 94, dmg: 26, kb: 430, knock: true, heavy: true, breaksShield: true },
        jump_kick: { reach: 88, dmg: 22, kb: 350, knock: true, heavy: true, breaksShield: true }
      };
      const atk = specMap[p.attackType] || specMap.punch1;

      for (const e of this.enemies) {
        if (e.state === 'dead' || e.state === 'down' || e.invulnTimer > 0) continue;
        const dx = (e.x - p.x) * p.facing;
        const dy = Math.abs(e.y - p.y);
        if (dx >= -14 && dx <= atk.reach && dy <= CONST.Z_HIT_TOLERANCE) {
          this._damageEnemy(e, atk.dmg, p.facing * atk.kb, atk.knock, atk.heavy, atk.breaksShield);
        }
      }
    }

    _executeBellySlamImpact() {
      const p = this.player;
      const combo = getComboById('belly');
      audio.playBellySlam();
      this._addShake(0.35, 11);
      this._spawnStarburst(p.x, p.y - 10, '#ffb733');
      for (const e of this.enemies) {
        if (e.state === 'dead') continue;
        const dist = Math.hypot(e.x - p.x, (e.y - p.y) * 1.6);
        if (dist <= 165) {
          const dir = e.x >= p.x ? 1 : -1;
          this._damageEnemy(e, combo.damage, dir * combo.knockback, true, true, true);
        }
      }
    }

    _damageEnemy(e, dmg, kbX, knockdown, heavy, breaksShield) {
      // Riot cop shield check (if facing the attack)
      const hitFromFront = (kbX > 0 && e.facing < 0) || (kbX < 0 && e.facing > 0);
      if (e.type === 'riot' && e.shieldHp > 0 && hitFromFront) {
        if (breaksShield) {
          e.shieldHp -= dmg * 1.25;
          audio.playShieldClang();
          this._spawnStarburst(e.x - e.facing * 20, e.y - 52, '#73d2ff');
          if (e.shieldHp <= 0) {
            e.shieldHp = 0;
            this._spawnFloatingText(e.x, e.y - 110, '¡ESCUDO ROTO!', '#73d2ff', 22);
            this._addShake(0.18, 6);
          } else {
            this._spawnFloatingText(e.x, e.y - 100, '¡CLANG!', '#a9e2ff', 18);
          }
          e.x += Math.sign(kbX) * 18;
          return;
        } else {
          audio.playShieldClang();
          this._spawnFloatingText(e.x, e.y - 100, '¡BLOQUEADO! (USA S)', '#a9e2ff', 16);
          return;
        }
      }

      e.hp -= dmg;
      e.hitFlash = 0.12;
      this.hitCounter++;
      this.hitCounterTimer = 2.4;
      if (this.hitCounter > this.maxComboHits) this.maxComboHits = this.hitCounter;

      const words = heavy ? ['¡POW!', '¡CRACK!', '¡ZAS!', '¡BOOM!'] : ['¡SMACK!', '¡PAF!', '¡TOMA!'];
      const word = words[Math.floor(Math.random() * words.length)];
      this._spawnStarburst(e.x, e.y - e.z - 54, heavy ? '#ff9924' : '#ffe138');
      this._spawnFloatingText(e.x, e.y - e.z - 92, word, heavy ? '#ffcf33' : '#fff5cf', heavy ? 22 : 17);

      if (heavy) {
        audio.playPunch(true);
        this.hitstop = 0.048;
        this._addShake(0.14, 5);
      } else {
        audio.playPunch(false);
        this.hitstop = 0.025;
      }

      if (e.hp <= 0) {
        e.hp = 0;
        e.state = 'knockback';
        e.vx = kbX || (this.player.facing * 320);
        e.vz = 380;
        e.z = Math.max(1, e.z);
        e.deadTimer = 1.4;
        this.score += e.score;
        this.koCount++;
        audio.playKO();
        this._spawnFloatingText(e.x, e.y - 115, '¡K.O.!', '#ff4c2e', 26);

        // Maybe drop healing food!
        if (Math.random() < e.dropChance) {
          const foods = ['burger', 'donut', 'pizza'];
          const kind = e.preferDrop || foods[Math.floor(Math.random() * foods.length)];
          this.props.push(Entities.createFood(kind, e.x, e.y));
        }
        return;
      }

      // Boss & Brawlers resist light stagger slightly
      const superArmor = (e.type === 'boss' || e.type === 'brawler') && e.state === 'attack' && !heavy;
      if (!superArmor) {
        if (knockdown) {
          e.state = 'knockback';
          e.vx = kbX;
          e.vz = 320;
          e.z = Math.max(1, e.z);
        } else {
          e.state = 'hurt';
          e.stateTimer = 0.28;
          e.vx = kbX * 0.45;
        }
      }
    }

    _damagePlayer(dmg, kbX, knockdown) {
      const p = this.player;
      if (p.invulnTimer > 0 || p.state === 'dead' || p.state === 'down') return;

      if (!this.cheats.godMode) {
        p.hp = Math.max(0, p.hp - dmg);
      }
      p.hitFlash = 0.16;
      p.heldProp = null;
      this.hitCounter = 0;
      this.faceOverride = { key: 'face_hurt', timer: 0.85 };
      if (knockdown) {
        this.reactionCutIn = {
          faceKey: 'face_hurt',
          label: '¡AUCH!',
          bg: '#cc2b2b',
          timer: 0.72,
          maxTimer: 0.72
        };
      }
      audio.playHurt();
      this._spawnStarburst(p.x, p.y - p.z - 54, '#ff4d36');
      this._addShake(0.16, 6);

      if (p.hp <= 0) {
        p.state = 'dead';
        p.vx = kbX;
        p.vz = 320;
        p.z = 2;
        audio.playKO();
        setTimeout(() => {
          if (this.mode === 'playing') this._endGame(false);
        }, 1250);
        return;
      }

      if (knockdown) {
        p.state = 'knockback';
        p.vx = kbX;
        p.vz = 300;
        p.z = 2;
      } else {
        p.state = 'hurt';
        p.stateTimer = 0.28;
        p.vx = kbX * 0.5;
        p.invulnTimer = 0.45;
      }
    }

    _updateEncounters() {
      // Check if an active encounter's current wave is cleared
      if (this.activeEncounter) {
        const alive = this.enemies.some((e) => e.hp > 0);
        if (!alive) {
          this.activeWaveIdx++;
          if (this.activeWaveIdx < this.activeEncounter.waves.length) {
            this._spawnWave(this.activeEncounter, this.activeWaveIdx);
          } else {
            // Encounter cleared!
            const cleared = this.activeEncounter;
            this.encountersDone.add(cleared.id);
            this.activeEncounter = null;
            this.camLockX = null;

            if (cleared.isBoss) {
              this._endGame(true);
              return;
            }

            // Unlock new Hobo combo!
            if (cleared.unlockComboAfter && !this.unlockedCombos.has(cleared.unlockComboAfter)) {
              this.unlockedCombos.add(cleared.unlockComboAfter);
              const combo = getComboById(cleared.unlockComboAfter);
              if (combo) {
                this.unlockBanner = { combo, timer: 4.8 };
                audio.playUnlock();
              }
            }

            // Small heal between major encounters
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 18);
            this.goArrowTimer = 4.2;
            audio.playGoBeep();
          }
        }
        return;
      }

      // Check trigger for next encounter
      for (const enc of CONST.ENCOUNTERS) {
        if (this.encountersDone.has(enc.id)) continue;
        if (this.player.x >= enc.triggerX) {
          this.activeEncounter = enc;
          this.activeWaveIdx = 0;
          this.camLockX = enc.lockX;
          this._spawnWave(enc, 0);
          if (enc.isBoss) {
            audio.startMusic('boss');
            audio.playBossRoar();
            this._addShake(0.4, 8);
          }
          break;
        }
      }
    }

    _spawnWave(enc, waveIdx) {
      const diff = CONST.DIFFICULTY[this.difficulty];
      const list = enc.waves[waveIdx];
      list.forEach((item, idx) => {
        const spawnX =
          item.side === 'left'
            ? enc.lockX - 48 - idx * 42
            : enc.lockX + CONST.WIDTH + 48 + idx * 42;
        const e = Entities.createEnemy(item.type, spawnX, item.y, diff);
        this.enemies.push(e);
        if (item.type === 'boss') {
          this.speech = {
            target: e,
            text: '¡SOY EL COMISARIO BIGOTES! ¡NUNCA LLEGARÁS A FELICIA SMOKE!',
            timer: 3.2
          };
        }
      });
    }

    _updateEnemies(dt) {
      const p = this.player;
      const diff = CONST.DIFFICULTY[this.difficulty];

      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.invulnTimer > 0) e.invulnTimer -= dt;
        if (e.hitFlash > 0) e.hitFlash -= dt;
        if (e.attackCooldown > 0) e.attackCooldown -= dt;

        // Gravity
        if (e.z > 0 || e.vz !== 0) {
          e.z += e.vz * dt;
          e.vz -= CONST.GRAVITY * dt;
          if (e.z <= 0) {
            e.z = 0;
            e.vz = 0;
            if (e.type === 'boss' && e.state === 'attack' && e.attackType === 'boss_slam') {
              // Boss electric slam shockwave!
              audio.playBellySlam();
              this._addShake(0.35, 10);
              this._spawnStarburst(e.x, e.y - 8, '#47d4ff');
              if (Math.hypot(p.x - e.x, (p.y - e.y) * 1.6) < 150) {
                this._damagePlayer(e.damage + 6, (p.x >= e.x ? 1 : -1) * 380, true);
              }
            }
            if (e.hp <= 0) {
              e.state = 'dead';
              e.vx = 0;
            } else if (e.state === 'knockback') {
              e.state = 'down';
              e.stateTimer = 0.72;
              e.vx = 0;
            }
          }
        }

        if (e.state === 'dead') {
          e.deadTimer -= dt;
          if (e.deadTimer <= 0) {
            this.enemies.splice(i, 1);
          }
          continue;
        }

        if (e.state === 'down') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            e.state = 'idle';
            e.invulnTimer = 0.45;
          }
          continue;
        }

        if (e.state === 'hurt' || e.state === 'knockback') {
          e.x += e.vx * dt;
          e.vx *= Math.pow(0.08, dt);
          e.stateTimer -= dt;
          if (e.state === 'hurt' && e.stateTimer <= 0) {
            e.state = 'idle';
          }
          continue;
        }

        if (e.state === 'attack') {
          e.stateTimer -= dt;
          e.attackProgress = 1 - Math.max(0, e.stateTimer / e.attackDur);
          if (e.attackType === 'dash_kick' || e.attackType === 'boss_slam') {
            e.x += e.vx * dt;
          }
          if (!e.attackHitDone && e.attackProgress >= 0.48 && e.attackType !== 'boss_slam') {
            e.attackHitDone = true;
            const dx = (p.x - e.x) * e.facing;
            const dy = Math.abs(p.y - e.y);
            if (dx >= -10 && dx <= e.range + 12 && dy <= 38 && p.z < 46) {
              const knock = e.type === 'brawler' || e.type === 'boss' || e.attackType === 'dash_kick';
              this._damagePlayer(e.damage, e.facing * (knock ? 320 : 140), knock);
            }
          }
          if (e.stateTimer <= 0) {
            e.state = 'idle';
            e.attackType = null;
            e.vx = 0;
          }
          continue;
        }

        // Boss reinforcements at 65% and 30% HP!
        if (e.type === 'boss') {
          if (!e.bossSummon1 && e.hp < e.maxHp * 0.66) {
            e.bossSummon1 = true;
            this.speech = { target: e, text: '¡REFUERZOS! ¡ATRÁPENLO!', timer: 2.2 };
            audio.playBossRoar();
            this.enemies.push(Entities.createEnemy('cop', this.camX - 40, 365, diff));
            this.enemies.push(Entities.createEnemy('cop', this.camX + CONST.WIDTH + 40, 465, diff));
          } else if (!e.bossSummon2 && e.hp < e.maxHp * 0.32) {
            e.bossSummon2 = true;
            this.speech = { target: e, text: '¡ESCUADRÓN ANTIDISTURBIOS, AHORA!', timer: 2.2 };
            audio.playBossRoar();
            this.enemies.push(Entities.createEnemy('riot', this.camX + CONST.WIDTH + 40, 410, diff));
            this.props.push(Entities.createFood('burger', this.camX + 180, 425));
          }
          e.bossSpecialCd -= dt;
        }

        // AI navigation toward a flanking slot left/right of player
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        e.facing = dx >= 0 ? 1 : -1;

        const desiredX = p.x - e.facing * (e.range - 10);
        const moveX = desiredX - e.x;
        const moveY = dy;
        const distToSlot = Math.hypot(moveX, moveY);

        // Boss special jump slam!
        if (e.type === 'boss' && e.bossSpecialCd <= 0 && Math.abs(dx) < 280) {
          e.bossSpecialCd = 5.2;
          e.state = 'attack';
          e.attackType = 'boss_slam';
          e.attackDur = 0.72;
          e.stateTimer = 0.72;
          e.attackHitDone = false;
          e.vz = 560;
          e.z = 2;
          e.vx = e.facing * 230;
          audio.playBossRoar();
          this._spawnFloatingText(e.x, e.y - 135, '¡ELECTRO-GOLPE!', '#47d4ff', 22);
          continue;
        }

        if (Math.abs(dx) <= e.range && Math.abs(dy) <= 30 && e.attackCooldown <= 0) {
          // Attack!
          e.state = 'attack';
          e.attackDur = e.type === 'brawler' ? 0.48 : 0.36;
          e.stateTimer = e.attackDur;
          e.attackProgress = 0;
          e.attackHitDone = false;
          e.attackCooldown = e.attackCd * (0.85 + Math.random() * 0.35);
          e.vx = 0;
          e.vy = 0;
          if (e.type === 'punk' && Math.random() < 0.45) {
            e.attackType = 'dash_kick';
            e.vx = e.facing * 220;
          } else if (e.type === 'cop' || e.type === 'boss') {
            e.attackType = 'baton';
          } else {
            e.attackType = 'enemy_punch';
          }
          audio.playWhoosh();
        } else if (distToSlot > 8) {
          const nx = moveX / distToSlot;
          const ny = moveY / distToSlot;
          e.vx = nx * e.speed;
          e.vy = ny * (e.speed * 0.72);
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          if (e.y < CONST.LANE_MIN_Y) e.y = CONST.LANE_MIN_Y;
          if (e.y > CONST.LANE_MAX_Y) e.y = CONST.LANE_MAX_Y;
        } else {
          e.vx = 0;
          e.vy = 0;
        }
      }
    }

    _updateProps(dt) {
      for (let i = this.props.length - 1; i >= 0; i--) {
        const prop = this.props[i];
        if (prop.z > 0 || prop.vz !== 0 || prop.thrown) {
          prop.x += prop.vx * dt;
          prop.y += prop.vy * dt;
          prop.z += prop.vz * dt;
          prop.vz -= CONST.GRAVITY * dt;
          if (prop.thrown) prop.rot += Math.sign(prop.vx || 1) * 11 * dt;

          // Check hit against enemies if thrown!
          if (prop.thrown && prop.thrownBy === 'player') {
            for (const e of this.enemies) {
              if (e.state === 'dead' || prop.hitIds.has(e.id)) continue;
              if (Math.abs(e.x - prop.x) < 42 && Math.abs(e.y - prop.y) < 38) {
                prop.hitIds.add(e.id);
                if (prop.sound === 'trash') audio.playTrashClang();
                else if (prop.sound === 'glass') audio.playGlassBreak();
                else audio.playWoodBreak();

                this._damageEnemy(
                  e,
                  prop.dmg,
                  Math.sign(prop.vx || 1) * prop.knockback,
                  true,
                  true,
                  true
                );
                prop.durable--;
                if (prop.durable <= 0) {
                  if (prop.mayDropFood && Math.random() < 0.7) {
                    this.props.push(Entities.createFood('burger', prop.x, prop.y));
                  }
                  this.props.splice(i, 1);
                  break;
                } else {
                  // Bounce off!
                  prop.vx = -prop.vx * 0.35;
                  prop.vz = 260;
                }
              }
            }
            if (!this.props[i]) continue;
          }

          if (prop.z <= 0) {
            prop.z = 0;
            prop.vz = 0;
            prop.vx = 0;
            prop.rot = 0;
            if (prop.thrown) {
              prop.thrown = false;
              if (prop.sound === 'glass') {
                audio.playGlassBreak();
                this.props.splice(i, 1);
                continue;
              } else if (prop.sound === 'wood') {
                audio.playWoodBreak();
                if (prop.mayDropFood && Math.random() < 0.65) {
                  this.props.push(Entities.createFood('pizza', prop.x, prop.y));
                }
                this.props.splice(i, 1);
                continue;
              } else {
                audio.playTrashClang();
              }
            }
          }
        }
      }
    }

    _updateProjectiles(dt) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        if (pr.life <= 0) {
          this.projectiles.splice(i, 1);
          continue;
        }

        if (pr.kind === 'puke' && pr.owner) {
          pr.x = pr.owner.x + pr.facing * 22;
          pr.y = pr.owner.y;
        } else {
          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;
        }

        // Periodic tick reset for lingering fart cloud
        if (pr.kind === 'fart') {
          pr.tickTimer += dt;
          if (pr.tickTimer >= pr.tickRate) {
            pr.tickTimer = 0;
            pr.hitIds.clear();
          }
        }

        // Hit checks
        for (const e of this.enemies) {
          if (e.state === 'dead' || pr.hitIds.has(e.id)) continue;
          let hit = false;
          if (pr.kind === 'puke') {
            const dx = (e.x - pr.x) * pr.facing;
            hit = dx >= 0 && dx <= 240 && Math.abs(e.y - pr.y) <= 44;
          } else if (pr.kind === 'burp') {
            const dx = (e.x - pr.x) * pr.facing;
            hit = dx >= -10 && dx <= 125 && Math.abs(e.y - pr.y) <= 48;
          } else if (pr.kind === 'fart') {
            hit = Math.hypot(e.x - pr.x, (e.y - pr.y) * 1.4) <= 68;
          } else {
            hit = Math.abs(e.x - pr.x) < 34 && Math.abs(e.y - pr.y) < 36;
          }

          if (hit) {
            pr.hitIds.add(e.id);
            const kbDir = pr.kind === 'fart' ? (e.x >= pr.x ? 1 : -1) : pr.facing;
            const knock = pr.kind !== 'spit' && pr.kind !== 'fart';
            this._damageEnemy(e, pr.dmg, kbDir * pr.knockback, knock, true, !!pr.breaksShield);
            if (!pr.pierce) {
              this.projectiles.splice(i, 1);
              break;
            }
          }
        }
      }
    }

    _updateFX(dt) {
      for (let i = this.fx.length - 1; i >= 0; i--) {
        this.fx[i].life -= dt;
        if (this.fx[i].life <= 0) this.fx.splice(i, 1);
      }
      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i];
        t.life -= dt;
        t.y -= 42 * dt;
        if (t.life <= 0) this.texts.splice(i, 1);
      }
    }

    _updateCamera(dt) {
      let target = this.player.x - CONST.WIDTH * 0.36;
      if (this.camLockX !== null) {
        target = this.camLockX;
      }
      target = Math.max(0, Math.min(CONST.WORLD_LENGTH - CONST.WIDTH, target));
      this.camX += (target - this.camX) * Math.min(1, dt * 6.5);
    }

    _addShake(dur, mag) {
      this.shakeTime = Math.max(this.shakeTime, dur);
      this.shakeMag = Math.max(this.shakeMag, mag);
    }

    _spawnStarburst(x, y, color) {
      this.fx.push({ x, y, color, life: 0.22, maxLife: 0.22 });
    }

    _spawnFloatingText(x, y, text, color = '#fff', size = 20) {
      this.texts.push({ x, y, text, color, size, life: 0.95, maxLife: 0.95 });
    }

    _endGame(victory) {
      this.mode = victory ? 'victory' : 'gameover';
      audio.stopMusic();
      if (victory) audio.playUnlock();

      document.getElementById('end-title').textContent = victory
        ? '¡FELICIA SMOKE ES TUYA!'
        : '¡NOQUEADO!';
      document.getElementById('end-subtitle').textContent = victory
        ? '¡Derrotaste al Comisario Bigotes! Ahora Big Daddy puede volver a soñar con Felicia Smoke en paz.'
        : 'La policía te despertó del sueño de Felicia Smoke... ¡inténtalo de nuevo!';

      document.getElementById('end-stats').innerHTML = `
        <div class="stat-box"><div class="stat-val">${this.score}</div><div class="stat-lbl">Puntaje</div></div>
        <div class="stat-box"><div class="stat-val">${this.koCount}</div><div class="stat-lbl">K.O.s</div></div>
        <div class="stat-box"><div class="stat-val">${this.maxComboHits}</div><div class="stat-lbl">Mejor Racha</div></div>
      `;
      this._showOverlay('overlay-end');
    }

    _getCurrentZoneName() {
      const x = this.player ? this.player.x : 0;
      for (const z of CONST.ZONES) {
        if (x >= z.startX && x <= z.endX) return z.name;
      }
      return CONST.ZONES[0].name;
    }

    _drawHUD(ctx) {
      const p = this.player;
      if (!p || this.mode === 'title') return;

      // Top-left Player HUD panel
      ctx.save();
      let hudFace = 'face_normal';
      if (this.faceOverride) {
        hudFace = this.faceOverride.key;
      } else if (p.state === 'hurt' || p.state === 'knockback' || p.state === 'down' || p.state === 'dead' || p.hp / p.maxHp < 0.34) {
        hudFace = 'face_hurt';
      } else if (p.state === 'attack' || this.hitCounter >= 3) {
        hudFace = 'face_angry';
      }
      Sprites.drawHoboPortrait(ctx, 44, 44, p.hp / p.maxHp, p.hitFlash > 0, hudFace);

      // Name & Health Bar
      ctx.font = '900 18px Impact, "Arial Black", sans-serif';
      ctx.strokeStyle = '#120e0c';
      ctx.lineWidth = 4;
      ctx.textAlign = 'left';
      const label = this.cheats.godMode ? 'BIG DADDY (INMORTAL)' : 'BIG DADDY';
      ctx.strokeText(label, 82, 27);
      ctx.fillStyle = '#ffcc33';
      ctx.fillText(label, 82, 27);

      const bx = 82;
      const by = 34;
      const bw = 228;
      const bh = 22;
      ctx.fillStyle = '#1a1512';
      ctx.fillRect(bx - 3, by - 3, bw + 6, bh + 6);
      ctx.fillStyle = '#4f1e19';
      ctx.fillRect(bx, by, bw, bh);

      const hpRatio = Math.max(0, p.hp / p.maxHp);
      const hpGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
      if (hpRatio > 0.35) {
        hpGrad.addColorStop(0, '#9be838');
        hpGrad.addColorStop(1, '#4c9c1a');
      } else {
        hpGrad.addColorStop(0, '#ff683b');
        hpGrad.addColorStop(1, '#bd1d12');
      }
      ctx.fillStyle = hpGrad;
      ctx.fillRect(bx, by, bw * hpRatio, bh);
      // Glossy Flash bar highlight
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(bx, by + 2, bw * hpRatio, 6);

      ctx.fillStyle = '#fff';
      ctx.font = '900 13px Arial Black, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.ceil(p.hp)} / ${p.maxHp}`, bx + bw / 2, by + 16);

      // Score & Zone pill
      ctx.textAlign = 'left';
      ctx.font = '900 14px Impact, sans-serif';
      ctx.strokeText(`PUNTOS: ${this.score}`, 82, 79);
      ctx.fillStyle = '#fff5dc';
      ctx.fillText(`PUNTOS: ${this.score}`, 82, 79);

      ctx.font = '800 12px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffd670';
      ctx.strokeText(`📍 ${this._getCurrentZoneName()}`, 192, 79);
      ctx.fillText(`📍 ${this._getCurrentZoneName()}`, 192, 79);

      // Live Combo Input Chain Pills
      if (this.inputBuffer.length > 0) {
        let px = 82;
        const py = 90;
        this.inputBuffer.forEach((k) => {
          const disp = this.controlScheme === 'classic' ? k : (k === 'A' ? 'J' : 'K');
          ctx.fillStyle = k === 'A' ? '#ffcf33' : '#ff5b36';
          ctx.strokeStyle = '#120e0c';
          ctx.lineWidth = 2.5;
          ctx.fillRect(px, py, 24, 24);
          ctx.strokeRect(px, py, 24, 24);
          ctx.fillStyle = k === 'A' ? '#16110d' : '#fff';
          ctx.font = '900 14px Arial Black, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(disp, px + 12, py + 17);
          px += 30;
        });
      }

      // Top-right: Combos unlocked & Hit streak
      ctx.textAlign = 'right';
      ctx.font = '900 15px Impact, sans-serif';
      ctx.strokeStyle = '#120e0c';
      ctx.lineWidth = 4;
      const cText = `COMBOS: ${this.unlockedCombos.size}/${COMBOS.length} (P: VER)`;
      ctx.strokeText(cText, CONST.WIDTH - 18, 30);
      ctx.fillStyle = '#a4eb49';
      ctx.fillText(cText, CONST.WIDTH - 18, 30);

      if (this.hitCounter >= 2) {
        const pulse = 1 + Math.sin(this.time * 18) * 0.06;
        ctx.save();
        ctx.translate(CONST.WIDTH - 24, 66);
        ctx.scale(pulse, pulse);
        ctx.font = '900 30px Impact, "Arial Black", sans-serif';
        ctx.strokeStyle = '#120e0c';
        ctx.lineWidth = 6;
        const hStr = `${this.hitCounter} HITS!`;
        ctx.strokeText(hStr, 0, 0);
        ctx.fillStyle = this.hitCounter >= 6 ? '#ff5930' : '#ffd138';
        ctx.fillText(hStr, 0, 0);
        ctx.restore();
      }

      // Boss Health Bar at bottom center
      const boss = this.enemies.find((e) => e.type === 'boss' && e.hp > 0);
      if (boss) {
        const bw2 = 460;
        const bh2 = 24;
        const bx2 = (CONST.WIDTH - bw2) / 2;
        const by2 = CONST.HEIGHT - 44;
        ctx.fillStyle = '#14100d';
        ctx.fillRect(bx2 - 4, by2 - 4, bw2 + 8, bh2 + 8);
        ctx.fillStyle = '#471512';
        ctx.fillRect(bx2, by2, bw2, bh2);
        ctx.fillStyle = '#ff3624';
        ctx.fillRect(bx2, by2, bw2 * (boss.hp / boss.maxHp), bh2);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(bx2, by2 + 2, bw2 * (boss.hp / boss.maxHp), 6);

        ctx.textAlign = 'center';
        ctx.font = '900 18px Impact, sans-serif';
        ctx.strokeStyle = '#120e0c';
        ctx.lineWidth = 5;
        ctx.strokeText('★ COMISARIO BIGOTES ★', CONST.WIDTH / 2, by2 - 9);
        ctx.fillStyle = '#ffd54a';
        ctx.fillText('★ COMISARIO BIGOTES ★', CONST.WIDTH / 2, by2 - 9);
      }

      // Flashing arcade "GO ->" arrow!
      if (this.goArrowTimer > 0 && Math.floor(this.time * 5.5) % 2 === 0) {
        ctx.save();
        ctx.translate(CONST.WIDTH - 92, 160);
        ctx.fillStyle = '#ffcc29';
        ctx.strokeStyle = '#14100d';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(-45, -20);
        ctx.lineTo(10, -20);
        ctx.lineTo(10, -38);
        ctx.lineTo(54, 0);
        ctx.lineTo(10, 38);
        ctx.lineTo(10, 20);
        ctx.lineTo(-45, 20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#14100d';
        ctx.font = '900 22px Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('¡GO!', -8, 8);
        ctx.restore();
      }

      // Combo Unlocked Flash Popup Banner!
      if (this.unlockBanner) {
        const c = this.unlockBanner.combo;
        const bw3 = 440;
        const bh3 = 96;
        const bx3 = (CONST.WIDTH - bw3) / 2;
        const by3 = 98;
        ctx.fillStyle = 'rgba(24, 20, 17, 0.94)';
        ctx.strokeStyle = '#0c0a08';
        ctx.lineWidth = 4;
        ctx.fillRect(bx3, by3, bw3, bh3);
        ctx.strokeRect(bx3, by3, bw3, bh3);

        ctx.fillStyle = '#9be043';
        ctx.fillRect(bx3 + 4, by3 + 4, bw3 - 8, 26);
        ctx.fillStyle = '#14100d';
        ctx.font = '900 16px Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★ ¡NUEVO COMBO DESBLOQUEADO! ★', CONST.WIDTH / 2, by3 + 23);

        const seqStr = c.seq
          .map((k) => (this.controlScheme === 'classic' ? k : (k === 'A' ? 'J' : 'K')))
          .join(' + ');
        ctx.fillStyle = '#ffd147';
        ctx.font = '900 23px Impact, sans-serif';
        ctx.fillText(`${c.name}  [ ${seqStr} ]`, CONST.WIDTH / 2, by3 + 58);

        ctx.fillStyle = '#f2e8d5';
        ctx.font = '700 12.5px "Trebuchet MS", sans-serif';
        ctx.fillText(c.desc, CONST.WIDTH / 2, by3 + 81);
      }

      // Intro skip prompt
      if (this.mode === 'intro') {
        ctx.textAlign = 'center';
        ctx.font = '900 14px "Trebuchet MS", sans-serif';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 4;
        ctx.strokeText('Pulsa ENTER o ESPACIO para saltar la intro', CONST.WIDTH / 2, CONST.HEIGHT - 16);
        ctx.fillStyle = '#ffebad';
        ctx.fillText('Pulsa ENTER o ESPACIO para saltar la intro', CONST.WIDTH / 2, CONST.HEIGHT - 16);
      }

      ctx.restore();
    }

    _drawSpeechBubble(ctx) {
      if (!this.speech || !this.speech.target) return;
      const t = this.speech.target;
      const sx = t.x - this.camX;
      const sy = t.y - t.z - 128;

      ctx.save();
      ctx.font = '900 14px "Trebuchet MS", sans-serif';
      const w = Math.max(140, ctx.measureText(this.speech.text).width + 28);
      const h = 38;
      const bx = Math.max(16, Math.min(CONST.WIDTH - w - 16, sx - w / 2));
      const by = Math.max(16, sy - h);

      ctx.fillStyle = '#fffdf5';
      ctx.strokeStyle = '#14100d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(bx, by, w, h, 10);
      } else {
        ctx.rect(bx, by, w, h);
      }
      ctx.fill();
      ctx.stroke();

      // Tail
      ctx.beginPath();
      ctx.moveTo(sx - 8, by + h);
      ctx.lineTo(sx, by + h + 12);
      ctx.lineTo(sx + 8, by + h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#14100d';
      ctx.textAlign = 'center';
      ctx.fillText(this.speech.text, bx + w / 2, by + 24);
      ctx.restore();
    }

    _render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, CONST.WIDTH, CONST.HEIGHT);

      ctx.save();
      if (this.shakeTime > 0) {
        const sx = (Math.random() - 0.5) * this.shakeMag * 2;
        const sy = (Math.random() - 0.5) * this.shakeMag * 2;
        ctx.translate(sx, sy);
      }

      // World backdrop
      World.draw(ctx, this.camX, this.time);

      // Depth-sorted entities (2.5D belt-scroller sorting by Y!)
      ctx.save();
      ctx.translate(-this.camX, 0);

      const renderList = [];
      if (this.player) renderList.push({ y: this.player.y, kind: 'char', ref: this.player });
      for (const e of this.enemies) renderList.push({ y: e.y, kind: 'char', ref: e });
      for (const pr of this.props) renderList.push({ y: pr.y, kind: 'prop', ref: pr });
      for (const pj of this.projectiles) renderList.push({ y: pj.y + 4, kind: 'proj', ref: pj });

      renderList.sort((a, b) => a.y - b.y);

      for (const item of renderList) {
        if (item.kind === 'char') Sprites.drawCharacter(ctx, item.ref, this.time);
        else if (item.kind === 'prop') Sprites.drawProp(ctx, item.ref, this.time);
        else if (item.kind === 'proj') Sprites.drawProjectile(ctx, item.ref, this.time);
      }

      // Nearby grab prompt above props
      if (this.mode === 'playing' && this.player && !this.player.heldProp && this.player.z === 0) {
        const near = this._findNearbyProp(this.player);
        if (near && !near.isFood) {
          const kLabel = this.controlScheme === 'classic' ? 'A' : 'J';
          ctx.font = '900 12px Arial Black, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#120e0c';
          ctx.lineWidth = 3.5;
          ctx.strokeText(`[${kLabel}] AGARRAR`, near.x, near.y - 48);
          ctx.fillStyle = '#ffe14d';
          ctx.fillText(`[${kLabel}] AGARRAR`, near.x, near.y - 48);
        }
      }

      // Comic starbursts
      for (const f of this.fx) {
        Sprites.drawStarburst(ctx, f);
      }

      // Floating comic text
      for (const t of this.texts) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, t.life / 0.35);
        ctx.font = `900 ${t.size}px Impact, "Arial Black", sans-serif`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#120e0c';
        ctx.lineWidth = 5;
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
      }

      ctx.restore();

      // Speech bubbles, comic reaction cut-in & HUD in screen space
      this._drawSpeechBubble(ctx);
      Sprites.drawReactionCutIn(ctx, this.reactionCutIn, this.time);
      this._drawHUD(ctx);

      ctx.restore();
    }

    _loop(now) {
      const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
      this.lastFrame = now;
      this._update(dt);
      this._render();
      requestAnimationFrame((t) => this._loop(t));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.HoboGame.instance = new GameEngine();
  });
})();
