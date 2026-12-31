# BIG DADDY: La Pelea por Felicia (`HOBO_DADDY`) — Edición Vice Nocturna

Beat 'em up 2.5D urbano nocturno estilo **Vice** en **HTML5 Canvas + JavaScript puro** (cero frameworks, cero dependencias externas), con campaña de **3 niveles**, **iluminación LED amarilla dinámica**, **3 jefes ilustrados con escenas anime VS**, **combate anti-spam**, **tutorial interactivo**, **logros** y **menú de opciones completo**.

🌐 **Jugar directo en la web (GitHub Pages):** https://maurosanvargas.github.io/HOBO_DADDY/

> 🤖 **¿Eres una IA (o le pasas este repo a una IA) para tunear el juego?**
> Lee primero [`AGENTS.md`](./AGENTS.md): trae la arquitectura exacta, convenciones del motor, pipeline de sprites/iluminación y un gatillado especial para colaboradores.

---

## 🎮 Campaña de 3 Niveles y Jefes

1. **Nivel 1 — Noche Vice** *(Callejón 3D · Avenida Kick & Ero-Me + Local Gamer RGB · Estacionamiento Nocturno)* → Jefe: **PALIPA**
2. **Nivel 2 — Club Ero-Me VIP** *(Entrada Neón · Pista & Lounge VIP Amplio · Escenario VIP)* → Jefe: **FELICIA SMOKE**
3. **Nivel 3 — Guarida Gamer** *(Pasaje LED · Sala de Setups & Servidores · Set San Andreas)* → Jefe: **PROFESOR GHIBLI**

### Controles (100% remapeables en `⚙ Opciones`)
- **Mover:** Flechas (o `WASD` en preset alternativo) · **Correr:** doble toque `←`/`→`
- **Golpe / Agarrar basura o enemigo aturdido:** `A` (o `J`)
- **Patada / Lanzar objeto o enemigo:** `S` (o `K`)
- **Esquive Vice (Dash con invulnerabilidad):** `Shift`
- **Activar Barra de HYPE (Modo Big Daddy):** `E` (o `L`)
- **Saltar:** `Espacio` · **Pausa / Combos:** `P`

### Claves secretas (`🔑 CLAVES` en el menú)
- `FELICIA` / `COMBOS` — Desbloquea los 6 combos especiales.
- `INMORTAL` — Vida infinita.
- `TODOS` — Desbloquea los 3 niveles en el selector.
- `PALIPA` / `CLUB` / `GHIBLI` — Salto directo a la escena anime VS y pelea contra el Jefe 1, 2 o 3.
- `RESET` — Limpia las claves activas.

---

## 🗂️ Estructura del Proyecto

```text
.
├── index.html                                # Entrada principal (GitHub Pages y desarrollo local)
├── styles.css                                # Interfaz nocturna Vice, Opciones, Logros y Modales
├── src/
│   ├── constants.js                          # Canvas (960x540), dificultades y parámetros base
│   ├── settings.js                           # Persistencia localStorage: calidad gráfica, volúmenes y mapeo de teclas
│   ├── achievements.js                       # 10 logros desbloqueables con toast animado y sonido suave
│   ├── audio.js                              # Sintetizador Web Audio multicanal (master, music, sfx, ui suave)
│   ├── combos.js                             # 6 combos especiales + motor Anti-Spam (StyleTracker C → BIG DADDY!)
│   ├── levels.js                             # Definición de los 3 niveles, zonas, luces LED/RGB/neón y oleadas
│   ├── lighting.js                           # Iluminación dinámica Vice con mezcla ponderada y tope anti-sobreexposición
│   ├── assets.js                             # Cargador de los 45 PNG transparentes (generado por process-sprites.ps1)
│   ├── world.js                              # Escenarios nocturnos Vice, profundidad 2.5D, Kick K, Ero-Me y parallax
│   ├── sprites.js                            # Render iluminado de Big Daddy (23 frames), 3 jefes (18 frames) y enemigos nocturnos
│   ├── entities.js                           # Arquetipos de enemigos, los 3 jefes, props 2.5D y comida
│   ├── cutscenes.js                          # Escenas pre-jefe estilo anime con speedlines y artes VS
│   ├── tutorial.js                           # Tutorial interactivo obligatorio por pasos + tip de HYPE + botón Saltar
│   └── engine.js                             # Loop 60 FPS, cámara look-ahead, GO! vibrante, combate e IA de los 3 jefes
├── assets/
│   ├── raw/                                  # Hojas originales 3x2 / 2x2 (fondo #FF00FF)
│   ├── frames/                               # 23 sprites y caras reactivas de Big Daddy
│   ├── bosses/                               # 18 sprites de combate de Palipa, Felicia Smoke y Profesor Ghibli
│   └── vs/                                   # 4 artes grandes estilo anime para escenas pre-jefe
├── dist/
│   └── BIG-DADDY-LA-PELEA-POR-FELICIA.html   # Build portátil offline autocontenido
├── process-sprites.ps1                       # Recorta todas las hojas, limpia fondo magenta y regenera src/assets.js
└── build-portable.ps1                        # Empaqueta todo (incluyendo los 45 PNG en base64) en dist/
```

---

## 🛠️ Desarrollo y Reempaquetado

```powershell
# Verificar sintaxis JS
Get-ChildItem src\*.js | ForEach-Object { node --check $_.FullName }

# Reprocesar sprites tras cambiar hojas en assets/raw/
powershell -ExecutionPolicy Bypass -File .\process-sprites.ps1

# Reconstruir HTML portátil offline
powershell -ExecutionPolicy Bypass -File .\build-portable.ps1
```
