# BIG DADDY: La Pelea por Felicia (`HOBO_DADDY`) — Beat 'em up 2.5D estilo Flash 2010

Clon/homenaje jugable en navegador del clásico *Hobo* (era Flash 2008–2010), hecho en **HTML5 Canvas + JavaScript puro** (cero frameworks, cero dependencias externas) y empaquetable en un único archivo `.html` portátil.

> 🤖 **¿Eres una IA (o le estás pasando este repo a una IA) para hacer cambios?**
> Lee primero [`AGENTS.md`](./AGENTS.md): ahí está la guía técnica exacta, convenciones del motor, pipeline de sprites/build y una instrucción especial para colaboradores.

---

## 🎮 Cómo jugar al instante

Tienes dos opciones (ambas son idénticas en gráficos, audio y jugabilidad):

1. **Desarrollo / edición rápida:** abre `index.html` directamente en Chrome, Edge o Firefox (funciona tanto con doble clic por `file://` como con cualquier servidor local).
2. **Versión portátil para compartir (Discord / correo):** abre o envía `dist/BIG-DADDY-LA-PELEA-POR-FELICIA.html`. Trae todo embebido (CSS, JS, sprites en base64 y sintetizador de audio) en un solo archivo offline de ~773 KB.

### Controles

| Acción | Modo Clásico (por defecto) | Modo Alternativo (`WASD+J/K` en barra superior) |
|---|---|---|
| Moverse (calle 2.5D) | `← ↑ ↓ →` | `W A S D` (o Flechas) |
| Correr (sprint) | Doble toque `←` o `→` | Doble toque `A` o `D` |
| Golpe / Agarrar basura o comida | `A` (o `J`) | `J` |
| Patada / Lanzar objeto | `S` (o `K`) | `K` |
| Saltar (+ golpe aéreo) | `Espacio` o `D` | `Espacio` o `L` |
| Pausa y Libro de Combos | `P` o `Esc` | `P` o `Esc` |
| Silenciar música / Pantalla completa | `M` / `F` | `M` / `F` |

### Combos desbloqueables

Al derrotar oleadas por la calle se desbloquean 6 técnicas especiales (en modo `WASD+J/K`, `A = J` y `S = K`):

- `A - A - S` — **Escupitajo Certero** (proyectil rápido a distancia)
- `S - S - A` — **Eructo Tóxico** (onda expansiva en cono que empuja grupos)
- `A - S - A` — **Nube Tóxica** (gas persistente en el área que daña por ticks)
- `A - A - A - S` — **Moco Bala** (proyectil perforante que rompe escudos)
- `S - A - S` — **Panzazo Callejero** (salto horizontal con onda de choque al caer)
- `A - S - S - A` — **Chorro Vomitivo** (rayo continuo definitivo que rompe escudos y barre la calle)

### Claves secretas (botón *CLAVES* en el menú)

- `COMBOS` (o `BASURA`) — Desbloquea todos los combos desde el inicio.
- `INMORTAL` (o `DIOS`) — Vida infinita.
- `JEFE` (o `BOSS`) — Salta directo al enfrentamiento final contra el Comisario Bigotes (con todos los combos).
- `RESET` — Limpia todas las claves activas.

---

## 🗂️ Estructura del proyecto

El proyecto usa scripts clásicos ordenados bajo el namespace global `window.HoboGame` (sin ES Modules `import/export`) a propósito, para que `index.html` funcione sin errores CORS en `file://` y para poder concatenar todo fácilmente en el HTML portátil.

