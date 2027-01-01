# BIG DADDY: La Pelea por Felicia (`HOBO_DADDY`) — Edición Vice Nocturna

Beat 'em up 2.5D urbano nocturno estilo **Vice** en **HTML5 Canvas Full HD (`1920×1080`) + JavaScript puro** (cero frameworks, cero dependencias externas), con campaña de **3 niveles**, **iluminación LED amarilla dinámica anti-sobreexposición**, **texturas procedurales pre-horneadas**, **partículas físicas 2.5D**, **3 jefes ilustrados con escenas anime VS**, **Esquive Perfecto con cámara lenta**, **combate anti-spam**, **tutorial interactivo con botones arcade 3D**, **logros**, **menú de opciones completo**, **créditos oficiales** y **sistema Plug & Play para música de FL Studio**.

🌐 **Jugar directo en la web (GitHub Pages):** https://maurosanvargas.github.io/HOBO_DADDY/

> 🤖 **¿Eres una IA (o le pasas este repo a una IA) para tunear el juego?**
> Lee primero [`AGENTS.md`](./AGENTS.md): ahí está la arquitectura exacta, el orden de los 17 scripts, las reglas de iluminación/texturas/música y el guiño especial para colaboradores.

---

## 🎮 Campaña de 3 Niveles y Jefes

Al presionar **`¡JUGAR CAMPAÑA!`** en el Nivel 1, primero corre la **cinemática del sueño con Felicia Smoke** y al terminar (o saltarla con `Enter`/`Espacio`) pasas al **Tutorial Interactivo** con botones arcade 3D (que puedes completar o saltar al instante con **`⏭ SALTAR TUTORIAL`** / `Tab`).

1. **Nivel 1 — Noche Vice** *(Callejón 3D con basurero sobre la acera · Avenida Kick & Ero-Me + Local Gamer RGB · Estacionamiento Nocturno)* → Jefe: **PALIPA**
2. **Nivel 2 — Club Ero-Me VIP** *(Entrada Neón · Pista & Lounge VIP Amplio · Escenario VIP)* → Jefe: **FELICIA SMOKE**
3. **Nivel 3 — Guarida Gamer** *(Pasaje LED · Sala de Setups & Servidores · Set San Andreas)* → Jefe: **PROFESOR GHIBLI**

### Controles (100% remapeables en `⚙ Opciones`)
- **Mover:** Flechas (o `WASD` en preset alternativo) · **Correr:** doble toque `←`/`→`
- **Golpe / Agarrar basura o enemigo aturdido:** `A` (o `J`) — cadena de 3 golpes (`jab` → `cross` → `uppercut`)
- **Patada / Lanzar objeto o enemigo / Pisotón al caído:** `S` (o `K`)
- **Esquive Vice (Dash con invulnerabilidad + Esquive Perfecto):** `Shift` *(esquivar justo al recibir un golpe o bala activa cámara lenta breve + destello en bordes + `+25% HYPE`)*
- **Activar Barra de HYPE (Modo Big Daddy):** `E` (o `L`)
- **Saltar:** `Espacio` · **Pausa / Libro de Combos:** `P` · **Pantalla completa:** `F`

### Claves secretas (`🔑 CLAVES` en el menú)
- `FELICIA` / `COMBOS` / `BIGDADDY` — Desbloquea los 6 combos especiales.
- `INMORTAL` / `DIOS` — Vida infinita.
- `TODOS` / `NIVELES` — Desbloquea los 3 niveles en el selector.
- `PALIPA` / `CLUB` / `GHIBLI` — Salto directo a la escena anime VS y pelea contra el Jefe 1, 2 o 3.
- `RESET` — Limpia las claves activas.

---

## 🎵 Música Plug & Play desde FL Studio

El juego trae un reproductor híbrido en `src/audio.js` con **loop continuo** y **transición suave (*crossfade* de ~0.8s)** al cambiar entre el nivel normal y el JEFE.

Para conectar pistas exportadas de **FL Studio** (`.mp3` o `.ogg`):
1. Coloca tus archivos de audio en `assets/music/`.
2. Abre [`assets/music/tracks.js`](./assets/music/tracks.js) y asigna las rutas que quieras (`menu`, `street`, `club`, `gamer`, `boss`, `boss_palipa`, `boss_felicia`, `boss_ghibli`).
3. Las pistas que queden en `null` siguen usando automáticamente el sintetizador arcade de respaldo sin lanzar errores.

