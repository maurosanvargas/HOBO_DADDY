(function () {
  window.HoboGame = window.HoboGame || {};

  const ENEMY_SPECS = {
    civilian: {
      name: 'Oficinista',
      hp: 48,
      speed: 155,
      damage: 8,
      range: 56,
      attackCd: 1.05,
      score: 120,
      dropChance: 0.18
    },
    cop: {
      name: 'Policía',
      hp: 74,
      speed: 145,
      damage: 12,
      range: 68,
      attackCd: 1.0,
      score: 200,
      dropChance: 0.34,
      preferDrop: 'donut'
    },
    punk: {
      name: 'Punker',
      hp: 70,
      speed: 185,
      damage: 13,
      range: 66,
      attackCd: 0.88,
      score: 220,
      dropChance: 0.25
    },
    brawler: {
      name: 'Matón',
      hp: 135,
      speed: 112,
      damage: 20,
      range: 74,
      attackCd: 1.35,
      score: 360,
      dropChance: 0.45,
      preferDrop: 'burger'
    },
    riot: {
      name: 'Antidisturbios',
      hp: 105,
      shieldHp: 45,
      speed: 124,
      damage: 16,
      range: 72,
      attackCd: 1.15,
      score: 400,
      dropChance: 0.4
    },
    boss: {
      name: 'COMISARIO BIGOTES',
      hp: 430,
      speed: 148,
      damage: 22,
      range: 92,
      attackCd: 1.15,
      score: 2500,
      dropChance: 0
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
      state: 'sleep', // sleep | idle | attack | combo | hurt | knockback | down | dead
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
      invulnTimer: 0,
      hitFlash: 0,
      animOffset: 0
    };
  }

  function createEnemy(type, x, y, diffConfig) {
    const spec = ENEMY_SPECS[type] || ENEMY_SPECS.cop;
    const maxHp = Math.round(spec.hp * diffConfig.enemyHpMult);
    return {
      id: 'e_' + Math.random().toString(36).slice(2, 9),
      type,
      name: spec.name,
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
      aiTimer: 0.3 + Math.random() * 0.5,
      attackCooldown: 0.5 + Math.random() * 0.5,
      attackType: null,
      attackDur: 0.34,
      attackProgress: 0,
      attackHitDone: false,
      invulnTimer: 0,
      hitFlash: 0,
      deadTimer: 0,
      animOffset: Math.random() * 6.28,
      // Boss helpers
      bossPhase: 0,
      bossSpecialCd: 3.4,
      bossSummon1: false,
      bossSummon2: false
    };
  }

  function createProp(kind, x, y) {
    const specs = {
      trashcan: { dmg: 34, knockback: 450, durable: 2, sound: 'trash' },
      bottle: { dmg: 26, knockback: 310, durable: 1, sound: 'glass' },
      crate: { dmg: 32, knockback: 400, durable: 1, sound: 'wood', mayDropFood: true },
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

  function buildInitialStreetProps() {
    return [
      createProp('trashcan', 310, 355),
      createProp('bottle', 520, 445),
      createProp('crate', 820, 370),
      createProp('trashcan', 1290, 355),
      createProp('bottle', 1520, 460),
      createProp('crate', 1780, 365),
      createProp('cone', 2020, 450),
      createProp('trashcan', 2460, 355),
      createProp('crate', 2740, 430),
      createProp('bottle', 2980, 380),
      createProp('cone', 3360, 455),
      createProp('trashcan', 3620, 355),
      createProp('crate', 3850, 425),
      createProp('trashcan', 4220, 355),
      createProp('crate', 4510, 465)
    ];
  }

  window.HoboGame.Entities = {
    createPlayer,
    createEnemy,
    createProp,
    createFood,
    buildInitialStreetProps
  };
})();