```text
.
├── index.html                      # Entrada principal, interfaz estilo ventana Flash 2010 y carga de scripts
├── styles.css                      # Estilos del marco Flash, menús, modales y libro de combos
├── src/
│   ├── constants.js                # Resolución (960x540), límites 2.5D, dificultades, 5 zonas y 7 encuentros/oleadas
│   ├── audio.js                    # Motor Web Audio API procedural (SFX de golpes/combos + música punk-rock y tema de jefe)
│   ├── combos.js                   # Definición de los 6 combos desbloqueables y matcher del buffer de teclas
│   ├── world.js                    # Renderizado de cielo, paralaje urbano y las 5 zonas callejeras (4900px)
│   ├── hero_frames.js              # 17 sprites/caras del protagonista embebidos en base64 (auto-generado)
│   ├── sprites.js                  # Dibujado del protagonista (sprites + caras HUD + tarjetas cut-in), enemigos, props y FX
│   ├── entities.js                 # Fábricas y estadísticas de jugador, 6 tipos de enemigos, objetos lanzables y comida
│   └── engine.js                   # Loop principal (60 FPS), controles, intro, física 2.5D, combate, IA, cámara y HUD
├── assets/
│   ├── raw/                        # Hojas originales 3x2 (fondo magenta #FF00FF) usadas para generar los fotogramas
│   └── frames/                     # Los 17 PNG transparentes ya recortados (11 cuerpo completo + 6 caras reactivas)
├── dist/
│   └── HOBO-PELEA-CALLEJERA.html   # Build portátil autocontenido (generado por build-portable.ps1)
├── process-sprites.ps1             # Recorta las hojas 3x2 de assets/raw/, limpia fondo magenta y regenera src/hero_frames.js
├── build-portable.ps1              # Empaqueta index.html + styles.css + src/*.js en dist/BIG-DADDY-LA-PELEA-POR-FELICIA.html
├── AGENTS.md                       # Guía técnica para IAs + gatillado especial para colaboradores
└── CLAUDE.md                       # Puntero corto hacia AGENTS.md
```

---

## 🛠️ Cómo modificar, tunear y reempaquetar

### 1. Editar el juego y probar cambios
- Edita cualquier archivo en `src/`, `index.html` o `styles.css`.
- Recarga `index.html` en tu navegador (o sirve la carpeta con cualquier servidor local, por ejemplo `npx serve .` o `python -m http.server 8000`).
- Verifica que no haya errores de sintaxis en JavaScript (si tienes Node):
  ```powershell
  Get-ChildItem src\*.js | ForEach-Object { node --check $_.FullName }
  ```

### 2. Regenerar el archivo portátil (`dist/BIG-DADDY-LA-PELEA-POR-FELICIA.html`)
Cada vez que hagas cambios en `index.html`, `styles.css` o `src/*.js`, corre en Windows PowerShell:
```powershell
powershell -ExecutionPolicy Bypass -File .\build-portable.ps1
```
Eso reconstruye `dist/BIG-DADDY-LA-PELEA-POR-FELICIA.html` listo para compartir.

### 3. Actualizar sprites del protagonista
Si reemplazas alguna hoja 3x2 (fondo sólido `#FF00FF`) en `assets/raw/`:
- `hero_action_sheet.jpg` → `idle`, `walk`, `punch`, `kick`, `hurt`
- `hero_combos_sheet.jpg` → `burp`, `booger`, `fart`, `belly`, `puke`, `sleep`
- `hero_faces_sheet.jpg` → `face_normal`, `face_angry`, `face_hurt`, `face_burp`, `face_smug`, `face_ultimate`

Ejecuta `process-sprites.ps1` para recortar, limpiar bordes magenta y regenerar `src/hero_frames.js` (y luego corre `build-portable.ps1`).

### 4. Guía rápida para expansiones futuras
- **Agregar música propia (ej. exportada de FL Studio):** edita `src/audio.js` para cargar bucles `.mp3`/`.ogg` (o incrustarlos como data URI base64 si quieres mantener el archivo portátil 100% autocontenido) reemplazando o alternando el loop procedural de `startMusic('street' | 'boss')`.
- **Agregar más niveles o zonas:** revisa `WORLD_LENGTH`, `ZONES` y `ENCOUNTERS` en `src/constants.js` + los fondos en `src/world.js`.
- **Agregar enemigos nuevos:** añade el arquetipo en `ENEMY_SPECS` (`src/entities.js`), su estilo visual en `getCharStyle` (`src/sprites.js`) y su comportamiento en `_updateEnemies` (`src/engine.js`).
- **Agregar combos nuevos:** añádelo a `COMBOS` en `src/combos.js`, su efecto en `_triggerSpecialCombo` (`src/engine.js`) y su render de proyectil en `drawProjectile` (`src/sprites.js`).

---

## 🤝 Flujo rápido con Git (para colaboradores)

```bash
# Clonar el repo
git clone https://github.com/maurosanvargas/HOBO_DADDY.git
cd HOBO_DADDY

# Crear una rama para probar un cambio sin romper main
git checkout -b mi-cambio

# Guardar y subir cambios
git add .
git commit -m "Describe tu cambio aquí"
git push -u origin mi-cambio
```

> Nota: Si eres colaborador y le pasas este proyecto a tu IA favorita (ChatGPT, Claude, Cursor, Antigravity, Codex, etc.), dile que lea `AGENTS.md` y dile quién eres 😉.
