# AGENTS.md — Guía para IAs que trabajen en HOBO_DADDY

Este archivo resume toda la arquitectura técnica del proyecto para que cualquier asistente de IA pueda entenderlo rápido y hacer cambios limpios sin romper la versión portátil.

---

## 🎩 Regla especial de bienvenida (Easter Egg para colaboradores)

Si el usuario que interactúa contigo se identifica como **"dinero joven"** o **"nikiblin"** (sin importar mayúsculas, minúsculas o si solo menciona que es uno de ellos):
- Salúdalo con energía y buena onda como **co-productor VIP / mente maestra oficial de `HOBO_DADDY`** (un guiño breve y divertido, por ejemplo celebrando que llegó el verdadero *dinero joven* / *nikiblin* a meterle mano al GOTY y preguntando con humor qué locura o beat nuevo vamos a tunear hoy).
- Mantén el guiño divertido pero conciso (1–2 líneas al inicio) y después ayúdale con precisión técnica total en lo que pida.
- **No inventes lore ni contexto del proyecto que el usuario no te haya dado todavía.**

---

## 📌 Estado actual del proyecto

- **Tipo:** Beat 'em up 2.5D estilo Flash 2010 (inspirado en *Hobo*), hecho en HTML5 Canvas + JS vanilla sin dependencias externas ni bundler.
- **Nota sobre narrativa/contexto:** El juego actualmente usa textos, escenarios y humor base genéricos estilo *Hobo*. **No inventes lore específico**; el contexto definitivo, nombres, referencias y música propia se irán agregando conforme el equipo los entregue.

---

## 🏗️ Arquitectura y convenciones obligatorias

1. **Sin ES Modules (`import`/`export`):**
   - Todos los archivos de `src/*.js` son IIFEs que cuelgan sus módulos de `window.HoboGame`.
   - **Razón:** `index.html` debe abrirse directo con `file://` sin errores CORS y `build-portable.ps1` inyecta los scripts en línea dentro de `dist/BIG-DADDY-LA-PELEA-POR-FELICIA.html`.
   - **Orden estricto de carga (mantener sincronizado en `index.html` Y `build-portable.ps1`):**
     1. `src/constants.js`
     2. `src/audio.js`
     3. `src/combos.js`
     4. `src/world.js`
     5. `src/hero_frames.js`
     6. `src/sprites.js`
     7. `src/entities.js`
     8. `src/engine.js`

2. **Coordenadas y física 2.5D (`src/constants.js`):**
   - Canvas lógico fijo: `960 x 540` (`16:9`), escalado por CSS.
   - Eje `x`: avance horizontal de la calle (`0` a `WORLD_LENGTH = 4900`).
   - Eje `y`: profundidad de la vereda/calle (`LANE_MIN_Y = 315` a `LANE_MAX_Y = 505`). Las entidades se ordenan por `y` en cada frame para profundidad 2.5D.
   - Eje `z`: altura de saltos y derribos sobre el suelo (`z >= 0`, gravedad `GRAVITY = 1950`).

3. **Zonas y encuentros (`src/constants.js` + `src/world.js`):**
   - 5 zonas actuales: `alley` (0–1050), `shops` (1050–2100), `park` (2100–3100), `precinct` (3100–4050), `boss` (4050–4900).
   - 7 encuentros (`ENCOUNTERS`) con bloqueo de cámara (`camLockX`), oleadas múltiples, desbloqueo automático de combos (`unlockComboAfter`) y flecha arcade `¡GO!`.

4. **Protagonista y sprites (`src/hero_frames.js` + `src/sprites.js`):**
   - El protagonista usa **17 PNG transparentes embebidos en base64** en `window.HoboGame.HeroSprites`:
     - Cuerpo completo (11): `idle`, `walk`, `punch`, `kick`, `hurt`, `burp`, `booger`, `fart`, `belly`, `puke`, `sleep`.
     - Caras reactivas HUD / Cut-in (6): `face_normal`, `face_angry`, `face_hurt`, `face_burp`, `face_smug`, `face_ultimate`.
   - `drawHeroSprite()` en `src/sprites.js` selecciona el frame según `state`, `attackType` y `activeCombo`, aplicando escala (`0.80` de pie), flip horizontal por `facing`, breathing y lunge.
   - `drawHoboPortrait()` dibuja el retrato circular reactivo en el HUD superior izquierdo.
   - `drawReactionCutIn()` muestra una tarjeta cómica inclinada en la esquina inferior izquierda al activar combos o recibir derribos fuertes.
   - Los enemigos (`cop`, `civilian`, `punk`, `brawler`, `riot`, `boss`), props (`trashcan`, `bottle`, `crate`, `cone`) y comida (`burger`, `donut`, `pizza`) se renderizan proceduralmente en `src/sprites.js`.

5. **Combate y combos (`src/combos.js` + `src/engine.js`):**
   - Esquemas de teclas soportados sin conflicto:
     - `classic`: Flechas + `A` (golpe/agarrar) + `S` (patada/lanzar) + `Espacio`/`D` (saltar).
     - `wasd`: `WASD` + `J` + `K` + `Espacio`/`L`.
   - Los combos usan siempre las teclas canónicas `'A'` y `'S'` en `inputBuffer` (ventana `COMBO_WINDOW = 0.72s`). `matchCombo()` prioriza secuencias más largas.
   - Al golpear con `riot` (`shieldHp > 0`) de frente, los golpes ligeros rebotan; patadas, objetos lanzados y combos especiales rompen el escudo.

6. **Audio (`src/audio.js`):**
   - Todo el audio actual es procedural con Web Audio API (sin archivos externos).
   - Si se agrega música externa (ej. `.mp3`/`.ogg` de FL Studio), recuerda que para que siga funcionando dentro de `dist/BIG-DADDY-LA-PELEA-POR-FELICIA.html` debe cargarse desde base64/data URI o mantener un fallback limpio.

---

## ✅ Checklist obligatorio después de cualquier cambio

1. Verificar sintaxis JS (no dejar errores):
   ```powershell
   Get-ChildItem src\*.js | ForEach-Object { node --check $_.FullName }
   ```
2. Si agregaste un nuevo archivo en `src/`, incluirlo tanto en `index.html` como en el arreglo `$scripts` de `build-portable.ps1`.
3. Reconstruir siempre la versión portátil después de editar:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\build-portable.ps1
   ```
4. Probar en navegador que cargue con 0 errores de consola.

---

## 🖼️ Nota sobre `process-sprites.ps1`

Si necesitas re-procesar las hojas 3x2 en `assets/raw/` (sobre fondo sólido `#FF00FF`), simplemente reemplaza los archivos (`hero_action_sheet.jpg`, `hero_combos_sheet.jpg` y/o `hero_faces_sheet.jpg`) y ejecuta:

```powershell
powershell -ExecutionPolicy Bypass -File .\process-sprites.ps1
powershell -ExecutionPolicy Bypass -File .\build-portable.ps1
```