---

## 🗂️ Estructura del Proyecto

```text
.
├── index.html                                # Entrada principal (1920x1080 interno, Google Fonts Lilita One/Fredoka, modales y Créditos)
├── styles.css                                # Interfaz Vice Nocturna ampliada (hasta 1560px), botones 3D glossy, scrollbars oscuras y Créditos
├── assets/
│   ├── music/
│   │   └── tracks.js                         # Manifiesto Plug & Play para pistas de FL Studio (.mp3/.ogg)
│   ├── raw/                                  # Hojas originales 3x2 / 2x2 (fondo #FF00FF)
│   ├── frames/                               # Sprites unificados de Big Daddy v2 (cuerpo + 6 caras reactivas HUD)
│   ├── bosses/                               # 18 sprites de combate de Palipa, Felicia Smoke y Profesor Ghibli
│   └── vs/                                   # 4 artes grandes estilo anime para escenas pre-jefe
├── src/
│   ├── constants.js                          # Espacio lógico 960x540, dificultades y física base
│   ├── settings.js                           # Persistencia localStorage: calidad gráfica, 4 volúmenes y remapeo de teclas
│   ├── achievements.js                       # 10 logros desbloqueables con toast animado y sonido suave
│   ├── audio.js                              # Motor híbrido Web Audio multicanal (bus UI suave 28%) + crossfade FL Studio
│   ├── combos.js                             # 6 combos especiales + motor Anti-Spam (StyleTracker C → BIG DADDY!)
│   ├── levels.js                             # 3 niveles completos, zonas, luces LED/RGB/neón, props y oleadas
│   ├── textures.js                           # Texturas procedurales 256x256 pre-horneadas (ladrillo, concreto, asfalto, club, espuma)
│   ├── particles.js                          # Partículas físicas 2.5D con gravedad/rebote (chispas, astillas, vidrios, polvo, brasas)
│   ├── lighting.js                           # Iluminación dinámica Vice con mezcla ponderada RGB y tope anti-sobreexposición
│   ├── assets.js                             # Cargador de sprites PNG desde assets/
│   ├── world.js                              # Render nocturno Vice optimizado con patrones, basurero 2.5D, Kick K, Ero-Me y parallax
│   ├── sprites.js                            # Render iluminado de Big Daddy v2, 3 jefes y enemigos urbanos no infantiles
│   ├── entities.js                           # Arquetipos de enemigos, los 3 jefes, props 2.5D (incl. sillas gamer) y comida
│   ├── cutscenes.js                          # Escenas pre-jefe estilo anime con speedlines y artes VS
│   ├── tutorial.js                           # Tutorial interactivo por pasos con sprites 3D de botones arcade y consejo de HYPE
│   └── engine.js                             # Loop 60 FPS (Full HD 2x), cámara look-ahead, GO! en llamas, Esquive Perfecto, pisotón e IA
├── dist/
│   └── BIG-DADDY-LA-PELEA-POR-FELICIA.html   # Build portátil offline autocontenido (~3.1 MB)
├── process-sprites.ps1                       # Recorta las hojas de assets/raw/, limpia fondo magenta y regenera src/assets.js
├── make-walk-frames.ps1                      # Helper temporal de frames de caminata (mientras se generan los 6+6 frames definitivos)
├── build-portable.ps1                        # Empaqueta todo (incluyendo los PNG en base64) en dist/
├── AGENTS.md                                 # Guía técnica completa para IAs + gatillado VIP
└── CLAUDE.md                                 # Puntero corto hacia AGENTS.md
```

---

## 🛠️ Desarrollo y Reempaquetado

```powershell
# Verificar sintaxis JS de todos los módulos
Get-ChildItem src\*.js, assets\music\tracks.js | ForEach-Object { node --check $_.FullName }

# Reprocesar sprites tras cambiar hojas en assets/raw/
powershell -ExecutionPolicy Bypass -File .\process-sprites.ps1

# Reconstruir HTML portátil offline
powershell -ExecutionPolicy Bypass -File .\build-portable.ps1
```

---

## 🎬 Créditos

- **Estrella Protagonista:** BIG DADDY
- **Dirección, Código & Producción:** Santiagoscu
- **Música FL Studio & Co-Producción VIP:** Dinero Joven
