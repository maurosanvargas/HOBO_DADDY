# AGENTS.md — Guía para IAs que trabajen en HOBO_DADDY (BIG DADDY: La Pelea por Felicia)

Este archivo resume toda la arquitectura técnica, el estado actual y las tareas pendientes del proyecto para que cualquier asistente de IA pueda trabajar sin romper ni GitHub Pages ni el build portátil.

---

## 🎩 Regla especial de bienvenida (Easter Egg para colaboradores)

Si el usuario que interactúa contigo se identifica como **"dinero joven"** o **"nikiblin"** (sin importar mayúsculas, minúsculas o si solo menciona que es uno de ellos):
- Salúdalo con energía y buena onda como **co-productor VIP / mente maestra oficial de `HOBO_DADDY`** (un guiño breve y divertido, por ejemplo celebrando que llegó el verdadero *dinero joven* / *nikiblin* a meterle mano al GOTY y preguntando con humor qué locura o beat nuevo de FL Studio vamos a tunear hoy).
- Mantén el guiño divertido pero conciso (1–2 líneas al inicio) y después ayúdale con precisión técnica total en lo que pida.

---

## 🏗️ Arquitectura y convenciones obligatorias

1. **Sin ES Modules (`import`/`export`):**
   - Todos los archivos en `src/*.js` y `assets/music/tracks.js` son IIFEs que cuelgan sus módulos de `window.HoboGame`.
   - **Orden estricto de carga (mantener sincronizado en `index.html` Y `build-portable.ps1`):**
     1. `src/constants.js`
     2. `src/settings.js`
     3. `src/achievements.js`
     4. `assets/music/tracks.js` *(Plug & Play de música FL Studio `.mp3`/`.ogg`)*
     5. `src/audio.js`
     6. `src/combos.js`
     7. `src/levels.js`
     8. `src/textures.js` *(texturas pre-horneadas `CanvasPattern`)*
     9. `src/particles.js` *(partículas físicas 2.5D con gravedad/rebote)*
     10. `src/lighting.js`
     11. `src/assets.js`
     12. `src/world.js`
     13. `src/sprites.js`
     14. `src/entities.js`
     15. `src/cutscenes.js`
     16. `src/tutorial.js`
     17. `src/engine.js`

2. **Resolución Full HD 2x y Espacio Lógico:**
   - El `<canvas>` tiene respaldo real `1920×1080` (`index.html`), mapeado por `ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0)` al espacio lógico `960×540` (`CONST.WIDTH/HEIGHT`). Toda la lógica y coordenadas siguen trabajando en `960×540`, logrando nitidez Full HD en ventana amplia (`hasta 1560px`) y pantalla completa.
   - Tipografía de identidad visual: **Google Fonts `Lilita One`** (títulos fuego amarillo→naranja con doble contorno oscuro + acentos rosados) y **`Fredoka`** (UI).

3. **Texturas pre-horneadas y rendimiento (`src/textures.js` + `src/world.js`):**
   - `Textures.init(ctx)` genera una sola vez patrones repetibles `256×256` (`brick_alley`, `brick_dark`, `brick_studio`, `concrete`, `asphalt`, `club_floor`, `gamer_floor`, `acoustic_foam`) y los guarda como `CanvasPattern`.
   - Evitar volver a bucles pesados de `strokeRect` o `shadowBlur` en cada frame dentro de `world.js`.
   - El **basurero inicial 2.5D** se dibuja **después** de `drawWalkableFloor` para que apoye limpiamente sobre la acera con ruedas y sombra.

4. **Motor de Iluminación Vice (`src/lighting.js`):**
   - Luces por nivel registradas en `src/levels.js` (`street_led` LED amarillas 2010, `gamer_rgb`, `neon_pink`, `kick_green`, fuego temporal).
   - **Regla anti-sobreexposición:** `sampleEntityLight()` usa promedio ponderado RGB + curva asintótica con tope `alpha <= 0.36` en buffer offscreen `source-atop`. Nunca usar suma aditiva sin tope sobre sprites cuando se solapan un local gamer y un foco LED amarillo.

