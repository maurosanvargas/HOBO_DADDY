(function () {
  window.HoboGame = window.HoboGame || {};

  const INK = '#0e0b16';

  function drawLimb(ctx, x1, y1, x2, y2, width, color) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = width + 4.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Draw Big Daddy with all 23 illustrated frames + safe Vice dynamic lighting!
  function drawHeroSprite(ctx, c, time, lights, quality) {
    const hs = window.HoboGame.HeroSprites;
    if (!hs || !hs.idle || !hs.idle.img || !hs.idle.img.complete || hs.idle.img.naturalWidth === 0) {
      return false;
    }

    const Lighting = window.HoboGame.Lighting;
    const shadowScale = Math.max(0.45, 1 - c.z / 260);
    const isLying = c.state === 'sleep' || c.state === 'down' || c.state === 'dead';

    // Directional shadow shifted slightly away from dominant light
    const lightSample = Lighting ? Lighting.sampleEntityLight(c.x, c.y, lights, time) : { dir: 0 };
    ctx.save();
    ctx.fillStyle = 'rgba(4, 3, 10, 0.45)';
    ctx.beginPath();
    ctx.ellipse(
      c.x - (lightSample.dir || 0) * 6,
      c.y + 4,
      (isLying ? 58 : 34) * shadowScale,
      (isLying ? 12 : 11) * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    if (c.invulnTimer > 0 && c.dashTimer <= 0 && Math.floor(time * 22) % 2 === 0 && c.state !== 'sleep') {
      return true;
    }

    // Golden dash afterimage trail
    if (c.dashTimer > 0 && hs.dash && hs.dash.img.complete) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      const ds = hs.dash;
      const dw = ds.w * 0.80;
      const dh = ds.h * 0.80;
      ctx.translate(c.x - c.facing * 26, c.y - c.z + 4);
      ctx.scale(c.facing, 1);
      ctx.drawImage(ds.img, -dw / 2, -dh, dw, dh);
      ctx.restore();
    }

    let frameKey = 'idle';
    let scale = 0.78;
    let offsetX = 0;
    let offsetY = 4;
    let rot = 0;
    let sx = 1;
    let sy = 1;

    const moving = Math.abs(c.vx) > 10 || Math.abs(c.vy) > 10;

    if (c.state === 'sleep' || c.state === 'down' || c.state === 'dead') {
      frameKey = 'sleep';
      scale = 0.78;
      offsetY = 8;
    } else if (c.state === 'victory') {
      frameKey = hs.victory && hs.victory.img.complete ? 'victory' : 'idle';
      scale = 0.78;
    } else if (c.dashTimer > 0) {
      frameKey = hs.dash && hs.dash.img.complete ? 'dash' : 'walk';
      scale = 0.80;
      offsetY = 6;
    } else if (c.state === 'hurt' || c.state === 'knockback') {
      frameKey = 'hurt';
      if (c.state === 'knockback') rot = -0.22;
    } else if (c.state === 'combo') {
      if (c.activeCombo === 'spit' || c.activeCombo === 'burp') {
        frameKey = 'burp';
        const p = Math.sin(Math.min(1, (c.attackProgress || 0) * 1.6) * Math.PI);
        sx = 1 + p * 0.06;
        sy = 1 - p * 0.03;
      } else if (c.activeCombo === 'booger') {
        frameKey = 'booger';
      } else if (c.activeCombo === 'fart') {
        frameKey = 'fart';
        const p = Math.sin(Math.min(1, (c.attackProgress || 0) * 1.5) * Math.PI);
        sy = 1 - p * 0.04;
        sx = 1 + p * 0.04;
      } else if (c.activeCombo === 'belly') {
        frameKey = 'belly';
        scale = 0.80;
        offsetY = -12;
      } else if (c.activeCombo === 'puke') {
        frameKey = 'puke';
        const shake = Math.sin(time * 42) * 0.025;
        sx = 1 + shake;
        sy = 1 - shake;
      }
    } else if (c.state === 'attack') {
      const p = c.attackProgress || 0;
      const lunge = Math.sin(Math.min(1, p * 1.45) * Math.PI);
      if (c.attackType === 'kick' || c.attackType === 'jump_kick' || c.attackType === 'dash_kick') {
        frameKey = 'kick';
        offsetX = lunge * 12;
      } else if (c.attackType === 'heavy') {
        frameKey = hs.uppercut && hs.uppercut.img.complete ? 'uppercut' : 'punch2';
        offsetX = lunge * 14;
      } else if (c.attackType === 'punch2') {
        frameKey = hs.punch2 && hs.punch2.img.complete ? 'punch2' : 'punch';
        offsetX = lunge * 15;
      } else {
        frameKey = 'punch';
        offsetX = lunge * 11;
      }
    } else if (c.heldProp || c.grabbedEnemy) {
      frameKey = hs.carry && hs.carry.img.complete ? 'carry' : 'idle';
      if (moving) offsetY = 4 - Math.abs(Math.sin(time * 9)) * 4;
    } else if (c.z > 6) {
      frameKey = hs.jump && hs.jump.img.complete ? 'jump' : 'walk';
    } else if (moving) {
      // Smooth 4-phase dedicated walk/run cycle (NEVER interrupts with fighting idle stance!)
      if (c.isRunning) {
        const freq = 13;
        const stepPhase = Math.floor((time * freq) % 4);
        const runSeq = ['walk', 'dash', 'walk2', 'walk_pass'];
        frameKey = runSeq[stepPhase];
        offsetY = 4 - Math.abs(Math.sin(time * freq * 0.5 * Math.PI)) * 6;
        rot = 0.08;
      } else {
        const freq = 9.5;
        const stepPhase = Math.floor((time * freq) % 4);
        const walkSeq = ['walk', 'walk_pass', 'walk2', 'walk_pass'];
        frameKey = walkSeq[stepPhase];
        const bob = stepPhase === 1 || stepPhase === 3 ? 3.5 : 0;
        offsetY = 4 - bob;
        rot = 0.025;
      }
    } else {
      const breath = Math.sin(time * 4.5);
      sy = 1 + breath * 0.018;
      sx = 1 - breath * 0.012;
    }

    const sprite = hs[frameKey] && hs[frameKey].img.complete && hs[frameKey].img.naturalWidth > 0
      ? hs[frameKey]
      : hs.idle;
    const drawW = sprite.w * scale;
    const drawH = sprite.h * scale;

    ctx.save();
    ctx.translate(c.x, c.y - c.z + offsetY);
    ctx.scale(c.facing, 1);
    ctx.translate(offsetX, 0);
    if (rot !== 0) ctx.rotate(rot);
    ctx.scale(sx, sy);

    const hypeActive = c.hypeTimer > 0;
    if (Lighting) {
      Lighting.drawLitSprite(
        ctx,
        sprite.img,
        -drawW / 2,
        -drawH,
        drawW,
        drawH,
        c.x,
        c.y,
        lights,
        time,
        quality,
        c.hitFlash > 0,
        hypeActive
      );
    } else {
      ctx.drawImage(sprite.img, -drawW / 2, -drawH, drawW, drawH);
    }

    if (c.heldProp) {
      ctx.save();
      ctx.translate(2, -drawH - 4);
      drawPropShape(ctx, c.heldProp.kind, 0, 0, 0);
      ctx.restore();
    }
    ctx.restore();

    // Dream cloud: Big dreaming of Felicia Smoke + Zzz! (anchored above his left-side head in v2 sleep pose)
    if (c.state === 'sleep') {
      ctx.save();
      const bob = Math.sin(time * 3.2) * 3.5;
      const dx = c.x - 16;
      const dy = c.y - 118 + bob;

      ctx.fillStyle = '#fff9f2';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      [
        { x: c.x - 36, y: c.y - 52, r: 5 },
        { x: c.x - 28, y: c.y - 70, r: 7.5 }
      ].forEach((dot) => {
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      ctx.beginPath();
      ctx.arc(dx - 54, dy + 2, 24, 0, Math.PI * 2);
      ctx.arc(dx - 24, dy - 14, 28, 0, Math.PI * 2);
      ctx.arc(dx + 16, dy - 14, 28, 0, Math.PI * 2);
      ctx.arc(dx + 50, dy + 2, 24, 0, Math.PI * 2);
      ctx.arc(dx + 22, dy + 16, 24, 0, Math.PI * 2);
      ctx.arc(dx - 20, dy + 16, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(dx - 2, dy + 2, 68, 25, 0, 0, Math.PI * 2);
      ctx.fill();

      const heartPulse = 1 + Math.sin(time * 7) * 0.08;
      ctx.save();
      ctx.translate(dx - 2, dy - 1);
      ctx.scale(heartPulse, heartPulse);
      ctx.textAlign = 'center';
      ctx.font = '900 13px Impact, "Arial Black", sans-serif';
      ctx.fillStyle = '#e02875';
      ctx.fillText('♥ FELICIA SMOKE ♥', 0, 1);
      ctx.font = '900 11px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#6b4c5e';
      ctx.fillText('Zzz... ♥', 0, 15);
      ctx.restore();
      ctx.restore();
    } else if (c.state === 'down') {
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const a = time * 6 + (i * Math.PI * 2) / 3;
        const starX = c.x + c.facing * 42 + Math.cos(a) * 18;
        const starY = c.y - 44 + Math.sin(a) * 6;
        ctx.fillStyle = '#ffe03b';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(starX, starY, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    return true;
  }

  // Draw the 3 Illustrated Bosses (Palipa, Felicia Smoke, Profesor Ghibli)
  function drawBossSprite(ctx, c, time, lights, quality) {
    const assets = window.HoboGame.Assets;
    if (!assets) return false;

    const prefix =
      c.type === 'boss_palipa'
        ? 'palipa_'
        : c.type === 'boss_felicia'
          ? 'felicia_'
          : c.type === 'boss_ghibli'
            ? 'ghibli_'
            : null;
    if (!prefix) return false;

    const idleMeta = assets.meta(prefix + 'idle');
    if (!idleMeta || !idleMeta.img.complete || idleMeta.img.naturalWidth === 0) return false;

    const Lighting = window.HoboGame.Lighting;
    const isLying = c.state === 'down' || c.state === 'dead';
    const shadowScale = Math.max(0.45, 1 - c.z / 280);

    // Boss shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 5, (isLying ? 64 : 44) * shadowScale, 13 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (c.invulnTimer > 0 && Math.floor(time * 22) % 2 === 0) return true;

    let pose = 'idle';
    let scale = prefix === 'ghibli_' ? 0.84 : 0.78;
    const moving = Math.abs(c.vx) > 12 || Math.abs(c.vy) > 12;

    if (isLying) {
      pose = 'down';
      scale = 0.74;
    } else if (c.state === 'hurt' || c.state === 'knockback') {
      pose = 'hurt';
    } else if (c.state === 'attack') {
      if (prefix === 'palipa_') {
        pose = c.attackType === 'boss_dash' ? 'dash' : 'shoot';
      } else if (prefix === 'felicia_') {
        pose = c.attackType === 'boss_jump' ? 'jump' : 'shoot';
      } else if (prefix === 'ghibli_') {
        pose = c.attackType === 'boss_chair' ? 'chair' : 'mic';
      }
    } else if (moving) {
      pose = Math.sin(time * 10) >= 0 ? 'walk' : 'idle';
    }

    const meta = assets.meta(prefix + pose) || idleMeta;
    const drawW = meta.w * scale;
    const drawH = meta.h * scale;

    // Boss sheets naturally face LEFT (-1), so scaleX = -c.facing!
    const breath = !isLying && c.state === 'idle' ? Math.sin(time * 5) * 0.025 : 0;

    ctx.save();
    ctx.translate(c.x, c.y - c.z + 6);
    ctx.scale(-c.facing * (1 - breath * 0.5), 1 + breath);

    if (Lighting) {
      Lighting.drawLitSprite(
        ctx,
        meta.img,
        -drawW / 2,
        -drawH,
        drawW,
        drawH,
        c.x,
        c.y,
        lights,
        time,
        quality,
        c.hitFlash > 0,
        false
      );
    } else {
      ctx.drawImage(meta.img, -drawW / 2, -drawH, drawW, drawH);
    }
    ctx.restore();

    // Telegraph laser/warning line on ground when charging gunfire or dash!
    if (c.telegraphTimer > 0) {
      ctx.save();
      const pulse = 0.45 + Math.sin(time * 36) * 0.25;
      ctx.fillStyle = `rgba(255, 58, 72, ${pulse.toFixed(2)})`;
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 2;
      const laneX = c.facing > 0 ? c.x + 20 : c.x - 420;
      ctx.fillRect(laneX, c.y - 16, 400, 32);
      ctx.strokeRect(laneX, c.y - 16, 400, 32);
      ctx.fillStyle = '#fff5cf';
      ctx.font = '900 13px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ ¡ESQUIVA! (SHIFT) ⚠', laneX + 200, c.y + 5);
      ctx.restore();
    }

    return true;
  }

  // Stylized Adult Urban-Noir Common Enemies (leaving childish Flash 2010 look behind!)
  function getUrbanEnemyStyle(type) {
    switch (type) {
      case 'dummy':
        return {
          scale: 1.0,
          torsoW: 32,
          torsoH: 48,
          skin: '#c9a679',
          jacket: '#42384f',
          accent: '#ffd23f',
          pants: '#282336',
          shoes: '#16141f',
          headType: 'dummy'
        };
      case 'night_cop':
      case 'cop':
        return {
          scale: 1.04,
          torsoW: 34,
          torsoH: 50,
          skin: '#ddb08e',
          jacket: '#1c2b47',
          accent: '#e8bc43',
          pants: '#141d30',
          shoes: '#0d0e14',
          headType: 'cop'
        };
      case 'street_thug':
      case 'civilian':
        return {
          scale: 1.02,
          torsoW: 32,
          torsoH: 48,
          skin: '#d9aa86',
          jacket: '#362333',
          accent: '#c93b5e',
          pants: '#1e1d2b',
          shoes: '#14131c',
          headType: 'hoodie'
        };
      case 'punk':
        return {
          scale: 1.03,
          torsoW: 32,
          torsoH: 49,
          skin: '#e0b494',
          jacket: '#211c26',
          accent: '#ff4fa3',
          pants: '#20324a',
          shoes: '#111017',
          headType: 'mohawk'
        };
      case 'bouncer':
        return {
          scale: 1.14,
          torsoW: 40,
          torsoH: 52,
          skin: '#c99772',
          jacket: '#16141f',
          accent: '#ff69b4',
          pants: '#12101a',
          shoes: '#0a090f',
          headType: 'shades'
        };
      case 'brawler':
        return {
          scale: 1.2,
          torsoW: 44,
          torsoH: 54,
          skin: '#cf9b74',
          jacket: '#3d3640',
          accent: '#e0662b',
          pants: '#212536',
          shoes: '#121016',
          headType: 'beanie'
        };
      case 'riot':
        return {
          scale: 1.12,
          torsoW: 38,
          torsoH: 52,
          skin: '#d6aa89',
          jacket: '#1a2233',
          accent: '#38d9ff',
          pants: '#121724',
          shoes: '#0a0b10',
          headType: 'helmet'
        };
      case 'gamer_troll':
        return {
          scale: 1.02,
          torsoW: 33,
          torsoH: 48,
          skin: '#e3bca0',
          jacket: '#1e2c45',
          accent: '#53fc18',
          pants: '#181c2b',
          shoes: '#121420',
          headType: 'gamer'
        };
      default:
        return getUrbanEnemyStyle('street_thug');
    }
  }

  function drawCharacter(ctx, c, time, lights, quality) {
    if (c.type === 'hobo' && drawHeroSprite(ctx, c, time, lights, quality)) return;
    if (c.type.startsWith('boss_') && drawBossSprite(ctx, c, time, lights, quality)) return;

    const style = getUrbanEnemyStyle(c.type);
    const scale = style.scale;
    const Lighting = window.HoboGame.Lighting;
    const lightSample = Lighting ? Lighting.sampleEntityLight(c.x, c.y, lights, time) : { dir: 0, alpha: 0, r: 255, g: 220, b: 140 };

    // Ground shadow
    const shadowScale = Math.max(0.45, 1 - c.z / 260);
    ctx.save();
    ctx.fillStyle = 'rgba(4, 3, 12, 0.45)';
    ctx.beginPath();
    ctx.ellipse(c.x - (lightSample.dir || 0) * 5, c.y + 4, 28 * scale * shadowScale, 10 * scale * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (c.invulnTimer > 0 && Math.floor(time * 22) % 2 === 0) return;

    ctx.save();
    ctx.translate(c.x, c.y - c.z);
    ctx.scale(c.facing * scale, scale);

    const isHitFlash = c.hitFlash > 0;
    if (c.state === 'down' || c.state === 'dead') {
      ctx.save();
      ctx.translate(0, -10);
      ctx.rotate(-Math.PI / 2 + 0.08);
      drawUrbanRig(ctx, c, style, time, isHitFlash, lightSample);
      ctx.restore();
      ctx.restore();
      return;
    }

    if (c.state === 'knockback' || c.state === 'thrown') {
      ctx.rotate(-0.48);
    }

    drawUrbanRig(ctx, c, style, time, isHitFlash, lightSample);

    // Riot shield
    if (c.type === 'riot' && c.shieldHp > 0) {
      ctx.save();
      ctx.translate(24, -56);
      ctx.fillStyle = '#182030';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.fillRect(-7, -32, 16, 68);
      ctx.strokeRect(-7, -32, 16, 68);
      ctx.fillStyle = '#53d8ff';
      ctx.fillRect(-4, -22, 10, 15);
      ctx.restore();
    }
    ctx.restore();

    // Stunned / Grabbable indicator!
    if (c.stunTimer > 0 && c.hp > 0 && c.state !== 'dead' && c.state !== 'down') {
      ctx.save();
      ctx.fillStyle = '#ffd23f';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.font = '900 11px Arial Black, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText('★ ATURDIDO (AGARRA) ★', c.x, c.y - c.z - 122 * scale);
      ctx.fillText('★ ATURDIDO (AGARRA) ★', c.x, c.y - c.z - 122 * scale);
      ctx.restore();
    }

    // Mini health bar for damaged enemies
    if (c.hp < c.maxHp && c.hp > 0 && c.type !== 'dummy') {
      const bw = 48;
      const bh = 6;
      const bx = c.x - bw / 2;
      const by = c.y - c.z - 114 * scale;
      ctx.fillStyle = '#100c18';
      ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      ctx.fillStyle = '#ff3b5c';
      ctx.fillRect(bx, by, bw * Math.max(0, c.hp / c.maxHp), bh);
    }
  }

  function drawUrbanRig(ctx, c, style, time, isHitFlash, lightSample) {
    const moving = Math.abs(c.vx) > 10 || Math.abs(c.vy) > 10;
    const walkSwing = moving && c.z === 0 ? Math.sin(time * 9.5) : 0;
    const idleBob = Math.sin(time * 4 + (c.animOffset || 0)) * 1.8;

    // Taller, sleeker adult comic-noir proportions (hip -42, torsoH ~48..54, tighter head!)
    const hipY = -40 + Math.abs(walkSwing) * -2.5;
    const shoulderY = hipY - style.torsoH + idleBob;

    let lFootX = -8 - walkSwing * 17;
    let lFootY = -2;
    let rFootX = 8 + walkSwing * 17;
    let rFootY = -2;
    let bHandX = -14 + walkSwing * 12;
    let bHandY = shoulderY + 28;
    let fHandX = 18 - walkSwing * 12;
    let fHandY = shoulderY + 26;

    const p = c.attackProgress || 0;
    const extend = Math.sin(Math.min(1, p * 1.45) * Math.PI);

    if (c.state === 'attack') {
      if (c.attackType === 'dash_kick') {
        rFootX = 14 + extend * 44;
        rFootY = hipY - 10;
      } else {
        fHandX = 18 + extend * 38;
        fHandY = shoulderY + 10;
      }
    } else if (c.state === 'hurt') {
      bHandX = -20; bHandY = shoulderY - 4;
      fHandX = -4; fHandY = shoulderY - 8;
    }

    const jacketCol = isHitFlash ? '#ffffff' : style.jacket;
    const skinCol = isHitFlash ? '#ffffff' : style.skin;
    const pantsCol = isHitFlash ? '#ffffff' : style.pants;

    // Back arm & legs
    drawLimb(ctx, -6, shoulderY + 7, bHandX, bHandY, 9.5, jacketCol);
    drawLimb(ctx, -6, hipY, lFootX, lFootY - 4, 11.5, pantsCol);
    drawLimb(ctx, 6, hipY, rFootX, rFootY - 4, 11.5, pantsCol);

    // Sleek boots/sneakers
    ctx.fillStyle = style.shoes;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    [lFootX, rFootX].forEach((fx) => {
      ctx.beginPath();
      ctx.ellipse(fx + 5, -2, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Broad-shouldered stylized torso (adult V-taper)
    ctx.fillStyle = jacketCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-style.torsoW * 0.56, shoulderY);
    ctx.lineTo(style.torsoW * 0.56, shoulderY);
    ctx.lineTo(style.torsoW * 0.42, hipY + 4);
    ctx.lineTo(-style.torsoW * 0.42, hipY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Jacket lapel / accent stripe
    if (!isHitFlash) {
      ctx.fillStyle = style.accent;
      ctx.fillRect(0, shoulderY + 4, 6, style.torsoH - 12);
      // Subtle Vice rim-light on shoulder edge!
      if (lightSample && !lightSample.isDark && lightSample.alpha > 0.08) {
        ctx.strokeStyle = `rgba(${lightSample.r}, ${lightSample.g}, ${lightSample.b}, ${Math.min(0.55, lightSample.alpha * 1.4).toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(style.torsoW * 0.52, shoulderY + 2);
        ctx.lineTo(style.torsoW * 0.4, hipY);
        ctx.stroke();
      }
    }

    // More proportionate angular head (not oversized Flash chibi!)
    const headX = 2;
    const headY = shoulderY - 14;
    ctx.fillStyle = skinCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(headX - 11, headY - 11);
    ctx.lineTo(headX + 12, headY - 11);
    ctx.lineTo(headX + 13, headY + 4);
    ctx.lineTo(headX + 5, headY + 13);
    ctx.lineTo(headX - 9, headY + 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stylized head accessories by archetype
    if (style.headType === 'cop') {
      ctx.fillStyle = '#142038';
      ctx.fillRect(headX - 13, headY - 19, 27, 10);
      ctx.strokeRect(headX - 13, headY - 19, 27, 10);
      ctx.fillStyle = '#0a0b10';
      ctx.fillRect(headX + 4, headY - 11, 13, 4);
      ctx.fillStyle = '#ffd24a';
      ctx.fillRect(headX + 2, headY - 16, 6, 4);
      // Shades
      ctx.fillStyle = '#0d0d14';
      ctx.fillRect(headX + 2, headY - 5, 11, 5);
    } else if (style.headType === 'shades') {
      // Club VIP Bouncer shades + earpiece
      ctx.fillStyle = '#090910';
      ctx.fillRect(headX + 1, headY - 6, 13, 6);
      ctx.fillStyle = '#ff69b4';
      ctx.fillRect(headX + 3, headY - 5, 4, 2);
      ctx.fillStyle = '#221c29';
      ctx.fillRect(headX - 12, headY - 14, 24, 6);
    } else if (style.headType === 'mohawk') {
      ctx.fillStyle = '#ff4fa3';
      ctx.beginPath();
      ctx.moveTo(headX - 10, headY - 10);
      ctx.lineTo(headX - 4, headY - 26);
      ctx.lineTo(headX + 4, headY - 18);
      ctx.lineTo(headX + 11, headY - 25);
      ctx.lineTo(headX + 11, headY - 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style.headType === 'gamer') {
      // Hoodie + glowing green headset
      ctx.fillStyle = '#141a2e';
      ctx.beginPath();
      ctx.arc(headX, headY - 3, 14, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#53fc18';
      ctx.beginPath();
      ctx.arc(headX - 4, headY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (style.headType === 'helmet') {
      ctx.fillStyle = '#161e2e';
      ctx.beginPath();
      ctx.arc(headX, headY - 2, 15, Math.PI * 0.85, Math.PI * 2.15);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38d9ff';
      ctx.fillRect(headX + 2, headY - 8, 12, 7);
    } else if (style.headType === 'dummy') {
      // Tutorial boxing dummy X eyes
      ctx.strokeStyle = '#120e1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(headX + 4, headY - 5);
      ctx.lineTo(headX + 10, headY + 1);
      ctx.moveTo(headX + 10, headY - 5);
      ctx.lineTo(headX + 4, headY + 1);
      ctx.stroke();
    } else {
      // Dark hood / beanie
      ctx.fillStyle = '#1a1524';
      ctx.beginPath();
      ctx.arc(headX, headY - 6, 13, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0e0b14';
      ctx.fillRect(headX + 3, headY - 5, 9, 4);
    }

    // Front arm & fist
    drawLimb(ctx, 4, shoulderY + 7, fHandX, fHandY, 9.5, jacketCol);
    ctx.fillStyle = skinCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(fHandX, fHandY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Baton for night_cop / bouncer
    if (c.type === 'night_cop' || c.type === 'cop' || c.type === 'bouncer') {
      ctx.save();
      ctx.translate(fHandX, fHandY);
      ctx.rotate(c.state === 'attack' ? 0.35 : -0.75);
      ctx.fillStyle = '#14151c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.fillRect(-3, -26, 6, 30);
      ctx.strokeRect(-3, -26, 6, 30);
      ctx.restore();
    }
  }

  // 2.5D Volumetric Props (side depth + shading!)
  function drawPropShape(ctx, kind, x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;

    if (kind === 'trashcan') {
      // Cylindrical 2.5D metal trash can with metallic gradient & rim!
      const g = ctx.createLinearGradient(-16, 0, 16, 0);
      g.addColorStop(0, '#5a6370');
      g.addColorStop(0.35, '#a8b3bf');
      g.addColorStop(1, '#3d4452');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-16, -36);
      ctx.lineTo(16, -36);
      ctx.lineTo(13, 0);
      ctx.lineTo(-13, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8b96a6';
      ctx.beginPath();
      ctx.ellipse(0, -36, 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -39, 5, Math.PI, 0);
      ctx.stroke();
    } else if (kind === 'bottle') {
      ctx.fillStyle = '#3cb84a';
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(-6, -16);
      ctx.lineTo(-3, -24);
      ctx.lineTo(-3, -32);
      ctx.lineTo(3, -32);
      ctx.lineTo(3, -24);
      ctx.lineTo(6, -16);
      ctx.lineTo(6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(-3, -15, 2.5, 11);
    } else if (kind === 'crate') {
      // 2.5D Wooden crate with right perspective side & top bevel!
      ctx.fillStyle = '#6e4a27';
      ctx.beginPath();
      ctx.moveTo(18, -36);
      ctx.lineTo(28, -44);
      ctx.lineTo(28, -8);
      ctx.lineTo(18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#c48f50';
      ctx.beginPath();
      ctx.moveTo(-18, -36);
      ctx.lineTo(-8, -44);
      ctx.lineTo(28, -44);
      ctx.lineTo(18, -36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#9c6c38';
      ctx.fillRect(-18, -36, 36, 36);
      ctx.strokeRect(-18, -36, 36, 36);
      ctx.beginPath();
      ctx.moveTo(-18, -36);
      ctx.lineTo(18, 0);
      ctx.moveTo(18, -36);
      ctx.lineTo(-18, 0);
      ctx.stroke();
    } else if (kind === 'chair') {
      // Gaming chair prop (Level 3!)
      ctx.fillStyle = '#1f2230';
      ctx.fillRect(-14, -46, 28, 30);
      ctx.strokeRect(-14, -46, 28, 30);
      ctx.fillStyle = '#ff385c';
      ctx.fillRect(-10, -42, 4, 22);
      ctx.fillRect(6, -42, 4, 22);
      ctx.fillStyle = '#262938';
      ctx.fillRect(-16, -16, 32, 7);
      ctx.strokeRect(-16, -16, 32, 7);
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(0, 0);
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
    } else if (kind === 'cone') {
      ctx.fillStyle = '#ff6d1f';
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(-4, -34);
      ctx.lineTo(4, -34);
      ctx.lineTo(14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-8, -18, 16, 6);
    } else if (kind === 'burger') {
      ctx.fillStyle = '#e09a43';
      ctx.beginPath();
      ctx.arc(0, -13, 14, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#48b837';
      ctx.fillRect(-15, -13, 30, 4);
      ctx.fillStyle = '#6e381e';
      ctx.fillRect(-14, -9, 28, 6);
      ctx.strokeRect(-14, -9, 28, 6);
      ctx.fillStyle = '#e09a43';
      ctx.fillRect(-13, -3, 26, 5);
      ctx.strokeRect(-13, -3, 26, 5);
    } else if (kind === 'donut') {
      ctx.fillStyle = '#e0a558';
      ctx.beginPath();
      ctx.arc(0, -12, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff6eb4';
      ctx.beginPath();
      ctx.arc(0, -12, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#14101c';
      ctx.beginPath();
      ctx.arc(0, -12, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'pizza') {
      ctx.fillStyle = '#f5c344';
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(15, 0);
      ctx.lineTo(-15, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d43628';
      ctx.beginPath();
      ctx.arc(-2, -9, 3, 0, Math.PI * 2);
      ctx.arc(5, -5, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawProp(ctx, prop, time) {
    const s = Math.max(0.45, 1 - prop.z / 240);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(prop.x + 3, prop.y + 4, 20 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    const bob = prop.isFood && prop.z === 0 ? Math.sin(time * 6) * 3 : 0;
    if (prop.isFood) {
      ctx.save();
      ctx.fillStyle = 'rgba(83, 252, 24, 0.25)';
      ctx.beginPath();
      ctx.arc(prop.x, prop.y - 12 + bob, 22 + Math.sin(time * 8) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawPropShape(ctx, prop.kind, prop.x, prop.y - prop.z + bob, prop.rot || 0);
  }

  function drawProjectile(ctx, p, time) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;

    if (p.kind === 'bullet') {
      // Glowing AK tracer bullet fired by Palipa / Felicia Smoke!
      ctx.translate(p.x, p.y - p.z);
      ctx.shadowColor = '#ffaa22';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ffe878';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'mic_wave') {
      // Profesor Ghibli's glowing sonic mic wave!
      ctx.translate(p.x, p.y - p.z);
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      ctx.strokeStyle = '#38d9ff';
      ctx.shadowColor = '#38d9ff';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 26, -0.9, 0.9);
      ctx.stroke();
      ctx.strokeStyle = '#53fc18';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-8, 0, 16, -0.8, 0.8);
      ctx.stroke();
    } else if (p.kind === 'thrown_chair') {
      drawPropShape(ctx, 'chair', p.x, p.y - p.z, time * 10);
    } else if (p.kind === 'ghibli_orb') {
      ctx.translate(p.x, p.y - p.z);
      ctx.shadowColor = '#7cf7a6';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#a8ffcf';
      ctx.beginPath();
      ctx.arc(0, 0, 13 + Math.sin(time * 18) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'spit') {
      ctx.translate(p.x, p.y - p.z);
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      ctx.fillStyle = '#d9ff80';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'booger') {
      ctx.translate(p.x, p.y - p.z);
      ctx.rotate(time * 12);
      ctx.fillStyle = '#9be82a';
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.arc(7, -4, 7, 0, Math.PI * 2);
      ctx.arc(-6, 5, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'burp') {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y - p.z);
      ctx.scale(p.facing, 1);
      const r = 24 + (1 - alpha) * 95;
      ctx.fillStyle = 'rgba(130, 230, 45, 0.45)';
      ctx.strokeStyle = '#53fc18';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, -0.58, 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'fart') {
      const alpha = Math.min(1, p.life / 0.5) * 0.78;
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y - p.z);
      const pulse = 1 + Math.sin(time * 10) * 0.08;
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#7ed929';
      ctx.strokeStyle = '#2d5710';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-18, 4, 24, 0, Math.PI * 2);
      ctx.arc(16, 6, 22, 0, Math.PI * 2);
      ctx.arc(0, -14, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1d3a08';
      ctx.font = '900 18px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('☣', 0, 2);
    } else if (p.kind === 'puke') {
      const alpha = Math.min(1, p.life / 0.25);
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y - p.z);
      ctx.scale(p.facing, 1);
      const len = 240;
      const wobble = Math.sin(time * 36) * 8;
      ctx.fillStyle = '#6fe82e';
      ctx.strokeStyle = '#204d0c';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.quadraticCurveTo(len * 0.5, -24 + wobble, len, -30);
      ctx.lineTo(len, 30);
      ctx.quadraticCurveTo(len * 0.5, 24 - wobble, 0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStarburst(ctx, fx) {
    const progress = 1 - fx.life / fx.maxLife;
    const scale = 0.65 + progress * 0.65;
    ctx.save();
    ctx.translate(fx.x, fx.y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.max(0, 1 - progress * 0.85);
    ctx.fillStyle = fx.color || '#ffe138';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    const spikes = 9;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? 28 : 13;
      const a = (i * Math.PI) / spikes;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawHoboPortrait(ctx, x, y, hpRatio, hurtFlash, expressionKey) {
    const hs = window.HoboGame.HeroSprites;
    const faceKey = expressionKey || (hurtFlash || hpRatio < 0.32 ? 'face_hurt' : 'face_normal');
    const face = hs && hs[faceKey] && hs[faceKey].img && hs[faceKey].img.complete && hs[faceKey].img.naturalWidth > 0
      ? hs[faceKey]
      : null;

    ctx.save();
    ctx.translate(x, y);
    const bgMap = {
      face_normal: '#261e38',
      face_angry: '#a62626',
      face_hurt: '#c72c3b',
      face_burp: '#49991f',
      face_smug: '#5e961a',
      face_ultimate: '#38a614'
    };
    ctx.fillStyle = hurtFlash ? '#ff4433' : (bgMap[faceKey] || '#261e38');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();

    if (face) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 29.5, 0, Math.PI * 2);
      ctx.clip();
      const scale = 64 / face.h;
      const dw = face.w * scale;
      const dh = face.h * scale;
      ctx.drawImage(face.img, -dw / 2, -dh / 2 + 4, dw, dh);
      ctx.restore();
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawReactionCutIn(ctx, cutIn, time) {
    if (!cutIn) return;
    const hs = window.HoboGame.HeroSprites;
    const face = hs && hs[cutIn.faceKey] && hs[cutIn.faceKey].img && hs[cutIn.faceKey].img.complete
      ? hs[cutIn.faceKey]
      : null;
    if (!face) return;

    const progress = 1 - cutIn.timer / cutIn.maxTimer;
    let slide = 1;
    if (progress < 0.16) slide = progress / 0.16;
    else if (progress > 0.82) slide = (1 - progress) / 0.18;
    slide = Math.max(0, Math.min(1, slide));

    ctx.save();
    const x = -170 + slide * 188;
    const y = 374;
    ctx.translate(x, y);
    ctx.rotate(-0.04);

    ctx.fillStyle = cutIn.bg || '#72c928';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.fillRect(0, 0, 152, 140);
    ctx.strokeRect(0, 0, 152, 140);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(152, 0);
    ctx.lineTo(152, 34);
    ctx.lineTo(0, 56);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.rect(3, 3, 146, 108);
    ctx.clip();
    const sc = 114 / face.h;
    const dw = face.w * sc;
    const dh = face.h * sc;
    const jiggle = Math.sin(time * 36) * 2;
    ctx.drawImage(face.img, 76 - dw / 2 + jiggle, 114 - dh, dw, dh);
    ctx.restore();

    ctx.fillStyle = '#140e21';
    ctx.fillRect(0, 110, 152, 30);
    ctx.strokeRect(0, 110, 152, 30);
    ctx.fillStyle = '#ffdf4d';
    ctx.font = '900 16px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cutIn.label, 76, 131);
    ctx.restore();
  }

  window.HoboGame.Sprites = {
    drawCharacter,
    drawProp,
    drawProjectile,
    drawStarburst,
    drawHoboPortrait,
    drawReactionCutIn
  };
})();
