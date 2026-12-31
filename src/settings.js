(function () {
  window.HoboGame = window.HoboGame || {};

  const STORAGE_KEY = 'big_daddy_settings_v1';

  const PRESETS = {
    classic: {
      left: 'ArrowLeft',
      right: 'ArrowRight',
      up: 'ArrowUp',
      down: 'ArrowDown',
      punch: 'KeyA',
      kick: 'KeyS',
      jump: 'Space',
      dash: 'ShiftLeft',
      hype: 'KeyE',
      pause: 'KeyP'
    },
    wasd: {
      left: 'KeyA',
      right: 'KeyD',
      up: 'KeyW',
      down: 'KeyS',
      punch: 'KeyJ',
      kick: 'KeyK',
      jump: 'Space',
      dash: 'ShiftLeft',
      hype: 'KeyL',
      pause: 'KeyP'
    }
  };

  const DEFAULT_SETTINGS = {
    graphics: 'high', // 'low' | 'medium' | 'high'
    volumes: {
      master: 0.85,
      music: 0.58,
      sfx: 0.78,
      ui: 0.28 // Soft UI/achievement/GO chime so it never blasts ears!
    },
    scheme: 'classic',
    keybinds: Object.assign({}, PRESETS.classic),
    unlockedLevel: 0 // 0 = Level 1, 1 = Level 2, 2 = Level 3
  };

  const KEY_LABELS = {
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowUp: '↑',
    ArrowDown: '↓',
    Space: 'Espacio',
    ShiftLeft: 'Shift',
    ShiftRight: 'Shift Der',
    ControlLeft: 'Ctrl',
    Enter: 'Enter',
    Escape: 'Esc'
  };

  function formatKeyCode(code) {
    if (!code) return '?';
    if (KEY_LABELS[code]) return KEY_LABELS[code];
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    return code;
  }

  class SettingsManager {
    constructor() {
      this.data = this._load();
      this.listeners = [];
    }

    _load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return this._cloneDefault();
        const parsed = JSON.parse(raw);
        const merged = this._cloneDefault();
        if (['low', 'medium', 'high'].includes(parsed.graphics)) merged.graphics = parsed.graphics;
        if (parsed.volumes) {
          ['master', 'music', 'sfx', 'ui'].forEach((k) => {
            if (typeof parsed.volumes[k] === 'number') {
              merged.volumes[k] = Math.max(0, Math.min(1, parsed.volumes[k]));
            }
          });
        }
        if (parsed.scheme === 'wasd' || parsed.scheme === 'classic') merged.scheme = parsed.scheme;
        if (parsed.keybinds && typeof parsed.keybinds === 'object') {
          Object.keys(merged.keybinds).forEach((k) => {
            if (typeof parsed.keybinds[k] === 'string' && parsed.keybinds[k]) {
              merged.keybinds[k] = parsed.keybinds[k];
            }
          });
        }
        if (typeof parsed.unlockedLevel === 'number') {
          merged.unlockedLevel = Math.max(0, Math.min(2, parsed.unlockedLevel));
        }
        return merged;
      } catch (e) {
        return this._cloneDefault();
      }
    }

    _cloneDefault() {
      return {
        graphics: DEFAULT_SETTINGS.graphics,
        volumes: Object.assign({}, DEFAULT_SETTINGS.volumes),
        scheme: DEFAULT_SETTINGS.scheme,
        keybinds: Object.assign({}, DEFAULT_SETTINGS.keybinds),
        unlockedLevel: DEFAULT_SETTINGS.unlockedLevel
      };
    }

    save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch (e) {
        // Ignore storage errors (private mode)
      }
      this.listeners.forEach((fn) => fn(this.data));
    }

    onChange(fn) {
      this.listeners.push(fn);
    }

    applyPreset(name) {
      if (!PRESETS[name]) return;
      this.data.scheme = name;
      this.data.keybinds = Object.assign({}, PRESETS[name]);
      this.save();
    }

    setKeybind(action, code) {
      if (!this.data.keybinds.hasOwnProperty(action)) return;
      this.data.keybinds[action] = code;
      this.save();
    }

    matches(action, code) {
      const bound = this.data.keybinds[action];
      if (code === bound) return true;
      // Allow ShiftRight whenever ShiftLeft is bound to dash
      if (action === 'dash' && bound === 'ShiftLeft' && code === 'ShiftRight') return true;
      if (action === 'pause' && code === 'Escape') return true;
      return false;
    }

    unlockLevel(idx) {
      if (idx > this.data.unlockedLevel) {
        this.data.unlockedLevel = Math.min(2, idx);
        this.save();
      }
    }

    getLabel(action) {
      return formatKeyCode(this.data.keybinds[action]);
    }
  }

  window.HoboGame.formatKeyCode = formatKeyCode;
  window.HoboGame.Settings = new SettingsManager();
})();
