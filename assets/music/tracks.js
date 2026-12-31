(function () {
  window.HoboGame = window.HoboGame || {};

  // =========================================================================
  // 🎵 PLUG & PLAY PARA MÚSICA DE FL STUDIO (DINERO JOVEN / EQUIPO)
  // =========================================================================
  // Cómo usarlo:
  // 1. Exporta tus pistas en .mp3 o .ogg y suéltalas en esta carpeta: assets/music/
  // 2. Pon el nombre del archivo aquí abajo (en lugar de null).
  // 3. El juego las reproduce automáticamente en LOOP continuo con transición
  //    suave (crossfade) al cambiar de nivel o al entrar contra un JEFE.
  // Si una pista queda en null, suena el sintetizador arcade de respaldo.
  // =========================================================================
  window.HoboGame.MUSIC_TRACKS = {
    menu: null,          // Ej: 'assets/music/menu.mp3'
    street: null,        // Nivel 1 (Noche Vice) — Ej: 'assets/music/nivel1.mp3'
    club: null,          // Nivel 2 (Club Ero-Me) — Ej: 'assets/music/nivel2.mp3'
    gamer: null,         // Nivel 3 (Guarida Gamer) — Ej: 'assets/music/nivel3.mp3'
    boss: null,          // Tema genérico de Jefe — Ej: 'assets/music/boss.mp3'
    boss_palipa: null,   // Tema exclusivo de PALIPA (si es null usa 'boss')
    boss_felicia: null,  // Tema exclusivo de FELICIA SMOKE (si es null usa 'boss')
    boss_ghibli: null    // Tema exclusivo del PROFESOR GHIBLI (si es null usa 'boss')
  };
})();
