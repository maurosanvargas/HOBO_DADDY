(function () {
  window.HoboGame = window.HoboGame || {};

  // Multi-bus Web Audio Synthesizer with dedicated soft UI/Pop-up gain channel
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.uiGain = null;

      this.sfxEnabled = true;
      this.musicEnabled = true;
      this.musicMode = 'none'; // 'none' | 'street' | 'club' | 'gamer' | 'boss'
      this.musicTimer = null;
      this.step = 0;
      this.noiseBuffer = null;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.uiGain = this.ctx.createGain();

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.uiGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.noiseBuffer = this._createNoiseBuffer();
        this.applyVolumes();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    applyVolumes() {
      if (!this.ctx || !this.masterGain) return;
      const S = window.HoboGame.Settings;
      const vols = S ? S.data.volumes : { master: 0.85, music: 0.58, sfx: 0.78, ui: 0.28 };
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(vols.master, now, 0.02);
      this.musicGain.gain.setTargetAtTime(this.musicEnabled ? vols.music : 0, now, 0.02);
      this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? vols.sfx : 0, now, 0.02);
      this.uiGain.gain.setTargetAtTime(this.sfxEnabled ? vols.ui : 0, now, 0.02);
    }

    _createNoiseBuffer() {
      const length = this.ctx.sampleRate * 1.2;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      return buffer;
    }

    _playTone(type, freqStart, freqEnd, duration, gainVal, delay = 0, bus = 'sfx') {
      if (!this.sfxEnabled && bus !== 'music') return;
      this.init();
      if (!this.ctx) return;
      const dest = bus === 'ui' ? this.uiGain : bus === 'music' ? this.musicGain : this.sfxGain;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    _playNoise(duration, filterFreq, filterType, gainVal, delay = 0, q = 1, bus = 'sfx') {
      if (!this.sfxEnabled && bus !== 'music') return;
      this.init();
      if (!this.ctx || !this.noiseBuffer) return;
      const dest = bus === 'ui' ? this.uiGain : bus === 'music' ? this.musicGain : this.sfxGain;
      const now = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, now);
      filter.Q.setValueAtTime(q, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      src.start(now);
      src.stop(now + duration + 0.02);
    }

    // Soft pleasant UI/Achievement/GO chime (on dedicated low-volume UI bus!)
    playSoftPop() {
      this._playTone('sine', 520, 660, 0.14, 0.22, 0, 'ui');
      this._playTone('triangle', 780, 960, 0.16, 0.14, 0.07, 'ui');
    }

    playGoBeep() {
      this._playTone('sine', 580, 740, 0.11, 0.2, 0, 'ui');
      this._playTone('sine', 740, 880, 0.13, 0.18, 0.1, 'ui');
    }

    playUnlock() {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((n, i) => {
        this._playTone('triangle', n, n, 0.16, 0.2, i * 0.08, 'ui');
      });
    }

    playDash() {
      this._playNoise(0.14, 1800, 'bandpass', 0.18, 0, 1.4);
      this._playTone('sine', 420, 190, 0.12, 0.12);
    }

    playGrab() {
      this._playTone('triangle', 240, 420, 0.1, 0.18);
    }

    playHype() {
      this._playTone('sawtooth', 220, 880, 0.35, 0.16);
      this._playTone('triangle', 440, 1320, 0.35, 0.16, 0.06);
    }

    playGunshot() {
      this._playNoise(0.11, 1200, 'bandpass', 0.26, 0, 0.8);
      this._playTone('sawtooth', 210, 52, 0.09, 0.22);
    }

    playMicBlast() {
      this._playTone('sawtooth', 480, 160, 0.28, 0.2);
      this._playTone('sine', 960, 320, 0.25, 0.15, 0.03);
    }

    playWhoosh() {
      this._playNoise(0.1, 1400, 'bandpass', 0.13, 0, 1.8);
      this._playTone('sine', 340, 130, 0.08, 0.05);
    }

    playPunch(heavy = false) {
      if (heavy) {
        this._playTone('triangle', 190, 42, 0.18, 0.32);
        this._playNoise(0.14, 950, 'bandpass', 0.26, 0, 0.9);
      } else {
        this._playTone('triangle', 220, 62, 0.11, 0.22);
        this._playNoise(0.09, 1300, 'bandpass', 0.18, 0, 1.1);
      }
    }

    playKick() {
      this._playTone('triangle', 165, 38, 0.16, 0.28);
      this._playNoise(0.12, 750, 'lowpass', 0.22);
    }

    playShieldClang() {
      this._playTone('square', 680, 420, 0.14, 0.16);
      this._playTone('triangle', 1240, 920, 0.16, 0.14);
    }

    playTrashClang() {
      this._playTone('square', 520, 290, 0.22, 0.18);
      this._playTone('sawtooth', 810, 510, 0.24, 0.14);
    }

    playGlassBreak() {
      for (let i = 0; i < 4; i++) {
        this._playTone('triangle', 1800 + i * 520, 900 + i * 260, 0.11, 0.09, i * 0.025);
      }
      this._playNoise(0.18, 3200, 'highpass', 0.2);
    }

    playWoodBreak() {
      this._playTone('square', 160, 55, 0.14, 0.18);
      this._playNoise(0.15, 900, 'bandpass', 0.22, 0, 1.2);
    }

    playJump() {
      this._playTone('sine', 190, 430, 0.13, 0.13);
    }

    playPickup() {
      this._playTone('triangle', 320, 540, 0.09, 0.14);
    }

    playEat() {
      this._playNoise(0.07, 1100, 'bandpass', 0.16, 0, 1.5);
      this._playNoise(0.07, 1300, 'bandpass', 0.16, 0.09, 1.5);
      this._playTone('sine', 420, 740, 0.16, 0.12, 0.12);
    }

    playHurt() {
      this._playTone('sawtooth', 260, 120, 0.16, 0.18);
      this._playNoise(0.1, 700, 'lowpass', 0.14);
    }

    playKO() {
      this._playTone('sawtooth', 290, 75, 0.34, 0.2);
      this._playTone('triangle', 180, 52, 0.36, 0.2, 0.05);
    }

    playSpit() {
      this._playNoise(0.08, 2200, 'bandpass', 0.2, 0, 2.5);
      this._playTone('sine', 520, 980, 0.07, 0.13);
      this._playTone('triangle', 840, 240, 0.12, 0.14, 0.05);
    }

    playBurp() {
      if (!this.sfxEnabled) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(108, now);
      osc.frequency.exponentialRampToValueAtTime(64, now + 0.45);
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(24, now);
      lfoGain.gain.setValueAtTime(28, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420, now);
      filter.Q.setValueAtTime(3.2, now);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.5);
      lfo.stop(now + 0.5);
    }

    playFart() {
      if (!this.sfxEnabled) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.linearRampToValueAtTime(125, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(54, now + 0.42);
      lfo.type = 'square';
      lfo.frequency.setValueAtTime(34, now);
      lfoGain.gain.setValueAtTime(36, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(540, now);
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.46);
      lfo.stop(now + 0.46);
    }

    playBooger() {
      this._playTone('sine', 260, 720, 0.08, 0.15);
      this._playNoise(0.11, 1500, 'bandpass', 0.18, 0.04, 2.2);
    }

    playBellySlam() {
      this._playTone('triangle', 140, 32, 0.34, 0.38);
      this._playTone('sine', 95, 28, 0.38, 0.32);
      this._playNoise(0.22, 480, 'lowpass', 0.28);
    }

    playPuke() {
      this._playNoise(0.55, 680, 'bandpass', 0.22, 0, 2.4);
      this._playTone('sawtooth', 145, 76, 0.52, 0.16);
      this._playTone('triangle', 220, 95, 0.46, 0.12, 0.08);
    }

    playBossRoar() {
      this._playTone('sawtooth', 180, 62, 0.48, 0.24);
      this._playNoise(0.32, 620, 'bandpass', 0.2, 0, 1.5);
    }

    startMusic(mode = 'street') {
      this.musicMode = mode;
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      if (!this.musicEnabled || mode === 'none') return;
      this.init();
      const bpm = mode === 'boss' ? 156 : mode === 'club' ? 128 : mode === 'gamer' ? 142 : 132;
      const stepMs = (60000 / bpm) / 2;
      this.step = 0;

      const patterns = {
        street: {
          bass: [82.41, 82.41, 98.0, 82.41, 110.0, 110.0, 98.0, 73.42, 82.41, 82.41, 98.0, 110.0, 123.47, 110.0, 98.0, 73.42],
          lead: [329.63, 0, 392.0, 329.63, 440.0, 0, 392.0, 293.66, 329.63, 0, 392.0, 440.0, 493.88, 440.0, 392.0, 0]
        },
        club: {
          bass: [65.41, 0, 65.41, 77.78, 87.31, 0, 98.0, 87.31, 65.41, 0, 116.54, 98.0, 87.31, 77.78, 65.41, 58.27],
          lead: [261.63, 311.13, 0, 392.0, 349.23, 0, 311.13, 261.63, 466.16, 0, 392.0, 349.23, 311.13, 0, 261.63, 0]
        },
        gamer: {
          bass: [98.0, 98.0, 116.54, 98.0, 130.81, 116.54, 98.0, 87.31, 98.0, 98.0, 146.83, 130.81, 116.54, 110.0, 98.0, 73.42],
          lead: [392.0, 466.16, 523.25, 0, 587.33, 523.25, 466.16, 392.0, 523.25, 0, 587.33, 659.25, 587.33, 523.25, 466.16, 0]
        },
        boss: {
          bass: [73.42, 73.42, 87.31, 73.42, 98.0, 73.42, 110.0, 98.0, 73.42, 73.42, 116.54, 110.0, 98.0, 87.31, 82.41, 65.41],
          lead: [293.66, 293.66, 349.23, 0, 392.0, 349.23, 440.0, 0, 466.16, 440.0, 392.0, 349.23, 329.63, 0, 293.66, 261.63]
        }
      };

      const pat = patterns[mode] || patterns.street;

      this.musicTimer = setInterval(() => {
        if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
        const idx = this.step % 16;

        if (idx % 4 === 0 || (mode === 'boss' && idx === 14)) {
          this._playTone('triangle', 120, 38, 0.11, 0.16, 0, 'music');
        }
        if (idx === 4 || idx === 12) {
          this._playNoise(0.08, 1500, 'highpass', 0.08, 0, 1, 'music');
        } else if (idx % 2 === 1) {
          this._playNoise(0.035, 5200, 'highpass', 0.03, 0, 1, 'music');
        }
        const b = pat.bass[idx];
        if (b > 0) {
          this._playTone(mode === 'club' ? 'triangle' : 'sawtooth', b, b * 0.99, 0.14, 0.08, 0, 'music');
        }
        const bar = Math.floor(this.step / 16) % 2;
        const l = pat.lead[idx];
        if (l > 0 && (bar === 1 || mode === 'boss' || mode === 'gamer')) {
          this._playTone('square', l, l, 0.11, 0.04, 0, 'music');
        }
        this.step++;
      }, stepMs);
    }

    stopMusic() {
      this.musicMode = 'none';
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }
  }

  window.HoboGame.audio = new SoundEngine();
})();
