(function () {
  window.HoboGame = window.HoboGame || {};

  const {
    CONST,
    Settings,
    Achievements,
    audio,
    COMBOS,
    Style,
    getComboById,
    matchCombo,
    LEVELS,
    Lighting,
    Particles,
    VFX,
    World,
    Sprites,
    Entities,
    BossCutscene,
    Tutorial
  } = window.HoboGame;

  class GameEngine {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');

      this.mode = 'title'; // title | tutorial | intro | boss_vs | playing | paused | levelclear | gameover | victory
      this.difficulty = 'normal';
      this.selectedLevelIdx = 0;
      this.currentLevelIdx = 0;
      this.currentLevel = LEVELS[0];
      this.prevOverlayReturn = 'title';

      this.cheats = {
        allCombos: false,
        godMode: false,
        skipToBossLevel: null // null | 0 | 1 | 2
      };

      // World & camera state
      this.time = 0;
      this.camX = 0;
      this.camLookAhead = 65;
      this.camLockX = null;
      this.hitstop = 0;
      this.slowMoTimer = 0;
      this.perfectDodgeFlash = 0;
      this.shakeTime = 0;
      this.shakeMag = 0;

      // Entities
      this.player = null;
      this.enemies = [];
      this.props = [];
      this.projectiles = [];
      this.fx = [];
      this.texts = [];
      this.bills = [];
      Particles.clear();
      VFX.clear(); // Decorative flying bills for Palipa/Felicia

      // Progress & stats
      this.score = 0;
      this.koCount = 0;
      this.maxComboHits = 0;
      this.hitCounter = 0;
      this.hitCounterTimer = 0;
      this.unlockedCombos = new Set(['spit']); // Initial combo unlocked so Tutorial & early play shine!
      this.encountersDone = new Set();
      this.activeEncounter = null;
      this.activeWaveIdx = 0;

      // Persistent vibrating GO! arrow until player advances past clearedX + 260
      this.goPendingX = null;

      // Combo input buffer
      this.inputBuffer = [];
      this.inputBufferTimer = 0;

      // Banners, cut-ins, speech
      this.unlockBanner = null;
      this.reactionCutIn = null;
      this.faceOverride = null;
      this.speech = null;
      this.introStep = 0;
      this.introTimer = 0;
      this.introCop = null;

      // Input & keybind listener
      this.keys = {};
      this.lastTapDir = 0;
      this.lastTapTime = 0;
      this.listeningKeyAction = null;

      this._bindUI();
      this._bindInput();
      this._refreshLevelButtons();
      this._refreshControlsHints();
      this._setupTitleScene();

      Settings.onChange(() => {
        audio.applyVolumes();
        this._refreshLevelButtons();
        this._refreshControlsHints();
      });

      this.lastFrame = performance.now();
      requestAnimationFrame((t) => this._loop(t));
    }

    _setupTitleScene() {
      this.currentLevel = LEVELS[0];
      const diff = CONST.DIFFICULTY[this.difficulty];
      this.player = Entities.createPlayer(diff);
      this.player.state = 'idle';
      this.player.x = 240;
      this.player.y = 420;
      this.camX = 0;
      this.enemies = [];
      this.props = Entities.buildPropsForLevel(this.currentLevel);
      this.projectiles = [];
      this.fx = [];
      this.texts = [];
      this.bills = [];
      Particles.clear();
      VFX.clear();
      document.getElementById('btn-skip-tut-top').classList.add('hidden');
      document.getElementById('btn-skip-tut-canvas').classList.add('hidden');
    }

    _refreshLevelButtons() {
      const maxUnlocked = Settings.data.unlockedLevel;
      document.querySelectorAll('.lvl-btn').forEach((btn) => {
        const idx = parseInt(btn.dataset.lvl, 10);
        const locked = idx > maxUnlocked;
        btn.classList.toggle('locked', locked);
        btn.classList.toggle('active', idx === this.selectedLevelIdx);
      });
    }

    _refreshControlsHints() {
      const S = Settings;
      const strip = document.getElementById('title-controls-strip');
      if (strip) {
        strip.innerHTML = `
          <span><b>Mover:</b> ${S.getLabel('left')}${S.getLabel('up')}${S.getLabel('down')}${S.getLabel('right')}</span>
          <span><b>Golpe/Agarrar:</b> ${S.getLabel('punch')}</span>
          <span><b>Patada/Lanzar:</b> ${S.getLabel('kick')}</span>
          <span><b>Esquive:</b> ${S.getLabel('dash')}</span>
          <span><b>HYPE:</b> ${S.getLabel('hype')}</span>
          <span><b>Saltar:</b> ${S.getLabel('jump')}</span>
        `;
      }
      const footer = document.getElementById('footer-keys-hint');
      if (footer) {
        footer.innerHTML = `Esquive: <b>${S.getLabel('dash')}</b> · HYPE: <b>${S.getLabel('hype')}</b> · Combos: <b>${S.getLabel('punch')} / ${S.getLabel('kick')}</b> (remapeables en ⚙ Opciones)`;
      }
    }

    _bindUI() {
      // Difficulty
      document.querySelectorAll('.diff-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.diff-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.difficulty = btn.dataset.diff;
        });
      });

      // Level selector
      document.querySelectorAll('.lvl-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.lvl, 10);
          if (idx > Settings.data.unlockedLevel) return;
          this.selectedLevelIdx = idx;
          this._refreshLevelButtons();
        });
      });

      // Play -> ALWAYS starts with Level 1 Alley Dream Intro FIRST, then hands off to Tutorial (which can be skipped!)
      document.getElementById('btn-play').addEventListener('click', () => {
        audio.init();
        if (this.cheats.skipToBossLevel !== null) {
          this.startCampaign(this.cheats.skipToBossLevel, false);
        } else if (this.selectedLevelIdx === 0) {
          this.startCampaign(0, false, true); // play intro -> then tutorial!
        } else {
          this.startCampaign(this.selectedLevelIdx, false, false);
        }
      });

      document.getElementById('btn-tutorial').addEventListener('click', () => {
        audio.init();
        this.startTutorial();
      });

      const skipTutorial = () => {
        if (this.mode === 'tutorial') {
          Tutorial.stop();
          document.getElementById('btn-skip-tut-top').classList.add('hidden');
          document.getElementById('btn-skip-tut-canvas').classList.add('hidden');
          this._beginLevel1CombatAfterTutorial();
        }
      };
      document.getElementById('btn-skip-tut-top').addEventListener('click', skipTutorial);
      document.getElementById('btn-skip-tut-canvas').addEventListener('click', skipTutorial);

      // Options modal
      const openOptions = (returnTo) => {
        this.prevOverlayReturn = returnTo;
        if (this.mode === 'playing') this.mode = 'paused';
        this._syncOptionsUI();
        this._showOverlay('overlay-options');
      };
      document.getElementById('btn-options').addEventListener('click', () => openOptions('title'));
      document.getElementById('btn-options-top').addEventListener('click', () => {
        openOptions(this.mode === 'title' ? 'title' : 'playing');
      });
      document.getElementById('btn-pause-options').addEventListener('click', () => openOptions('pause'));

      document.getElementById('btn-close-options').addEventListener('click', () => {
        this.listeningKeyAction = null;
        if (this.prevOverlayReturn === 'title') this._showOverlay('overlay-title');
        else if (this.prevOverlayReturn === 'pause') this._showOverlay('overlay-pause');
        else {
          this.mode = 'playing';
          this._showOverlay(null);
        }
      });

      // Graphics buttons
      document.querySelectorAll('.gfx-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          Settings.data.graphics = btn.dataset.gfx;
          Settings.save();
          this._syncOptionsUI();
        });
      });

      // Volume sliders
      ['master', 'music', 'sfx', 'ui'].forEach((k) => {
        const slider = document.getElementById('vol-' + k);
        slider.addEventListener('input', () => {
          Settings.data.volumes[k] = parseInt(slider.value, 10) / 100;
          document.getElementById('val-' + k).textContent = slider.value + '%';
          Settings.save();
          if (k === 'ui') audio.playSoftPop();
        });
      });

      // Keybind presets
      document.getElementById('btn-preset-classic').addEventListener('click', () => {
        Settings.applyPreset('classic');
        this._syncOptionsUI();
      });
      document.getElementById('btn-preset-wasd').addEventListener('click', () => {
        Settings.applyPreset('wasd');
        this._syncOptionsUI();
      });

      // Achievements modal
      const openAch = (returnTo) => {
        this.prevOverlayReturn = returnTo;
        if (this.mode === 'playing') this.mode = 'paused';
        this._renderAchievements();
        this._showOverlay('overlay-achievements');
      };
      document.getElementById('btn-achievements').addEventListener('click', () => openAch('title'));
      document.getElementById('btn-ach-top').addEventListener('click', () => {
        openAch(this.mode === 'title' ? 'title' : 'playing');
      });
      document.getElementById('btn-close-ach').addEventListener('click', () => {
        if (this.prevOverlayReturn === 'title') this._showOverlay('overlay-title');
        else {
          this.mode = 'playing';
          this._showOverlay(null);
        }
      });

      // Cheats
      document.getElementById('btn-cheats').addEventListener('click', () => {
        this._showOverlay('overlay-cheats');
        document.getElementById('cheat-input').focus();
      });
      document.querySelectorAll('.close-modal-btn').forEach((btn) => {
        btn.addEventListener('click', () => this._showOverlay('overlay-title'));
      });

      const applyCheat = () => {
        const input = document.getElementById('cheat-input');
        const fb = document.getElementById('cheat-feedback');
        const code = (input.value || '').trim().toUpperCase();
        input.value = '';
        if (code === 'COMBOS' || code === 'FELICIA' || code === 'BIGDADDY') {
          this.cheats.allCombos = true;
          fb.textContent = '✅ ¡Poder por Felicia Smoke! Todos los combos desbloqueados.';
          audio.playUnlock();
        } else if (code === 'INMORTAL' || code === 'DIOS') {
          this.cheats.godMode = true;
          fb.textContent = '✅ ¡Modo INMORTAL activado!';
          audio.playUnlock();
        } else if (code === 'TODOS' || code === 'NIVELES') {
          Settings.unlockLevel(2);
          fb.textContent = '✅ ¡Los 3 niveles desbloqueados en el selector!';
          audio.playUnlock();
        } else if (code === 'PALIPA' || code === 'JEFE') {
          this.cheats.skipToBossLevel = 0;
          this.cheats.allCombos = true;
          fb.textContent = '🌶️ ¡Salto directo a la escena y pelea contra PALIPA!';
          audio.playBossRoar();
        } else if (code === 'CLUB' || code === 'SMOKE') {
          this.cheats.skipToBossLevel = 1;
          this.cheats.allCombos = true;
          Settings.unlockLevel(1);
          fb.textContent = '🍑 ¡Salto directo a la escena y pelea contra FELICIA SMOKE!';
          audio.playBossRoar();
        } else if (code === 'GHIBLI') {
          this.cheats.skipToBossLevel = 2;
          this.cheats.allCombos = true;
          Settings.unlockLevel(2);
          fb.textContent = '🎧 ¡Salto directo a la escena y pelea contra el PROFESOR GHIBLI!';
          audio.playBossRoar();
        } else if (code === 'RESET') {
          this.cheats = { allCombos: false, godMode: false, skipToBossLevel: null };
          fb.textContent = '🔄 Todas las claves reiniciadas.';
        } else {
          fb.textContent = '❌ Prueba FELICIA, INMORTAL, TODOS, PALIPA, CLUB o GHIBLI.';
          audio.playHurt();
        }
      };
      document.getElementById('btn-apply-cheat').addEventListener('click', applyCheat);
      document.getElementById('cheat-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') applyCheat();
      });

      // Quick Combos / Fullscreen
      document.getElementById('btn-combos-quick').addEventListener('click', () => {
        if (this.mode === 'playing' || this.mode === 'paused') this.togglePause();
        else {
          this._renderComboBook();
          this._showOverlay('overlay-pause');
        }
      });
      document.getElementById('btn-fullscreen').addEventListener('click', () => {
        const el = document.getElementById('stage-wrap');
        if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
        else document.exitFullscreen?.().catch(() => {});
      });

      // Pause / Level clear / End buttons
      document.getElementById('btn-resume').addEventListener('click', () => {
        if (this.mode === 'paused') this.togglePause();
        else this._showOverlay('overlay-title');
      });
      document.getElementById('btn-restart').addEventListener('click', () => {
        this.startCampaign(this.currentLevelIdx, false);
      });
      document.getElementById('btn-to-title').addEventListener('click', () => this.returnToTitle());
      document.getElementById('btn-next-level').addEventListener('click', () => {
        this.startCampaign(this.currentLevelIdx + 1, true);
      });
      document.getElementById('btn-end-retry').addEventListener('click', () => {
        this.startCampaign(this.currentLevelIdx, false);
      });
      document.getElementById('btn-end-menu').addEventListener('click', () => this.returnToTitle());

      // Credits modal
      const openCredits = () => this._showOverlay('overlay-credits');
      document.getElementById('btn-credits').addEventListener('click', openCredits);
      document.getElementById('btn-end-credits').addEventListener('click', openCredits);
      document.getElementById('btn-close-credits').addEventListener('click', () => this.returnToTitle());
    }

    _syncOptionsUI() {
      const S = Settings.data;
      document.querySelectorAll('.gfx-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.gfx === S.graphics);
      });
      ['master', 'music', 'sfx', 'ui'].forEach((k) => {
        const pct = Math.round(S.volumes[k] * 100);
        document.getElementById('vol-' + k).value = pct;
        document.getElementById('val-' + k).textContent = pct + '%';
      });

      const actions = [
        ['left', 'Izquierda'],
        ['right', 'Derecha'],
        ['up', 'Arriba'],
        ['down', 'Abajo'],
        ['punch', 'Golpe/Agarrar'],
        ['kick', 'Patada/Lanzar'],
        ['jump', 'Saltar'],
        ['dash', 'Esquive (Dash)'],
        ['hype', 'Activar HYPE'],
        ['pause', 'Pausa']
      ];
      const list = document.getElementById('keybind-list');
      list.innerHTML = '';
      actions.forEach(([act, lbl]) => {
        const row = document.createElement('div');
        row.className = 'kb-row';
        const isListening = this.listeningKeyAction === act;
        row.innerHTML = `<span>${lbl}</span><button class="kb-btn ${isListening ? 'listening' : ''}" data-act="${act}">${isListening ? '...' : Settings.getLabel(act)}</button>`;
        row.querySelector('button').addEventListener('click', () => {
          this.listeningKeyAction = act;
          document.getElementById('keybind-status').textContent = `Pulsa una nueva tecla para "${lbl}"...`;
          this._syncOptionsUI();
        });
        list.appendChild(row);
      });
    }

    _renderAchievements() {
      const list = document.getElementById('ach-list');
      list.innerHTML = '';
      Achievements.getAll().forEach((a) => {
        const card = document.createElement('div');
        card.className = 'ach-card' + (a.unlocked ? '' : ' locked');
        card.innerHTML = `
          <div class="ach-icon">${a.icon}</div>
          <div>
            <div class="ach-title">${a.title}</div>
            <div class="ach-desc">${a.desc}</div>
          </div>
        `;
        list.appendChild(card);
      });
    }

    _showOverlay(id) {
      document.querySelectorAll('.overlay').forEach((el) => el.classList.remove('visible'));
      if (id) document.getElementById(id).classList.add('visible');
    }

    _bindInput() {
      window.addEventListener('keydown', (e) => {
        if (document.activeElement && document.activeElement.tagName === 'INPUT') return;

        // Live key remapping capture!
        if (this.listeningKeyAction) {
          e.preventDefault();
          Settings.setKeybind(this.listeningKeyAction, e.code);
          document.getElementById('keybind-status').textContent = `✅ Tecla asignada: ${Settings.getLabel(this.listeningKeyAction)}`;
          this.listeningKeyAction = null;
          this._syncOptionsUI();
          return;
        }

        const code = e.code;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
          e.preventDefault();
        }

        if (code === 'Tab' && this.mode === 'tutorial') {
          e.preventDefault();
          document.getElementById('btn-skip-tut-canvas').click();
          return;
        }

        if (code === 'KeyF') {
          document.getElementById('btn-fullscreen').click();
          return;
        }

        if (this.mode === 'boss_vs' && (code === 'Enter' || code === 'Space')) {
          BossCutscene.skip();
          return;
        }

        if (this.mode === 'intro' && (code === 'Enter' || code === 'Space')) {
          this._finishIntro();
          return;
        }

        if (Settings.matches('pause', code)) {
          if (this.mode === 'playing' || this.mode === 'paused') {
            this.togglePause();
          }
          return;
        }

        if (this.mode !== 'playing' && this.mode !== 'tutorial') return;

        const isFirst = !this.keys[code];
        this.keys[code] = true;
        if (!isFirst) return;

        // Double-tap left/right to Sprint
        if (Settings.matches('left', code) || Settings.matches('right', code)) {
          const dir = Settings.matches('right', code) ? 1 : -1;
          if (this.lastTapDir === dir && this.time - this.lastTapTime < CONST.DOUBLE_TAP_WINDOW) {
            this.player.isRunning = true;
            if (this.mode === 'tutorial') this._tutorialEvent('sprinted');
          }
          this.lastTapDir = dir;
          this.lastTapTime = this.time;
        }

        if (Settings.matches('dash', code)) {
          this._handlePlayerDash();
        } else if (Settings.matches('hype', code)) {
          this._handleActivateHype();
        } else if (Settings.matches('punch', code)) {
          this._handlePlayerAction('A');
        } else if (Settings.matches('kick', code)) {
          this._handlePlayerAction('S');
        } else if (Settings.matches('jump', code)) {
          this._handlePlayerJump();
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
        if (!this._isHeld('left') && !this._isHeld('right')) {
          if (this.player) this.player.isRunning = false;
        }
      });
    }

    _isHeld(action) {
      const bound = Settings.data.keybinds[action];
      if (this.keys[bound]) return true;
      if (action === 'dash' && bound === 'ShiftLeft' && this.keys['ShiftRight']) return true;
      return false;
    }

    startTutorial() {
      this.currentLevelIdx = 0;
      this.currentLevel = LEVELS[0];
      const diff = CONST.DIFFICULTY[this.difficulty];
      this.player = Entities.createPlayer(diff);
      this.player.state = 'idle';
      this.player.x = 220;
      this.player.y = 405;
      this.enemies = [Entities.createEnemy('dummy', 470, 405, diff)];
      this.props = [Entities.createProp('trashcan', 340, 355)];
      this.projectiles = [];
      this.fx = [];
      this.texts = [];
      this.bills = [];
      Particles.clear();
      VFX.clear();
      this.camX = 0;
      this.camLockX = 0;
      this.goPendingX = null;
      this.unlockedCombos = new Set(['spit']);
      Style.reset();
      Tutorial.start();
      this.mode = 'tutorial';
      this._showOverlay(null);
      document.getElementById('btn-skip-tut-top').classList.remove('hidden');
      document.getElementById('btn-skip-tut-canvas').classList.remove('hidden');
      audio.startMusic('street');
    }

    _tutorialEvent(flag) {
      if (this.mode !== 'tutorial') return;
      const done = Tutorial.record(flag, audio);
      if (done) {
        Achievements.unlock('tut_grad');
        document.getElementById('btn-skip-tut-top').classList.add('hidden');
        document.getElementById('btn-skip-tut-canvas').classList.add('hidden');
        this._spawnFloatingText(this.player.x, this.player.y - 135, '¡TUTORIAL COMPLETADO!', '#53fc18', 26);
        setTimeout(() => {
          if (this.mode === 'tutorial') this._beginLevel1CombatAfterTutorial();
        }, 1100);
      }
    }

    _beginLevel1CombatAfterTutorial() {
      const diff = CONST.DIFFICULTY[this.difficulty];
      this.mode = 'playing';
      this.currentLevelIdx = 0;
      this.currentLevel = LEVELS[0];
      this.player.state = 'idle';
      this.player.hp = this.player.maxHp;
      this.player.x = 180;
      this.player.y = 405;
      this.player.facing = 1;
      this.enemies = [];
      this.props = Entities.buildPropsForLevel(this.currentLevel);
      this.projectiles = [];
      this.encountersDone = new Set();
      this.camX = 0;
      const enc0 = this.currentLevel.encounters[0];
      this.activeEncounter = enc0;
      this.activeWaveIdx = 0;
      this.camLockX = enc0.lockX;
      this.introCop = Entities.createEnemy('night_cop', 440, 405, diff);
      this.enemies.push(this.introCop);
      this._spawnFloatingText(this.player.x, this.player.y - 128, '¡POR FELICIA!', '#ff6eb4', 28);
    }

    startCampaign(levelIdx = 0, keepProgress = false, tutorialAfterIntro = false) {
      Tutorial.stop();
      this.tutorialAfterIntro = !!tutorialAfterIntro;
      document.getElementById('btn-skip-tut-top').classList.add('hidden');
      document.getElementById('btn-skip-tut-canvas').classList.add('hidden');

      this.currentLevelIdx = Math.max(0, Math.min(LEVELS.length - 1, levelIdx));
      this.currentLevel = LEVELS[this.currentLevelIdx];
      const diff = CONST.DIFFICULTY[this.difficulty];

      const prevScore = keepProgress ? this.score : 0;
      const prevKO = keepProgress ? this.koCount : 0;
      const prevCombos = keepProgress ? new Set(this.unlockedCombos) : new Set(['spit']);

      this.player = Entities.createPlayer(diff);
      this.enemies = [];
      this.props = Entities.buildPropsForLevel(this.currentLevel);
      this.projectiles = [];
      this.fx = [];
      this.texts = [];
      this.bills = [];
      Particles.clear();
      VFX.clear();

      this.score = prevScore;
      this.koCount = prevKO;
      if (!keepProgress) this.maxComboHits = 0;
      this.hitCounter = 0;
      this.hitCounterTimer = 0;
      this.inputBuffer = [];
      this.inputBufferTimer = 0;
      this.unlockedCombos = prevCombos;
      if (this.currentLevelIdx >= 1) {
        ['spit', 'burp', 'fart', 'booger', 'belly'].forEach((c) => this.unlockedCombos.add(c));
      }
      if (this.currentLevelIdx >= 2) {
        COMBOS.forEach((c) => this.unlockedCombos.add(c.id));
      }
      if (this.cheats.allCombos) {
        COMBOS.forEach((c) => this.unlockedCombos.add(c.id));
      }

      Style.reset();
      this.encountersDone = new Set();
      this.activeEncounter = null;
      this.activeWaveIdx = 0;
      this.camX = 0;
      this.camLockX = null;
      this.goPendingX = null;
      this.unlockBanner = null;
      this.reactionCutIn = null;
      this.faceOverride = null;
      this.speech = null;
      this.keys = {};

      this._showOverlay(null);

      // Jump straight to boss if cheat active for this level
      if (this.cheats.skipToBossLevel === this.currentLevelIdx) {
        this.currentLevel.encounters.forEach((enc) => {
          if (!enc.isBoss) this.encountersDone.add(enc.id);
        });
        const bossEnc = this.currentLevel.encounters.find((e) => e.isBoss);
        this.player.state = 'idle';
        this.player.x = bossEnc.triggerX - 40;
        this.player.y = 415;
        this.camX = bossEnc.lockX;
        this.mode = 'playing';
        audio.startMusic(this.currentLevel.music);
        return;
      }

      // Level 1 starts with the classic Felicia Smoke dream intro in the alley!
      if (this.currentLevelIdx === 0) {
        this.mode = 'intro';
        this.introStep = 0;
        this.introTimer = 0;
        this.player.x = 128;
        this.player.y = 398;
        this.player.facing = 1;
        this.player.state = 'sleep';
        this.introCop = Entities.createEnemy('night_cop', 560, 402, diff);
        this.introCop.facing = -1;
        this.enemies.push(this.introCop);
        audio.startMusic('street');
      } else {
        // Levels 2 & 3 start directly in action!
        this.mode = 'playing';
        this.player.state = 'idle';
        this.player.x = 150;
        this.player.y = 410;
        this._spawnFloatingText(this.player.x + 80, 220, this.currentLevel.title, '#ffd23f', 30);
        audio.startMusic(this.currentLevel.music);
      }
    }

    returnToTitle() {
      Tutorial.stop();
      audio.stopMusic();
      this.mode = 'title';
      this._setupTitleScene();
      this._refreshLevelButtons();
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
            const label = k === 'A' ? Settings.getLabel('punch') : Settings.getLabel('kick');
            return `<span class="combo-key key-${k}">${label}</span>`;
          })
          .join('');
        card.innerHTML = `
          <div class="combo-card-top">
            <span class="combo-name">${unlocked ? c.name : '??? (BLOQUEADO)'}</span>
            <div class="combo-keys">${unlocked ? keysHtml : '<span class="combo-key">?</span>'}</div>
          </div>
          <div class="combo-desc">${unlocked ? c.desc : 'Avanza y derrota oleadas para desbloquearlo.'}</div>
        `;
        el.appendChild(card);
      });
    }

    _finishIntro() {
      if (this.mode !== 'intro') return;
      this.speech = null;
      Achievements.unlock('wake_up');
      if (this.tutorialAfterIntro) {
        this.tutorialAfterIntro = false;
        this.startTutorial();
        return;
      }
      this._beginLevel1CombatAfterTutorial();
    }

    _updateIntro(dt) {
      this.introTimer += dt;
      const cop = this.introCop;
      if (!cop) {
        this._finishIntro();
        return;
      }
      if (this.introStep === 0) {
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
        if (this.player.z > 0 || this.player.vz > 0) {
          this.player.z += this.player.vz * dt;
          this.player.vz -= CONST.GRAVITY * dt;
          if (this.player.z <= 0) {
            this.player.z = 0;
            this.player.vz = 0;
          }
        }
        if (this.introTimer > 1.65) this._finishIntro();
      }
    }

    _handlePlayerDash() {
      const p = this.player;
      if (p.dashCd > 0 || p.dashTimer > 0 || ['hurt', 'knockback', 'down', 'dead', 'combo'].includes(p.state)) return;
      p.dashTimer = 0.25;
      p.dashCd = 0.62;
      p.invulnTimer = Math.max(p.invulnTimer, 0.30);
      p.state = 'idle';
      p.vx = p.facing * 590;
      p.vy = 0;
      audio.playDash();
      Particles.spawnDust(p.x, p.y, 7, p.facing);
      Lighting.addTransientLight(p.x, p.y - 50, 140, 255, 210, 74, 0.9, 0.22);
      if (this.mode === 'tutorial') this._tutorialEvent('dodged');
    }

    _handleActivateHype() {
      const p = this.player;
      if (p.hype < p.maxHype || p.hypeTimer > 0 || p.state === 'dead') return;
      p.hype = 0;
      p.hypeTimer = 8.0;
      audio.playHype();
      this._addShake(0.25, 7);
      this._spawnFloatingText(p.x, p.y - 135, '⚡ ¡MODO BIG DADDY! ⚡', '#ffd23f', 28);
      Lighting.addTransientLight(p.x, p.y - 60, 280, 255, 214, 74, 1.3, 0.5);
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

      // Throw grabbed enemy!
      if (p.grabbedEnemy) {
        this._throwGrabbedEnemy();
        return;
      }

      // Throw held prop!
      if (p.heldProp) {
        this._throwHeldProp();
        return;
      }

      // On ground pressing A: check grab food/prop OR grab nearby stunned/dummy enemy!
      if (btn === 'A' && p.z === 0 && p.state === 'idle') {
        const nearbyProp = this._findNearbyProp(p);
        if (nearbyProp) {
          if (nearbyProp.isFood) {
            this._eatFood(nearbyProp);
            return;
          } else {
            p.heldProp = nearbyProp;
            this.props = this.props.filter((pr) => pr !== nearbyProp);
            audio.playPickup();
            this._spawnFloatingText(p.x, p.y - 115, '¡AGARRADO!', '#ffe259', 18);
            return;
          }
        }
        const grabbable = this._findGrabbableEnemy(p);
        if (grabbable) {
          p.grabbedEnemy = grabbable;
          grabbable.state = 'grabbed';
          audio.playGrab();
          this._spawnFloatingText(p.x, p.y - 120, '¡TE TENGO!', '#ffd23f', 20);
          return;
        }
      }

      // Air kick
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

      if (p.state === 'attack' && p.attackProgress < 0.42) return;

      // Push into combo buffer
      this.inputBuffer.push(btn);
      if (this.inputBuffer.length > 5) this.inputBuffer.shift();
      this.inputBufferTimer = CONST.COMBO_WINDOW;

      const matched = matchCombo(this.inputBuffer, this.unlockedCombos);
      if (matched) {
        this._triggerSpecialCombo(matched);
        this.inputBuffer = [];
        this.inputBufferTimer = 0;
        return;
      }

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

      p.state = 'attack';
      p.attackProgress = 0;
      p.attackHitDone = false;
      if (btn === 'A') {
        p.punchStep = (p.punchStep + 1) % 3;
        if (p.punchStep === 0) {
          p.attackType = 'heavy';
          p.attackDur = 0.29;
        } else {
          p.attackType = p.punchStep === 1 ? 'punch1' : 'punch2';
          p.attackDur = 0.21;
        }
      } else {
        p.attackType = 'kick';
        p.attackDur = 0.28;
      }
      p.stateTimer = p.attackDur;
      audio.playWhoosh();
    }

    _findGrabbableEnemy(p) {
      for (const e of this.enemies) {
        if (e.isBoss || e.state === 'dead' || e.state === 'down' || e.state === 'grabbed') continue;
        const canGrab = e.stunTimer > 0 || (this.mode === 'tutorial' && Tutorial.stepIndex === 3);
        if (!canGrab) continue;
        if (Math.abs(e.x - p.x) < 68 && Math.abs(e.y - p.y) < 38) {
          return e;
        }
      }
      return null;
    }

    _throwGrabbedEnemy() {
      const p = this.player;
      const e = p.grabbedEnemy;
      p.grabbedEnemy = null;
      e.state = 'thrown';
      e.x = p.x + p.facing * 32;
      e.y = p.y;
      e.z = 56;
      e.vx = p.facing * 560;
      e.vz = 230;
      e.stunTimer = 0;
      e.thrownHitIds = new Set([e.id]);
      audio.playWhoosh();
      this._spawnFloatingText(p.x, p.y - 125, '¡A VOLAR!', '#ffd23f', 22);
      if (this.mode === 'tutorial') this._tutorialEvent('grabbedAndThrew');
    }

    _triggerSpecialCombo(combo) {
      const p = this.player;
      p.state = 'combo';
      p.activeCombo = combo.id;
      p.comboHitDone = false;
      p.attackProgress = 0;
      p.vx = 0;
      p.vy = 0;

      Achievements.recordComboUsed(combo.id);
      if (this.mode === 'tutorial') this._tutorialEvent('didCombo');

      this._spawnFloatingText(p.x, p.y - 134, combo.shout, combo.color, 26);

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
        timer: 1.0,
        maxTimer: 1.0
      };
      this.faceOverride = { key: fm.faceKey, timer: 1.1 };

      const hypeMult = p.hypeTimer > 0 ? 1.32 : 1.0;

      if (combo.id === 'spit') {
        p.attackDur = 0.34;
        p.stateTimer = 0.34;
        audio.playSpit();
        VFX.spawnBurst('spit_launch', p.x + p.facing * 28, p.y, 86, { facing: p.facing });
        Particles.spawnSlimeSplash(p.x + p.facing * 26, p.y, 86, p.facing, 6, '#d9ff70');
        Lighting.addTransientLight(p.x + p.facing * 32, p.y - 84, 150, 178, 255, 72, 0.85, 0.24);
        this.projectiles.push({
          kind: 'spit',
          fromPlayer: true,
          moveTag: 'combo_spit',
          x: p.x + p.facing * 28,
          y: p.y,
          z: 86,
          vx: p.facing * 680,
          vy: 0,
          facing: p.facing,
          dmg: Math.round(combo.damage * hypeMult),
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
        this._addShake(0.24, 7);
        VFX.spawnBurst('burp_blast', p.x + p.facing * 24, p.y, 84, { facing: p.facing });
        Particles.spawnToxicBubbles(p.x + p.facing * 64, p.y, 74, 10, '#c8ff4d');
        Particles.spawnSlimeSplash(p.x + p.facing * 30, p.y, 84, p.facing, 8, '#8ef52e');
        Lighting.addTransientLight(p.x + p.facing * 56, p.y - 82, 240, 152, 255, 48, 1.15, 0.42);
        this.projectiles.push({
          kind: 'burp',
          fromPlayer: true,
          moveTag: 'combo_burp',
          x: p.x + p.facing * 24,
          y: p.y,
          z: 84,
          vx: p.facing * 90,
          vy: 0,
          facing: p.facing,
          dmg: Math.round(combo.damage * hypeMult),
          knockback: combo.knockback,
          pierce: true,
          breaksShield: true,
          life: 0.46,
          maxLife: 0.46,
          hitIds: new Set()
        });
      } else if (combo.id === 'fart') {
        p.attackDur = 0.42;
        p.stateTimer = 0.42;
        audio.playFart();
        this._addShake(0.18, 5);
        VFX.spawnDecal('fart_ring', p.x - p.facing * 34, p.y + 4, { radius: 64, duration: 2.9 });
        VFX.spawnBurst('fart_blast', p.x - p.facing * 22, p.y, 44, { facing: p.facing });
        Particles.spawnDust(p.x - p.facing * 28, p.y, 8, -p.facing);
        Particles.spawnToxicBubbles(p.x - p.facing * 36, p.y, 44, 12, '#d8ff52');
        Lighting.addTransientLight(p.x - p.facing * 34, p.y - 44, 230, 148, 245, 42, 1.1, 0.6);
        this.projectiles.push({
          kind: 'fart',
          fromPlayer: true,
          moveTag: 'combo_fart',
          x: p.x - p.facing * 34,
          y: p.y,
          z: 44,
          vx: -p.facing * 32,
          vy: 0,
          facing: p.facing,
          dmg: Math.round(combo.damage * hypeMult),
          knockback: combo.knockback,
          pierce: true,
          breaksShield: true,
          tickRate: 0.38,
          tickTimer: 0,
          life: 3.0,
          maxLife: 3.0,
          hitIds: new Set()
        });
      } else if (combo.id === 'booger') {
        p.attackDur = 0.38;
        p.stateTimer = 0.38;
        audio.playBooger();
        VFX.spawnBurst('spit_launch', p.x + p.facing * 28, p.y, 86, { facing: p.facing });
        Particles.spawnSlimeSplash(p.x + p.facing * 28, p.y, 86, p.facing, 10, '#a8f532');
        Lighting.addTransientLight(p.x + p.facing * 34, p.y - 84, 175, 166, 255, 52, 0.95, 0.28);
        this.projectiles.push({
          kind: 'booger',
          fromPlayer: true,
          moveTag: 'combo_booger',
          x: p.x + p.facing * 28,
          y: p.y,
          z: 86,
          vx: p.facing * 620,
          vy: 0,
          facing: p.facing,
          dmg: Math.round(combo.damage * hypeMult),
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
        this._addShake(0.42, 9);
        VFX.triggerScreenFlash('rgba(130, 255, 42, ALPHA)', 0.24, 0.36);
        VFX.spawnDecal('puke_puddle', p.x + p.facing * 145, p.y + 6, { radius: 82, duration: 4.5 });
        Particles.spawnSlimeSplash(p.x + p.facing * 52, p.y, 78, p.facing, 16, '#84f526');
        Particles.spawnToxicBubbles(p.x + p.facing * 130, p.y, 38, 12, '#dcff5e');
        Lighting.addTransientLight(p.x + p.facing * 110, p.y - 76, 300, 125, 255, 48, 1.35, 0.65);
        this.projectiles.push({
          kind: 'puke',
          fromPlayer: true,
          moveTag: 'combo_puke',
          owner: p,
          x: p.x + p.facing * 26,
          y: p.y,
          z: 84,
          vx: 0,
          vy: 0,
          facing: p.facing,
          dmg: Math.round(combo.damage * hypeMult),
          knockback: combo.knockback,
          pierce: true,
          breaksShield: true,
          life: 0.65,
          maxLife: 0.65,
          hitIds: new Set()
        });
      }
    }

    _findNearbyProp(p) {
      let best = null;
      let bestDist = 66;
      for (const prop of this.props) {
        if (prop.thrown) continue;
        const d = Math.hypot(prop.x - p.x, (prop.y - p.y) * 1.4);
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
      this._spawnFloatingText(p.x, p.y - 110, gained > 0 ? `+${gained} HP!` : '¡QUÉ RICO!', '#53fc18', 22);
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
      this._spawnFloatingText(p.x, p.y - 115, '¡TOMA BASURA!', '#ffd147', 19);
      if (this.mode === 'tutorial') this._tutorialEvent('grabbedAndThrew');
    }

    _update(rawDt) {
      let dt = rawDt;
      if (this.slowMoTimer > 0) {
        this.slowMoTimer -= rawDt;
        dt = rawDt * 0.28;
      }
      if (this.perfectDodgeFlash > 0) {
        this.perfectDodgeFlash = Math.max(0, this.perfectDodgeFlash - rawDt);
      }

      this.time += dt;
      Lighting.update(dt);
      Particles.update(dt);
      VFX.update(dt);
      Achievements.update(rawDt, audio);

      // Live footstep sprint dust & fiery boss crown embers for buttery kinetic feel!
      if (this.player && this.player.isRunning && this.player.z === 0 && Math.abs(this.player.vx) > 220 && Math.random() < rawDt * 14) {
        Particles.spawnDust(this.player.x - this.player.facing * 14, this.player.y + 4, 1, this.player.facing);
      }
      if (this.enemies && this.enemies.length > 0 && Settings.data.graphics !== 'low') {
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          if ((e.type === 'boss_palipa' || e.type === 'boss_felicia') && Math.random() < rawDt * 12) {
            const col = e.type === 'boss_felicia' && Math.random() < 0.35 ? '#ff69b4' : '#ff8c24';
            Particles.spawnEmber(e.x + (Math.random() - 0.5) * 44, e.y, e.z + 110 + Math.random() * 25, col);
          } else if (e.type === 'boss_ghibli' && Math.random() < rawDt * 6) {
            Particles.spawnEmber(e.x + (Math.random() - 0.5) * 32, e.y, e.z + 105, '#38d9ff');
          }
        }
      }

      // Subtle atmospheric embers on High quality (extra fiery around Palipa & Felicia!)
      if (Settings.data.graphics === 'high' && (this.mode === 'playing' || this.mode === 'tutorial') && Math.random() < rawDt * 5) {
        const col = this.currentLevel.key === 'neon_club' ? '#ff69b4' : this.currentLevel.key === 'gamer_lair' ? '#38d9ff' : '#ffd24a';
        Particles.spawnEmber(this.camX + Math.random() * CONST.WIDTH, 320 + Math.random() * 180, 12 + Math.random() * 90, col);
      }

      if (this.mode === 'title' || this.mode === 'paused' || this.mode === 'gameover' || this.mode === 'victory' || this.mode === 'levelclear') {
        return;
      }

      if (this.mode === 'boss_vs') {
        BossCutscene.update(dt);
        return;
      }

      if (this.hitstop > 0) {
        this.hitstop -= dt;
        return;
      }

      if (this.shakeTime > 0) this.shakeTime -= dt;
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

      if (this.mode === 'tutorial') {
        Tutorial.update(dt);
      }

      if (this.inputBufferTimer > 0) {
        this.inputBufferTimer -= dt;
        if (this.inputBufferTimer <= 0) this.inputBuffer = [];
      }
      if (this.hitCounterTimer > 0) {
        this.hitCounterTimer -= dt;
        if (this.hitCounterTimer <= 0) this.hitCounter = 0;
      }

      Style.update(dt);
      this._updatePlayer(dt);
      if (this.mode === 'playing') this._updateEncounters();
      this._updateEnemies(dt);
      this._updateProps(dt);
      this._updateProjectiles(dt);
      this._updateFX(dt);
      this._updateCamera(dt);

      // Clear vibrating GO arrow once player actually advances forward!
      if (this.goPendingX !== null && this.player.x > this.goPendingX + 260) {
        this.goPendingX = null;
      }
    }

    _updatePlayer(dt) {
      const p = this.player;
      if (p.invulnTimer > 0) p.invulnTimer -= dt;
      if (p.hitFlash > 0) p.hitFlash -= dt;
      if (p.dashCd > 0) p.dashCd -= dt;
      if (p.hypeTimer > 0) {
        p.hypeTimer -= dt;
        if (p.hypeTimer < 0) p.hypeTimer = 0;
      }

      // Sync grabbed enemy overhead
      if (p.grabbedEnemy) {
        p.grabbedEnemy.x = p.x + p.facing * 8;
        p.grabbedEnemy.y = p.y;
        p.grabbedEnemy.z = 92;
      }

      // Auto-eat food
      if (p.z < 12 && p.state !== 'dead') {
        for (const prop of this.props) {
          if (prop.isFood && prop.z < 15 && Math.abs(prop.x - p.x) < 36 && Math.abs(prop.y - p.y) < 26) {
            this._eatFood(prop);
            break;
          }
        }
      }

      // Dash motion
      if (p.dashTimer > 0) {
        p.dashTimer -= dt;
        p.x += p.vx * dt;
        p.vx *= Math.pow(0.18, dt);
        this._clampEntityToBounds(p);
        return;
      }

      // Gravity
      if (p.z > 0 || p.vz !== 0) {
        p.z += p.vz * dt;
        p.vz -= CONST.GRAVITY * dt;
        if (p.z <= 0) {
          p.z = 0;
          p.vz = 0;
          if (p.state === 'combo' && p.activeCombo === 'belly' && !p.comboHitDone) {
            p.comboHitDone = true;
            this._executeBellySlamImpact();
          }
          if (p.state === 'knockback') {
            p.state = 'down';
            p.stateTimer = 0.62;
            p.vx = 0;
            this._addShake(0.14, 5);
          }
        }
      }

      if (p.state === 'dead' || p.state === 'victory') return;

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
        if (p.state === 'hurt' && p.stateTimer <= 0) p.state = 'idle';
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

      let mx = 0;
      let my = 0;
      if (this._isHeld('left')) mx -= 1;
      if (this._isHeld('right')) mx += 1;
      if (this._isHeld('up')) my -= 1;
      if (this._isHeld('down')) my += 1;

      if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
      if (mx === 0) p.isRunning = false;
      if ((mx !== 0 || my !== 0) && this.mode === 'tutorial') {
        this._tutorialEvent('moved');
      }

      const hypeSpd = p.hypeTimer > 0 ? 1.32 : 1.0;
      const baseSpeedX = (p.heldProp || p.grabbedEnemy ? 195 : (p.isRunning ? 365 : 240)) * hypeSpd;
      const baseSpeedY = (p.heldProp || p.grabbedEnemy ? 135 : 175) * hypeSpd;
      p.vx = mx * baseSpeedX;
      p.vy = my * baseSpeedY;

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      this._clampEntityToBounds(p);
    }

    _clampEntityToBounds(e) {
      const minX = this.camLockX !== null ? this.camLockX + 34 : Math.max(34, this.camX + 26);
      const maxX =
        this.camLockX !== null
          ? this.camLockX + CONST.WIDTH - 34
          : this.currentLevel.length - 34;
      if (e.x < minX) e.x = minX;
      if (e.x > maxX) e.x = maxX;
      const minY = this.currentLevel.laneMinY || 288;
      const maxY = this.currentLevel.laneMaxY || 512;
      if (e.y < minY) e.y = minY;
      if (e.y > maxY) e.y = maxY;
    }

    _checkPlayerMeleeHit() {
      const p = this.player;
      const specMap = {
        punch1: { reach: 78, dmg: 13, kb: 120, knock: false, heavy: false, breaksShield: false },
        punch2: { reach: 82, dmg: 15, kb: 150, knock: false, heavy: false, breaksShield: false },
        heavy: { reach: 86, dmg: 24, kb: 340, knock: true, heavy: true, breaksShield: true },
        kick: { reach: 90, dmg: 19, kb: 270, knock: false, heavy: true, breaksShield: true },
        dash_kick: { reach: 96, dmg: 26, kb: 430, knock: true, heavy: true, breaksShield: true },
        jump_kick: { reach: 90, dmg: 22, kb: 350, knock: true, heavy: true, breaksShield: true }
      };
      const atk = specMap[p.attackType] || specMap.punch1;

      for (const e of this.enemies) {
        if (e.state === 'dead' || e.state === 'grabbed' || e.invulnTimer > 0) continue;
        // Ground Stomp! Pressing Kick (S) near a downed enemy stomps them!
        if (e.state === 'down') {
          if (p.attackType === 'kick' && Math.abs(e.x - p.x) < 62 && Math.abs(e.y - p.y) < 36) {
            Particles.spawnDust(e.x, e.y, 8, 0);
            Particles.spawnHitSparks(e.x, e.y, 14, '#ff7b1c', 10);
            this._damageEnemy(e, 16, p.facing * 90, false, true, false, 'stomp');
            this._spawnFloatingText(e.x, e.y - 68, '¡PISOTÓN!', '#ffaa1d', 20);
          }
          continue;
        }
        const dx = (e.x - p.x) * p.facing;
        const dy = Math.abs(e.y - p.y);
        if (dx >= -14 && dx <= atk.reach && dy <= CONST.Z_HIT_TOLERANCE) {
          if (this.mode === 'tutorial') {
            if (p.attackType === 'kick' || p.attackType === 'dash_kick' || p.attackType === 'jump_kick') {
              this._tutorialEvent('kicked');
            } else {
              this._tutorialEvent('punched');
            }
          }
          const hypeMult = p.hypeTimer > 0 ? 1.32 : 1.0;
          this._damageEnemy(
            e,
            Math.round(atk.dmg * hypeMult),
            p.facing * atk.kb,
            atk.knock,
            atk.heavy,
            atk.breaksShield,
            p.attackType
          );
        }
      }
    }

    _executeBellySlamImpact() {
      const p = this.player;
      const combo = getComboById('belly');
      audio.playBellySlam();
      this._addShake(0.38, 12);
      this._spawnStarburst(p.x, p.y - 10, '#ffb733');
      VFX.spawnDecal('belly_crater', p.x, p.y + 4, { radius: 74, duration: 4.8 });
      VFX.spawnBurst('belly_wave', p.x, p.y + 4, 0, { scale: 1.1 });
      VFX.triggerScreenFlash('rgba(255, 170, 32, ALPHA)', 0.28, 0.28);
      Particles.spawnDust(p.x, p.y, 14, 0);
      Particles.spawnHitSparks(p.x, p.y, 18, '#ffd23f', 16);
      Lighting.addTransientLight(p.x, p.y - 24, 300, 255, 175, 48, 1.35, 0.4);
      for (const e of this.enemies) {
        if (e.state === 'dead') continue;
        const dist = Math.hypot(e.x - p.x, (e.y - p.y) * 1.6);
        if (dist <= 165) {
          const dir = e.x >= p.x ? 1 : -1;
          this._damageEnemy(e, combo.damage, dir * combo.knockback, true, true, true, 'combo_belly');
        }
      }
    }

    _damageEnemy(e, baseDmg, kbX, knockdown, heavy, breaksShield, moveTag = 'punch1') {
      const p = this.player;
      const hitFromFront = (kbX > 0 && e.facing < 0) || (kbX < 0 && e.facing > 0);

      if (e.type === 'riot' && e.shieldHp > 0 && hitFromFront) {
        if (breaksShield) {
          e.shieldHp -= baseDmg * 1.25;
          audio.playShieldClang();
          this._spawnStarburst(e.x - e.facing * 20, e.y - 54, '#38d9ff');
          Particles.spawnHitSparks(e.x - e.facing * 20, e.y, 54, '#38d9ff', 10);
          if (e.shieldHp <= 0) {
            e.shieldHp = 0;
            this._spawnFloatingText(e.x, e.y - 116, '¡ESCUDO ROTO!', '#38d9ff', 22);
            this._addShake(0.18, 6);
          } else {
            this._spawnFloatingText(e.x, e.y - 104, '¡CLANG!', '#a9e2ff', 18);
          }
          e.x += Math.sign(kbX) * 18;
          return;
        } else {
          audio.playShieldClang();
          this._spawnFloatingText(e.x, e.y - 104, `¡BLOQUEADO! (USA ${Settings.getLabel('kick')})`, '#a9e2ff', 15);
          return;
        }
      }

      // Anti-Spam Variety Check!
      const styleRes = Style.registerHit(moveTag);
      const dmg = Math.max(3, Math.round(baseDmg * styleRes.dmgMult));

      if (p.hypeTimer <= 0) {
        p.hype = Math.min(p.maxHype, p.hype + styleRes.hypeGain);
      }
      if (styleRes.rank === 'BIG DADDY!') {
        Achievements.unlock('no_spam');
      }

      if (e.type !== 'dummy') {
        e.hp -= dmg;
      }
      e.hitFlash = 0.12;
      this.hitCounter++;
      this.hitCounterTimer = 2.4;
      if (this.hitCounter > this.maxComboHits) this.maxComboHits = this.hitCounter;

      // Chance to stun regular enemies on kicks / heavy hits so Big Daddy can grab & throw!
      if (!e.isBoss && e.hp > 0 && (moveTag === 'kick' || moveTag === 'combo_spit' || e.type === 'dummy')) {
        e.stunTimer = 2.4;
      }

      if (styleRes.isStale) {
        e.repeatHitCount++;
        this._spawnFloatingText(e.x, e.y - 118, '¡VARÍA EL COMBO!', '#ff85a2', 14);
      } else {
        e.repeatHitCount = 0;
        const words = heavy ? ['¡POW!', '¡CRACK!', '¡ZAS!', '¡BOOM!'] : ['¡SMACK!', '¡PAF!', '¡TOMA!'];
        const word = words[Math.floor(Math.random() * words.length)];
        this._spawnFloatingText(e.x, e.y - e.z - 96, word, heavy ? '#ffd23f' : '#fff5cf', heavy ? 22 : 17);
      }

      this._spawnStarburst(e.x, e.y - e.z - 58, heavy ? '#ff9924' : '#ffe138');
      Particles.spawnHitSparks(e.x, e.y, e.z + 58, heavy ? '#ff8c24' : '#ffe138', heavy ? 11 : 6);
      if (heavy) {
        VFX.spawnBurst('hit_slash', e.x, e.y, e.z + 58, { color: '#ffd23f', scale: 1.05 });
      }

      if (heavy) {
        audio.playPunch(true);
        this.hitstop = 0.045;
        this._addShake(0.14, 5);
      } else {
        audio.playPunch(false);
        this.hitstop = 0.022;
      }

      if (e.hp <= 0) {
        e.hp = 0;
        e.state = 'knockback';
        e.vx = kbX || (p.facing * 320);
        e.vz = 380;
        e.z = Math.max(1, e.z);
        e.deadTimer = e.isBoss ? 2.2 : 1.3;
        e.telegraphTimer = 0;
        this.score += e.score;
        this.koCount++;
        audio.playKO();
        this._spawnFloatingText(e.x, e.y - 122, '¡K.O.!', '#ff3b5c', 28);
        if (moveTag === 'prop') Achievements.recordPropKO();

        if (Math.random() < e.dropChance) {
          const foods = ['burger', 'donut', 'pizza'];
          const kind = e.preferDrop || foods[Math.floor(Math.random() * foods.length)];
          this.props.push(Entities.createFood(kind, e.x, e.y));
        }
        return;
      }

      // Anti-infinite breakaway if player spams same move 3x!
      if (e.repeatHitCount >= 3 && !e.isBoss) {
        e.repeatHitCount = 0;
        e.state = 'knockback';
        e.vx = Math.sign(kbX || p.facing) * 320;
        e.vz = 220;
        e.z = 2;
        e.invulnTimer = 0.55;
        return;
      }

      const superArmor = (e.isBoss || e.type === 'brawler') && (e.state === 'attack' || e.telegraphTimer > 0) && !heavy;
      if (!superArmor) {
        if (knockdown) {
          e.state = 'knockback';
          e.vx = kbX;
          e.vz = 320;
          e.z = Math.max(1, e.z);
        } else {
          e.state = 'hurt';
          e.stateTimer = 0.27;
          e.vx = kbX * 0.45;
        }
      }
    }

    _damagePlayer(dmg, kbX, knockdown) {
      const p = this.player;
      // PERFECT DODGE! Slow-mo + cyan-gold screen flash + +25% HYPE!
      if (p.dashTimer > 0) {
        Achievements.recordDodge();
        if (this.slowMoTimer <= 0) {
          this.slowMoTimer = 0.24;
          this.perfectDodgeFlash = 0.38;
          p.hype = Math.min(p.maxHype, p.hype + 25);
          audio.playPerfectDodge();
          Particles.spawnPerfectDodgeBurst(p.x, p.y, p.z + 56);
          Lighting.addTransientLight(p.x, p.y - 56, 260, 56, 217, 255, 1.3, 0.35);
          this._spawnFloatingText(p.x, p.y - 134, '⚡ ¡ESQUIVE PERFECTO! +HYPE', '#38d9ff', 22);
        }
        return;
      }
      if (p.invulnTimer > 0 || p.state === 'dead' || p.state === 'down') return;

      if (!this.cheats.godMode && this.mode !== 'tutorial') {
        p.hp = Math.max(0, p.hp - dmg);
      }
      p.hitFlash = 0.16;
      p.heldProp = null;
      if (p.grabbedEnemy) {
        p.grabbedEnemy.state = 'idle';
        p.grabbedEnemy.z = 0;
        p.grabbedEnemy = null;
      }
      this.hitCounter = 0;
      Style.reset();
      this.faceOverride = { key: 'face_hurt', timer: 0.85 };
      if (knockdown) {
        this.reactionCutIn = {
          faceKey: 'face_hurt',
          label: '¡AUCH!',
          bg: '#cc2b40',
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
      if (this.activeEncounter) {
        const alive = this.enemies.some((e) => e.hp > 0);
        if (!alive) {
          this.activeWaveIdx++;
          if (this.activeWaveIdx < this.activeEncounter.waves.length) {
            this._spawnWave(this.activeEncounter, this.activeWaveIdx);
          } else {
            const cleared = this.activeEncounter;
            this.encountersDone.add(cleared.id);
            this.activeEncounter = null;
            this.camLockX = null;

            if (cleared.isBoss) {
              this._onBossDefeated();
              return;
            }

            if (cleared.unlockComboAfter && !this.unlockedCombos.has(cleared.unlockComboAfter)) {
              this.unlockedCombos.add(cleared.unlockComboAfter);
              const combo = getComboById(cleared.unlockComboAfter);
              if (combo) {
                this.unlockBanner = { combo, timer: 4.5 };
                audio.playUnlock();
              }
            }

            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 20);
            this.goPendingX = this.player.x;
            audio.playGoBeep();
          }
        }
        return;
      }

      for (const enc of this.currentLevel.encounters) {
        if (this.encountersDone.has(enc.id)) continue;
        if (this.player.x >= enc.triggerX) {
          this.activeEncounter = enc;
          this.activeWaveIdx = 0;
          this.camLockX = enc.lockX;
          this.goPendingX = null;

          if (enc.isBoss) {
            // Trigger Anime Pre-Boss VS Cutscene + smooth crossfade into Boss Track!
            this.mode = 'boss_vs';
            audio.startMusic(this.currentLevel.bossType || 'boss');
            audio.playBossRoar();
            BossCutscene.start(
              this.currentLevel.bossType,
              this.currentLevel.bossName,
              this.currentLevel.bossDialogue,
              () => {
                this.mode = 'playing';
                this._spawnWave(enc, 0);
                this._addShake(0.35, 8);
              }
            );
          } else {
            this._spawnWave(enc, 0);
          }
          break;
        }
      }
    }

    _onBossDefeated() {
      this.player.state = 'victory';
      if (this.currentLevelIdx === 0) Achievements.unlock('boss_palipa');
      else if (this.currentLevelIdx === 1) Achievements.unlock('boss_felicia');
      else if (this.currentLevelIdx === 2) Achievements.unlock('boss_ghibli');

      if (this.currentLevelIdx < LEVELS.length - 1) {
        Settings.unlockLevel(this.currentLevelIdx + 1);
        this.mode = 'levelclear';
        audio.stopMusic();
        audio.playUnlock();
        const nextLvl = LEVELS[this.currentLevelIdx + 1];
        document.getElementById('lc-title').textContent = `¡${this.currentLevel.bossName} DERROTADO!`;
        document.getElementById('lc-subtitle').textContent = `Siguiente parada: ${nextLvl.title} (${nextLvl.subtitle})`;
        document.getElementById('lc-stats').innerHTML = `
          <div class="stat-box"><div class="stat-val">${this.score}</div><div class="stat-lbl">Puntaje</div></div>
          <div class="stat-box"><div class="stat-val">${this.koCount}</div><div class="stat-lbl">K.O.s</div></div>
          <div class="stat-box"><div class="stat-val">${this.maxComboHits}</div><div class="stat-lbl">Mejor Racha</div></div>
        `;
        setTimeout(() => {
          if (this.mode === 'levelclear') this._showOverlay('overlay-levelclear');
        }, 1200);
      } else {
        setTimeout(() => this._endGame(true), 1400);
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
        if (e.stunTimer > 0) e.stunTimer -= dt;

        if (e.state === 'grabbed') continue;

        // Thrown enemy bowling physics!
        if (e.state === 'thrown') {
          e.x += e.vx * dt;
          e.z += e.vz * dt;
          e.vz -= CONST.GRAVITY * dt;
          for (const other of this.enemies) {
            if (other === e || other.state === 'dead' || e.thrownHitIds.has(other.id)) continue;
            if (Math.abs(other.x - e.x) < 48 && Math.abs(other.y - e.y) < 42) {
              e.thrownHitIds.add(other.id);
              Achievements.unlock('human_bowling');
              this._damageEnemy(other, 32, Math.sign(e.vx) * 420, true, true, true, 'throw_enemy');
            }
          }
          if (e.z <= 0) {
            e.z = 0;
            e.vz = 0;
            e.vx = 0;
            this._damageEnemy(e, 24, 0, true, true, true, 'throw_enemy');
            if (e.hp > 0) {
              e.state = 'down';
              e.stateTimer = 0.85;
            }
          }
          continue;
        }

        // Gravity
        if (e.z > 0 || e.vz !== 0) {
          e.z += e.vz * dt;
          e.vz -= CONST.GRAVITY * dt;
          if (e.z <= 0) {
            e.z = 0;
            e.vz = 0;
            if (e.type === 'boss_felicia' && e.state === 'attack' && e.attackType === 'boss_jump') {
              audio.playBellySlam();
              this._addShake(0.34, 10);
              this._spawnStarburst(e.x, e.y - 12, '#ff6eb4');
              VFX.spawnDecal('belly_crater', e.x, e.y + 4, { radius: 62, duration: 4.0 });
              VFX.spawnBurst('boss_slam', e.x, e.y + 4, 0, { scale: 0.95 });
              Particles.spawnDust(e.x, e.y, 12, 0);
              Particles.spawnHitSparks(e.x, e.y, 20, '#ff69b4', 14);
              Lighting.addTransientLight(e.x, e.y - 30, 260, 255, 110, 170, 1.3, 0.35);
              if (Math.hypot(p.x - e.x, (p.y - e.y) * 1.5) < 145) {
                this._damagePlayer(e.damage + 4, (p.x >= e.x ? 1 : -1) * 360, true);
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
          if (e.deadTimer <= 0) this.enemies.splice(i, 1);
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
          if (e.state === 'hurt' && e.stateTimer <= 0) e.state = 'idle';
          continue;
        }

        // Boss Telegraphing -> Execute Special!
        if (e.telegraphTimer > 0) {
          e.telegraphTimer -= dt;
          e.vx = 0;
          e.vy = 0;
          if (e.telegraphTimer <= 0) {
            this._executeBossSpecial(e);
          }
          continue;
        }

        if (e.state === 'attack') {
          e.stateTimer -= dt;
          e.attackProgress = 1 - Math.max(0, e.stateTimer / e.attackDur);
          if (e.attackType === 'dash_kick' || e.attackType === 'boss_dash' || e.attackType === 'boss_jump') {
            e.x += e.vx * dt;
          }
          if (!e.attackHitDone && e.attackProgress >= 0.45) {
            if (e.attackType === 'boss_dash') {
              if (Math.abs(p.x - e.x) < 76 && Math.abs(p.y - e.y) < 42 && p.z < 46) {
                e.attackHitDone = true;
                this._damagePlayer(e.damage + 4, e.facing * 420, true);
              }
            } else if (e.attackType !== 'boss_shoot' && e.attackType !== 'boss_jump' && e.attackType !== 'boss_mic' && e.attackType !== 'boss_chair') {
              e.attackHitDone = true;
              const dx = (p.x - e.x) * e.facing;
              const dy = Math.abs(p.y - e.y);
              if (dx >= -10 && dx <= e.range + 12 && dy <= 38 && p.z < 46) {
                const knock = e.type === 'brawler' || e.isBoss || e.attackType === 'dash_kick';
                this._damagePlayer(e.damage, e.facing * (knock ? 320 : 140), knock);
              }
            }
          }
          if (e.stateTimer <= 0) {
            e.state = 'idle';
            e.attackType = null;
            e.vx = 0;
          }
          continue;
        }

        // Practice dummy stays calm in tutorial
        if (e.type === 'dummy') {
          e.facing = p.x >= e.x ? 1 : -1;
          continue;
        }

        // Boss AI special patterns & flying bills!
        if (e.isBoss) {
          e.bossSpecialCd -= dt;
          if ((e.type === 'boss_palipa' || e.type === 'boss_felicia') && Math.random() < dt * 2.5) {
            this.bills.push({
              x: e.x + (Math.random() - 0.5) * 90,
              y: e.y - 90 - Math.random() * 50,
              vx: (Math.random() - 0.5) * 70,
              vy: 28 + Math.random() * 25,
              rot: Math.random() * 6,
              life: 2.0
            });
          }

          if (!e.bossSummon1 && e.hp < e.maxHp * 0.55) {
            e.bossSummon1 = true;
            audio.playBossRoar();
            const helperType = e.type === 'boss_palipa' ? 'street_thug' : e.type === 'boss_felicia' ? 'bouncer' : 'gamer_troll';
            this.enemies.push(Entities.createEnemy(helperType, this.camX - 40, 360, diff));
            this.props.push(Entities.createFood('burger', this.camX + 200, 425));
          }

          if (e.bossSpecialCd <= 0) {
            e.facing = p.x >= e.x ? 1 : -1;
            if (e.type === 'boss_palipa') {
              e.pendingBossMove = Math.random() < 0.55 ? 'palipa_shoot' : 'palipa_dash';
              e.telegraphTimer = 0.65;
              e.bossSpecialCd = 3.4;
              continue;
            } else if (e.type === 'boss_felicia') {
              e.pendingBossMove = Math.random() < 0.55 ? 'felicia_shoot' : 'felicia_jump';
              e.telegraphTimer = 0.6;
              e.bossSpecialCd = 3.1;
              continue;
            } else if (e.type === 'boss_ghibli') {
              const r = Math.random();
              e.pendingBossMove = r < 0.4 ? 'ghibli_mic' : r < 0.78 ? 'ghibli_chair' : 'ghibli_orbs';
              e.telegraphTimer = 0.58;
              e.bossSpecialCd = 3.0;
              continue;
            }
          }
        }

        // Standard melee movement toward flanking slot
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        e.facing = dx >= 0 ? 1 : -1;
        const desiredX = p.x - e.facing * (e.range - 10);
        const moveX = desiredX - e.x;
        const dist = Math.hypot(moveX, dy);

        if (Math.abs(dx) <= e.range && Math.abs(dy) <= 32 && e.attackCooldown <= 0) {
          e.state = 'attack';
          e.attackDur = e.type === 'brawler' ? 0.48 : 0.36;
          e.stateTimer = e.attackDur;
          e.attackProgress = 0;
          e.attackHitDone = false;
          e.attackCooldown = e.attackCd * (0.85 + Math.random() * 0.35);
          e.vx = 0;
          e.vy = 0;
          e.attackType = e.type === 'punk' && Math.random() < 0.45 ? 'dash_kick' : 'enemy_punch';
          if (e.attackType === 'dash_kick') e.vx = e.facing * 220;
          audio.playWhoosh();
        } else if (dist > 8) {
          e.vx = (moveX / dist) * e.speed;
          e.vy = (dy / dist) * (e.speed * 0.72);
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          const minY = this.currentLevel.laneMinY || 288;
          const maxY = this.currentLevel.laneMaxY || 512;
          if (e.y < minY) e.y = minY;
          if (e.y > maxY) e.y = maxY;
        } else {
          e.vx = 0;
          e.vy = 0;
        }
      }
    }

    _executeBossSpecial(e) {
      const m = e.pendingBossMove;
      e.pendingBossMove = null;
      e.state = 'attack';
      e.attackProgress = 0;
      e.attackHitDone = false;

      if (m === 'palipa_shoot' || m === 'felicia_shoot') {
        e.attackType = 'boss_shoot';
        e.attackDur = 0.55;
        e.stateTimer = 0.55;
        for (let b = 0; b < 3; b++) {
          setTimeout(() => {
            if (e.hp <= 0 || this.mode !== 'playing') return;
            audio.playGunshot();
            Lighting.addTransientLight(e.x + e.facing * 48, e.y - 72, 180, 255, 165, 48, 1.2, 0.14);
            this.projectiles.push({
              kind: 'bullet',
              fromPlayer: false,
              x: e.x + e.facing * 46,
              y: e.y + (b - 1) * 14,
              z: 70,
              vx: e.facing * 590,
              vy: 0,
              dmg: 16,
              knockback: 220,
              life: 1.5,
              maxLife: 1.5,
              hitIds: new Set()
            });
          }, b * 140);
        }
      } else if (m === 'palipa_dash') {
        e.attackType = 'boss_dash';
        e.attackDur = 0.58;
        e.stateTimer = 0.58;
        e.vx = e.facing * 520;
        audio.playBossRoar();
        Lighting.addTransientLight(e.x, e.y - 50, 220, 255, 110, 32, 1.2, 0.45);
        this._spawnFloatingText(e.x, e.y - 140, '🔥 ¡EMBESTIDA PICANTE!', '#ff6a24', 20);
      } else if (m === 'felicia_jump') {
        e.attackType = 'boss_jump';
        e.attackDur = 0.72;
        e.stateTimer = 0.72;
        e.vz = 560;
        e.z = 2;
        e.vx = e.facing * 280;
        audio.playJump();
        this._spawnFloatingText(e.x, e.y - 140, '🍑 ¡SALTO EXPLOSIVO!', '#ff6eb4', 20);
      } else if (m === 'ghibli_mic') {
        e.attackType = 'boss_mic';
        e.attackDur = 0.5;
        e.stateTimer = 0.5;
        audio.playMicBlast();
        Lighting.addTransientLight(e.x + e.facing * 40, e.y - 80, 200, 56, 217, 255, 1.1, 0.25);
        this.projectiles.push({
          kind: 'mic_wave',
          fromPlayer: false,
          x: e.x + e.facing * 36,
          y: e.y,
          z: 74,
          vx: e.facing * 490,
          vy: 0,
          dmg: 18,
          knockback: 310,
          life: 1.6,
          maxLife: 1.6,
          hitIds: new Set()
        });
      } else if (m === 'ghibli_chair') {
        e.attackType = 'boss_chair';
        e.attackDur = 0.55;
        e.stateTimer = 0.55;
        audio.playWhoosh();
        this._spawnFloatingText(e.x, e.y - 145, '🪑 ¡SILLA GAMER!', '#38d9ff', 22);
        this.projectiles.push({
          kind: 'thrown_chair',
          fromPlayer: false,
          x: e.x + e.facing * 32,
          y: e.y,
          z: 72,
          vx: e.facing * 430,
          vy: 0,
          dmg: 22,
          knockback: 380,
          life: 1.8,
          maxLife: 1.8,
          hitIds: new Set()
        });
      } else if (m === 'ghibli_orbs') {
        e.attackType = 'boss_mic';
        e.attackDur = 0.6;
        e.stateTimer = 0.6;
        audio.playMicBlast();
        [-75, 0, 75].forEach((vy) => {
          this.projectiles.push({
            kind: 'ghibli_orb',
            fromPlayer: false,
            x: e.x + e.facing * 34,
            y: e.y,
            z: 68,
            vx: e.facing * 360,
            vy,
            dmg: 15,
            knockback: 220,
            life: 2.0,
            maxLife: 2.0,
            hitIds: new Set()
          });
        });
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

          if (prop.thrown && prop.thrownBy === 'player') {
            for (const e of this.enemies) {
              if (e.state === 'dead' || prop.hitIds.has(e.id)) continue;
              if (Math.abs(e.x - prop.x) < 44 && Math.abs(e.y - prop.y) < 38) {
                prop.hitIds.add(e.id);
                if (prop.sound === 'trash') {
                  audio.playTrashClang();
                  Particles.spawnHitSparks(prop.x, prop.y, prop.z, '#d0e2ff', 10);
                } else if (prop.sound === 'glass') {
                  audio.playGlassBreak();
                  Particles.spawnGlassShards(prop.x, prop.y, prop.z);
                } else {
                  audio.playWoodBreak();
                  Particles.spawnWoodSplinters(prop.x, prop.y, prop.z);
                }
                this._damageEnemy(e, prop.dmg, Math.sign(prop.vx || 1) * prop.knockback, true, true, true, 'prop');
                prop.durable--;
                if (prop.durable <= 0) {
                  if (prop.mayDropFood && Math.random() < 0.7) {
                    this.props.push(Entities.createFood('burger', prop.x, prop.y));
                  }
                  this.props.splice(i, 1);
                  break;
                } else {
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
                Particles.spawnGlassShards(prop.x, prop.y, 12);
                this.props.splice(i, 1);
              } else if (prop.sound === 'wood') {
                audio.playWoodBreak();
                Particles.spawnWoodSplinters(prop.x, prop.y, 16);
                if (prop.mayDropFood && Math.random() < 0.65) {
                  this.props.push(Entities.createFood('pizza', prop.x, prop.y));
                }
                this.props.splice(i, 1);
              } else {
                audio.playTrashClang();
                Particles.spawnDust(prop.x, prop.y, 6, 0);
              }
            }
          }
        }
      }
    }

    _updateProjectiles(dt) {
      const p = this.player;
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        if (pr.life <= 0) {
          this.projectiles.splice(i, 1);
          continue;
        }

        if (pr.kind === 'puke' && pr.owner) {
          pr.x = pr.owner.x + pr.facing * 24;
          pr.y = pr.owner.y;
          if (Math.random() < dt * 24) {
            Particles.spawnSlimeSplash(pr.x + pr.facing * (120 + Math.random() * 115), pr.y, 30 + Math.random() * 36, pr.facing, 1, '#9ef532');
          }
        } else {
          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;
          if (pr.kind === 'booger' && Math.random() < dt * 22) {
            Particles.spawnSlimeSplash(pr.x, pr.y, pr.z, -pr.facing, 1, '#a8f532');
          }
        }

        if (pr.kind === 'fart') {
          if (Math.random() < dt * 7) {
            Particles.spawnToxicBubbles(pr.x, pr.y, pr.z, 1, '#d8ff52');
          }
          pr.tickTimer += dt;
          if (pr.tickTimer >= pr.tickRate) {
            pr.tickTimer = 0;
            pr.hitIds.clear();
          }
        }

        // Boss projectiles hitting player
        if (!pr.fromPlayer) {
          if (Math.abs(p.x - pr.x) < 34 && Math.abs(p.y - pr.y) < 32 && p.z < 52) {
            this._damagePlayer(pr.dmg, Math.sign(pr.vx || -1) * pr.knockback, pr.kind === 'thrown_chair');
            this.projectiles.splice(i, 1);
          }
          continue;
        }

        // Player combo projectiles hitting enemies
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
            hit = Math.abs(e.x - pr.x) < 36 && Math.abs(e.y - pr.y) < 36;
          }

          if (hit) {
            pr.hitIds.add(e.id);
            const kbDir = pr.kind === 'fart' ? (e.x >= pr.x ? 1 : -1) : pr.facing;
            const knock = pr.kind !== 'spit' && pr.kind !== 'fart';
            if (pr.kind === 'spit' || pr.kind === 'booger' || pr.kind === 'puke') {
              VFX.spawnBurst('slime_splat_air', e.x, e.y, e.z + 64, { scale: pr.kind === 'booger' ? 1.2 : 0.9 });
              VFX.spawnDecal('slime_splat', e.x, e.y + 4, { radius: pr.kind === 'booger' ? 38 : 26 });
              Particles.spawnSlimeSplash(e.x, e.y, e.z + 60, kbDir, pr.kind === 'booger' ? 11 : 7, '#a8f532');
            } else if (pr.kind === 'burp' || pr.kind === 'fart') {
              Particles.spawnToxicBubbles(e.x, e.y, e.z + 55, 6, '#c8ff4d');
            }
            this._damageEnemy(e, pr.dmg, kbDir * pr.knockback, knock, true, !!pr.breaksShield, pr.moveTag || 'combo');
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
      for (let i = this.bills.length - 1; i >= 0; i--) {
        const b = this.bills[i];
        b.life -= dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += 3.5 * dt;
        if (b.life <= 0) this.bills.splice(i, 1);
      }
    }

    // Improved Smooth Look-Ahead Camera with Dead-Zone!
    _updateCamera(dt) {
      const targetLook = this.player.facing * 85;
      this.camLookAhead += (targetLook - this.camLookAhead) * Math.min(1, dt * 3.8);

      let target = this.player.x - CONST.WIDTH * 0.44 + this.camLookAhead;
      if (this.camLockX !== null) {
        target = this.camLockX;
      } else {
        // Gentle dead-zone so tiny back-and-forth steps don't jitter camera
        if (Math.abs(target - this.camX) < 18) target = this.camX;
      }
      target = Math.max(0, Math.min(this.currentLevel.length - CONST.WIDTH, target));
      const smooth = 1 - Math.exp(-5.4 * dt);
      this.camX += (target - this.camX) * smooth;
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
        ? '¡FELICIA SMOKE Y LA NOCHE VICE SON TUYAS!'
        : '¡NOQUEADO!';
      document.getElementById('end-subtitle').textContent = victory
        ? '¡Venciste a PALIPA, FELICIA SMOKE y al PROFESOR GHIBLI! Big Daddy es la leyenda absoluta.'
        : 'La noche Vice te tumbó... ¡levántate y sigue peleando!';

      document.getElementById('end-stats').innerHTML = `
        <div class="stat-box"><div class="stat-val">${this.score}</div><div class="stat-lbl">Puntaje</div></div>
        <div class="stat-box"><div class="stat-val">${this.koCount}</div><div class="stat-lbl">K.O.s</div></div>
        <div class="stat-box"><div class="stat-val">${this.maxComboHits}</div><div class="stat-lbl">Mejor Racha</div></div>
      `;
      const credBtn = document.getElementById('btn-end-credits');
      if (credBtn) credBtn.classList.toggle('hidden', !victory);
      this._showOverlay('overlay-end');
    }

    _getCurrentZoneName() {
      if (this.mode === 'tutorial') return 'ZONA DE ENTRENAMIENTO';
      const x = this.player ? this.player.x : 0;
      for (const z of this.currentLevel.zones) {
        if (x >= z.startX && x <= z.endX) return z.name;
      }
      return this.currentLevel.zones[0].name;
    }

    // Street Fighter style BLAZING FIERY GO! Sign (animated flames + embers + Image 3 fiery typography!)
    _drawVibratingGoArrow(ctx) {
      if (this.goPendingX === null) return;
      const t = this.time;
      const vibX = Math.sin(t * 42) * 3.5 + Math.sin(t * 7) * 7.5;
      const vibY = Math.cos(t * 48) * 1.8;
      const pulse = 0.96 + Math.sin(t * 12) * 0.06;

      ctx.save();
      ctx.translate(CONST.WIDTH - 110 + vibX, 150 + vibY);
      ctx.rotate(-0.06);
      ctx.scale(pulse, pulse);

      // Outer crimson/orange fire glow aura
      const aura = ctx.createRadialGradient(0, 0, 18, 0, 0, 96);
      aura.addColorStop(0, 'rgba(255, 130, 20, 0.55)');
      aura.addColorStop(0.55, 'rgba(255, 45, 18, 0.25)');
      aura.addColorStop(1, 'rgba(255, 45, 18, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 96, 0, Math.PI * 2);
      ctx.fill();

      // Animated licking outer crimson-orange flames wrapping the entire arrow edge!
      const drawFlameLayer = (scaleOff, color, speed, amp) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        const pts = [
          [-66, -24], [-42, -26], [-18, -26], [6, -26],
          [8, -46], [34, -26], [76, 0], [34, 26], [8, 46],
          [6, 26], [-18, 26], [-42, 26], [-66, 24], [-58, 0]
        ];
        pts.forEach(([px, py], i) => {
          const wave = Math.sin(t * speed + i * 1.7) * amp;
          const flickY = py < 0 ? py - scaleOff - Math.abs(wave) : py > 0 ? py + scaleOff * 0.65 + wave * 0.5 : py + wave * 0.4;
          const flickX = px + Math.cos(t * (speed * 0.8) + i * 2.1) * (amp * 0.55) + (px > 40 ? scaleOff * 0.9 : px < -50 ? -scaleOff * 0.7 : 0);
          if (i === 0) ctx.moveTo(flickX, flickY);
          else ctx.lineTo(flickX, flickY);
        });
        ctx.closePath();
        ctx.fill();
      };

      // Dark outer comic flame outline + 3 blazing fire layers
      drawFlameLayer(14, '#240706', 14, 7);
      drawFlameLayer(10, '#e62214', 16, 7);
      drawFlameLayer(5.5, '#ff7b14', 19, 5.5);
      drawFlameLayer(2, '#ffd83b', 22, 3.5);

      // Core aggressive Street Fighter Arrow body
      const bodyGrad = ctx.createLinearGradient(0, -36, 0, 36);
      bodyGrad.addColorStop(0, '#fff799');
      bodyGrad.addColorStop(0.45, '#ffae1a');
      bodyGrad.addColorStop(1, '#e83412');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#240706';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-60, -21);
      ctx.lineTo(10, -21);
      ctx.lineTo(10, -39);
      ctx.lineTo(68, 0);
      ctx.lineTo(10, 39);
      ctx.lineTo(10, 21);
      ctx.lineTo(-60, 21);
      ctx.lineTo(-50, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glossy top specular edge highlight
      ctx.fillStyle = 'rgba(255, 255, 235, 0.38)';
      ctx.beginPath();
      ctx.moveTo(-53, -17);
      ctx.lineTo(14, -17);
      ctx.lineTo(14, -30);
      ctx.lineTo(54, -2);
      ctx.lineTo(12, -8);
      ctx.lineTo(-51, -8);
      ctx.closePath();
      ctx.fill();

      // Image-3 Style Bold Double-Outlined "GO!" Lettering
      ctx.font = '900 36px "Lilita One", Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      // Outer fiery-brown double contour
      ctx.strokeStyle = '#240706';
      ctx.lineWidth = 10;
      ctx.strokeText('GO!', -6, 12);
      ctx.strokeStyle = '#8a140c';
      ctx.lineWidth = 5;
      ctx.strokeText('GO!', -6, 12);
      // Warm yellow-to-orange fiery fill
      const txtGrad = ctx.createLinearGradient(0, -18, 0, 14);
      txtGrad.addColorStop(0, '#ffffff');
      txtGrad.addColorStop(0.35, '#fff066');
      txtGrad.addColorStop(1, '#ff7b14');
      ctx.fillStyle = txtGrad;
      ctx.fillText('GO!', -6, 12);

      // Flying ember sparks!
      for (let i = 0; i < 7; i++) {
        const phase = (t * 2.4 + i * 0.43) % 1;
        const ex = -45 + i * 19 + Math.sin(t * 10 + i) * 6;
        const ey = -22 - phase * 38;
        ctx.fillStyle = phase < 0.5 ? '#fff380' : '#ff6b14';
        ctx.globalAlpha = 1 - phase;
        ctx.beginPath();
        ctx.arc(ex, ey, 3 * (1 - phase * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawHUD(ctx) {
      const p = this.player;
      if (!p || this.mode === 'title' || this.mode === 'boss_vs') return;

      ctx.save();
      let hudFace = 'face_normal';
      if (this.faceOverride) hudFace = this.faceOverride.key;
      else if (p.state === 'hurt' || p.state === 'knockback' || p.state === 'down' || p.state === 'dead' || p.hp / p.maxHp < 0.34) hudFace = 'face_hurt';
      else if (p.state === 'attack' || this.hitCounter >= 3 || p.hypeTimer > 0) hudFace = 'face_angry';

      Sprites.drawHoboPortrait(ctx, 44, 44, p.hp / p.maxHp, p.hitFlash > 0, hudFace);

      // Name & Health Bar (Lilita One fiery arcade typography!)
      ctx.font = '900 20px "Lilita One", Impact, sans-serif';
      ctx.strokeStyle = '#220806';
      ctx.lineWidth = 5;
      ctx.textAlign = 'left';
      const label = this.cheats.godMode ? 'BIG DADDY (INMORTAL)' : 'BIG DADDY';
      ctx.strokeText(label, 84, 24);
      const nameGrad = ctx.createLinearGradient(84, 6, 84, 26);
      nameGrad.addColorStop(0, '#fff58a');
      nameGrad.addColorStop(0.55, '#ffaa1d');
      nameGrad.addColorStop(1, '#ff5514');
      ctx.fillStyle = nameGrad;
      ctx.fillText(label, 84, 24);

      const bx = 84;
      const by = 29;
      const bw = 224;
      const bh = 18;
      ctx.fillStyle = '#0f0a1c';
      ctx.fillRect(bx - 3, by - 3, bw + 6, bh + 6);
      ctx.fillStyle = '#3d1522';
      ctx.fillRect(bx, by, bw, bh);

      const hpRatio = Math.max(0, p.hp / p.maxHp);
      const hpGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
      if (hpRatio > 0.35) {
        hpGrad.addColorStop(0, '#53fc18');
        hpGrad.addColorStop(1, '#229c14');
      } else {
        hpGrad.addColorStop(0, '#ff5c5c');
        hpGrad.addColorStop(1, '#bd152c');
      }
      ctx.fillStyle = hpGrad;
      ctx.fillRect(bx, by, bw * hpRatio, bh);
      ctx.fillStyle = '#fff';
      ctx.font = '900 11.5px Arial Black, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.ceil(p.hp)} / ${p.maxHp}`, bx + bw / 2, by + 13);

      // HYPE Bar right underneath HP!
      const hy = by + 23;
      const hh = 11;
      ctx.fillStyle = '#0f0a1c';
      ctx.fillRect(bx - 2, hy - 2, bw + 4, hh + 4);
      ctx.fillStyle = '#231838';
      ctx.fillRect(bx, hy, bw, hh);
      const hypeRatio = p.hypeTimer > 0 ? p.hypeTimer / 8.0 : p.hype / p.maxHype;
      const hGrad = ctx.createLinearGradient(bx, hy, bx + bw, hy);
      hGrad.addColorStop(0, '#ff4fa3');
      hGrad.addColorStop(1, '#ffd23f');
      ctx.fillStyle = hGrad;
      ctx.fillRect(bx, hy, bw * Math.max(0, Math.min(1, hypeRatio)), hh);

      ctx.textAlign = 'left';
      ctx.font = '900 9.5px "Trebuchet MS", sans-serif';
      ctx.fillStyle = p.hype >= p.maxHype || p.hypeTimer > 0 ? '#ffd23f' : '#d5c7eb';
      const hypeTxt =
        p.hypeTimer > 0
          ? '⚡ MODO BIG DADDY ACTIVO!'
          : p.hype >= p.maxHype
            ? `⚡ HYPE LISTO! Pulsa [${Settings.getLabel('hype')}]`
            : `HYPE ${Math.floor(p.hype)}%`;
      ctx.fillText(hypeTxt, bx + 6, hy + 9);

      // Score & Zone
      ctx.font = '900 13px Impact, sans-serif';
      ctx.strokeText(`PUNTOS: ${this.score}`, 84, 80);
      ctx.fillStyle = '#fff5dc';
      ctx.fillText(`PUNTOS: ${this.score}`, 84, 80);

      ctx.font = '800 11.5px "Trebuchet MS", sans-serif';
      ctx.strokeText(`📍 ${this._getCurrentZoneName()}`, 192, 80);
      ctx.fillStyle = '#ff94c8';
      ctx.fillText(`📍 ${this._getCurrentZoneName()}`, 192, 80);

      // Live Combo Input Buffer Pills
      if (this.inputBuffer.length > 0) {
        let px = 84;
        const py = 90;
        this.inputBuffer.forEach((k) => {
          const disp = k === 'A' ? Settings.getLabel('punch') : Settings.getLabel('kick');
          ctx.fillStyle = k === 'A' ? '#ffd23f' : '#ff4fa3';
          ctx.strokeStyle = '#0c0816';
          ctx.lineWidth = 2.5;
          ctx.fillRect(px, py, 24, 24);
          ctx.strokeRect(px, py, 24, 24);
          ctx.fillStyle = k === 'A' ? '#140c21' : '#fff';
          ctx.font = '900 13px Arial Black, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(disp, px + 12, py + 17);
          px += 29;
        });
      }

      // Top-right: Combos + Style Rank & Hit Streak (hidden during tutorial so Skip Tutorial button never overlaps!)
      if (this.mode !== 'tutorial') {
        ctx.textAlign = 'right';
        ctx.font = '900 14px Impact, sans-serif';
        ctx.strokeStyle = '#0c0816';
        ctx.lineWidth = 4;
        const cText = `COMBOS: ${this.unlockedCombos.size}/${COMBOS.length} (${Settings.getLabel('pause')}: VER)`;
        ctx.strokeText(cText, CONST.WIDTH - 16, 26);
        ctx.fillStyle = '#53fc18';
        ctx.fillText(cText, CONST.WIDTH - 16, 26);
      }

      if (this.hitCounter >= 2) {
        const pulse = 1 + Math.sin(this.time * 18) * 0.05;
        ctx.save();
        ctx.translate(CONST.WIDTH - 20, 62);
        ctx.scale(pulse, pulse);
        ctx.font = '900 28px Impact, "Arial Black", sans-serif';
        ctx.strokeStyle = '#0c0816';
        ctx.lineWidth = 6;
        const hStr = `${this.hitCounter} HITS · ${Style.rank}`;
        ctx.strokeText(hStr, 0, 0);
        ctx.fillStyle = Style.lastWasStale ? '#ff85a2' : Style.rank === 'BIG DADDY!' ? '#53fc18' : '#ffd23f';
        ctx.fillText(hStr, 0, 0);
        ctx.restore();
      }

      // Boss Health Bar at bottom center
      const boss = this.enemies.find((e) => e.isBoss && e.hp > 0);
      if (boss) {
        const bw2 = 460;
        const bh2 = 22;
        const bx2 = (CONST.WIDTH - bw2) / 2;
        const by2 = CONST.HEIGHT - 40;
        ctx.fillStyle = '#0d0917';
        ctx.fillRect(bx2 - 4, by2 - 4, bw2 + 8, bh2 + 8);
        ctx.fillStyle = '#3b1120';
        ctx.fillRect(bx2, by2, bw2, bh2);
        const bg = ctx.createLinearGradient(bx2, by2, bx2 + bw2, by2);
        bg.addColorStop(0, '#ff385c');
        bg.addColorStop(1, '#ff9824');
        ctx.fillStyle = bg;
        ctx.fillRect(bx2, by2, bw2 * (boss.hp / boss.maxHp), bh2);

        ctx.textAlign = 'center';
        ctx.font = '900 18px Impact, sans-serif';
        ctx.strokeStyle = '#0c0816';
        ctx.lineWidth = 5;
        ctx.strokeText(`★ ${boss.name} ★`, CONST.WIDTH / 2, by2 - 8);
        ctx.fillStyle = '#ffd23f';
        ctx.fillText(`★ ${boss.name} ★`, CONST.WIDTH / 2, by2 - 8);
      }

      this._drawVibratingGoArrow(ctx);

      // Unlock Banner
      if (this.unlockBanner) {
        const c = this.unlockBanner.combo;
        const bw3 = 440;
        const bh3 = 92;
        const bx3 = (CONST.WIDTH - bw3) / 2;
        const by3 = 98;
        ctx.fillStyle = 'rgba(16, 11, 28, 0.94)';
        ctx.strokeStyle = '#ffd23f';
        ctx.lineWidth = 3.5;
        ctx.fillRect(bx3, by3, bw3, bh3);
        ctx.strokeRect(bx3, by3, bw3, bh3);
        ctx.fillStyle = '#53fc18';
        ctx.fillRect(bx3 + 4, by3 + 4, bw3 - 8, 24);
        ctx.fillStyle = '#0d0917';
        ctx.font = '900 15px Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★ ¡NUEVO COMBO DESBLOQUEADO! ★', CONST.WIDTH / 2, by3 + 21);

        const seqStr = c.seq
          .map((k) => (k === 'A' ? Settings.getLabel('punch') : Settings.getLabel('kick')))
          .join(' + ');
        ctx.fillStyle = '#ffd23f';
        ctx.font = '900 22px Impact, sans-serif';
        ctx.fillText(`${c.name}  [ ${seqStr} ]`, CONST.WIDTH / 2, by3 + 55);
        ctx.fillStyle = '#eee3ff';
        ctx.font = '700 12px "Trebuchet MS", sans-serif';
        ctx.fillText(c.desc, CONST.WIDTH / 2, by3 + 78);
      }

      if (this.mode === 'intro') {
        ctx.textAlign = 'center';
        ctx.font = '900 14px "Trebuchet MS", sans-serif';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 4;
        ctx.strokeText('Pulsa ENTER o ESPACIO para saltar la intro', CONST.WIDTH / 2, CONST.HEIGHT - 16);
        ctx.fillStyle = '#ffebad';
        ctx.fillText('Pulsa ENTER o ESPACIO para saltar la intro', CONST.WIDTH / 2, CONST.HEIGHT - 16);
      }

      Tutorial.draw(ctx, Settings, this.time);
      Achievements.draw(ctx, CONST.WIDTH);
      ctx.restore();
    }

    _drawSpeechBubble(ctx) {
      if (!this.speech || !this.speech.target) return;
      const t = this.speech.target;
      const sx = t.x - this.camX;
      const sy = t.y - t.z - 134;

      ctx.save();
      ctx.font = '900 14px "Trebuchet MS", sans-serif';
      const w = Math.max(150, ctx.measureText(this.speech.text).width + 28);
      const h = 38;
      const bx = Math.max(16, Math.min(CONST.WIDTH - w - 16, sx - w / 2));
      const by = Math.max(16, sy - h);

      ctx.fillStyle = '#fffdf5';
      ctx.strokeStyle = '#120d1c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(bx, by, w, h, 10);
      else ctx.rect(bx, by, w, h);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(sx - 8, by + h);
      ctx.lineTo(sx, by + h + 12);
      ctx.lineTo(sx + 8, by + h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#120d1c';
      ctx.textAlign = 'center';
      ctx.fillText(this.speech.text, bx + w / 2, by + 24);
      ctx.restore();
    }

    _render() {
      const ctx = this.ctx;
      const quality = Settings.data.graphics;
      const levelLights = this.currentLevel.lights;
      // Full HD 1920x1080 backing resolution mapped cleanly to 960x540 logical space!
      const scaleX = this.canvas.width / CONST.WIDTH;
      const scaleY = this.canvas.height / CONST.HEIGHT;
      ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
      ctx.clearRect(0, 0, CONST.WIDTH, CONST.HEIGHT);

      ctx.save();
      if (this.shakeTime > 0) {
        ctx.translate((Math.random() - 0.5) * this.shakeMag * 2, (Math.random() - 0.5) * this.shakeMag * 2);
      }

      // 1. Night Vice Backdrop & Walkable Floor
      World.draw(ctx, this.camX, this.time, this.currentLevel.key);

      // 2. Depth-Sorted Entities (2.5D) with Ground Decals & Safe Vice Lighting!
      ctx.save();
      ctx.translate(-this.camX, 0);

      // Pass 1: Ground-plane VFX decals (acid puddles, seismic craters, slime splats, gas rings)
      VFX.drawGroundDecals(ctx, this.time);

      const renderList = [];
      if (this.player) renderList.push({ y: this.player.y, kind: 'char', ref: this.player });
      for (const e of this.enemies) renderList.push({ y: e.y + (e.state === 'grabbed' ? 2 : 0), kind: 'char', ref: e });
      for (const pr of this.props) renderList.push({ y: pr.y, kind: 'prop', ref: pr });
      for (const pj of this.projectiles) renderList.push({ y: pj.y + 4, kind: 'proj', ref: pj });
      renderList.sort((a, b) => a.y - b.y);

      for (const item of renderList) {
        if (item.kind === 'char') Sprites.drawCharacter(ctx, item.ref, this.time, levelLights, quality);
        else if (item.kind === 'prop') Sprites.drawProp(ctx, item.ref, this.time);
        else if (item.kind === 'proj') Sprites.drawProjectile(ctx, item.ref, this.time);
      }

      // Floating cash bills (Palipa / Felicia)
      for (const b of this.bills) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = '#4ad958';
        ctx.strokeStyle = '#0e1f11';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-9, -5, 18, 10);
        ctx.strokeRect(-9, -5, 18, 10);
        ctx.restore();
      }

      // Grab prompt above nearby props
      if ((this.mode === 'playing' || this.mode === 'tutorial') && this.player && !this.player.heldProp && !this.player.grabbedEnemy && this.player.z === 0) {
        const near = this._findNearbyProp(this.player);
        if (near && !near.isFood) {
          ctx.font = '900 12px Arial Black, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#0c0816';
          ctx.lineWidth = 3.5;
          ctx.strokeText(`[${Settings.getLabel('punch')}] AGARRAR`, near.x, near.y - 50);
          ctx.fillStyle = '#ffd23f';
          ctx.fillText(`[${Settings.getLabel('punch')}] AGARRAR`, near.x, near.y - 50);
        }
      }

      for (const f of this.fx) Sprites.drawStarburst(ctx, f);
      VFX.drawForegroundBursts(ctx, this.time);
      Particles.draw(ctx);
      for (const t of this.texts) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, t.life / 0.35);
        ctx.font = `900 ${t.size}px "Lilita One", Impact, sans-serif`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#220806';
        ctx.lineWidth = 6;
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
      }
      ctx.restore();

      // 3. Vice Night Lighting Pass (2010 Yellow LED cones + RGB Gamer spill + Pink Ero-Me + Vignette)
      Lighting.drawWorldLighting(ctx, this.camX, levelLights, this.time, quality, this.currentLevel.key);

      // 4. Foreground Parallax Depth Silhouettes & Screen-Space Flashes
      World.drawForeground(ctx, this.camX, quality);
      VFX.drawScreenFlash(ctx, CONST.WIDTH, CONST.HEIGHT);
      if (this.perfectDodgeFlash > 0) {
        ctx.save();
        const fAlpha = Math.min(0.42, this.perfectDodgeFlash * 1.1);
        const edgeGrad = ctx.createRadialGradient(
          CONST.WIDTH / 2,
          CONST.HEIGHT / 2,
          CONST.WIDTH * 0.30,
          CONST.WIDTH / 2,
          CONST.HEIGHT / 2,
          CONST.WIDTH * 0.65
        );
        edgeGrad.addColorStop(0, 'rgba(56, 217, 255, 0)');
        edgeGrad.addColorStop(1, `rgba(56, 217, 255, ${fAlpha.toFixed(2)})`);
        ctx.fillStyle = edgeGrad;
        ctx.fillRect(0, 0, CONST.WIDTH, CONST.HEIGHT);
        ctx.restore();
      }

      // 5. Speech, Cut-ins, Anime Boss VS Cutscene & HUD
      this._drawSpeechBubble(ctx);
      Sprites.drawReactionCutIn(ctx, this.reactionCutIn, this.time);
      this._drawHUD(ctx);
      BossCutscene.draw(ctx, this.time);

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
