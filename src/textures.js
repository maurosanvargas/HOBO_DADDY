(function () {
  window.HoboGame = window.HoboGame || {};

  // Pre-baked procedural 256x256 CanvasPattern textures (generated ONCE at boot!).
  // Replaces hundreds of expensive per-frame strokeRect/line loops with single-pass GPU-accelerated fills
  // while adding authentic weathered brick, wet asphalt grit, porous concrete, club tile, and acoustic foam.
  class TextureLibrary {
    constructor() {
      this.patterns = {};
      this.canvases = {};
      this.ready = false;
    }

    init(ctx) {
      if (this.ready || !ctx) return;
      this.ready = true;
      this._build('brick_alley', 256, 256, (c) => this._paintBrick(c, '#4b2931', '#381d25', '#211118'));
      this._build('brick_dark', 256, 256, (c) => this._paintBrick(c, '#342138', '#27172b', '#170d1c'));
      this._build('brick_studio', 256, 256, (c) => this._paintBrick(c, '#21253d', '#191d33', '#0f1121'));
      this._build('concrete', 256, 256, (c) => this._paintConcrete(c));
      this._build('asphalt', 256, 256, (c) => this._paintAsphalt(c));
      this._build('club_floor', 256, 256, (c) => this._paintClubFloor(c));
      this._build('gamer_floor', 256, 256, (c) => this._paintGamerFloor(c));
      this._build('acoustic_foam', 128, 128, (c) => this._paintAcousticFoam(c));

      Object.keys(this.canvases).forEach((k) => {
        this.patterns[k] = ctx.createPattern(this.canvases[k], 'repeat');
      });
    }

    _build(key, w, h, painter) {
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const g = cv.getContext('2d');
      painter(g, w, h);
      this.canvases[key] = cv;
    }

    // Deterministic fast pseudo-random so textures look crisp & consistent every load
    _rand(seed) {
      let s = seed % 2147483647;
      if (s <= 0) s += 2147483646;
      return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
    }

    _paintBrick(g, baseHex, altHex, mortarHex) {
      const rnd = this._rand(4021);
      g.fillStyle = mortarHex;
      g.fillRect(0, 0, 256, 256);

      const rows = 8;
      const cols = 4;
      const bh = 256 / rows;
      const bw = 256 / cols;

      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (bw / 2);
        for (let c = -1; c <= cols; c++) {
          const x = c * bw + off + 2;
          const y = r * bh + 2;
          const w = bw - 4;
          const h = bh - 4;

          const tone = rnd();
          g.fillStyle = tone < 0.45 ? baseHex : tone < 0.8 ? altHex : '#2d1a26';
          g.fillRect(x, y, w, h);

          // Top highlight & bottom shadow bevel per brick
          g.fillStyle = 'rgba(255, 220, 200, 0.08)';
          g.fillRect(x, y, w, 3);
          g.fillStyle = 'rgba(6, 4, 12, 0.25)';
          g.fillRect(x, y + h - 3, w, 3);

          // Organic surface grit speckles
          for (let s = 0; s < 10; s++) {
            const sx = x + rnd() * w;
            const sy = y + rnd() * h;
            g.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,230,210,0.06)';
            g.fillRect(sx, sy, 2, 2);
          }
        }
      }

      // Subtle vertical urban grime streaks
      for (let i = 0; i < 6; i++) {
        const gx = rnd() * 256;
        const grad = g.createLinearGradient(gx, 0, gx, 256);
        grad.addColorStop(0, 'rgba(6, 4, 12, 0.22)');
        grad.addColorStop(0.5, 'rgba(6, 4, 12, 0)');
        grad.addColorStop(1, 'rgba(6, 4, 12, 0.18)');
        g.fillStyle = grad;
        g.fillRect(gx, 0, 14 + rnd() * 18, 256);
      }
    }

    _paintConcrete(g) {
      const rnd = this._rand(8821);
      g.fillStyle = '#3b374a';
      g.fillRect(0, 0, 256, 256);

      // Porous grain noise
      for (let i = 0; i < 1600; i++) {
        const x = rnd() * 256;
        const y = rnd() * 256;
        const bright = rnd() > 0.5;
        g.fillStyle = bright ? 'rgba(220, 212, 245, 0.065)' : 'rgba(8, 6, 16, 0.14)';
        g.fillRect(x, y, 2 + rnd() * 2, 2);
      }

      // Subtle weathered patches
      for (let i = 0; i < 8; i++) {
        g.fillStyle = 'rgba(12, 9, 24, 0.12)';
        g.beginPath();
        g.arc(rnd() * 256, rnd() * 256, 18 + rnd() * 26, 0, Math.PI * 2);
        g.fill();
      }

      // Hairline cracks
      g.strokeStyle = 'rgba(12, 9, 20, 0.32)';
      g.lineWidth = 1.4;
      for (let c = 0; c < 3; c++) {
        let cx = rnd() * 220;
        let cy = rnd() * 220;
        g.beginPath();
        g.moveTo(cx, cy);
        for (let s = 0; s < 5; s++) {
          cx += (rnd() - 0.3) * 26;
          cy += (rnd() - 0.3) * 22;
          g.lineTo(cx, cy);
        }
        g.stroke();
      }
    }

    _paintAsphalt(g) {
      const rnd = this._rand(1337);
      g.fillStyle = '#181824';
      g.fillRect(0, 0, 256, 256);

      // Fine asphalt aggregate pebbles + micro wet specular dots
      for (let i = 0; i < 2400; i++) {
        const x = rnd() * 256;
        const y = rnd() * 256;
        const r = rnd();
        if (r < 0.45) g.fillStyle = 'rgba(0, 0, 0, 0.32)';
        else if (r < 0.88) g.fillStyle = 'rgba(110, 108, 145, 0.10)';
        else g.fillStyle = 'rgba(215, 225, 255, 0.13)'; // wet specular glint!
        g.fillRect(x, y, 2, 1.5);
      }

      // Tire wear subtle horizontal bands
      g.fillStyle = 'rgba(6, 5, 14, 0.22)';
      g.fillRect(0, 44, 256, 28);
      g.fillRect(0, 160, 256, 32);
    }

    _paintClubFloor(g) {
      const rnd = this._rand(5510);
      g.fillStyle = '#190e2b';
      g.fillRect(0, 0, 256, 256);

      const tile = 64;
      for (let y = 0; y < 256; y += tile) {
        for (let x = 0; x < 256; x += tile) {
          const alt = ((x / tile + y / tile) % 2) === 0;
          g.fillStyle = alt ? '#1f1236' : '#160c26';
          g.fillRect(x + 1, y + 1, tile - 2, tile - 2);
          // Glossy diagonal club reflection sheen
          g.fillStyle = 'rgba(255, 110, 185, 0.05)';
          g.beginPath();
          g.moveTo(x + 2, y + 2);
          g.lineTo(x + tile - 2, y + 2);
          g.lineTo(x + 2, y + tile * 0.55);
          g.closePath();
          g.fill();
        }
      }
      // Subtle floor glitter
      for (let i = 0; i < 160; i++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(255, 92, 172, 0.16)' : 'rgba(56, 217, 255, 0.14)';
        g.fillRect(rnd() * 256, rnd() * 256, 2, 2);
      }
    }

    _paintGamerFloor(g) {
      const rnd = this._rand(9001);
      g.fillStyle = '#14192c';
      g.fillRect(0, 0, 256, 256);

      // Brushed dark studio epoxy + hex/tech micro-grid
      g.strokeStyle = 'rgba(56, 217, 255, 0.08)';
      g.lineWidth = 1;
      for (let p = 0; p < 256; p += 32) {
        g.beginPath();
        g.moveTo(p, 0);
        g.lineTo(p, 256);
        g.moveTo(0, p);
        g.lineTo(256, p);
        g.stroke();
      }
      for (let i = 0; i < 900; i++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.16)';
        g.fillRect(rnd() * 256, rnd() * 256, 3, 1.5);
      }
    }

    _paintAcousticFoam(g) {
      g.fillStyle = '#14182b';
      g.fillRect(0, 0, 128, 128);
      const cell = 32;
      for (let y = 0; y < 128; y += cell) {
        for (let x = 0; x < 128; x += cell) {
          // 3D studio acoustic pyramid shading
          g.fillStyle = '#202642';
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + cell, y);
          g.lineTo(x + cell / 2, y + cell / 2);
          g.closePath();
          g.fill();

          g.fillStyle = '#0e1120';
          g.beginPath();
          g.moveTo(x + cell, y);
          g.lineTo(x + cell, y + cell);
          g.lineTo(x + cell / 2, y + cell / 2);
          g.closePath();
          g.fill();

          g.fillStyle = '#171c33';
          g.beginPath();
          g.moveTo(x, y + cell);
          g.lineTo(x + cell, y + cell);
          g.lineTo(x + cell / 2, y + cell / 2);
          g.closePath();
          g.fill();
        }
      }
    }

    get(key) {
      return this.patterns[key] || null;
    }
  }

  window.HoboGame.Textures = new TextureLibrary();
})();
