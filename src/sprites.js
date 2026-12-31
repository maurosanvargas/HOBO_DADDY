(function () {
  window.HoboGame = window.HoboGame || {};

  const INK = '#14100d';

  function drawLimb(ctx, x1, y1, x2, y2, width, color) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = width + 6;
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

  function getCharStyle(type) {
    switch (type) {
      case 'hobo':
        return {
          scale: 1.04,
          torsoW: 34,
          torsoH: 42,
          skin: '#f2c19c',
          shirt: '#696244',
          shirtDetail: '#877d56',
          pants: '#4d483e',
          shoeA: '#3b2b20',
          shoeB: '#d9d0be', // mismatched sock/shoe!
          hair: '#5c3c24',
          beard: '#634128'
        };
      case 'cop':
        return {
          scale: 1.02,
          torsoW: 34,
          torsoH: 42,
          skin: '#f2c4a0',
          shirt: '#2a4a7a',
          shirtDetail: '#ffd147',
          pants: '#1b2b45',
          shoeA: '#17171a',
          shoeB: '#17171a',
          hat: 'cop'
        };
      case 'civilian':
        return {
          scale: 0.96,
          torsoW: 28,
          torsoH: 40,
          skin: '#f5ccb0',
          shirt: '#f0ece1',
          shirtDetail: '#d43628', // tie
          pants: '#4c525e',
          shoeA: '#3d281c',
          shoeB: '#3d281c',
          hair: '#4a3525',
          glasses: true
        };
      case 'punk':
        return {
          scale: 1.0,
          torsoW: 30,
          torsoH: 40,
          skin: '#ecc0a1',
          shirt: '#2b262b',
          shirtDetail: '#c4327e',
          pants: '#2c4a73',
          shoeA: '#1f1d1f',
          shoeB: '#1f1d1f',
          mohawk: '#e82c8b'
        };
      case 'brawler':
        return {
          scale: 1.2,
          torsoW: 42,
          torsoH: 46,
          skin: '#e0ad86',
          shirt: '#b8b4aa',
          shirtDetail: '#7a756c',
          pants: '#3a4254',
          shoeA: '#29201a',
          shoeB: '#29201a',
          beanie: '#8c2a22'
        };
      case 'riot':
        return {
          scale: 1.1,
          torsoW: 38,
          torsoH: 44,
          skin: '#e8bc99',
          shirt: '#252e3d',
          shirtDetail: '#495a75',
          pants: '#1c222d',
          shoeA: '#111214',
          shoeB: '#111214',
          helmet: true
        };
      case 'boss':
        return {
          scale: 1.36,
          torsoW: 44,
          torsoH: 48,
          skin: '#eab994',
          shirt: '#1d3661',
          shirtDetail: '#ffcb38',
          pants: '#13203b',
          shoeA: '#121215',
          shoeB: '#121215',
          hat: 'boss'
        };
      default:
        return getCharStyle('civilian');
    }
  }

  function drawHeroSprite(ctx, c, time) {
    const hs = window.HoboGame.HeroSprites;
    if (!hs || !hs.idle || !hs.idle.img || !hs.idle.img.complete) return false;

    // Ground shadow
    const shadowScale = Math.max(0.45, 1 - c.z / 260);
    const isLying = c.state === 'sleep' || c.state === 'down' || c.state === 'dead';
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(
      c.x,
      c.y + 4,
      (isLying ? 56 : 32) * shadowScale,
      (isLying ? 12 : 11) * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    // Invulnerability blink
    if (c.invulnTimer > 0 && Math.floor(time * 22) % 2 === 0 && c.state !== 'sleep') {
      return true;
    }

    // Select sprite frame & Flash kinetic transforms
    let frameKey = 'idle';
    let scale = 0.80;
    let offsetX = 0;
    let offsetY = 4;
    let rot = 0;
    let sx = 1;
    let sy = 1;

    const moving = Math.abs(c.vx) > 10 || Math.abs(c.vy) > 10;

    if (c.state === 'sleep') {
      frameKey = 'sleep';
      scale = 0.72;
      offsetY = 8;
    } else if (c.state === 'down' || c.state === 'dead') {
      frameKey = 'sleep';
      scale = 0.72;
      offsetY = 8;
    } else if (c.state === 'hurt' || c.state === 'knockback') {
      frameKey = 'hurt';
      if (c.state === 'knockback') rot = -0.22;
    } else if (c.state === 'combo') {
      if (c.activeCombo === 'spit' || c.activeCombo === 'burp') {
        frameKey = 'burp';
        const p = Math.sin(Math.min(1, (c.attackProgress || 0) * 1.6) * Math.PI);
        sx = 1 + p * 0.08;
        sy = 1 - p * 0.04;
      } else if (c.activeCombo === 'booger') {
        frameKey = 'booger';
      } else if (c.activeCombo === 'fart') {
        frameKey = 'fart';
        const p = Math.sin(Math.min(1, (c.attackProgress || 0) * 1.5) * Math.PI);
        sy = 1 - p * 0.05;
        sx = 1 + p * 0.05;
      } else if (c.activeCombo === 'belly') {
        frameKey = 'belly';
        scale = 0.78;
        offsetY = -12;
      } else if (c.activeCombo === 'puke') {
        frameKey = 'puke';
        const shake = Math.sin(time * 42) * 0.03;
        sx = 1 + shake;
        sy = 1 - shake;
      }
    } else if (c.state === 'attack') {
      const p = c.attackProgress || 0;
      const lunge = Math.sin(Math.min(1, p * 1.45) * Math.PI);
      if (c.attackType === 'kick' || c.attackType === 'jump_kick' || c.attackType === 'dash_kick') {
        frameKey = 'kick';
        offsetX = lunge * 12;
        sx = 1 + lunge * 0.06;
      } else {
        frameKey = 'punch';
        offsetX = lunge * (c.attackType === 'heavy' ? 18 : 10);
        sx = 1 + lunge * (c.attackType === 'heavy' ? 0.12 : 0.05);
        if (c.attackType === 'punch2') rot = 0.05 * lunge;
      }
    } else if (c.z > 6) {
      frameKey = 'walk';
      rot = -0.06;
    } else if (moving) {
      const freq = c.isRunning ? 15 : 10;
      const cycle = Math.sin(time * freq);
      frameKey = cycle >= 0 ? 'walk' : 'idle';
      offsetY = 4 - Math.abs(cycle) * (c.isRunning ? 8 : 4);
      rot = c.isRunning ? 0.10 : 0.03;
      sy = 1 + Math.abs(cycle) * 0.03;
      sx = 1 - Math.abs(cycle) * 0.02;
    } else {
      // Smooth Flash idle breathing
      const breath = Math.sin(time * 4.5);
      sy = 1 + breath * 0.022;
      sx = 1 - breath * 0.014;
    }

    const sprite = hs[frameKey] || hs.idle;
    const drawW = sprite.w * scale;
    const drawH = sprite.h * scale;

    ctx.save();
    ctx.translate(c.x, c.y - c.z + offsetY);
    ctx.scale(c.facing, 1);
    ctx.translate(offsetX, 0);
    if (rot !== 0) ctx.rotate(rot);
    ctx.scale(sx, sy);

    if (c.hitFlash > 0) {
      ctx.filter = 'brightness(2.3) saturate(1.4)';
    }
    ctx.drawImage(sprite.img, -drawW / 2, -drawH, drawW, drawH);
    ctx.filter = 'none';

    // Held prop overhead
    if (c.heldProp) {
      ctx.save();
      ctx.translate(4, -drawH - 6);
      drawPropShape(ctx, c.heldProp.kind, 0, 0, 0);
      ctx.restore();
    }

    ctx.restore();

    // Dream cloud: Big dreaming of Felicia Smoke + Zzz!
    if (c.state === 'sleep') {
      ctx.save();
      const bob = Math.sin(time * 3.2) * 3.5;
      const dx = c.x - 6;
      const dy = c.y - 118 + bob;

      // Trailing thought dots
      ctx.fillStyle = '#fff9f2';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      [
        { x: c.x + 14, y: c.y - 52, r: 5 },
        { x: c.x + 4, y: c.y - 70, r: 7.5 }
      ].forEach((dot) => {
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Fluffy cartoon dream cloud (wide enough for ♥ FELICIA SMOKE ♥)
      ctx.beginPath();
      ctx.arc(dx - 54, dy + 2, 24, 0, Math.PI * 2);
      ctx.arc(dx - 24, dy - 14, 28, 0, Math.PI * 2);
      ctx.arc(dx + 16, dy - 14, 28, 0, Math.PI * 2);
      ctx.arc(dx + 50, dy + 2, 24, 0, Math.PI * 2);
      ctx.arc(dx + 22, dy + 16, 24, 0, Math.PI * 2);
      ctx.arc(dx - 20, dy + 16, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Fill interior cleanly over overlapping arcs
      ctx.beginPath();
      ctx.ellipse(dx - 2, dy + 2, 68, 25, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dream text: Felicia Smoke + pulsing heart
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
      // Dizzy cartoon stars when downed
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

  function drawCharacter(ctx, c, time) {
    if (c.type === 'hobo' && drawHeroSprite(ctx, c, time)) {
      return;
    }
    const style = getCharStyle(c.type);
    const scale = style.scale;

    // Ground shadow
    const shadowScale = Math.max(0.45, 1 - c.z / 260);
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 4, 28 * scale * shadowScale, 10 * scale * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Blinking when invulnerable (after knockdown)
    if (c.invulnTimer > 0 && Math.floor(time * 22) % 2 === 0 && c.state !== 'sleep') {
      return;
    }

    ctx.save();
    ctx.translate(c.x, c.y - c.z);
    ctx.scale(c.facing * scale, scale);

    // Flash white briefly when hit
    const isHitFlash = c.hitFlash > 0;

    // Sleeping pose (Hobo intro!)
    if (c.state === 'sleep') {
      ctx.save();
      ctx.rotate(-Math.PI / 2);
      ctx.translate(-12, 6);
      drawRigPose(ctx, c, style, time, true, false);
      ctx.restore();

      // Floating "Zzz"
      ctx.scale(c.facing / scale, 1 / scale);
      ctx.font = '900 20px Impact, sans-serif';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      const zOff = (time * 24) % 28;
      ctx.strokeText('Zzz...', 18, -32 - zOff);
      ctx.fillStyle = '#fff9d6';
      ctx.fillText('Zzz...', 18, -32 - zOff);
      ctx.restore();
      return;
    }

    // Knockdown / lying flat pose
    if (c.state === 'down' || c.state === 'dead') {
      ctx.save();
      ctx.translate(0, -10);
      ctx.rotate(-Math.PI / 2 + 0.08);
      drawRigPose(ctx, c, style, time, false, isHitFlash);
      ctx.restore();

      // Dizzy cartoon stars when downed
      if (c.state === 'down') {
        for (let i = 0; i < 3; i++) {
          const a = time * 6 + (i * Math.PI * 2) / 3;
          const sx = -32 + Math.cos(a) * 16;
          const sy = -30 + Math.sin(a) * 6;
          ctx.fillStyle = '#ffe03b';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(sx, sy, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }

    // Air knocked back tilt
    if (c.state === 'knockback') {
      ctx.rotate(-0.42);
    } else if (c.state === 'combo' && c.activeCombo === 'belly') {
      // Flying belly flop horizontal dive!
      ctx.translate(0, -28);
      ctx.rotate(1.18);
    } else if (c.state === 'combo' && c.activeCombo === 'fart') {
      ctx.rotate(0.28);
    } else if (c.isRunning && (Math.abs(c.vx) > 20 || Math.abs(c.vy) > 20)) {
      ctx.rotate(0.14);
    }

    drawRigPose(ctx, c, style, time, false, isHitFlash);

    // Held prop overhead
    if (c.heldProp) {
      ctx.save();
      ctx.translate(6, -112);
      drawPropShape(ctx, c.heldProp.kind, 0, 0, 0);
      ctx.restore();
    }

    // Riot shield if riot cop & shield intact
    if (c.type === 'riot' && c.shieldHp > 0) {
      ctx.save();
      ctx.translate(24, -48);
      ctx.fillStyle = '#202938';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillRect(-7, -28, 16, 62);
      ctx.strokeRect(-7, -28, 16, 62);
      // Visor slit
      ctx.fillStyle = '#8ad3f0';
      ctx.fillRect(-4, -18, 10, 14);
      ctx.strokeRect(-4, -18, 10, 14);
      ctx.restore();
    }

    ctx.restore();

    // Enemy mini health bar above head if damaged (non-boss)
    if (c.type !== 'hobo' && c.type !== 'boss' && c.hp < c.maxHp && c.hp > 0) {
      const bw = 46;
      const bh = 7;
      const bx = c.x - bw / 2;
      const by = c.y - c.z - 108 * scale;
      ctx.fillStyle = '#181412';
      ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      ctx.fillStyle = '#d93425';
      ctx.fillRect(bx, by, bw * Math.max(0, c.hp / c.maxHp), bh);
    }
  }

  function drawRigPose(ctx, c, style, time, isSleeping, isHitFlash) {
    const moving = Math.abs(c.vx) > 10 || Math.abs(c.vy) > 10;
    const walkFreq = c.isRunning ? 15 : 10;
    const walkSwing = moving && c.z === 0 ? Math.sin(time * walkFreq) : 0;
    const idleBob = isSleeping ? 0 : Math.sin(time * 4.5 + (c.animOffset || 0)) * 2.2;

    const hipY = -30 + Math.abs(walkSwing) * -3;
    const shoulderY = hipY - style.torsoH + idleBob;

    // Default limb endpoints
    let lFootX = -8 - walkSwing * 16;
    let lFootY = -2;
    let rFootX = 8 + walkSwing * 16;
    let rFootY = -2;

    let bHandX = -14 + walkSwing * 12;
    let bHandY = shoulderY + 26;
    let fHandX = 18 - walkSwing * 12;
    let fHandY = shoulderY + 24;

    // Combat pose overrides
    const atk = c.attackType;
    const p = c.attackProgress || 0;
    const extend = Math.sin(Math.min(1, p * 1.4) * Math.PI);

    if (c.z > 4 && c.state !== 'attack') {
      lFootX = -12; lFootY = -12;
      rFootX = 14; rFootY = -16;
      bHandX = -20; bHandY = shoulderY + 8;
      fHandX = 22; fHandY = shoulderY + 4;
    }

    if (c.heldProp) {
      bHandX = -4; bHandY = shoulderY - 30;
      fHandX = 14; fHandY = shoulderY - 30;
    } else if (c.state === 'attack') {
      if (atk === 'punch1' || atk === 'enemy_punch' || atk === 'baton') {
        fHandX = 18 + extend * 38;
        fHandY = shoulderY + 8;
        bHandX = -18;
        bHandY = shoulderY + 18;
      } else if (atk === 'punch2' || atk === 'heavy') {
        bHandX = 20 + extend * 42;
        bHandY = shoulderY + 4;
        fHandX = -12;
        fHandY = shoulderY + 22;
      } else if (atk === 'kick' || atk === 'jump_kick' || atk === 'dash_kick') {
        rFootX = 12 + extend * 44;
        rFootY = hipY - 8 - extend * 6;
        bHandX = -22;
        bHandY = shoulderY + 12;
        fHandX = 12;
        fHandY = shoulderY + 6;
      } else if (atk === 'boss_slam') {
        fHandX = 28;
        fHandY = shoulderY + (p < 0.45 ? -36 : 36);
        bHandX = 18;
        bHandY = shoulderY + (p < 0.45 ? -36 : 36);
      }
    } else if (c.state === 'combo') {
      if (c.activeCombo === 'spit' || c.activeCombo === 'burp' || c.activeCombo === 'puke') {
        fHandX = 10; fHandY = shoulderY + 24;
        bHandX = -16; bHandY = shoulderY + 22;
      } else if (c.activeCombo === 'booger') {
        fHandX = 16 + extend * 26;
        fHandY = shoulderY - 8;
      } else if (c.activeCombo === 'fart') {
        rFootX = -16; rFootY = -12;
        fHandX = 18; fHandY = shoulderY + 16;
      }
    } else if (c.state === 'hurt') {
      bHandX = -22; bHandY = shoulderY - 6;
      fHandX = -6; fHandY = shoulderY - 12;
    }

    const shirtCol = isHitFlash ? '#ffffff' : style.shirt;
    const skinCol = isHitFlash ? '#ffffff' : style.skin;
    const pantsCol = isHitFlash ? '#ffffff' : style.pants;

    // Back arm
    drawLimb(ctx, -6, shoulderY + 6, bHandX, bHandY, 10, skinCol);

    // Back leg + shoe
    drawLimb(ctx, -6, hipY, lFootX, lFootY - 4, 12, pantsCol);
    ctx.fillStyle = style.shoeA;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(lFootX + 5, lFootY, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Front leg + shoe
    drawLimb(ctx, 6, hipY, rFootX, rFootY - 4, 12, pantsCol);
    ctx.fillStyle = style.shoeB;
    ctx.beginPath();
    ctx.ellipse(rFootX + 5, rFootY, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Torso (chunky Flash oval/trapezoid)
    ctx.fillStyle = shirtCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-style.torsoW * 0.48, shoulderY);
    ctx.lineTo(style.torsoW * 0.48, shoulderY);
    ctx.quadraticCurveTo(style.torsoW * 0.62, hipY - 10, style.torsoW * 0.46, hipY + 4);
    ctx.lineTo(-style.torsoW * 0.46, hipY + 4);
    ctx.quadraticCurveTo(-style.torsoW * 0.58, hipY - 10, -style.torsoW * 0.48, shoulderY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Torso character details
    if (!isHitFlash) {
      if (c.type === 'hobo') {
        // Big belly patch & ripped hem!
        ctx.fillStyle = style.shirtDetail;
        ctx.fillRect(-10, shoulderY + 14, 12, 12);
        ctx.strokeRect(-10, shoulderY + 14, 12, 12);
        // Belly button peeking out below ragged shirt
        ctx.fillStyle = style.skin;
        ctx.beginPath();
        ctx.ellipse(6, hipY - 1, 9, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (c.type === 'cop' || c.type === 'boss') {
        // Gold police badge & tie
        ctx.fillStyle = '#142038';
        ctx.fillRect(-2, shoulderY + 2, 5, 22);
        ctx.fillStyle = style.shirtDetail;
        ctx.beginPath();
        ctx.arc(9, shoulderY + 13, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Belt
        ctx.fillStyle = '#171515';
        ctx.fillRect(-style.torsoW * 0.46, hipY - 5, style.torsoW * 0.92, 7);
        ctx.fillStyle = '#ffd147';
        ctx.fillRect(2, hipY - 5, 8, 7);
      } else if (c.type === 'civilian') {
        // Red tie
        ctx.fillStyle = style.shirtDetail;
        ctx.beginPath();
        ctx.moveTo(2, shoulderY + 2);
        ctx.lineTo(7, shoulderY + 2);
        ctx.lineTo(9, shoulderY + 26);
        ctx.lineTo(4.5, shoulderY + 32);
        ctx.lineTo(0, shoulderY + 26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (c.type === 'punk') {
        // Studded vest lapel & pink skull stripe
        ctx.fillStyle = style.shirtDetail;
        ctx.fillRect(-4, shoulderY + 8, 12, 18);
        ctx.strokeRect(-4, shoulderY + 8, 12, 18);
      }
    }

    // Head
    const headX = 2;
    const headY = shoulderY - 17;
    ctx.fillStyle = skinCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(headX, headY, 17, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Character-specific Hair / Hats / Faces
    if (c.type === 'hobo') {
      // Wild messy hair spikes
      ctx.fillStyle = style.hair;
      ctx.beginPath();
      ctx.moveTo(-16, headY - 4);
      ctx.lineTo(-22, headY - 18);
      ctx.lineTo(-10, headY - 16);
      ctx.lineTo(-8, headY - 29);
      ctx.lineTo(2, headY - 20);
      ctx.lineTo(10, headY - 28);
      ctx.lineTo(15, headY - 15);
      ctx.lineTo(21, headY - 16);
      ctx.lineTo(15, headY - 4);
      ctx.quadraticCurveTo(0, headY - 14, -16, headY - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bushy scruffy beard
      ctx.fillStyle = style.beard;
      ctx.beginPath();
      ctx.moveTo(-14, headY + 3);
      ctx.quadraticCurveTo(-18, headY + 21, -4, headY + 23);
      ctx.lineTo(3, headY + 27);
      ctx.lineTo(11, headY + 22);
      ctx.quadraticCurveTo(21, headY + 18, 17, headY + 3);
      ctx.lineTo(6, headY + 7);
      ctx.lineTo(-14, headY + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Red bulbous nose
      ctx.fillStyle = '#e06c62';
      ctx.beginPath();
      ctx.arc(10, headY + 1, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Mouth (open wide when burping/puking/spitting!)
      if (c.state === 'combo' && (c.activeCombo === 'burp' || c.activeCombo === 'puke' || c.activeCombo === 'spit')) {
        ctx.fillStyle = '#5c1414';
        ctx.beginPath();
        ctx.ellipse(12, headY + 10, 8, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Angry cartoon eyes + thick brows
      if (isSleeping) {
        ctx.beginPath();
        ctx.moveTo(2, headY - 4);
        ctx.lineTo(11, headY - 4);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(7, headY - 5, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(8.5, headY - 5, 2, 0, Math.PI * 2);
        ctx.fill();
        // Furrowed angry brow
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(0, headY - 12);
        ctx.lineTo(13, headY - 8);
        ctx.stroke();
      }
    } else if (style.hat === 'cop' || style.hat === 'boss') {
      // Police cap
      ctx.fillStyle = '#1b2f52';
      ctx.beginPath();
      ctx.moveTo(-16, headY - 10);
      ctx.lineTo(-14, headY - 24);
      ctx.lineTo(18, headY - 24);
      ctx.lineTo(18, headY - 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Cap visor
      ctx.fillStyle = '#10141c';
      ctx.fillRect(6, headY - 13, 18, 5);
      ctx.strokeRect(6, headY - 13, 18, 5);
      // Cap badge
      ctx.fillStyle = '#ffd147';
      ctx.beginPath();
      ctx.arc(6, headY - 17, 4, 0, Math.PI * 2);
      ctx.fill();

      // Eyes or Boss aviator sunglasses
      if (style.hat === 'boss') {
        ctx.fillStyle = '#151518';
        ctx.fillRect(1, headY - 9, 15, 7);
        ctx.strokeRect(1, headY - 9, 15, 7);
        ctx.fillStyle = '#ffd54a';
        ctx.fillRect(3, headY - 8, 5, 2);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(8, headY - 5, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(9.5, headY - 5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Mustache (huge handlebar for boss!)
      ctx.fillStyle = style.hat === 'boss' ? '#362316' : '#4a3220';
      ctx.beginPath();
      ctx.moveTo(0, headY + 4);
      ctx.quadraticCurveTo(10, headY + 1, style.hat === 'boss' ? 24 : 18, headY + 8);
      ctx.quadraticCurveTo(10, headY + 10, 0, headY + 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style.mohawk) {
      // Spiky mohawk
      ctx.fillStyle = style.mohawk;
      ctx.beginPath();
      ctx.moveTo(-14, headY - 12);
      ctx.lineTo(-10, headY - 34);
      ctx.lineTo(-2, headY - 22);
      ctx.lineTo(4, headY - 36);
      ctx.lineTo(10, headY - 22);
      ctx.lineTo(17, headY - 30);
      ctx.lineTo(14, headY - 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Angry eye
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(8, headY - 4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(9, headY - 4, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (style.beanie) {
      ctx.fillStyle = style.beanie;
      ctx.beginPath();
      ctx.arc(headX, headY - 7, 17, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Mean brow + eye
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(8, headY - 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(9.5, headY - 2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(1, headY - 9);
      ctx.lineTo(14, headY - 5);
      ctx.stroke();
    } else if (style.helmet) {
      ctx.fillStyle = '#1f2836';
      ctx.beginPath();
      ctx.arc(headX, headY - 2, 19, Math.PI * 0.85, Math.PI * 2.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Visor
      ctx.fillStyle = '#75b9d9';
      ctx.fillRect(2, headY - 10, 16, 10);
      ctx.strokeRect(2, headY - 10, 16, 10);
    } else {
      // Civilian hair & glasses
      ctx.fillStyle = style.hair;
      ctx.beginPath();
      ctx.arc(headX - 2, headY - 8, 16, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(8, headY - 4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(9.5, headY - 4, 1.8, 0, Math.PI * 2);
      ctx.fill();
      // Worried O mouth
      ctx.beginPath();
      ctx.arc(9, headY + 8, 3.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Front arm
    drawLimb(ctx, 4, shoulderY + 7, fHandX, fHandY, 10, skinCol);

    // Weapon in front hand (baton for cop/boss, briefcase for civilian)
    if (!c.heldProp && (c.type === 'cop' || c.type === 'boss')) {
      ctx.save();
      ctx.translate(fHandX, fHandY);
      ctx.rotate(c.state === 'attack' ? 0.35 : -0.75);
      ctx.fillStyle = c.type === 'boss' ? '#253145' : '#1b1a1c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillRect(-3, -28, 7, 32);
      ctx.strokeRect(-3, -28, 7, 32);
      if (c.type === 'boss') {
        // Electric tip glow
        ctx.fillStyle = '#47d4ff';
        ctx.fillRect(-4, -32, 9, 8);
      }
      ctx.restore();
    } else if (!c.heldProp && c.type === 'civilian') {
      ctx.save();
      ctx.translate(fHandX + 2, fHandY + 12);
      ctx.fillStyle = '#5c3c24';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.fillRect(-10, -8, 20, 15);
      ctx.strokeRect(-10, -8, 20, 15);
      ctx.restore();
    }

    // Fist glove/knuckle circle
    ctx.fillStyle = skinCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(fHandX, fHandY, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function drawPropShape(ctx, kind, x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;

    if (kind === 'trashcan') {
      // Classic silver metal trash can!
      ctx.fillStyle = '#9aa3ab';
      ctx.beginPath();
      ctx.moveTo(-16, -34);
      ctx.lineTo(16, -34);
      ctx.lineTo(13, 0);
      ctx.lineTo(-13, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Vertical grooves
      ctx.lineWidth = 2;
      [-7, 0, 7].forEach((gx) => {
        ctx.beginPath();
        ctx.moveTo(gx, -30);
        ctx.lineTo(gx * 0.85, -3);
        ctx.stroke();
      });
      // Lid
      ctx.lineWidth = 3;
      ctx.fillStyle = '#b6bfc7';
      ctx.fillRect(-19, -40, 38, 7);
      ctx.strokeRect(-19, -40, 38, 7);
      ctx.beginPath();
      ctx.arc(0, -40, 6, Math.PI, 0);
      ctx.stroke();
    } else if (kind === 'bottle') {
      // Green glass bottle
      ctx.fillStyle = '#48a842';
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
      ctx.fillStyle = '#e8d9a0';
      ctx.fillRect(-5, -14, 10, 7);
    } else if (kind === 'crate') {
      // Wooden crate
      ctx.fillStyle = '#b88346';
      ctx.fillRect(-20, -38, 40, 38);
      ctx.strokeRect(-20, -38, 40, 38);
      ctx.beginPath();
      ctx.moveTo(-20, -38);
      ctx.lineTo(20, 0);
      ctx.moveTo(20, -38);
      ctx.lineTo(-20, 0);
      ctx.stroke();
    } else if (kind === 'cone') {
      // Orange traffic cone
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
      // Tasty healing burger!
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
      // Cop-dropped pink frosted donut!
      ctx.fillStyle = '#e0a558';
      ctx.beginPath();
      ctx.arc(0, -12, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff6eb4';
      ctx.beginPath();
      ctx.arc(0, -12, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f1a17';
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
    // Shadow
    const s = Math.max(0.45, 1 - prop.z / 240);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(prop.x, prop.y + 3, 18 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gentle hover gleam for food
    const bob = prop.isFood && prop.z === 0 ? Math.sin(time * 6) * 3 : 0;
    if (prop.isFood) {
      ctx.save();
      ctx.fillStyle = 'rgba(160, 255, 110, 0.28)';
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
    ctx.lineWidth = 2.8;

    if (p.kind === 'spit') {
      ctx.translate(p.x, p.y - p.z);
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      ctx.fillStyle = '#d9ff80';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(4, -2, 2.5, 0, Math.PI * 2);
      ctx.fill();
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
      const r = 22 + (1 - alpha) * 95;
      ctx.fillStyle = 'rgba(130, 230, 45, 0.45)';
      ctx.strokeStyle = '#407a14';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, -0.58, 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Soundwave arcs
      ctx.strokeStyle = '#c8ff6e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.65, -0.45, 0.45);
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
      // Cartoon skull or stink spirals inside
      ctx.fillStyle = '#2b520f';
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
      // Cartoon chunks
      ctx.fillStyle = '#d9ff66';
      for (let i = 0; i < 6; i++) {
        const cx = ((time * 420 + i * 42) % (len - 20)) + 14;
        const cy = Math.sin(i * 2.1 + time * 15) * 14;
        ctx.beginPath();
        ctx.arc(cx, cy, 4 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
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
    const face = hs && hs[faceKey] && hs[faceKey].img && hs[faceKey].img.complete ? hs[faceKey] : null;

    ctx.save();
    ctx.translate(x, y);

    // Outer Flash portrait ring
    const bgMap = {
      face_normal: '#3d332b',
      face_angry: '#a62618',
      face_hurt: '#c72c2c',
      face_burp: '#569c22',
      face_smug: '#709e1f',
      face_ultimate: '#3fa816'
    };
    ctx.fillStyle = hurtFlash ? '#ff4433' : (bgMap[faceKey] || '#3d332b');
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

    // Crisp rim outline on top of clipped portrait
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.stroke();

    // Inner subtle gold highlight rim
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.45)';
    ctx.lineWidth = 1.5;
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

    // Comic frame card
    ctx.fillStyle = cutIn.bg || '#72c928';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.fillRect(0, 0, 152, 140);
    ctx.strokeRect(0, 0, 152, 140);

    // Comic speed-stripe accents
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(152, 0);
    ctx.lineTo(152, 34);
    ctx.lineTo(0, 56);
    ctx.closePath();
    ctx.fill();

    // Clipped expressive portrait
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

    // Label bar at bottom of comic cut-in
    ctx.fillStyle = '#181412';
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
