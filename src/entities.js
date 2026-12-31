(function () {
  window.HoboGame = window.HoboGame || {};

  const ENEMY_SPECS = {
    dummy: {
      name: 'Muñeco de Práctica',
      hp: 9999,
      speed: 85,
      damage: 4,
      range: 68,
      attackCd: 2.2,
      score: 0,
      dropChance: 0
    },
    street_thug: {
      name: 'Pandillero Vice',
      hp: 58,
      speed: 158,
      damage: 10,
      range: 62,
      attackCd: 1.0,
      score: 140,
      dropChance: 0.22
    },
    night_cop: {
      name: 'Guardia Nocturno',
      hp: 76,
      speed: 146,
      damage: 12,
      range: 70,
      attackCd: 1.02,
      score: 200,
      dropChance: 0.34,
      preferDrop: 'donut'
    },
    punk: {
      name: 'Punker Neón',
      hp: 74,
      speed: 188,
      damage: 13,
      range: 66,
      attackCd: 0.88,
      score: 230,
      dropChance: 0.25
    },
    bouncer: {
      name: 'Segurata VIP',
      hp: 108,
      speed: 132,
      damage: 16,
      range: 72,
      attackCd: 1.15,
      score: 300,
      dropChance: 0.36,
      preferDrop: 'burger'
    },
    brawler: {
      name: 'Matón Pesado',
      hp: 138,
      speed: 114,
      damage: 20,
      range: 76,
      attackCd: 1.32,
      score: 360,
      dropChance: 0.45,
      preferDrop: 'burger'
    },
    riot: {
      name: 'Blindado Vice',
      hp: 108,
      shieldHp: 46,
      speed: 124,
      damage: 16,
      range: 72,
      attackCd: 1.15,
      score: 400,
      dropChance: 0.4
    },
    gamer_troll: {
      name: 'Troll del Chat',
      hp: 82,
      speed: 175,
      damage: 14,
      range: 68,
      attackCd: 0.92,
      score: 260,
      dropChance: 0.3,
      preferDrop: 'pizza'
    },
    // 3 UNIQUE ILLUSTRATED BOSSES!
    boss_palipa: {
      name: 'PALIPA',
      hp: 420,
      speed: 154,
      damage: 20,
      range: 92,
      attackCd: 1.15,
      score: 3000,
      dropChance: 0,
      isBoss: true
    },
    boss_felicia: {
      name: 'FELICIA SMOKE',
      hp: 470,
      speed: 178,
      damage: 22,
      range: 90,
      attackCd: 1.05,
      score: 4000,
      dropChance: 0,
      isBoss: true
    },
    boss_ghibli: {
      name: 'PROFESOR GHIBLI',
      hp: 540,
      speed: 150,
      damage: 24,
      range: 96,
      attackCd: 1.12,
      score: 5500,
      dropChance: 0,
      isBoss: true
    }
  };

  function createPlayer(diffConfig) {
    return {
      id: 'player',
      type: 'hobo',
      x: 135,
      y: 398,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: 1,
      hp: diffConfig.playerHp,
      maxHp: diffConfig.playerHp,
      hype: 0,
      maxHype: 100,
      hypeTimer: 0,
      dashTimer: 0,
      dashCd: 0,
      state: 'sleep', // sleep | idle | attack | combo | hurt | knockback | down | dead | victory
      stateTimer: 0,
      attackType: null,
      attackDur: 0.24,
      attackProgress: 0,
      attackHitDone: false,
      activeCombo: null,
      comboHitDone: false,
      punchStep: 0,
      isRunning: false,
      heldProp: null,
      grabbedEnemy: null,
      invulnTimer: 0,
      hitFlash: 0,
      animOffset: 0
    };
  }

  function createEnemy(type, x, y, diffConfig) {
    const spec = ENEMY_SPECS[type] || ENEMY_SPECS.night_cop;
    const maxHp = type === 'dummy' ? spec.hp : Math.round(spec.hp * diffConfig.enemyHpMult);
    return {
      id: 'e_' + Math.random().toString(36).slice(2, 9),
      type,
      name: spec.name,
      isBoss: !!spec.isBoss,
      x,
      y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: -1,
      hp: maxHp,
      maxHp,
      shieldHp: spec.shieldHp || 0,
      speed: spec.speed * (0.94 + Math.random() * 0.12),
      damage: Math.round(spec.damage * diffConfig.enemyDmgMult),
      range: spec.range,
      attackCd: spec.attackCd / diffConfig.enemyAggro,
      score: spec.score,
      dropChance: spec.dropChance,
      preferDrop: spec.preferDrop || null,
      state: 'idle',
      stateTimer: 0,
      stunTimer: 0,
      repeatHitCount: 0,
      telegraphTimer: 0,
      pendingBossMove: null,
      attackCooldown: 0.5 + Math.random() * 0.5,
      attackType: null,
      attackDur: 0.36,
      attackProgress: 0,
      attackHitDone: false,
      invulnTimer: 0,
      hitFlash: 0,
      deadTimer: 0,
      animOffset: Math.random() * 6.28,
      bossSpecialCd: 2.8,
      bossSummon1: false,
      bossSummon2: false
    };
  }

  function createProp(kind, x, y) {
    const specs = {
      trashcan: { dmg: 34, knockback: 450, durable: 2, sound: 'trash' },
      bottle: { dmg: 26, knockback: 310, durable: 1, sound: 'glass' },
      crate: { dmg: 32, knockback: 400, durable: 1, sound: 'wood', mayDropFood: true },
      chair: { dmg: 38, knockback: 470, durable: 2, sound: 'wood', mayDropFood: false },
      cone: { dmg: 22, knockback: 290, durable: 2, sound: 'trash' }
    };
    const s = specs[kind] || specs.trashcan;
    return {
      id: 'p_' + Math.random().toString(36).slice(2, 9),
      kind,
      isFood: false,
      x,
      y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rot: 0,
      thrown: false,
      thrownBy: null,
      dmg: s.dmg,
      knockback: s.knockback,
      durable: s.durable,
      sound: s.sound,
      mayDropFood: !!s.mayDropFood,
      hitIds: new Set()
    };
  }

  function createFood(kind, x, y) {
    const healMap = { donut: 26, pizza: 34, burger: 46 };
    return {
      id: 'f_' + Math.random().toString(36).slice(2, 9),
      kind: kind || 'burger',
      isFood: true,
      heal: healMap[kind] || 32,
      x,
      y,
      z: 24,
      vx: (Math.random() - 0.5) * 60,
      vy: 0,
      vz: 260,
      rot: 0,
      thrown: false
    };
  }

  function buildPropsForLevel(levelDef) {
    if (!levelDef || !levelDef.props) return [];
    return levelDef.props.map((p) => createProp(p.kind, p.x, p.y));
  }

  window.HoboGame.Entities = {
    createPlayer,
    createEnemy,
    createProp,
    createFood,
    buildPropsForLevel
  };
})();
