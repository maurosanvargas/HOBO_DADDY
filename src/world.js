(function () {
  window.HoboGame = window.HoboGame || {};

  const INK = '#0d0a14';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawViceNightSky(ctx, camX, time, levelKey) {
    const W = 960;
    const grad = ctx.createLinearGradient(0, 0, 0, 290);
    if (levelKey === 'neon_club') {
      grad.addColorStop(0, '#0c061c');
      grad.addColorStop(0.55, '#250e3d');
      grad.addColorStop(1, '#4f1b4c');
    } else if (levelKey === 'gamer_lair') {
      grad.addColorStop(0, '#070b1a');
      grad.addColorStop(0.55, '#111d3a');
      grad.addColorStop(1, '#261d4a');
    } else {
      // Classic Vice Night (deep indigo -> twilight purple -> warm city horizon)
      grad.addColorStop(0, '#09091a');
      grad.addColorStop(0.55, '#1c1438');
      grad.addColorStop(1, '#3d2248');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 295);

    // Subtle twinkling night stars
    ctx.fillStyle = 'rgba(255, 244, 214, 0.55)';
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 137 - camX * 0.03) % W + W) % W;
      const sy = 14 + ((i * 53) % 92);
      const sz = (i % 3 === 0 ? 2 : 1.3) * (0.7 + Math.sin(time * 2 + i) * 0.3);
      ctx.fillRect(sx, sy, sz, sz);
    }

    // Moon with Vice hazy halo
    const moonX = 780 - camX * 0.035;
    const mHalo = ctx.createRadialGradient(moonX, 66, 12, moonX, 66, 78);
    mHalo.addColorStop(0, 'rgba(255, 232, 168, 0.45)');
    mHalo.addColorStop(1, 'rgba(255, 232, 168, 0)');
    ctx.fillStyle = mHalo;
    ctx.beginPath();
    ctx.arc(moonX, 66, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.arc(moonX, 66, 24, 0, Math.PI * 2);
    ctx.fill();

    // Distant Vice city skyline (parallax 0.22) with glowing yellow/pink/cyan windows
    const heights = [120, 175, 98, 195, 138, 162, 92, 185, 126, 152, 204, 110, 168, 140];
    for (let i = 0; i < 24; i++) {
      const bx = i * 96 - camX * 0.22;
      if (bx > W + 100 || bx + 92 < -20) continue;
      const bh = heights[i % heights.length];
      ctx.fillStyle = '#120f24';
      ctx.fillRect(bx, 282 - bh, 86, bh);
      // Neon roof trim on some skyscrapers
      if (i % 4 === 1) {
        ctx.fillStyle = '#ff4fa3';
        ctx.fillRect(bx, 282 - bh, 86, 3);
      } else if (i % 4 === 3) {
        ctx.fillStyle = '#38d9ff';
        ctx.fillRect(bx, 282 - bh, 86, 3);
      }
      // Lit city windows
      for (let wy = 294 - bh; wy < 262; wy += 20) {
        for (let wx = bx + 10; wx < bx + 74; wx += 16) {
          const hash = (wx * 7 + wy * 13 + i * 31) % 7;
          if (hash === 0 || hash === 2) {
            ctx.fillStyle = hash === 0 ? 'rgba(255, 214, 102, 0.55)' : 'rgba(255, 110, 185, 0.35)';
            ctx.fillRect(wx, wy, 8, 10);
          }
        }
      }
    }
  }

  function drawBrickWall(ctx, x, y, w, h, baseColor, texKey) {
    const Textures = window.HoboGame.Textures;
    const pat = Textures && Textures.get(texKey || 'brick_alley');
    ctx.fillStyle = pat || baseColor;
    ctx.fillRect(x, y, w, h);

    // Top roof cornice for 2.5D depth
    ctx.fillStyle = '#191426';
    ctx.fillRect(x - 4, y - 10, w + 8, 12);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 4, y - 10, w + 8, 12);
    ctx.fillStyle = 'rgba(255, 224, 180, 0.12)';
    ctx.fillRect(x - 2, y - 9, w + 4, 2.5);

    // Lower damp base gradient + top roof overhang shadow
    const topShad = ctx.createLinearGradient(x, y, x, y + 26);
    topShad.addColorStop(0, 'rgba(5, 3, 12, 0.55)');
    topShad.addColorStop(1, 'rgba(5, 3, 12, 0)');
    ctx.fillStyle = topShad;
    ctx.fillRect(x, y, w, 26);

    const damp = ctx.createLinearGradient(x, y + h - 55, x, y + h);
    damp.addColorStop(0, 'rgba(0,0,0,0)');
    damp.addColorStop(1, 'rgba(7, 5, 16, 0.52)');
    ctx.fillStyle = damp;
    ctx.fillRect(x, y + h - 55, w, 55);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
  }

  // Kick neon green 'K' wall tag / sign
  function drawKickSign(ctx, x, y, time, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const glow = 0.8 + Math.sin(time * 4.5 + x * 0.01) * 0.2;

    // Dark backing plate
    ctx.fillStyle = '#0d140e';
    ctx.strokeStyle = '#53fc18';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#53fc18';
    ctx.shadowBlur = 14 * glow;
    roundRect(ctx, -32, -32, 64, 64, 8);
    ctx.fill();
    ctx.stroke();

    // Iconic blocky green 'K'
    ctx.fillStyle = '#53fc18';
    ctx.beginPath();
    ctx.moveTo(-18, -20);
    ctx.lineTo(-4, -20);
    ctx.lineTo(-4, -6);
    ctx.lineTo(8, -20);
    ctx.lineTo(22, -20);
    ctx.lineTo(8, -2);
    ctx.lineTo(22, 20);
    ctx.lineTo(8, 20);
    ctx.lineTo(-4, 4);
    ctx.lineTo(-4, 20);
    ctx.lineTo(-18, 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Glowing pink neon heart containing "Ero-Me"
  function drawEroMeHeart(ctx, x, y, time, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const pulse = 1 + Math.sin(time * 3.8) * 0.03;
    ctx.scale(pulse, pulse);

    // Subtle neon flicker
    const fl = Math.sin(time * 21) * Math.sin(time * 6.7) > 0.9 ? 0.6 : 1;
    ctx.globalAlpha = fl;

    ctx.shadowColor = '#ff4fa3';
    ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(255, 58, 152, 0.22)';
    ctx.strokeStyle = '#ff69b4';
    ctx.lineWidth = 4.5;

    // Stylized neon heart path
    ctx.beginPath();
    ctx.moveTo(0, 38);
    ctx.bezierCurveTo(-56, 4, -56, -40, -24, -40);
    ctx.bezierCurveTo(-8, -40, 0, -24, 0, -16);
    ctx.bezierCurveTo(0, -24, 8, -40, 24, -40);
    ctx.bezierCurveTo(56, -40, 56, 4, 0, 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright tube highlight
    ctx.strokeStyle = '#ffd1ec';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // "Ero-Me" glowing text inside the pink heart
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#fff0f8';
    ctx.font = '900 18px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Ero-Me', 0, 4);
    ctx.restore();
  }

  // Rectangular "Ero-Me" neon poster/sign
  function drawEroMePoster(ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#1d0d24';
    ctx.strokeStyle = '#ff5ca8';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#ff4fa3';
    ctx.shadowBlur = 10;
    roundRect(ctx, -46, -20, 92, 40, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ff94c8';
    ctx.font = '900 19px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Ero-Me', 0, 7);
    ctx.restore();
  }

  // 2.5D Volumetric Initial Dumpster (side depth face + open lid + dark recess + ground shadow!)
  function drawVolumetricDumpster(ctx, x, y, time) {
    ctx.save();
    // Directional shadow on sidewalk
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 32);
    ctx.lineTo(x + 178, y + 32);
    ctx.lineTo(x + 198, y + 48);
    ctx.lineTo(x + 8, y + 48);
    ctx.closePath();
    ctx.fill();

    // Dark interior recess behind open lid
    ctx.fillStyle = '#0e1712';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 8, y - 58);
    ctx.lineTo(x + 162, y - 58);
    ctx.lineTo(x + 148, y - 42);
    ctx.lineTo(x, y - 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Open angled metal lid with thickness
    ctx.fillStyle = '#1a4229';
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 62);
    ctx.lineTo(x + 164, y - 82);
    ctx.lineTo(x + 170, y - 64);
    ctx.lineTo(x + 10, y - 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Trash bags poking out with highlights
    ctx.fillStyle = '#24232a';
    ctx.beginPath();
    ctx.arc(x + 42, y - 52, 20, Math.PI, 0);
    ctx.arc(x + 84, y - 56, 24, Math.PI, 0);
    ctx.arc(x + 122, y - 52, 18, Math.PI, 0);
    ctx.fill();
    ctx.stroke();

    // Right 3D perspective side face (darker green)
    ctx.fillStyle = '#183d25';
    ctx.beginPath();
    ctx.moveTo(x + 146, y - 44);
    ctx.lineTo(x + 172, y - 60);
    ctx.lineTo(x + 172, y + 18);
    ctx.lineTo(x + 146, y + 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front face with metallic shading
    const fGrad = ctx.createLinearGradient(x, y - 44, x, y + 34);
    fGrad.addColorStop(0, '#2e7044');
    fGrad.addColorStop(1, '#1d4a2d');
    ctx.fillStyle = fGrad;
    ctx.fillRect(x, y - 44, 146, 78);
    ctx.strokeRect(x, y - 44, 146, 78);

    // 3D stamped reinforcement ribs
    ctx.fillStyle = '#193d26';
    ctx.fillRect(x + 12, y - 30, 122, 12);
    ctx.strokeRect(x + 12, y - 30, 122, 12);
    ctx.fillRect(x + 12, y - 4, 122, 12);
    ctx.strokeRect(x + 12, y - 4, 122, 12);

    // Caster wheels at bottom
    ctx.fillStyle = '#15141a';
    ctx.beginPath();
    ctx.arc(x + 22, y + 36, 7, 0, Math.PI * 2);
    ctx.arc(x + 132, y + 36, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle green stink waves
    ctx.strokeStyle = 'rgba(130, 232, 70, 0.55)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 3; i++) {
      const sx = x + 36 + i * 42;
      const sy = y - 82 - ((time * 22 + i * 16) % 26);
      ctx.beginPath();
      ctx.moveTo(sx, sy + 16);
      ctx.quadraticCurveTo(sx - 7, sy + 8, sx, sy);
      ctx.quadraticCurveTo(sx + 7, sy - 8, sx, sy - 14);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2010 Warm Yellow LED Streetlamp post
  function drawLedStreetLamp(ctx, x) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillStyle = '#262936';
    ctx.fillRect(x - 5, 74, 10, 212);
    ctx.strokeRect(x - 5, 74, 10, 212);

    // Base pedestal
    ctx.fillStyle = '#363a4d';
    ctx.fillRect(x - 10, 272, 20, 14);
    ctx.strokeRect(x - 10, 272, 20, 14);

    // Lamp arm
    ctx.beginPath();
    ctx.moveTo(x, 78);
    ctx.lineTo(x + 34, 78);
    ctx.stroke();

    // 2010 Yellow LED fixture
    ctx.fillStyle = '#2f3242';
    roundRect(ctx, x + 16, 72, 34, 12, 4);
    ctx.fill();
    ctx.stroke();

    // Bright yellow LED diode strip glowing!
    ctx.shadowColor = '#ffd04d';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#ffe994';
    ctx.fillRect(x + 20, 81, 26, 5);
    ctx.restore();
  }

  // Gamer RGB Shop facade (spills animated RGB light onto Big Daddy!)
  function drawGamerShop(ctx, x, time) {
    const y = 76;
    const w = 280;
    const h = 210;
    ctx.save();
    ctx.fillStyle = '#191a2e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    // RGB LED strip under roof
    const hue = Math.floor((time * 65) % 360);
    ctx.fillStyle = `hsl(${hue}, 95%, 60%)`;
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 14;
    ctx.fillRect(x + 4, y + 4, w - 8, 6);
    ctx.shadowBlur = 0;

    // Signboard
    ctx.fillStyle = '#0e0f20';
    roundRect(ctx, x + 18, y + 18, w - 36, 40, 6);
    ctx.fill();
    ctx.strokeStyle = '#38d9ff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#8ef0ff';
    ctx.font = '900 20px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOCAL GAMER RGB 24H', x + w / 2, y + 45);

    // Illuminated glass storefront window showing glowing RGB PCs inside!
    const wGrad = ctx.createLinearGradient(x + 18, y + 70, x + 18, y + 184);
    wGrad.addColorStop(0, `hsla(${(hue + 180) % 360}, 70%, 28%, 0.95)`);
    wGrad.addColorStop(1, `hsla(${hue}, 85%, 45%, 0.85)`);
    ctx.fillStyle = wGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(x + 18, y + 70, 174, 114);
    ctx.strokeRect(x + 18, y + 70, 174, 114);

    // Silhouettes of 3 glowing gamer monitors inside
    for (let i = 0; i < 3; i++) {
      const mx = x + 32 + i * 52;
      ctx.fillStyle = '#0b0c18';
      ctx.fillRect(mx, y + 114, 38, 28);
      ctx.fillStyle = i === 1 ? '#ff4fa3' : '#53fc18';
      ctx.fillRect(mx + 3, y + 117, 32, 20);
      ctx.fillStyle = '#181a2c';
      ctx.fillRect(mx + 14, y + 142, 10, 14);
      ctx.fillRect(mx - 4, y + 156, 46, 26);
    }

    // Door
    ctx.fillStyle = '#242642';
    ctx.fillRect(x + 204, y + 76, 58, 134);
    ctx.strokeRect(x + 204, y + 76, 58, 134);
    ctx.fillStyle = '#53fc18';
    ctx.fillRect(x + 214, y + 92, 38, 44);
    ctx.restore();
  }

  function drawViceShop(ctx, x, w, wallCol, title, neonCol) {
    const y = 78;
    const h = 208;
    ctx.save();
    ctx.fillStyle = wallCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    // Roof cap
    ctx.fillStyle = '#171324';
    ctx.fillRect(x - 4, y - 10, w + 8, 12);
    ctx.strokeRect(x - 4, y - 10, w + 8, 12);

    // Neon sign
    ctx.fillStyle = '#110d1c';
    roundRect(ctx, x + 16, y + 16, w - 32, 40, 6);
    ctx.fill();
    ctx.strokeStyle = neonCol;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = neonCol;
    ctx.font = '900 19px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, x + w / 2, y + 43);

    // Dark tinted night glass
    ctx.fillStyle = '#1a2338';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(x + 18, y + 74, w * 0.56, 98);
    ctx.strokeRect(x + 18, y + 74, w * 0.56, 98);

    // Door
    const dx = x + w * 0.66;
    ctx.fillStyle = '#2b2030';
    ctx.fillRect(dx, y + 86, w * 0.25, 122);
    ctx.strokeRect(dx, y + 86, w * 0.25, 122);
    ctx.restore();
  }

  function drawLevel1Backdrop(ctx, camX, time) {
    const viewL = camX - 240;
    const viewR = camX + 1200;

    // Zone 1A: Callejón del Basurero (0..980)
    if (viewL < 1050 && viewR > -50) {
      drawBrickWall(ctx, 0, 76, 590, 210, '#4d2b30', 'brick_alley');
      drawBrickWall(ctx, 590, 92, 390, 194, '#3d2533', 'brick_dark');

      // Graffiti: BIG DADDY + ♥ FELICIA SMOKE ♥
      ctx.save();
      ctx.translate(155, 158);
      ctx.rotate(-0.05);
      ctx.font = '900 34px Impact, "Arial Black", sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK;
      ctx.strokeText('BIG DADDY', 0, 0);
      ctx.fillStyle = '#ffd23f';
      ctx.fillText('BIG DADDY', 0, 0);
      ctx.font = '900 15px Impact, sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeText('♥ FELICIA SMOKE ♥', 12, 22);
      ctx.fillStyle = '#ff6eb4';
      ctx.fillText('♥ FELICIA SMOKE ♥', 12, 22);
      ctx.restore();

      // Glowing K de Kick on the alley wall!
      drawKickSign(ctx, 650, 175, time, 0.95);

      // Poster "Ero-Me" on brick wall
      drawEroMePoster(ctx, 825, 172, time);
    }

    // Zone 1B: Avenida Kick & Ero-Me + Local Gamer RGB (980..2420)
    if (viewL < 2500 && viewR > 920) {
      drawViceShop(ctx, 980, 240, '#30253d', 'BAR VICE 24H', '#ffd24a');
      drawGamerShop(ctx, 1230, time); // Local Gamer RGB right next to LED lamp at x=1520!
      drawBrickWall(ctx, 1525, 78, 520, 208, '#38243a', 'brick_dark');
      // Big glowing Pink Heart with "Ero-Me" inside!
      drawEroMeHeart(ctx, 1920, 172, time, 1.25);
      drawEroMePoster(ctx, 1665, 162, time);
      drawViceShop(ctx, 2055, 360, '#2a2238', 'TIENDA NOCTURNA', '#53fc18');
      drawKickSign(ctx, 2320, 168, time, 0.8);
    }

    // Zone 1C: Estacionamiento Nocturno Amplio (2420..3950) — Palipa Arena
    if (viewL < 4000 && viewR > 2360) {
      // Concrete low perimeter wall + open night horizon
      ctx.fillStyle = '#242233';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillRect(2420, 188, 1530, 98);
      ctx.strokeRect(2420, 188, 1530, 98);

      // Concrete parking pillars
      for (let px = 2500; px < 3900; px += 340) {
        ctx.fillStyle = '#36334a';
        ctx.fillRect(px, 118, 28, 168);
        ctx.strokeRect(px, 118, 28, 168);
        // Yellow caution stripes
        ctx.fillStyle = '#f2c12e';
        ctx.fillRect(px, 240, 28, 16);
      }

      // Kick Neon K & Ero-Me Heart in the parking arena!
      drawKickSign(ctx, 3420, 158, time, 1.15);
      drawEroMeHeart(ctx, 3120, 160, time, 0.95);

      // Palipa graffiti tag
      ctx.save();
      ctx.translate(3620, 232);
      ctx.font = '900 28px Impact, sans-serif';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.strokeText('🌶️ ZONA PALIPA', 0, 0);
      ctx.fillStyle = '#ff5722';
      ctx.fillText('🌶️ ZONA PALIPA', 0, 0);
      ctx.restore();
    }

    // 2010 Warm Yellow LED Streetlamps matching levels.js lights
    [350, 890, 1520, 2460, 3060, 3680].forEach((lx) => {
      if (lx < viewL - 80 || lx > viewR + 80) return;
      drawLedStreetLamp(ctx, lx);
    });
  }

  function drawLevel2Backdrop(ctx, camX, time) {
    const viewL = camX - 240;
    const viewR = camX + 1200;

    // Zone 2A: Entrada Club Ero-Me (0..1080)
    if (viewL < 1150 && viewR > -50) {
      drawBrickWall(ctx, 0, 74, 1080, 212, '#281736', 'brick_dark');
      // Giant Club Ero-Me Entrance
      ctx.fillStyle = '#140a21';
      ctx.strokeStyle = '#ff5ca8';
      ctx.lineWidth = 4;
      ctx.fillRect(520, 126, 240, 160);
      ctx.strokeRect(520, 126, 240, 160);

      drawEroMeHeart(ctx, 640, 155, time, 1.35);
      drawKickSign(ctx, 210, 170, time, 0.95);
      drawEroMePoster(ctx, 900, 168, time);

      // VIP velvet rope stanchions
      for (let rx = 430; rx <= 820; rx += 95) {
        ctx.fillStyle = '#e5b840';
        ctx.fillRect(rx, 248, 7, 38);
      }
    }

    // Zone 2B & 2C: Interior Pista & Lounge VIP + Escenario VIP (1080..3950)
    if (viewL < 4000 && viewR > 1000) {
      // Dark acoustic club wall
      ctx.fillStyle = '#170d28';
      ctx.fillRect(1080, 68, 2870, 218);

      // Glowing neon wall pillars & club bar
      for (let px = 1140; px < 3900; px += 260) {
        const isPink = (px / 260) % 2 === 0;
        ctx.fillStyle = '#24143d';
        ctx.fillRect(px, 68, 34, 218);
        ctx.fillStyle = isPink ? '#ff4fa3' : '#38d9ff';
        ctx.fillRect(px + 14, 78, 6, 198);
      }

      // Neon club bar shelf (1500..2100)
      ctx.fillStyle = '#211138';
      ctx.strokeStyle = '#ff5ca8';
      ctx.lineWidth = 3;
      ctx.fillRect(1500, 186, 520, 100);
      ctx.strokeRect(1500, 186, 520, 100);
      ctx.fillStyle = '#ffd24a';
      ctx.font = '900 22px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ VIP BAR ERO-ME ★', 1760, 152);

      drawEroMeHeart(ctx, 1640, 118, time, 0.85);
      drawKickSign(ctx, 2620, 155, time, 1.15);

      // Felicia VIP Stage backdrop (3000..3900)
      ctx.fillStyle = '#220e33';
      ctx.strokeStyle = '#ff69b4';
      ctx.lineWidth = 4;
      ctx.fillRect(3060, 96, 560, 190);
      ctx.strokeRect(3060, 96, 560, 190);
      drawEroMeHeart(ctx, 3340, 178, time, 1.45);
    }

    [260, 2100, 3640].forEach((lx) => {
      if (lx < viewL - 80 || lx > viewR + 80) return;
      drawLedStreetLamp(ctx, lx);
    });
  }

  function drawLevel3Backdrop(ctx, camX, time) {
    const viewL = camX - 240;
    const viewR = camX + 1200;

    // Zone 3A: Pasaje Nocturno LED (0..1050)
    if (viewL < 1120 && viewR > -50) {
      drawBrickWall(ctx, 0, 76, 1050, 210, '#1e2036', 'brick_studio');
      drawKickSign(ctx, 760, 164, time, 1.2);
      drawEroMePoster(ctx, 480, 166, time);
    }

    // Zone 3B & 3C: Sala de Setups & Set San Andreas del Profesor Ghibli (1050..3950)
    if (viewL < 4000 && viewR > 980) {
      // Pre-baked 3D Studio Acoustic Foam Pattern!
      const Textures = window.HoboGame.Textures;
      ctx.fillStyle = (Textures && Textures.get('acoustic_foam')) || '#14172b';
      ctx.fillRect(1050, 68, 2900, 218);

      // Glowing server racks & RGB setups
      const hue = Math.floor((time * 60) % 360);
      for (let sx = 1220; sx < 2400; sx += 260) {
        ctx.fillStyle = '#0e1121';
        ctx.strokeStyle = `hsl(${(hue + sx * 0.2) % 360}, 90%, 60%)`;
        ctx.lineWidth = 2.5;
        ctx.fillRect(sx, 118, 120, 168);
        ctx.strokeRect(sx, 118, 120, 168);
        // Blinking LEDs
        for (let row = 0; row < 5; row++) {
          ctx.fillStyle = (Math.floor(time * 6) + row) % 2 === 0 ? '#53fc18' : '#38d9ff';
          ctx.fillRect(sx + 16, 134 + row * 28, 12, 6);
          ctx.fillStyle = '#293257';
          ctx.fillRect(sx + 38, 134 + row * 28, 66, 6);
        }
      }

      // Ero-Me neon heart in hallway
      drawEroMeHeart(ctx, 2860, 162, time, 1.0);

      // Profesor Ghibli Stream Set (3120..3820) — San Andreas parody poster + dual monitor rig!
      ctx.fillStyle = '#1e1c2b';
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 4;
      ctx.fillRect(3180, 96, 130, 138);
      ctx.strokeRect(3180, 96, 130, 138);
      ctx.fillStyle = '#fff';
      ctx.font = '900 18px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GRAND', 3245, 130);
      ctx.fillText('THEFT', 3245, 152);
      ctx.fillStyle = '#ffd23f';
      ctx.fillText('GHIBLI', 3245, 178);
      ctx.fillStyle = '#ff69b4';
      ctx.font = '900 13px Impact, sans-serif';
      ctx.fillText('SAN ANDREAS', 3245, 202);

      // Giant Stream Desk Monitors
      ctx.fillStyle = '#0c0f1d';
      ctx.strokeStyle = '#38d9ff';
      ctx.lineWidth = 3;
      ctx.fillRect(3380, 136, 160, 92);
      ctx.strokeRect(3380, 136, 160, 92);
      ctx.fillStyle = '#53fc18';
      ctx.font = '900 16px Impact, sans-serif';
      ctx.fillText('● LIVE ON KICK', 3460, 176);
      ctx.fillStyle = '#9ceeff';
      ctx.font = '800 12px monospace';
      ctx.fillText('PROF. GHIBLI STREAM', 3460, 200);
    }

    [320, 2340, 3680].forEach((lx) => {
      if (lx < viewL - 80 || lx > viewR + 80) return;
      drawLedStreetLamp(ctx, lx);
    });
  }

  function drawWalkableFloor(ctx, camX, time, levelKey) {
    const Textures = window.HoboGame.Textures;
    const startX = Math.floor(camX / 120) * 120 - 120;
    const endX = camX + 1140;

    if (levelKey === 'neon_club') {
      // Pre-baked glossy dark club tile pattern!
      ctx.fillStyle = (Textures && Textures.get('club_floor')) || '#1c1030';
      ctx.fillRect(startX, 284, endX - startX, 256);

      // Perspective neon tile grid
      ctx.strokeStyle = 'rgba(255, 92, 168, 0.24)';
      ctx.lineWidth = 1.8;
      for (let gx = startX; gx < endX; gx += 110) {
        ctx.beginPath();
        ctx.moveTo(gx, 284);
        ctx.lineTo(gx - 42, 540);
        ctx.stroke();
      }
      [335, 395, 465].forEach((gy) => {
        ctx.beginPath();
        ctx.moveTo(startX, gy);
        ctx.lineTo(endX, gy);
        ctx.stroke();
      });
    } else if (levelKey === 'gamer_lair') {
      // Pre-baked dark brushed epoxy studio floor pattern!
      ctx.fillStyle = (Textures && Textures.get('gamer_floor')) || '#161b30';
      ctx.fillRect(startX, 284, endX - startX, 256);

      ctx.strokeStyle = 'rgba(56, 217, 255, 0.2)';
      ctx.lineWidth = 1.8;
      for (let gx = startX; gx < endX; gx += 130) {
        ctx.beginPath();
        ctx.moveTo(gx, 284);
        ctx.lineTo(gx - 35, 540);
        ctx.stroke();
      }
      ctx.fillStyle = '#38d9ff';
      ctx.fillRect(startX, 284, endX - startX, 4);
    } else {
      // Pre-baked porous concrete sidewalk + wet granular asphalt!
      ctx.fillStyle = (Textures && Textures.get('concrete')) || '#3b374a';
      ctx.fillRect(startX, 284, endX - startX, 158);
      // Soft depth shading gradient over concrete
      const swDepth = ctx.createLinearGradient(0, 284, 0, 442);
      swDepth.addColorStop(0, 'rgba(8, 5, 18, 0.28)');
      swDepth.addColorStop(0.2, 'rgba(0, 0, 0, 0)');
      swDepth.addColorStop(1, 'rgba(8, 5, 18, 0.24)');
      ctx.fillStyle = swDepth;
      ctx.fillRect(startX, 284, endX - startX, 158);

      // Perspective sidewalk expansion joints
      ctx.strokeStyle = 'rgba(10, 8, 18, 0.45)';
      ctx.lineWidth = 2.2;
      for (let sx = startX; sx < endX; sx += 120) {
        ctx.beginPath();
        ctx.moveTo(sx, 284);
        ctx.lineTo(sx - 28, 442);
        ctx.stroke();
      }

      // 2.5D Curb with crisp light bevel
      ctx.fillStyle = '#5e5870';
      ctx.fillRect(startX, 438, endX - startX, 5);
      ctx.fillStyle = '#221f2e';
      ctx.fillRect(startX, 443, endX - startX, 10);

      // Pre-baked wet granular night asphalt!
      ctx.fillStyle = (Textures && Textures.get('asphalt')) || '#181824';
      ctx.fillRect(startX, 453, endX - startX, 87);

      // Dashed amber road markings
      ctx.fillStyle = '#d4a337';
      for (let rx = Math.floor(camX / 150) * 150 - 150; rx < endX; rx += 150) {
        ctx.fillRect(rx, 502, 74, 7);
      }

      // Reflective neon puddles on wet asphalt
      for (let px = Math.floor(camX / 420) * 420; px < endX; px += 420) {
        const isPink = (px / 420) % 2 === 0;
        ctx.fillStyle = isPink ? 'rgba(255, 86, 172, 0.18)' : 'rgba(255, 206, 84, 0.16)';
        ctx.beginPath();
        ctx.ellipse(px + 120, 480, 58, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crisp wall-floor horizon line
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(startX, 284);
    ctx.lineTo(endX, 284);
    ctx.stroke();
  }

  // Subtle foreground parallax silhouettes at the very bottom edge (2.5D depth!)
  function drawForeground(ctx, camX, quality) {
    if (quality === 'low') return;
    const W = 960;
    const H = 540;
    ctx.save();
    ctx.fillStyle = 'rgba(8, 6, 16, 0.52)';
    const step = 620;
    const offset = -(camX * 1.24) % step;
    for (let x = offset - step; x < W + step; x += step) {
      // Dark foreground silhouette bollard/post passing quickly in front
      ctx.fillRect(x, H - 36, 16, 36);
      ctx.beginPath();
      ctx.arc(x + 8, H - 36, 8, Math.PI, 0);
      ctx.fill();
    }
    ctx.restore();
  }

  window.HoboGame.World = {
    draw(ctx, camX, time, levelKey) {
      if (window.HoboGame.Textures) window.HoboGame.Textures.init(ctx);
      const key = levelKey || 'vice_street';
      drawViceNightSky(ctx, camX, time, key);
      ctx.save();
      ctx.translate(-camX, 0);
      if (key === 'neon_club') drawLevel2Backdrop(ctx, camX, time);
      else if (key === 'gamer_lair') drawLevel3Backdrop(ctx, camX, time);
      else drawLevel1Backdrop(ctx, camX, time);
      drawWalkableFloor(ctx, camX, time, key);
      // Draw initial 2.5D volumetric dumpster ON TOP of the sidewalk (never buried underneath it!)
      if (key === 'vice_street' && camX < 420) {
        drawVolumetricDumpster(ctx, 28, 280, time);
      }
      ctx.restore();
    },
    drawForeground
  };
})();
