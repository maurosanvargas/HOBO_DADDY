(function () {
  window.HoboGame = window.HoboGame || {};

  // High-performance 2.5D Physical Particle System (capped pool for rock-solid 60 FPS!)
  // Handles wood splinters, glass shards, metallic sparks, combat sparks, dust puffs, and Vice embers.
  class ParticleSystem {
    constructor() {
      this.list = [];
      this.maxParticles = 180;
    }

    clear() {
      this.list.length = 0;
    }

    _push(p) {
      if (this.list.length >= this.maxParticles) {
        this.list.shift();
      }
      this.list.push(p);
    }

    // Combat hit sparks flying out radially with gravity
    spawnHitSparks(x, y, z, color = '#ffd23f', count = 9) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 130 + Math.random() * 240;
        this._push({
          kind: 'spark',
          x,
          y,
          z,
          vx: Math.cos(ang) * spd,
          vy: (Math.random() - 0.5) * 45,
          vz: 120 + Math.random() * 220,
          size: 3 + Math.random() * 3.5,
          color: i % 3 === 0 ? '#ffffff' : color,
          rot: ang,
          vrot: (Math.random() - 0.5) * 14,
          gravity: 1250,
          bounce: 0.45,
          life: 0.34 + Math.random() * 0.22,
          maxLife: 0.56
        });
      }
    }

    // Wood splinters when smashing crates / chairs
    spawnWoodSplinters(x, y, z = 28) {
      for (let i = 0; i < 12; i++) {
        this._push({
          kind: 'rect',
          x,
          y,
          z: z + Math.random() * 24,
          vx: (Math.random() - 0.5) * 340,
          vy: (Math.random() - 0.5) * 70,
          vz: 180 + Math.random() * 260,
          w: 9 + Math.random() * 8,
          h: 3 + Math.random() * 2.5,
          color: i % 2 === 0 ? '#c48f50' : '#7d5228',
          rot: Math.random() * 6.28,
          vrot: (Math.random() - 0.5) * 18,
          gravity: 1550,
          bounce: 0.42,
          life: 0.75 + Math.random() * 0.35,
          maxLife: 1.1
        });
      }
    }

    // Green glass shards when smashing bottles
    spawnGlassShards(x, y, z = 24) {
      for (let i = 0; i < 14; i++) {
        this._push({
          kind: 'shard',
          x,
          y,
          z: z + Math.random() * 18,
          vx: (Math.random() - 0.5) * 360,
          vy: (Math.random() - 0.5) * 80,
          vz: 160 + Math.random() * 240,
          size: 4 + Math.random() * 4.5,
          color: i % 3 === 0 ? '#b8ffc4' : '#42c952',
          rot: Math.random() * 6.28,
          vrot: (Math.random() - 0.5) * 20,
          gravity: 1600,
          bounce: 0.5,
          life: 0.65 + Math.random() * 0.35,
          maxLife: 1.0
        });
      }
    }

    // Ground dust cloud puffs (dash, stomp, knockdown, sprint)
    spawnDust(x, y, count = 6, dir = 0) {
      for (let i = 0; i < count; i++) {
        this._push({
          kind: 'dust',
          x: x + (Math.random() - 0.5) * 22,
          y: y + (Math.random() - 0.5) * 10,
          z: 4 + Math.random() * 10,
          vx: -dir * (40 + Math.random() * 90) + (Math.random() - 0.5) * 65,
          vy: (Math.random() - 0.5) * 18,
          vz: 28 + Math.random() * 55,
          size: 6 + Math.random() * 8,
          color: '#b8aec9',
          rot: 0,
          vrot: 0,
          gravity: -20, // gently drifts upward
          bounce: 0,
          life: 0.36 + Math.random() * 0.2,
          maxLife: 0.56
        });
      }
    }

    // Perfect Dodge electric shock-ring burst!
    spawnPerfectDodgeBurst(x, y, z = 54) {
      this.spawnHitSparks(x, y, z, '#38d9ff', 14);
      this.spawnHitSparks(x, y, z, '#ffd23f', 10);
      this._push({
        kind: 'ring',
        x,
        y,
        z,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 16,
        color: '#38d9ff',
        gravity: 0,
        bounce: 0,
        life: 0.34,
        maxLife: 0.34
      });
    }

    // Subtle floating embers / night Vice fire sparks
    spawnEmber(x, y, z = 20, color = '#ff8c24') {
      this._push({
        kind: 'ember',
        x,
        y,
        z,
        vx: (Math.random() - 0.5) * 38,
        vy: 0,
        vz: 32 + Math.random() * 48,
        size: 2.2 + Math.random() * 2.2,
        color,
        gravity: -15,
        bounce: 0,
        life: 0.9 + Math.random() * 0.7,
        maxLife: 1.6
      });
    }

    // Viscous bouncing slime / acid droplets for Spit, Booger, Puke & Burp!
    spawnSlimeSplash(x, y, z = 62, dir = 1, count = 10, color = '#9ef532') {
      for (let i = 0; i < count; i++) {
        this._push({
          kind: 'slime',
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 12,
          z: z + (Math.random() - 0.5) * 14,
          vx: dir * (70 + Math.random() * 220) + (Math.random() - 0.5) * 150,
          vy: (Math.random() - 0.5) * 55,
          vz: 95 + Math.random() * 210,
          size: 3.2 + Math.random() * 4.5,
          color: i % 3 === 0 ? '#e4ff70' : color,
          rot: 0,
          vrot: 0,
          gravity: 1350,
          bounce: 0.35,
          life: 0.52 + Math.random() * 0.34,
          maxLife: 0.86
        });
      }
    }

    // Floating rising toxic bubbles for Fart, Burp & Acid Puke!
    spawnToxicBubbles(x, y, z = 44, count = 8, color = '#c4ff4d') {
      for (let i = 0; i < count; i++) {
        this._push({
          kind: 'bubble',
          x: x + (Math.random() - 0.5) * 44,
          y: y + (Math.random() - 0.5) * 20,
          z: z + Math.random() * 26,
          vx: (Math.random() - 0.5) * 55,
          vy: (Math.random() - 0.5) * 16,
          vz: 35 + Math.random() * 68,
          size: 4 + Math.random() * 5.5,
          color: i % 2 === 0 ? color : '#7de622',
          rot: 0,
          vrot: 0,
          gravity: -28,
          bounce: 0,
          life: 0.65 + Math.random() * 0.45,
          maxLife: 1.1
        });
      }
    }

    update(dt) {
      for (let i = this.list.length - 1; i >= 0; i--) {
        const p = this.list[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.list.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vz -= p.gravity * dt;
        if (p.vrot) p.rot += p.vrot * dt;

        if (p.z < 0) {
          p.z = 0;
          if (p.bounce > 0 && Math.abs(p.vz) > 45) {
            p.vz = -p.vz * p.bounce;
            p.vx *= 0.68;
          } else {
            p.vz = 0;
            p.vx *= 0.8;
          }
        }
      }
    }

    draw(ctx) {
      for (let i = 0; i < this.list.length; i++) {
        const p = this.list[i];
        const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.45)));
        const sx = p.x;
        const sy = p.y - p.z;

        ctx.save();
        ctx.globalAlpha = p.kind === 'dust' ? alpha * 0.42 : alpha;

        if (p.kind === 'ring') {
          const prog = 1 - p.life / p.maxLife;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 4 * (1 - prog);
          ctx.beginPath();
          ctx.arc(sx, sy, 18 + prog * 92, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === 'dust') {
          const prog = 1 - p.life / p.maxLife;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(sx, sy, p.size * (0.7 + prog * 0.9), 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'rect') {
          ctx.translate(sx, sy);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.strokeStyle = '#120a18';
          ctx.lineWidth = 1.4;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
        } else if (p.kind === 'shard') {
          ctx.translate(sx, sy);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.7, p.size * 0.6);
          ctx.lineTo(-p.size * 0.6, p.size * 0.8);
          ctx.closePath();
          ctx.fill();
        } else if (p.kind === 'ember') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'slime') {
          ctx.fillStyle = p.color;
          ctx.strokeStyle = '#183d08';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(sx, sy, p.size * 1.15, p.size * 0.85, Math.atan2(-p.vz, p.vx || 1), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath();
          ctx.arc(sx - p.size * 0.25, sy - p.size * 0.25, p.size * 0.28, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'bubble') {
          ctx.fillStyle = p.color;
          ctx.strokeStyle = '#1a4208';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(sx - p.size * 0.32, sy - p.size * 0.32, p.size * 0.3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // spark streak
          ctx.translate(sx, sy);
          ctx.rotate(Math.atan2(-p.vz, p.vx));
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 1.4, -p.size * 0.45, p.size * 2.8, p.size * 0.9);
        }

        ctx.restore();
      }
    }
  }

  window.HoboGame.Particles = new ParticleSystem();
})();
