(function () {
  window.HoboGame = window.HoboGame || {};

  const INK = '#161210';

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

  function drawSkyAndParallax(ctx, camX, time) {
    const W = 960;
    // Sky shifts subtly warmer/duskier as you approach the boss blockade
    const prog = Math.min(1, Math.max(0, camX / 3940));
    const grad = ctx.createLinearGradient(0, 0, 0, 310);
    if (prog < 0.65) {
      grad.addColorStop(0, '#5a8bbd');
      grad.addColorStop(0.55, '#a8c6d8');
      grad.addColorStop(1, '#e8cfa4');
    } else {
      grad.addColorStop(0, '#3a416b');
      grad.addColorStop(0.55, '#995c5a');
      grad.addColorStop(1, '#e09a5c');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 320);

    // Sun / low smog glow
    const sunX = 760 - camX * 0.04;
    ctx.fillStyle = prog < 0.65 ? 'rgba(255, 240, 175, 0.85)' : 'rgba(255, 165, 92, 0.85)';
    ctx.beginPath();
    ctx.arc(sunX, 86, 42, 0, Math.PI * 2);
    ctx.fill();

    // Cartoon clouds (parallax 0.12)
    ctx.fillStyle = prog < 0.65 ? 'rgba(255, 250, 238, 0.85)' : 'rgba(255, 200, 165, 0.55)';
    for (let i = 0; i < 9; i++) {
      const cx = ((i * 270 - camX * 0.12 + time * 5) % 1400) - 180;
      const cy = 54 + (i % 3) * 28;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.arc(cx + 22, cy - 8, 28, 0, Math.PI * 2);
      ctx.arc(cx + 48, cy, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Far city skyline silhouette (parallax 0.25)
    ctx.fillStyle = prog < 0.65 ? '#5b6c7a' : '#3d374b';
    const bSeed = [110, 165, 95, 190, 130, 150, 88, 175, 120, 145, 205, 105, 160, 135];
    for (let i = 0; i < 28; i++) {
      const bx = i * 95 - (camX * 0.25);
      if (bx > W + 100 || bx + 100 < -20) continue;
      const bh = bSeed[i % bSeed.length];
      ctx.fillRect(bx, 285 - bh, 86, bh);
      // Distant windows
      ctx.fillStyle = prog < 0.65 ? 'rgba(230,240,255,0.22)' : 'rgba(255,215,120,0.35)';
      for (let wy = 295 - bh; wy < 260; wy += 22) {
        for (let wx = bx + 10; wx < bx + 72; wx += 18) {
          if ((wx + wy + i) % 3 !== 0) {
            ctx.fillRect(wx, wy, 9, 12);
          }
        }
      }
      ctx.fillStyle = prog < 0.65 ? '#5b6c7a' : '#3d374b';
    }
  }

  function drawBrickWall(ctx, x, y, w, h, baseColor) {
    ctx.fillStyle = baseColor;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(20, 14, 10, 0.26)';
    ctx.lineWidth = 2;
    for (let row = 0; row < h; row += 22) {
      ctx.beginPath();
      ctx.moveTo(x, y + row);
      ctx.lineTo(x + w, y + row);
      ctx.stroke();
      const offset = (Math.floor(row / 22) % 2) * 26;
      for (let col = offset; col < w; col += 52) {
        ctx.beginPath();
        ctx.moveTo(x + col, y + row);
        ctx.lineTo(x + col, y + Math.min(h, row + 22));
        ctx.stroke();
      }
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(x, y, w, h);
  }

  function drawDumpster(ctx, x, y, time) {
    // Iconic green dumpster where Hobo sleeps
    ctx.save();
    // Lid propped open slightly
    ctx.fillStyle = '#255e36';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 64);
    ctx.lineTo(x + 150, y - 82);
    ctx.lineTo(x + 158, y - 62);
    ctx.lineTo(x - 2, y - 50);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Trash bags poking out
    ctx.fillStyle = '#2f2d2c';
    ctx.beginPath();
    ctx.arc(x + 36, y - 58, 22, Math.PI, 0);
    ctx.arc(x + 76, y - 62, 26, Math.PI, 0);
    ctx.arc(x + 114, y - 58, 20, Math.PI, 0);
    ctx.fill();
    ctx.stroke();

    // Main body
    ctx.fillStyle = '#317846';
    roundRect(ctx, x, y - 58, 154, 86, 4);
    ctx.fill();
    ctx.stroke();

    // Shading ribs
    ctx.fillStyle = '#255e36';
    ctx.fillRect(x + 14, y - 42, 126, 12);
    ctx.fillRect(x + 14, y - 16, 126, 12);
    ctx.strokeRect(x + 14, y - 42, 126, 12);
    ctx.strokeRect(x + 14, y - 16, 126, 12);

    // Stink squiggles rising
    ctx.strokeStyle = 'rgba(135, 224, 62, 0.7)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const sx = x + 35 + i * 42;
      const sy = y - 85 - ((time * 24 + i * 15) % 28);
      ctx.beginPath();
      ctx.moveTo(sx, sy + 18);
      ctx.quadraticCurveTo(sx - 8, sy + 9, sx, sy);
      ctx.quadraticCurveTo(sx + 8, sy - 9, sx, sy - 16);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStorefront(ctx, x, w, color, signText, signBg, awningA, awningB) {
    const y = 78;
    const h = 226;
    ctx.fillStyle = color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    // Roof trim
    ctx.fillStyle = '#3d3530';
    ctx.fillRect(x - 4, y - 12, w + 8, 16);
    ctx.strokeRect(x - 4, y - 12, w + 8, 16);

    // Sign board
    ctx.fillStyle = signBg;
    roundRect(ctx, x + 16, y + 14, w - 32, 42, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff9e6';
    ctx.font = '900 20px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(signText, x + w / 2, y + 43);

    // Striped awning
    const stripes = Math.floor((w - 16) / 24);
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? awningA : awningB;
      ctx.fillRect(x + 8 + i * 24, y + 66, 24, 24);
      ctx.strokeRect(x + 8 + i * 24, y + 66, 24, 24);
    }

    // Shop window
    ctx.fillStyle = '#9dd4e8';
    ctx.fillRect(x + 18, y + 102, w * 0.56, 86);
    ctx.strokeRect(x + 18, y + 102, w * 0.56, 86);
    // Window gleam
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 30, y + 172);
    ctx.lineTo(x + 68, y + 114);
    ctx.moveTo(x + 48, y + 176);
    ctx.lineTo(x + 80, y + 128);
    ctx.stroke();

    // Door
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    const dx = x + w * 0.66;
    ctx.fillStyle = '#5c4132';
    ctx.fillRect(dx, y + 106, w * 0.25, 120);
    ctx.strokeRect(dx, y + 106, w * 0.25, 120);
    ctx.fillStyle = '#ffd154';
    ctx.beginPath();
    ctx.arc(dx + 10, y + 168, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function drawParkTree(ctx, x, y) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    // Trunk
    ctx.fillStyle = '#734b30';
    ctx.beginPath();
    ctx.moveTo(x - 16, y);
    ctx.lineTo(x - 10, y - 92);
    ctx.lineTo(x + 10, y - 92);
    ctx.lineTo(x + 16, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Foliage puffs (Flash vector style)
    ctx.fillStyle = '#4c943c';
    ctx.beginPath();
    ctx.arc(x - 36, y - 108, 36, 0, Math.PI * 2);
    ctx.arc(x + 36, y - 108, 36, 0, Math.PI * 2);
    ctx.arc(x, y - 134, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Highlight puff
    ctx.fillStyle = '#6db84b';
    ctx.beginPath();
    ctx.arc(x - 10, y - 142, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPoliceCar(ctx, x, y, time) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(x + 105, y + 2, 108, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Car body
    ctx.fillStyle = '#1f2b3d';
    roundRect(ctx, x, y - 48, 210, 44, 10);
    ctx.fill();
    ctx.stroke();

    // White middle door
    ctx.fillStyle = '#f2f4f7';
    ctx.fillRect(x + 56, y - 46, 98, 40);
    ctx.strokeRect(x + 56, y - 46, 98, 40);

    // Cabin roof
    ctx.fillStyle = '#f2f4f7';
    ctx.beginPath();
    ctx.moveTo(x + 42, y - 48);
    ctx.lineTo(x + 68, y - 84);
    ctx.lineTo(x + 148, y - 84);
    ctx.lineTo(x + 174, y - 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Windows
    ctx.fillStyle = '#6ea8c9';
    ctx.beginPath();
    ctx.moveTo(x + 54, y - 52);
    ctx.lineTo(x + 74, y - 76);
    ctx.lineTo(x + 142, y - 76);
    ctx.lineTo(x + 162, y - 52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Flashing siren bar
    const flash = Math.floor(time * 9) % 2 === 0;
    ctx.fillStyle = flash ? '#ff2a2a' : '#731414';
    ctx.fillRect(x + 90, y - 96, 16, 12);
    ctx.strokeRect(x + 90, y - 96, 16, 12);
    ctx.fillStyle = !flash ? '#298cff' : '#143b73';
    ctx.fillRect(x + 106, y - 96, 16, 12);
    ctx.strokeRect(x + 106, y - 96, 16, 12);

    // Siren glow
    ctx.fillStyle = flash ? 'rgba(255, 42, 42, 0.28)' : 'rgba(41, 140, 255, 0.28)';
    ctx.beginPath();
    ctx.arc(flash ? x + 98 : x + 114, y - 90, 34, 0, Math.PI * 2);
    ctx.fill();

    // Text
    ctx.fillStyle = '#1d2d44';
    ctx.font = '900 15px Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('POLICÍA', x + 105, y - 21);

    // Wheels
    [x + 42, x + 166].forEach((wx) => {
      ctx.fillStyle = '#1d1b1a';
      ctx.beginPath();
      ctx.arc(wx, y - 4, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c8cfd6';
      ctx.beginPath();
      ctx.arc(wx, y - 4, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawStreetLamp(ctx, x) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillStyle = '#3c424a';
    ctx.fillRect(x - 5, 72, 10, 232);
    ctx.strokeRect(x - 5, 72, 10, 232);
    // Arm
    ctx.beginPath();
    ctx.moveTo(x, 76);
    ctx.lineTo(x + 34, 76);
    ctx.stroke();
    // Lamp head
    ctx.fillStyle = '#ffe999';
    roundRect(ctx, x + 22, 74, 26, 12, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawFireHydrant(ctx, x, y) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.fillStyle = '#d93223';
    roundRect(ctx, x - 9, y - 34, 18, 34, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(x - 14, y - 26, 28, 7);
    ctx.strokeRect(x - 14, y - 26, 28, 7);
    ctx.beginPath();
    ctx.arc(x, y - 34, 9, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawZonesBackground(ctx, camX, time) {
    const viewL = camX - 240;
    const viewR = camX + 1200;

    // --- ZONE 0: EL CALLEJÓN DEL BASURERO (0..1050) ---
    if (viewL < 1100 && viewR > -50) {
      drawBrickWall(ctx, 0, 74, 620, 230, '#874838');
      drawBrickWall(ctx, 620, 96, 430, 208, '#734438');

      // Graffiti on alley brick wall!
      ctx.save();
      ctx.translate(162, 168);
      ctx.rotate(-0.06);
      ctx.font = '900 36px Impact, "Arial Black", sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK;
      ctx.strokeText('BIG DADDY', 0, 0);
      ctx.fillStyle = '#9be043';
      ctx.fillText('BIG DADDY', 0, 0);
      ctx.font = '900 16px Impact, sans-serif';
      ctx.lineWidth = 4.5;
      ctx.strokeText('♥ FELICIA SMOKE ♥', 12, 24);
      ctx.fillStyle = '#ff6eb4';
      ctx.fillText('♥ FELICIA SMOKE ♥', 12, 24);
      ctx.restore();

      // Alley window with bars
      ctx.fillStyle = '#25282e';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillRect(460, 128, 74, 60);
      ctx.strokeRect(460, 128, 74, 60);
      for (let bx = 475; bx < 530; bx += 15) {
        ctx.beginPath();
        ctx.moveTo(bx, 128);
        ctx.lineTo(bx, 188);
        ctx.stroke();
      }

      // Chain-link fence section between brick walls
      ctx.fillStyle = '#4a4e52';
      ctx.fillRect(620, 108, 12, 196);
      ctx.fillRect(1028, 108, 12, 196);

      // Iconic dumpster at x=45
      drawDumpster(ctx, 32, 286, time);

      // Alley poster "SE BUSCA"
      ctx.fillStyle = '#efe2c0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.fillRect(728, 148, 70, 74);
      ctx.strokeRect(728, 148, 70, 74);
      ctx.fillStyle = '#b5281c';
      ctx.font = '900 10px Arial Black, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SE BUSCA', 763, 163);
      ctx.fillStyle = '#f0c09b';
      ctx.beginPath();
      ctx.arc(763, 184, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5c3c24';
      ctx.beginPath();
      ctx.arc(763, 189, 11, 0.1, Math.PI - 0.1);
      ctx.fill();
    }

    // --- ZONE 1: AVENIDA COMERCIAL (1050..2100) ---
    if (viewL < 2150 && viewR > 1000) {
      drawStorefront(ctx, 1050, 260, '#c78c56', 'DONAS 24H', '#d94b7a', '#ff7da8', '#fff5f8');
      drawStorefront(ctx, 1320, 250, '#78886e', 'EMPEÑOS PEPE', '#2a5c43', '#f0b83a', '#2c3d34');
      drawStorefront(ctx, 1580, 260, '#a85a4a', 'BAR EL RINCÓN', '#2c1e1c', '#d43a2a', '#292220');
      drawStorefront(ctx, 1850, 250, '#bfa060', 'PIZZA LOCA', '#c42b1c', '#339e4b', '#f7f2e6');
    }

    // --- ZONE 2: PLAZA DEL PARQUE (2100..3100) ---
    if (viewL < 3150 && viewR > 2050) {
      // Grassy hill backdrop
      ctx.fillStyle = '#5a9942';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.fillRect(2100, 175, 1000, 129);
      ctx.strokeRect(2100, 175, 1000, 129);

      // Trees
      drawParkTree(ctx, 2220, 240);
      drawParkTree(ctx, 2510, 232);
      drawParkTree(ctx, 2860, 242);
      drawParkTree(ctx, 3030, 236);

      // Park Fountain at x=2665
      ctx.fillStyle = '#a9adb2';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      roundRect(ctx, 2600, 238, 130, 32, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(2650, 198, 30, 42);
      ctx.strokeRect(2650, 198, 30, 42);
      // Animated water arcs
      ctx.strokeStyle = '#6ad4ff';
      ctx.lineWidth = 4;
      const wOff = Math.sin(time * 8) * 4;
      ctx.beginPath();
      ctx.moveTo(2665, 198);
      ctx.quadraticCurveTo(2632, 162 + wOff, 2616, 238);
      ctx.moveTo(2665, 198);
      ctx.quadraticCurveTo(2698, 162 - wOff, 2714, 238);
      ctx.stroke();

      // Iron park fence along top of sidewalk
      ctx.strokeStyle = '#202226';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(2100, 264);
      ctx.lineTo(3100, 264);
      ctx.moveTo(2100, 294);
      ctx.lineTo(3100, 294);
      ctx.stroke();
      for (let fx = 2110; fx < 3100; fx += 24) {
        ctx.beginPath();
        ctx.moveTo(fx, 255);
        ctx.lineTo(fx, 304);
        ctx.stroke();
      }

      // Park benches
      [2340, 2800].forEach((bx) => {
        ctx.fillStyle = '#996038';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.fillRect(bx, 262, 92, 14);
        ctx.strokeRect(bx, 262, 92, 14);
        ctx.fillRect(bx - 4, 280, 100, 12);
        ctx.strokeRect(bx - 4, 280, 100, 12);
        ctx.fillStyle = '#262422';
        ctx.fillRect(bx + 8, 292, 8, 14);
        ctx.fillRect(bx + 76, 292, 8, 14);
      });
    }

    // --- ZONE 3: FRENTE A LA COMISARÍA (3100..4050) ---
    if (viewL < 4100 && viewR > 3050) {
      // Limestone precinct building
      ctx.fillStyle = '#b4b1a6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.fillRect(3100, 56, 950, 248);
      ctx.strokeRect(3100, 56, 950, 248);

      // Columns
      ctx.fillStyle = '#ccc8bc';
      for (let cx = 3150; cx <= 3970; cx += 135) {
        ctx.fillRect(cx, 94, 34, 210);
        ctx.strokeRect(cx, 94, 34, 210);
      }

      // Precinct sign
      ctx.fillStyle = '#1b3869';
      roundRect(ctx, 3360, 68, 430, 48, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd54a';
      ctx.font = '900 28px Impact, "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ COMISARÍA CENTRAL ★', 3575, 102);

      // Precinct doors
      ctx.fillStyle = '#2b3e5c';
      ctx.fillRect(3515, 186, 120, 118);
      ctx.strokeRect(3515, 186, 120, 118);

      // Parked flashing squad car
      drawPoliceCar(ctx, 3230, 304, time);
      drawPoliceCar(ctx, 3760, 304, time + 0.3);
    }

    // --- ZONE 4: BARRICADA FINAL / BOSS ARENA (4050..4900) ---
    if (viewL < 4950 && viewR > 4000) {
      drawBrickWall(ctx, 4050, 82, 850, 222, '#5a5054');

      // Animated searchlights in sky
      ctx.save();
      const beam1 = Math.sin(time * 1.4) * 0.35;
      const beam2 = Math.cos(time * 1.1) * 0.35;
      [4280, 4660].forEach((sx, idx) => {
        ctx.save();
        ctx.translate(sx, 290);
        ctx.rotate(idx === 0 ? beam1 : beam2);
        ctx.fillStyle = 'rgba(255, 245, 190, 0.14)';
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(-90, -290);
        ctx.lineTo(90, -290);
        ctx.lineTo(14, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });
      ctx.restore();

      // Police SWAT van blockade on far right
      drawPoliceCar(ctx, 4620, 304, time);

      // Caution banner
      ctx.fillStyle = '#ffd11a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillRect(4080, 246, 780, 16);
      ctx.strokeRect(4080, 246, 780, 16);
      ctx.fillStyle = INK;
      ctx.font = '900 11px Arial Black, sans-serif';
      ctx.textAlign = 'left';
      for (let tx = 4095; tx < 4840; tx += 145) {
        ctx.fillText('⚠ ZONA POLICIAL ⚠', tx, 258);
      }

      // Striped roadblock horses
      [4140, 4390, 4560].forEach((bx) => {
        ctx.fillStyle = '#f2c12e';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.fillRect(bx, 272, 90, 16);
        ctx.strokeRect(bx, 272, 90, 16);
        ctx.fillStyle = INK;
        for (let s = 0; s < 4; s++) {
          ctx.fillRect(bx + 8 + s * 22, 272, 10, 16);
        }
        ctx.fillRect(bx + 8, 288, 8, 18);
        ctx.fillRect(bx + 74, 288, 8, 18);
      });
    }

    // Repeating street lamps & hydrants along the street
    for (let lx = 340; lx < 4750; lx += 520) {
      if (lx < viewL - 60 || lx > viewR + 60) continue;
      drawStreetLamp(ctx, lx);
    }
    for (let hx = 560; hx < 4600; hx += 780) {
      if (hx < viewL - 40 || hx > viewR + 40) continue;
      drawFireHydrant(ctx, hx, 308);
    }
  }

  function drawSidewalkAndRoad(ctx, camX) {
    const startX = Math.floor(camX / 120) * 120 - 120;
    const endX = camX + 1140;

    // Upper sidewalk (walkable y: 304..440)
    ctx.fillStyle = '#9c968b';
    ctx.fillRect(startX, 304, endX - startX, 134);

    // Sidewalk slab lines
    ctx.strokeStyle = 'rgba(25, 22, 18, 0.25)';
    ctx.lineWidth = 2.5;
    for (let sx = startX; sx < endX; sx += 120) {
      ctx.beginPath();
      ctx.moveTo(sx, 304);
      ctx.lineTo(sx - 22, 438);
      ctx.stroke();
    }

    // Curb
    ctx.fillStyle = '#736d64';
    ctx.fillRect(startX, 434, endX - startX, 12);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(startX, 304);
    ctx.lineTo(endX, 304);
    ctx.moveTo(startX, 434);
    ctx.lineTo(endX, 434);
    ctx.moveTo(startX, 446);
    ctx.lineTo(endX, 446);
    ctx.stroke();

    // Asphalt street strip (bottom walkable band y: 446..540)
    ctx.fillStyle = '#3f4045';
    ctx.fillRect(startX, 446, endX - startX, 94);

    // Dashed yellow street center line
    ctx.fillStyle = '#e5bd3b';
    for (let rx = Math.floor(camX / 140) * 140 - 140; rx < endX; rx += 140) {
      ctx.fillRect(rx, 496, 74, 8);
    }

    // Gritty pavement cracks & manhole details
    ctx.strokeStyle = 'rgba(15, 14, 12, 0.45)';
    ctx.lineWidth = 2;
    for (let cx = Math.floor(camX / 360) * 360; cx < endX; cx += 360) {
      ctx.beginPath();
      ctx.moveTo(cx + 40, 350);
      ctx.lineTo(cx + 62, 362);
      ctx.lineTo(cx + 55, 378);
      ctx.stroke();
    }
  }

  window.HoboGame.World = {
    draw(ctx, camX, time) {
      drawSkyAndParallax(ctx, camX, time);
      ctx.save();
      ctx.translate(-camX, 0);
      drawZonesBackground(ctx, camX, time);
      drawSidewalkAndRoad(ctx, camX);
      ctx.restore();
    }
  };
})();