5. **Campaña de 3 Niveles, Flujo Inicial y Escenas Anime VS:**
   - **Flujo obligatorio al pulsar `¡JUGAR CAMPAÑA!` en Nivel 1:** Cinemática del sueño con Felicia Smoke → **Tutorial Interactivo** (`src/tutorial.js`, con sprites 3D de botones arcade y botón grande `⏭ SALTAR TUTORIAL` / `Tab`) → Combate Nivel 1.
   - **Nivel 1 (`vice_street`)** → Jefe `boss_palipa` (**PALIPA**) · diálogo: *"¡Tu punta dejará de estar marcada, PALIPA!"*
   - **Nivel 2 (`neon_club`)** → Jefe `boss_felicia` (**FELICIA SMOKE**) · diálogo: *"¡Felicia, tu culito será nuestro! ¡VEN A EROME!"*
   - **Nivel 3 (`gamer_lair`)** → Jefe `boss_ghibli` (**PROFESOR GHIBLI**) · diálogo: *"OYE GHIBLI, DESPÍDETE BIEN."*
   - **Créditos oficiales** (`overlay-credits`): **BIG DADDY** (estrella protagonista), **Santiagoscu** (dirección/código/producción) y **Dinero Joven** (música FL Studio/co-producción VIP).

6. **Sprites de Big Daddy v2 y 3 Jefes (`assets/` + `src/assets.js`):**
   - **Solo Big Daddy v2** (proporciones atléticas ~1:5, el Big Daddy v1 chibi y `src/hero_frames.js` fueron eliminados).
   - 3 golpes básicos distintos: `punch` (jab), `punch2` (cross girado) y `uppercut` (remate pesado).
   - 18 frames de los 3 jefes (`assets/bosses/`) + 4 artes anime VS (`assets/vs/`).
   - `build-portable.ps1` incrusta automáticamente los PNG en base64 al generar `dist/BIG-DADDY-LA-PELEA-POR-FELICIA.html`.

7. **Combate, Partículas, Audio FL Studio, Opciones y Logros:**
   - **Esquive Perfecto (`Shift`):** si coincide con un golpe/bala entrante activa `slowMoTimer = 0.24` (`0.28x`), destello cian en bordes (`perfectDodgeFlash`), `+25% HYPE`, burst de partículas y sonido dedicado.
   - **Pisotón (`S` sobre enemigo en `state === 'down'`)** y **Agarre + Lanzamiento** de enemigos aturdidos.
   - **Partículas físicas 2.5D (`src/particles.js`):** pool acotado a 180 partículas con gravedad y rebote (chispas, astillas de madera, vidrios verdes, polvo y brasas nocturnas).
   - **Anti-Spam (`src/combos.js`):** `Style` penaliza repeticiones (`A+S, A+S, A+S`) y corta *stunlocks* infinitos.
   - **Cartel `GO!` estilo Street Fighter (`_drawVibratingGoArrow`):** llamas animadas en vivo + chispas + tipografía fuego `Lilita One` vibrando hasta que el jugador avanza.
   - **Audio (`src/audio.js` + `assets/music/tracks.js`):** bus `ui` suave al 28% por defecto + soporte Plug & Play para `.mp3`/`.ogg` de FL Studio en loop con *crossfade* automático por nivel y por jefe (`boss_palipa`, `boss_felicia`, `boss_ghibli`).

---

## ⏳ Pendientes conocidos para la próxima sesión

- **Caminata y Sprint definitivos de Big Daddy v2 (con Nano Banana / generación de imagen):** cuando haya cuota de generación de imágenes, reemplazar `walk.png` / `walk_pass.png` / `walk2.png` por hojas completas de cuerpo entero (6 frames reales de caminata + 6 frames reales de sprint) con movimiento natural de torso, hombros, brazos y piernas izquierda/derecha alternando.
- **Integración de música real de FL Studio:** cuando Dinero Joven entregue los `.mp3`/`.ogg`, guardarlos en `assets/music/` y declararlos en `assets/music/tracks.js`.

---

## ✅ Checklist obligatorio después de cualquier cambio

1. Verificar sintaxis JS:
   ```powershell
   Get-ChildItem src\*.js, assets\music\tracks.js | ForEach-Object { node --check $_.FullName }
   ```
2. Si se modificaron hojas en `assets/raw/`, ejecutar `process-sprites.ps1`.
3. Reconstruir `dist/BIG-DADDY-LA-PELEA-POR-FELICIA.html` con `build-portable.ps1`.
4. Probar en navegador con 0 errores de consola y actualizar GitHub (`main` → GitHub Pages).
