# AGENTS.md — Guía para IAs que trabajen en HOBO_DADDY (BIG DADDY: La Pelea por Felicia)

Este archivo resume toda la arquitectura técnica del proyecto para que cualquier asistente de IA pueda entenderlo rápido y hacer cambios limpios sin romper ni GitHub Pages ni el build portátil.

---

## 🎩 Regla especial de bienvenida (Easter Egg para colaboradores)

Si el usuario que interactúa contigo se identifica como **"dinero joven"** o **"nikiblin"** (sin importar mayúsculas, minúsculas o si solo menciona que es uno de ellos):
- Salúdalo con energía y buena onda como **co-productor VIP / mente maestra oficial de `HOBO_DADDY`** (un guiño breve y divertido, por ejemplo celebrando que llegó el verdadero *dinero joven* / *nikiblin* a meterle mano al GOTY y preguntando con humor qué locura o beat nuevo vamos a tunear hoy).
- Mantén el guiño divertido pero conciso (1–2 líneas al inicio) y después ayúdale con precisión técnica total en lo que pida.

---

## 🏗️ Arquitectura y convenciones obligatorias

1. **Sin ES Modules (`import`/`export`):**
   - Todos los archivos en `src/*.js` son IIFEs que cuelgan sus módulos de `window.HoboGame`.
   - **Orden estricto de carga (mantener sincronizado en `index.html` Y `build-portable.ps1`):**
     1. `src/constants.js`
     2. `src/settings.js`
     3. `src/achievements.js`
     4. `assets/music/tracks.js` *(Plug & Play de música FL Studio `.mp3`/`.ogg`)*
     5. `src/audio.js`
     6. `src/combos.js`
     7. `src/levels.js`
     8. `src/textures.js` *(texturas pre-horneadas `CanvasPattern`)*
     9. `src/particles.js` *(partículas físicas 2.5D)*
     10. `src/lighting.js`
     11. `src/assets.js`
     12. `src/world.js`
     13. `src/sprites.js`
     14. `src/entities.js`
     15. `src/cutscenes.js`
     16. `src/tutorial.js`
     17. `src/engine.js`

2. **Motor de Iluminación Vice (`src/lighting.js`):**
   - Todas las luces del escenario (farolas LED amarillas 2010 `street_led`, locales gamer `gamer_rgb`, neones `neon_pink`, letreros `kick_green`, fuego temporal) se registran por nivel en `src/levels.js`.
   - **Regla anti-sobreexposición:** `sampleEntityLight()` usa promedio ponderado RGB + curva asintótica con tope `alpha <= 0.36` en buffer offscreen `source-atop`. Nunca usar suma aditiva sin tope sobre sprites cuando se cruzan múltiples luces.

3. **Campaña de 3 Niveles (`src/levels.js` + `src/world.js` + `src/cutscenes.js`):**
   - Nivel 1 (`vice_street`) → Jefe `boss_palipa` (**PALIPA**)
   - Nivel 2 (`neon_club`) → Jefe `boss_felicia` (**FELICIA SMOKE**)
   - Nivel 3 (`gamer_lair`) → Jefe `boss_ghibli` (**PROFESOR GHIBLI**)
   - Cada jefe dispara primero `BossCutscene.start(...)` con arte dedicado (`assets/vs/vs_big_daddy.png` y `vs_palipa` / `vs_felicia` / `vs_ghibli`).

4. **Sprites (`assets/` + `src/assets.js`):**
   - 45 PNG transparentes cargados desde `assets/frames/`, `assets/bosses/` y `assets/vs/` (para GitHub Pages).
   - `build-portable.ps1` convierte automáticamente esos PNG a base64 al generar `dist/BIG-DADDY-LA-PELEA-POR-FELICIA.html`.
   - `src/hero_frames.js` es legado y ya no se carga en `index.html`.

5. **Combate, Anti-Spam, Tutorial, Opciones y Logros:**
   - `Style` (`src/combos.js`): penaliza repetición de ataques/patrones (`A+S, A+S, A+S`) y corta *stunlocks* infinitos.
   - `Tutorial` (`src/tutorial.js`): exige completar cada paso (incluido `Shift` dash, agarre+lanzamiento y combo inicial `spit`) con botón siempre visible de saltar y tip no bloqueante de HYPE.
   - `Settings` (`src/settings.js`): guarda calidad gráfica (`low`/`medium`/`high`), 4 volúmenes (bus `ui` suave al 28% por defecto) y remapeo de teclas en `localStorage`.
   - `Achievements` (`src/achievements.js`): 10 logros en `localStorage`.

---

## ✅ Checklist obligatorio después de cualquier cambio

1. Verificar sintaxis JS:
   ```powershell
   Get-ChildItem src\*.js | ForEach-Object { node --check $_.FullName }
   ```
2. Si se agregaron/modificaron hojas en `assets/raw/`, ejecutar `process-sprites.ps1`.
3. Reconstruir `dist/BIG-DADDY-LA-PELEA-POR-FELICIA.html` con `build-portable.ps1`.
4. Probar en navegador con 0 errores de consola.
