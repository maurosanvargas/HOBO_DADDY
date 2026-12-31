(function () {
  window.HoboGame = window.HoboGame || {};

  // 3 Full Night-Vice Campaign Levels with wider depth lanes, varied zones,
  // registered LED/RGB/Neon lights, mini-waves, and 3 unique illustrated bosses.
  window.HoboGame.LEVELS = [
    // =========================================================================
    // NIVEL 1 — NOCHE VICE (Jefe: PALIPA)
    // =========================================================================
    {
      id: 0,
      key: 'vice_street',
      title: 'NIVEL 1: NOCHE VICE',
      subtitle: 'Callejón 3D · Avenida Kick & Ero-Me · Estacionamiento',
      length: 3950,
      laneMinY: 288,
      laneMaxY: 512,
      music: 'street',
      bossType: 'boss_palipa',
      bossName: 'PALIPA',
      bossDialogue: '¡Tu punta dejará de estar marcada, PALIPA!',
      zones: [
        { name: 'CALLEJÓN DEL BASURERO', startX: 0, endX: 980 },
        { name: 'AVENIDA KICK & ERO-ME', startX: 980, endX: 2420 },
        { name: 'ESTACIONAMIENTO NOCTURNO', startX: 2420, endX: 3950 }
      ],
      lights: [
        // 2010 Warm Yellow LED Streetlamps
        { x: 350, y: 395, lampY: 84, radius: 260, r: 255, g: 206, b: 84, intensity: 1.0, type: 'street_led' },
        { x: 890, y: 395, lampY: 84, radius: 260, r: 255, g: 206, b: 84, intensity: 0.95, type: 'street_led' },
        // Kick Green Neon K on alley/shop transition
        { x: 650, y: 270, radius: 210, r: 83, g: 252, b: 24, intensity: 0.85, type: 'kick_green', pulse: true },
        // Gamer RGB Shop right near a 2010 Yellow LED lamp (tested for safe blend!)
        { x: 1360, y: 330, radius: 280, r: 80, g: 190, b: 255, intensity: 1.0, type: 'gamer_rgb', phase: 0.4 },
        { x: 1520, y: 395, lampY: 84, radius: 260, r: 255, g: 206, b: 84, intensity: 0.95, type: 'street_led' },
        // Pink Ero-Me Neon Heart Sign!
        { x: 1920, y: 275, radius: 270, r: 255, g: 76, b: 165, intensity: 1.0, type: 'neon_pink', flicker: true },
        // Parking lot LED towers
        { x: 2460, y: 395, lampY: 84, radius: 275, r: 255, g: 208, b: 88, intensity: 1.0, type: 'street_led' },
        { x: 3060, y: 395, lampY: 84, radius: 280, r: 255, g: 208, b: 88, intensity: 1.0, type: 'street_led' },
        // Palipa arena fiery glow + Kick glow
        { x: 3420, y: 310, radius: 230, r: 83, g: 252, b: 24, intensity: 0.8, type: 'kick_green', pulse: true },
        { x: 3680, y: 395, lampY: 84, radius: 290, r: 255, g: 195, b: 78, intensity: 1.0, type: 'street_led' }
      ],
      props: [
        { kind: 'trashcan', x: 330, y: 348 },
        { kind: 'bottle', x: 560, y: 458 },
        { kind: 'crate', x: 860, y: 360 },
        { kind: 'trashcan', x: 1260, y: 345 },
        { kind: 'bottle', x: 1580, y: 465 },
        { kind: 'crate', x: 1920, y: 355 },
        { kind: 'cone', x: 2240, y: 470 },
        { kind: 'trashcan', x: 2660, y: 348 },
        { kind: 'crate', x: 2950, y: 445 },
        { kind: 'trashcan', x: 3380, y: 355 },
        { kind: 'crate', x: 3660, y: 475 }
      ],
      encounters: [
        {
          id: 'l1_e1',
          triggerX: 280,
          lockX: 0,
          unlockComboAfter: 'burp',
          waves: [
            [{ type: 'night_cop', side: 'right', y: 405 }]
          ]
        },
        {
          id: 'l1_e2',
          triggerX: 840,
          lockX: 540,
          unlockComboAfter: 'fart',
          waves: [
            [
              { type: 'street_thug', side: 'right', y: 355 },
              { type: 'night_cop', side: 'right', y: 460 }
            ],
            [
              { type: 'punk', side: 'left', y: 410 },
              { type: 'street_thug', side: 'right', y: 385 }
            ]
          ]
        },
        {
          id: 'l1_e3',
          triggerX: 1620,
          lockX: 1280,
          unlockComboAfter: 'booger',
          waves: [
            [
              { type: 'punk', side: 'right', y: 350 },
              { type: 'brawler', side: 'right', y: 445 },
              { type: 'street_thug', side: 'left', y: 410 }
            ]
          ]
        },
        {
          id: 'l1_e4',
          triggerX: 2560,
          lockX: 2200,
          unlockComboAfter: 'belly',
          waves: [
            [
              { type: 'night_cop', side: 'right', y: 345 },
              { type: 'riot', side: 'right', y: 430 },
              { type: 'punk', side: 'left', y: 468 }
            ],
            [
              { type: 'brawler', side: 'left', y: 390 },
              { type: 'night_cop', side: 'right', y: 445 }
            ]
          ]
        },
        {
          id: 'l1_boss',
          triggerX: 3320,
          lockX: 2990,
          isBoss: true,
          waves: [
            [
              { type: 'boss_palipa', side: 'right', y: 415 }
            ]
          ]
        }
      ]
    },

    // =========================================================================
    // NIVEL 2 — DISTRITO NEÓN & CLUB VIP (Jefe: FELICIA SMOKE)
    // =========================================================================
    {
      id: 1,
      key: 'neon_club',
      title: 'NIVEL 2: CLUB ERO-ME VIP',
      subtitle: 'Entrada Neón · Pista & Lounge Amplio · Escenario VIP',
      length: 3950,
      laneMinY: 285,
      laneMaxY: 512,
      music: 'club',
      bossType: 'boss_felicia',
      bossName: 'FELICIA SMOKE',
      bossDialogue: '¡Felicia, tu culito será nuestro! ¡VEN A EROME!',
      zones: [
        { name: 'ENTRADA CLUB ERO-ME', startX: 0, endX: 1080 },
        { name: 'PISTA Y LOUNGE VIP', startX: 1080, endX: 2580 },
        { name: 'ESCENARIO VIP — FELICIA', startX: 2580, endX: 3950 }
      ],
      lights: [
        { x: 260, y: 395, lampY: 84, radius: 265, r: 255, g: 206, b: 84, intensity: 0.95, type: 'street_led' },
        { x: 640, y: 265, radius: 300, r: 255, g: 72, b: 170, intensity: 1.05, type: 'neon_pink', pulse: true },
        { x: 1180, y: 320, radius: 280, r: 64, g: 224, b: 255, intensity: 0.95, type: 'gamer_rgb', phase: 1.2 },
        { x: 1640, y: 280, radius: 290, r: 255, g: 76, b: 165, intensity: 1.0, type: 'neon_pink', flicker: true },
        { x: 2100, y: 395, lampY: 84, radius: 265, r: 255, g: 208, b: 88, intensity: 0.9, type: 'street_led' },
        { x: 2620, y: 310, radius: 290, r: 83, g: 252, b: 24, intensity: 0.85, type: 'kick_green', pulse: true },
        { x: 3280, y: 295, radius: 320, r: 255, g: 82, b: 175, intensity: 1.05, type: 'neon_pink', pulse: true },
        { x: 3640, y: 395, lampY: 84, radius: 285, r: 255, g: 206, b: 84, intensity: 0.95, type: 'street_led' }
      ],
      props: [
        { kind: 'bottle', x: 390, y: 445 },
        { kind: 'trashcan', x: 760, y: 345 },
        { kind: 'crate', x: 1320, y: 340 },
        { kind: 'bottle', x: 1660, y: 472 },
        { kind: 'bottle', x: 2020, y: 360 },
        { kind: 'crate', x: 2440, y: 458 },
        { kind: 'trashcan', x: 3180, y: 350 },
        { kind: 'bottle', x: 3560, y: 470 }
      ],
      encounters: [
        {
          id: 'l2_e1',
          triggerX: 620,
          lockX: 280,
          unlockComboAfter: 'puke',
          waves: [
            [
              { type: 'bouncer', side: 'right', y: 370 },
              { type: 'street_thug', side: 'right', y: 455 }
            ],
            [
              { type: 'punk', side: 'left', y: 410 },
              { type: 'bouncer', side: 'right', y: 395 }
            ]
          ]
        },
        {
          id: 'l2_e2',
          triggerX: 1620,
          lockX: 1260,
          waves: [
            [
              { type: 'bouncer', side: 'right', y: 345 },
              { type: 'punk', side: 'left', y: 440 },
              { type: 'riot', side: 'right', y: 460 }
            ],
            [
              { type: 'brawler', side: 'right', y: 405 },
              { type: 'bouncer', side: 'left', y: 365 }
            ]
          ]
        },
        {
          id: 'l2_e3',
          triggerX: 2520,
          lockX: 2180,
          waves: [
            [
              { type: 'riot', side: 'right', y: 360 },
              { type: 'bouncer', side: 'left', y: 455 },
              { type: 'punk', side: 'right', y: 445 }
            ]
          ]
        },
        {
          id: 'l2_boss',
          triggerX: 3320,
          lockX: 2990,
          isBoss: true,
          waves: [
            [
              { type: 'boss_felicia', side: 'right', y: 415 }
            ]
          ]
        }
      ]
    },

    // =========================================================================
    // NIVEL 3 — GUARIDA GAMER (Jefe: PROFESOR GHIBLI)
    // =========================================================================
    {
      id: 2,
      key: 'gamer_lair',
      title: 'NIVEL 3: GUARIDA GAMER',
      subtitle: 'Pasaje LED · Sala de Setups · Set San Andreas',
      length: 3950,
      laneMinY: 285,
      laneMaxY: 512,
      music: 'gamer',
      bossType: 'boss_ghibli',
      bossName: 'PROFESOR GHIBLI',
      bossDialogue: 'OYE GHIBLI, DESPÍDETE BIEN.',
      zones: [
        { name: 'PASAJE NOCTURNO LED', startX: 0, endX: 1050 },
        { name: 'SALA DE SETUPS Y SERVIDORES', startX: 1050, endX: 2550 },
        { name: 'SET DEL STREAM — GHIBLI', startX: 2550, endX: 3950 }
      ],
      lights: [
        { x: 320, y: 395, lampY: 84, radius: 270, r: 255, g: 206, b: 84, intensity: 0.95, type: 'street_led' },
        { x: 760, y: 290, radius: 260, r: 83, g: 252, b: 24, intensity: 0.9, type: 'kick_green', pulse: true },
        { x: 1320, y: 315, radius: 300, r: 80, g: 185, b: 255, intensity: 1.0, type: 'gamer_rgb', phase: 0.2 },
        { x: 1820, y: 315, radius: 300, r: 170, g: 90, b: 255, intensity: 1.0, type: 'gamer_rgb', phase: 2.1 },
        { x: 2340, y: 395, lampY: 84, radius: 270, r: 255, g: 208, b: 86, intensity: 0.95, type: 'street_led' },
        { x: 2860, y: 290, radius: 280, r: 255, g: 76, b: 165, intensity: 0.9, type: 'neon_pink', pulse: true },
        { x: 3340, y: 310, radius: 310, r: 75, g: 200, b: 255, intensity: 1.0, type: 'gamer_rgb', phase: 1.1 },
        { x: 3680, y: 395, lampY: 84, radius: 280, r: 255, g: 206, b: 84, intensity: 0.95, type: 'street_led' }
      ],
      props: [
        { kind: 'trashcan', x: 360, y: 350 },
        { kind: 'chair', x: 840, y: 445 },
        { kind: 'chair', x: 1380, y: 355 },
        { kind: 'crate', x: 1750, y: 465 },
        { kind: 'chair', x: 2180, y: 360 },
        { kind: 'bottle', x: 2580, y: 455 },
        { kind: 'chair', x: 3220, y: 350 },
        { kind: 'crate', x: 3640, y: 472 }
      ],
      encounters: [
        {
          id: 'l3_e1',
          triggerX: 620,
          lockX: 280,
          waves: [
            [
              { type: 'gamer_troll', side: 'right', y: 365 },
              { type: 'gamer_troll', side: 'right', y: 455 },
              { type: 'bouncer', side: 'left', y: 410 }
            ]
          ]
        },
        {
          id: 'l3_e2',
          triggerX: 1600,
          lockX: 1240,
          waves: [
            [
              { type: 'gamer_troll', side: 'right', y: 350 },
              { type: 'riot', side: 'right', y: 430 },
              { type: 'brawler', side: 'left', y: 465 }
            ],
            [
              { type: 'gamer_troll', side: 'left', y: 380 },
              { type: 'bouncer', side: 'right', y: 440 },
              { type: 'riot', side: 'right', y: 360 }
            ]
          ]
        },
        {
          id: 'l3_e3',
          triggerX: 2500,
          lockX: 2160,
          waves: [
            [
              { type: 'brawler', side: 'right', y: 375 },
              { type: 'riot', side: 'left', y: 445 },
              { type: 'gamer_troll', side: 'right', y: 465 }
            ]
          ]
        },
        {
          id: 'l3_boss',
          triggerX: 3320,
          lockX: 2990,
          isBoss: true,
          waves: [
            [
              { type: 'boss_ghibli', side: 'right', y: 415 }
            ]
          ]
        }
      ]
    }
  ];
})();
