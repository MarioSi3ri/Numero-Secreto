/**
 * Utilidades de seguridad, aleatoriedad criptográfica y manipulación segura del DOM.
 * Evita el uso de innerHTML con datos dinámicos y valida entradas/almacenamiento.
 */
(function (global) {
  'use strict';

  const NumberSW = (global.NumberSW = global.NumberSW || {});

  /**
   * Genera un entero aleatorio uniforme en [min, max] usando Web Crypto API
   * con muestreo por rechazo para evitar sesgo de módulo.
  */
  function randomInt(min, max) {
    const low = Math.ceil(Number(min));
    const high = Math.floor(Number(max));
    if (!Number.isFinite(low) || !Number.isFinite(high) || high < low) {
      throw new RangeError('Rango inválido para randomInt');
    }
    const range = high - low + 1;
    if (range === 1) return low;

    const cryptoObj = global.crypto || global.msCrypto;
    if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
      const maxUint32 = 0xffffffff;
      const limit = maxUint32 - ((maxUint32 + 1) % range);
      const buf = new Uint32Array(1);
      let candidate = 0;
      do {
        cryptoObj.getRandomValues(buf);
        candidate = buf[0];
      } while (candidate > limit);
      return low + (candidate % range);
    }

    return low + Math.floor(Math.random() * range);
  }

  /**
   * Genera una cadena de dígitos únicos [0-9] de longitud dada.
  */
  function generateUniqueDigits(length) {
    const len = Number(length);
    if (!Number.isInteger(len) || len < 1 || len > 10) {
      throw new RangeError('Longitud inválida para código de dígitos únicos');
    }
    const pool = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = randomInt(0, i);
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    return pool.slice(0, len).join('');
  }

  /**
   * Establece texto plano de forma segura (sin interpretar HTML).
  */
  function setText(el, text) {
    if (!el) return;
    el.textContent = text == null ? '' : String(text);
  }

  /**
   * Elimina todos los nodos hijos de un elemento de forma segura.
  */
  function clearChildren(el) {
    if (!el) return;
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  /**
   * Crea un elemento DOM con atributos/clases y texto seguro.
  */
  function createEl(tag, options) {
    const el = document.createElement(tag);
    if (!options) return el;

    if (options.className) {
      el.className = String(options.className);
    }
    if (options.text !== undefined) {
      el.textContent = String(options.text);
    }
    if (options.attrs && typeof options.attrs === 'object') {
      const keys = Object.keys(options.attrs);
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        const val = options.attrs[key];
        if (val !== undefined && val !== null) {
          el.setAttribute(key, String(val));
        }
      }
    }
    if (options.dataset && typeof options.dataset === 'object') {
      const dKeys = Object.keys(options.dataset);
      for (let i = 0; i < dKeys.length; i++) {
        const dKey = dKeys[i];
        el.dataset[dKey] = String(options.dataset[dKey]);
      }
    }
    return el;
  }

  /**
   * Limita un número entero a un rango seguro.
  */
  function clampInt(value, min, max, fallback) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    const truncated = Math.trunc(parsed);
    if (truncated < min) return min;
    if (truncated > max) return max;
    return truncated;
  }

  /**
   * Parsea de forma segura un entero estricto desde una cadena de entrada.
   * Rechaza decimales, notación científica o caracteres extraños.
  */
  function parseStrictInt(raw) {
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const num = Number(trimmed);
    if (!Number.isSafeInteger(num)) return null;
    return num;
  }

  NumberSW.Security = {
    randomInt,
    generateUniqueDigits,
    setText,
    clearChildren,
    createEl,
    clampInt,
    parseStrictInt
  };
})(window);
