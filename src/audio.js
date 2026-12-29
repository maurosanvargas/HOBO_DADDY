(function () {
  window.HoboGame = window.HoboGame || {};

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.sfxEnabled = true;
      this.musicEnabled = true;
      this.musicMode = 'none'; // 'none' | 'street' | 'boss'
      this.musicTimer = null;
      this.step = 0;
      this.noiseBuffer = null;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.noiseBuffer = this._createNoiseBuffer();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    _createNoiseBuffer() {
      const length = this.ctx.sampleRate * 1.2;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    _playTone(type, freqStart, freqEnd, duration, gainVal, delay = 0) {
      if (!this.sfxEnabled) return;
      this.init();
      if (!this.ctx) return;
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
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    _playNoise(duration, filterFreq, filterType, gainVal, delay = 0, q = 1) {
      if (!this.sfxEnabled) return;
      this.init();
      if (!this.ctx || !this.noiseBuffer) return;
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
      gain.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.02);
    }

    playWhoosh() {
      this._playNoise(0.11, 1400, 'bandpass', 0.14, 0, 1.8);
      this._playTone('sine', 340, 130, 0.09, 0.06);
    }

    playPunch(heavy = false) {
      if (heavy) {
        this._playTone('triangle', 190, 42, 0.18, 0.34);
        this._playNoise(0.14, 950, 'bandpass', 0.28, 0, 0.9);
        this._playTone('sawtooth', 120, 48, 0.14, 0.16);
      } else {
        this._playTone('triangle', 220, 62, 0.11, 0.24);
        this._playNoise(0.09, 1300, 'bandpass', 0.2, 0, 1.1);
      }
    }

    playKick() {
      this._playTone('triangle', 165, 38, 0.16, 0.3);
      this._playNoise(0.12, 750, 'lowpass', 0.24);
    }

    playShieldClang() {
      this._playTone('square', 680, 420, 0.14, 0.18);
      this._playTone('triangle', 1240, 920, 0.16, 0.16);
      this._playNoise(0.08, 2400, 'highpass', 0.14);
    }

    playTrashClang() {
      this._playTone('square', 520, 290, 0.22, 0.2);
      this._playTone('sawtooth', 810, 510, 0.25, 0.16);
      this._playNoise(0.14, 1800, 'bandpass', 0.2, 0, 2.2);
    }

    playGlassBreak() {
      for (let i = 0; i < 4; i++) {
        this._playTone('triangle', 1800 + i * 520, 900 + i * 260, 0.11, 0.1, i * 0.025);
      }
      this._playNoise(0.2, 3200, 'highpass', 0.22);
    }

    playWoodBreak() {
      this._playTone('square', 160, 55, 0.14, 0.2);
      this._playNoise(0.16, 900, 'bandpass', 0.24, 0, 1.2);
    }

    playJump() {
      this._playTone('sine', 190, 430, 0.13, 0.14);
    }

    playPickup() {
      this._playTone('triangle', 320, 540, 0.09, 0.15);
    }

    playEat() {
      this._playNoise(0.07, 1100, 'bandpass', 0.18, 0, 1.5);
      this._playNoise(0.07, 1300, 'bandpass', 0.18, 0.09, 1.5);
      this._playTone('sine', 420, 740, 0.16, 0.14, 0.12);
    }

    playHurt() {
      this._playTone('sawtooth', 260, 120, 0.16, 0.2);
      this._playNoise(0.1, 700, 'lowpass', 0.16);
    }

    playKO() {
      this._playTone('sawtooth', 290, 75, 0.34, 0.22);
      this._playTone('triangle', 180, 52, 0.36, 0.22, 0.05);
    }

    // Iconic cartoon gross-out SFX!
    playSpit() {
      this._playNoise(0.08, 2200, 'bandpass', 0.22, 0, 2.5);
      this._playTone('sine', 520, 980, 0.07, 0.14);
      this._playTone('triangle', 840, 240, 0.12, 0.15, 0.05);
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

      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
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

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.46);
      lfo.stop(now + 0.46);
    }

    playBooger() {
      this._playTone('sine', 260, 720, 0.08, 0.16);
      this._playNoise(0.11, 1500, 'bandpass', 0.2, 0.04, 2.2);
    }

    playBellySlam() {
      this._playTone('triangle', 140, 32, 0.34, 0.42);
      this._playTone('sine', 95, 28, 0.38, 0.34);
      this._playNoise(0.22, 480, 'lowpass', 0.32);
    }

    playPuke() {
      this._playNoise(0.55, 680, 'bandpass', 0.24, 0, 2.4);
      this._playTone('sawtooth', 145, 76, 0.52, 0.18);
      this._playTone('triangle', 220, 95, 0.46, 0.14, 0.08);
    }

    playUnlock() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this._playTone('square', n, n, 0.14, 0.12, i * 0.085);
        this._playTone('triangle', n * 0.5, n * 0.5, 0.16, 0.12, i * 0.085);
      });
    }

    playGoBeep() {
      this._playTone('square', 660, 880, 0.1, 0.1);
      this._playTone('square', 880, 1100, 0.14, 0.1, 0.11);
    }

    playBossRoar() {
      this._playTone('sawtooth', 180, 62, 0.5, 0.26);
      this._playNoise(0.35, 620, 'bandpass', 0.22, 0, 1.5);
    }

    // Gritty 2010 Flash Punk-Rock / Arcade Beat-'em-up Loop
    startMusic(mode = 'street') {
      this.musicMode = mode;
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      if (!this.musicEnabled || mode === 'none') return;
      this.init();
      const bpm = mode === 'boss' ? 156 : 134;
      const stepMs = (60000 / bpm) / 2; // 8th notes
      this.step = 0;

      const streetBass = [
        82.41, 82.41, 98.0, 82.41, 110.0, 110.0, 98.0, 73.42,
        82.41, 82.41, 98.0, 110.0, 123.47, 110.0, 98.0, 73.42
      ];
      const streetLead = [
        329.63, 0, 392.0, 329.63, 440.0, 0, 392.0, 293.66,
        329.63, 0, 392.0, 440.0, 493.88, 440.0, 392.0, 0
      ];
      const bossBass = [
        73.42, 73.42, 87.31, 73.42, 98.0, 73.42, 110.0, 98.0,
        73.42, 73.42, 116.54, 110.0, 98.0, 87.31, 82.41, 65.41
      ];
      const bossLead = [
        293.66, 293.66, 349.23, 0, 392.0, 349.23, 440.0, 0,
        466.16, 440.0, 392.0, 349.23, 329.63, 0, 293.66, 261.63
      ];

      this.musicTimer = setInterval(() => {
        if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
        const idx = this.step % 16;
        const bassArr = mode === 'boss' ? bossBass : streetBass;
        const leadArr = mode === 'boss' ? bossLead : streetLead;

        // Kick on 0, 4, 8, 12 (+ syncopation)
        if (idx % 4 === 0 || (mode === 'boss' && idx === 14)) {
          this._musicTone('triangle', 120, 38, 0.11, 0.14);
        }
        // Snare on 4, 12
        if (idx === 4 || idx === 12) {
          this._musicNoise(0.08, 1500, 'highpass', 0.065);
        } else if (idx % 2 === 1) {
          // Hi-hat
          this._musicNoise(0.035, 5000, 'highpass', 0.025);
        }
        // Punk bass
        const b = bassArr[idx];
        if (b > 0) {
          this._musicTone('sawtooth', b, b * 0.99, 0.14, 0.06);
        }
        // Edgy lead riff every other bar
        const bar = Math.floor(this.step / 16) % 2;
        const l = leadArr[idx];
        if (l > 0 && (bar === 1 || mode === 'boss')) {
          this._musicTone('square', l, l, 0.11, 0.032);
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

    _musicTone(type, f1, f2, dur, vol) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f1, now);
      if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(25, f2), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    }

    _musicNoise(dur, freq, type, vol) {
      if (!this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(freq, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.01);
    }
  }

  window.HoboGame.audio = new SoundEngine();
})();
