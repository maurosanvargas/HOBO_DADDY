(function () {
  window.HoboGame = window.HoboGame || {};

  window.HoboGame.CONST = {
    WIDTH: 960,
    HEIGHT: 540,
    WORLD_LENGTH: 4900,

    // Walkable 2.5D sidewalk / street depth band
    LANE_MIN_Y: 315,
    LANE_MAX_Y: 505,
    GRAVITY: 1950,

    // Combat feel
    Z_HIT_TOLERANCE: 42,
    COMBO_WINDOW: 0.72,
    DOUBLE_TAP_WINDOW: 0.27,

    DIFFICULTY: {
      easy: {
        label: 'Fácil',
        playerHp: 180,
        enemyHpMult: 0.8,
        enemyDmgMult: 0.72,
        enemyAggro: 0.82
      },
      normal: {
        label: 'Normal',
        playerHp: 140,
        enemyHpMult: 1.0,
        enemyDmgMult: 1.0,
        enemyAggro: 1.0
      },
      hard: {
        label: 'Difícil',
        playerHp: 115,
        enemyHpMult: 1.28,
        enemyDmgMult: 1.32,
        enemyAggro: 1.22
      }
    },

    // Street zones (visual & encounter pacing)
    ZONES: [
      { id: 0, name: 'EL CALLEJÓN DEL BASURERO', startX: 0, endX: 1050, theme: 'alley' },
      { id: 1, name: 'AVENIDA COMERCIAL', startX: 1050, endX: 2100, theme: 'shops' },
      { id: 2, name: 'PLAZA DEL PARQUE', startX: 2100, endX: 3100, theme: 'park' },
      { id: 3, name: 'FRENTE A LA COMISARÍA', startX: 3100, endX: 4050, theme: 'precinct' },
      { id: 4, name: 'BARRICADA POLICIAL — ¡JEFE!', startX: 4050, endX: 4900, theme: 'boss' }
    ],

    // Wave encounters locked by camera X
    ENCOUNTERS: [
      {
        id: 'enc_alley_1',
        triggerX: 260,
        lockX: 0,
        unlockComboAfter: 'spit',
        waves: [
          [{ type: 'cop', side: 'right', y: 405 }]
        ]
      },
      {
        id: 'enc_alley_2',
        triggerX: 690,
        lockX: 430,
        unlockComboAfter: 'burp',
        waves: [
          [
            { type: 'civilian', side: 'right', y: 365 },
            { type: 'cop', side: 'right', y: 455 }
          ],
          [
            { type: 'punk', side: 'left', y: 410 },
            { type: 'civilian', side: 'right', y: 390 }
          ]
        ]
      },
      {
        id: 'enc_shops_1',
        triggerX: 1450,
        lockX: 1180,
        unlockComboAfter: 'fart',
        waves: [
          [
            { type: 'punk', side: 'right', y: 375 },
            { type: 'civilian', side: 'left', y: 455 },
            { type: 'cop', side: 'right', y: 465 }
          ],
          [
            { type: 'brawler', side: 'right', y: 415 },
            { type: 'punk', side: 'left', y: 365 }
          ]
        ]
      },
      {
        id: 'enc_shops_2',
        triggerX: 1960,
        lockX: 1680,
        unlockComboAfter: 'booger',
        waves: [
          [
            { type: 'cop', side: 'right', y: 360 },
            { type: 'cop', side: 'left', y: 460 },
            { type: 'punk', side: 'right', y: 430 }
          ],
          [
            { type: 'brawler', side: 'left', y: 400 },
            { type: 'riot', side: 'right', y: 430 }
          ]
        ]
      },
      {
        id: 'enc_park_1',
        triggerX: 2660,
        lockX: 2350,
        unlockComboAfter: 'belly',
        waves: [
          [
            { type: 'civilian', side: 'right', y: 360 },
            { type: 'punk', side: 'right', y: 440 },
            { type: 'brawler', side: 'left', y: 405 }
          ],
          [
            { type: 'riot', side: 'right', y: 380 },
            { type: 'cop', side: 'left', y: 455 },
            { type: 'punk', side: 'right', y: 465 }
          ]
        ]
      },
      {
        id: 'enc_precinct_1',
        triggerX: 3560,
        lockX: 3250,
        unlockComboAfter: 'puke',
        waves: [
          [
            { type: 'cop', side: 'right', y: 355 },
            { type: 'riot', side: 'right', y: 420 },
            { type: 'cop', side: 'left', y: 465 }
          ],
          [
            { type: 'riot', side: 'left', y: 390 },
            { type: 'brawler', side: 'right', y: 450 },
            { type: 'riot', side: 'right', y: 360 }
          ]
        ]
      },
      {
        id: 'enc_boss',
        triggerX: 4260,
        lockX: 3940,
        isBoss: true,
        waves: [
          [
            { type: 'boss', side: 'right', y: 415 },
            { type: 'cop', side: 'left', y: 365 }
          ]
        ]
      }
    ]
  };
})();
