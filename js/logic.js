/**
 * Motor puro del juego Number SW.
 * Encapsula los secretos en memoria de módulo (sin exponerlos en el DOM ni consola).
*/
(function (global) {
  'use strict';

  const NumberSW = (global.NumberSW = global.NumberSW || {});
  const { randomInt, generateUniqueDigits, parseStrictInt } = NumberSW.Security;

  const BINARY_DIFFICULTIES = {
    padawan: { id: 'padawan', label: 'Padawan', min: 1, max: 20, shields: 6, timeSec: 45, basePoints: 100 },
    caballero: { id: 'caballero', label: 'Caballero', min: 1, max: 100, shields: 8, timeSec: 60, basePoints: 200 },
    maestro: { id: 'maestro', label: 'Maestro', min: 1, max: 500, shields: 10, timeSec: 90, basePoints: 400 }
  };

  const JEDI_CONFIGS = {
    3: { length: 3, label: '3 Dígitos (Padawan)', shields: 8, timeSec: 90, basePoints: 260 },
    4: { length: 4, label: '4 Dígitos (Maestro)', shields: 10, timeSec: 120, basePoints: 450 }
  };

  const ACHIEVEMENTS = [
    { id: 'first_win', title: 'Despertar de la Fuerza', desc: 'Gana tu primera ronda en cualquier modo.' },
    { id: 'binary_master', title: 'Mente Binaria', desc: 'Completa una ronda en Número Secreto con 90%+ de eficiencia.' },
    { id: 'maestro_500', title: 'Maestro del Hiperespacio', desc: 'Vence en dificultad Maestro (1–500).' },
    { id: 'streak_3', title: 'Racha Imparable', desc: 'Alcanza una racha de 3 victorias consecutivas.' },
    { id: 'jedi_code_win', title: 'Descifrador Jedi', desc: 'Descifra un Código Jedi completo.' },
    { id: 'jedi_code_4', title: 'Arquitecto del Templo', desc: 'Descifra un Código Jedi de 4 dígitos.' },
    { id: 'math_recharge', title: 'Disciplina Mental', desc: 'Recarga Energía de la Fuerza resolviendo un reto mental.' },
    { id: 'light_paragon', title: 'Equilibrio en la Fuerza', desc: 'Alcanza 90% o más de afinidad con el Lado Luminoso.' }
  ];

  // Estado secreto encapsulado (no accesible directamente desde window)
  let secretValue = null;
  let roundState = null;

  function isPrime(n) {
    if (n < 2) return false;
    if (n === 2) return true;
    if (n % 2 === 0) return false;
    const limit = Math.floor(Math.sqrt(n));
    for (let i = 3; i <= limit; i += 2) {
      if (n % i === 0) return false;
    }
    return true;
  }

  function getThermalInfo(distance, maxRange) {
    const ratio = distance / maxRange;
    if (ratio <= 0.03 || distance <= 1) {
      return { level: 'burning', label: '¡Ardiendo! Estás a milímetros' };
    }
    if (ratio <= 0.1) {
      return { level: 'hot', label: 'Caliente: muy cerca del objetivo' };
    }
    if (ratio <= 0.25) {
      return { level: 'warm', label: 'Tibio: vas por buen camino' };
    }
    return { level: 'cold', label: 'Frío: aún estás lejos' };
  }

  function getMidpoint(low, high) {
    return Math.floor((low + high) / 2);
  }

  function startBinaryRound(difficultyId) {
    const cfg = BINARY_DIFFICULTIES[difficultyId] || BINARY_DIFFICULTIES.caballero;
    secretValue = randomInt(cfg.min, cfg.max);

    roundState = {
      mode: 'binary',
      difficulty: cfg.id,
      config: cfg,
      status: 'playing', // 'playing' | 'won' | 'lost'
      shieldsMax: cfg.shields,
      shieldsLeft: cfg.shields,
      lowBound: cfg.min,
      highBound: cfg.max,
      attempts: 0,
      optimalAttempts: Math.ceil(Math.log2(cfg.max - cfg.min + 1)),
      history: [],
      usedScanner: false,
      usedProperty: false,
      lastClue: null,
      scoreEarned: 0,
      efficiencyPct: null,
      startedAt: Date.now()
    };

    return getPublicState();
  }

  function startJediRound(length) {
    const cfg = JEDI_CONFIGS[length] || JEDI_CONFIGS[3];
    secretValue = generateUniqueDigits(cfg.length);

    roundState = {
      mode: 'jedi',
      jediLength: cfg.length,
      config: cfg,
      status: 'playing',
      shieldsMax: cfg.shields,
      shieldsLeft: cfg.shields,
      attempts: 0,
      history: [],
      usedScanner: false,
      usedDiscard: false,
      revealedDigits: [], // { index, digit }
      eliminatedDigits: [],
      scoreEarned: 0,
      startedAt: Date.now()
    };

    return getPublicState();
  }

  function evaluateBinaryStepQuality(guess, lowBefore, highBefore) {
    if (guess < lowBefore || guess > highBefore) {
      return { quality: 'wasted', note: 'Fuera del rango ya conocido' };
    }
    const span = highBefore - lowBefore + 1;
    if (span <= 2) {
      return { quality: 'optimal', note: 'Cierre directo del rango' };
    }
    const mid = getMidpoint(lowBefore, highBefore);
    const deviation = Math.abs(guess - mid) / span;
    if (deviation <= 0.12) {
      return { quality: 'optimal', note: 'División binaria óptima (~50/50)' };
    }
    if (deviation <= 0.25) {
      return { quality: 'good', note: 'Buen recorte del espacio' };
    }
    return { quality: 'suboptimal', note: 'Corte desbalanceado (lejos del punto medio)' };
  }

  function computeBinaryEfficiency(state) {
    if (state.history.length === 0) return 0;
    let stepScore = 0;
    for (let i = 0; i < state.history.length; i++) {
      const q = state.history[i].quality;
      if (q === 'optimal') stepScore += 1;
      else if (q === 'good') stepScore += 0.78;
      else if (q === 'suboptimal') stepScore += 0.45;
      else stepScore += 0.1;
    }
    const avgQuality = stepScore / state.history.length;
    const attemptRatio = Math.min(1, state.optimalAttempts / Math.max(1, state.attempts));
    const rawPct = Math.round((avgQuality * 0.55 + attemptRatio * 0.45) * 100);
    return Math.max(10, Math.min(100, rawPct));
  }

  function submitBinaryGuess(rawInput, timeBonusSec) {
    if (!roundState || roundState.mode !== 'binary' || roundState.status !== 'playing') {
      return { ok: false, error: 'La ronda no está activa.' };
    }

    const guess = parseStrictInt(String(rawInput));
    const { min, max, basePoints } = roundState.config;
    if (guess === null || guess < min || guess > max) {
      return {
        ok: false,
        error: `Ingresa un número entero válido entre ${min} y ${max}.`
      };
    }

    // Evitar repetir exactamente un intento ya realizado si es el mismo número
    for (let i = 0; i < roundState.history.length; i++) {
      if (roundState.history[i].guess === guess) {
        return {
          ok: false,
          error: `Ya probaste el número ${guess} en esta ronda.`
        };
      }
    }

    const lowBefore = roundState.lowBound;
    const highBefore = roundState.highBound;
    const midBefore = getMidpoint(lowBefore, highBefore);
    const stepEval = evaluateBinaryStepQuality(guess, lowBefore, highBefore);

    roundState.attempts += 1;

    if (guess === secretValue) {
      roundState.status = 'won';
      roundState.lowBound = guess;
      roundState.highBound = guess;
      roundState.history.push({
        attempt: roundState.attempts,
        guess,
        direction: 'hit',
        lowBefore,
        highBefore,
        optimalMid: midBefore,
        quality: stepEval.quality,
        note: 'Objetivo encontrado',
        thermal: { level: 'hit', label: '¡Impacto directo!' }
      });

      const efficiency = computeBinaryEfficiency(roundState);
      roundState.efficiencyPct = efficiency;
      const shieldBonus = roundState.shieldsLeft * 18;
      const effBonus = Math.round(efficiency * 1.2);
      const speedBonus = Math.max(0, Number(timeBonusSec) || 0) * 3;
      roundState.scoreEarned = basePoints + shieldBonus + effBonus + speedBonus;

      return {
        ok: true,
        outcome: 'won',
        revealedSecret: secretValue,
        state: getPublicState()
      };
    }

    // Fallo
    roundState.shieldsLeft = Math.max(0, roundState.shieldsLeft - 1);
    const direction = guess > secretValue ? 'high' : 'low';
    if (direction === 'high' && guess - 1 < roundState.highBound) {
      roundState.highBound = Math.max(roundState.lowBound, guess - 1);
    } else if (direction === 'low' && guess + 1 > roundState.lowBound) {
      roundState.lowBound = Math.min(roundState.highBound, guess + 1);
    }

    const thermal = getThermalInfo(Math.abs(guess - secretValue), max - min + 1);

    roundState.history.push({
      attempt: roundState.attempts,
      guess,
      direction,
      lowBefore,
      highBefore,
      optimalMid: midBefore,
      quality: stepEval.quality,
      note: stepEval.note,
      thermal
    });

    if (roundState.shieldsLeft === 0) {
      roundState.status = 'lost';
      roundState.efficiencyPct = computeBinaryEfficiency(roundState);
      return {
        ok: true,
        outcome: 'lost',
        revealedSecret: secretValue,
        state: getPublicState()
      };
    }

    return {
      ok: true,
      outcome: 'continue',
      direction,
      thermal,
      state: getPublicState()
    };
  }

  function submitJediGuess(rawCode, timeBonusSec) {
    if (!roundState || roundState.mode !== 'jedi' || roundState.status !== 'playing') {
      return { ok: false, error: 'La ronda de Código Jedi no está activa.' };
    }

    const code = String(rawCode || '').trim();
    const len = roundState.jediLength;
    const regex = new RegExp(`^\\d{${len}}$`);
    if (!regex.test(code)) {
      return { ok: false, error: `El código debe tener exactamente ${len} dígitos.` };
    }

    const uniqueCheck = new Set(code.split(''));
    if (uniqueCheck.size !== len) {
      return { ok: false, error: 'Los dígitos del código no pueden repetirse.' };
    }

    for (let i = 0; i < roundState.history.length; i++) {
      if (roundState.history[i].code === code) {
        return { ok: false, error: `Ya enviaste la combinación ${code}.` };
      }
    }

    roundState.attempts += 1;

    let bulls = 0; // Dígito y posición exactos
    let cows = 0;  // Dígito presente en otra posición
    for (let i = 0; i < len; i++) {
      if (code[i] === secretValue[i]) {
        bulls += 1;
      } else if (secretValue.includes(code[i])) {
        cows += 1;
      }
    }

    roundState.history.push({
      attempt: roundState.attempts,
      code,
      bulls,
      cows,
      misses: len - bulls - cows
    });

    if (bulls === len) {
      roundState.status = 'won';
      const shieldBonus = roundState.shieldsLeft * 25;
      const speedBonus = Math.max(0, Number(timeBonusSec) || 0) * 3;
      roundState.scoreEarned = roundState.config.basePoints + shieldBonus + speedBonus;
      return {
        ok: true,
        outcome: 'won',
        revealedSecret: secretValue,
        state: getPublicState()
      };
    }

    roundState.shieldsLeft = Math.max(0, roundState.shieldsLeft - 1);
    if (roundState.shieldsLeft === 0) {
      roundState.status = 'lost';
      return {
        ok: true,
        outcome: 'lost',
        revealedSecret: secretValue,
        state: getPublicState()
      };
    }

    return {
      ok: true,
      outcome: 'continue',
      bulls,
      cows,
      state: getPublicState()
    };
  }

  function forceTimeoutLoss() {
    if (!roundState || roundState.status !== 'playing') {
      return null;
    }
    roundState.shieldsLeft = 0;
    roundState.status = 'lost';
    if (roundState.mode === 'binary') {
      roundState.efficiencyPct = computeBinaryEfficiency(roundState);
    }
    return {
      outcome: 'lost',
      revealedSecret: secretValue,
      state: getPublicState()
    };
  }

  /**
   * Poder 1: Escáner táctico.
   * - En modo binario: recorta a la mitad el rango actual [lowBound, highBound] alrededor del secreto.
   * - En modo Código Jedi: revela un dígito y su posición exacta.
   */
  function applyScannerPower() {
    if (!roundState || roundState.status !== 'playing') {
      return { ok: false, error: 'Solo disponible durante una ronda activa.' };
    }
    if (roundState.usedScanner) {
      return { ok: false, error: 'Ya usaste el Escáner en esta ronda.' };
    }

    if (roundState.mode === 'binary') {
      const span = roundState.highBound - roundState.lowBound + 1;
      if (span <= 2) {
        return { ok: false, error: 'El rango ya está reducido a 2 opciones o menos.' };
      }
      const mid = getMidpoint(roundState.lowBound, roundState.highBound);
      if (secretValue <= mid) {
        roundState.highBound = mid;
      } else {
        roundState.lowBound = mid + 1;
      }
      roundState.usedScanner = true;
      roundState.lastClue = `Escáner activo: el objetivo está entre ${roundState.lowBound} y ${roundState.highBound}.`;
      return { ok: true, clue: roundState.lastClue, state: getPublicState() };
    }

    if (roundState.mode === 'jedi') {
      const unrevealed = [];
      for (let i = 0; i < roundState.jediLength; i++) {
        const already = roundState.revealedDigits.some((item) => item.index === i);
        if (!already) unrevealed.push(i);
      }
      if (unrevealed.length <= 1) {
        return { ok: false, error: 'Ya conoces suficientes posiciones del código.' };
      }
      const pickIdx = unrevealed[randomInt(0, unrevealed.length - 1)];
      const digit = secretValue[pickIdx];
      roundState.revealedDigits.push({ index: pickIdx, digit });
      roundState.usedScanner = true;
      return {
        ok: true,
        clue: `Escáner: la posición ${pickIdx + 1} contiene el dígito ${digit}.`,
        revealed: { index: pickIdx, digit },
        state: getPublicState()
      };
    }

    return { ok: false, error: 'Modo no compatible.' };
  }

  /**
   * Poder 2: Propiedad / Descarte.
   * - En modo binario: revela paridad y si es primo o múltiplo de 3/5.
   * - En modo Código Jedi: descarta 2 dígitos que NO están en el código.
   */
  function applySecondaryPower() {
    if (!roundState || roundState.status !== 'playing') {
      return { ok: false, error: 'Solo disponible durante una ronda activa.' };
    }

    if (roundState.mode === 'binary') {
      if (roundState.usedProperty) {
        return { ok: false, error: 'Ya usaste la lectura de Propiedades en esta ronda.' };
      }
      const parity = secretValue % 2 === 0 ? 'par' : 'impar';
      let extra = '';
      if (secretValue % 5 === 0) extra = ' y es múltiplo de 5';
      else if (secretValue % 3 === 0) extra = ' y es múltiplo de 3';
      else if (isPrime(secretValue)) extra = ' y es un número primo';
      else extra = ' y no es primo ni múltiplo de 3 o 5';

      roundState.usedProperty = true;
      roundState.lastClue = `Propiedad: el número es ${parity}${extra}.`;
      return { ok: true, clue: roundState.lastClue, state: getPublicState() };
    }

    if (roundState.mode === 'jedi') {
      if (roundState.usedDiscard) {
        return { ok: false, error: 'Ya usaste el Descarte en esta ronda.' };
      }
      const candidates = [];
      for (let d = 0; d <= 9; d++) {
        const ch = String(d);
        if (!secretValue.includes(ch) && !roundState.eliminatedDigits.includes(ch)) {
          candidates.push(ch);
        }
      }
      if (candidates.length === 0) {
        return { ok: false, error: 'No quedan dígitos por descartar.' };
      }
      const picked = [];
      const count = Math.min(2, candidates.length);
      for (let i = 0; i < count; i++) {
        const idx = randomInt(0, candidates.length - 1);
        picked.push(candidates[idx]);
        roundState.eliminatedDigits.push(candidates[idx]);
        candidates.splice(idx, 1);
      }
      roundState.usedDiscard = true;
      return {
        ok: true,
        clue: `Descarte: los dígitos ${picked.join(' y ')} NO están en el código.`,
        eliminated: picked,
        state: getPublicState()
      };
    }

    return { ok: false, error: 'Modo no compatible.' };
  }

  /**
   * Genera un reto rápido de agilidad mental para recargar Energía de la Fuerza.
   */
  function generateMentalChallenge() {
    const kind = randomInt(0, 2);
    if (kind === 0) {
      const a = randomInt(12, 49);
      const b = randomInt(7, 29);
      return {
        prompt: `¿Cuánto es ${a} + ${b}?`,
        answer: a + b
      };
    }
    if (kind === 1) {
      const a = randomInt(4, 12);
      const b = randomInt(3, 9);
      const c = randomInt(2, 15);
      return {
        prompt: `Calcula: (${a} × ${b}) − ${c}`,
        answer: a * b - c
      };
    }
    const start = randomInt(2, 9);
    const step = randomInt(3, 8);
    return {
      prompt: `Completa la serie: ${start}, ${start + step}, ${start + step * 2}, __`,
      answer: start + step * 3
    };
  }

  function getRankTitle(profile) {
    if (profile.alignment < 30) {
      return profile.wins >= 8 ? 'Lord Sith' : 'Aprendiz Sith';
    }
    if (profile.wins >= 15 && profile.alignment >= 75) return 'Gran Maestro Jedi';
    if (profile.wins >= 8) return 'Maestro Jedi';
    if (profile.wins >= 3) return 'Caballero Jedi';
    if (profile.wins >= 1) return 'Padawan';
    return 'Iniciado';
  }

  function evaluateAchievements(profile, roundResult) {
    const newlyUnlocked = [];
    const have = new Set(profile.unlockedAchievements);

    function unlock(id) {
      if (!have.has(id)) {
        have.add(id);
        profile.unlockedAchievements.push(id);
        newlyUnlocked.push(ACHIEVEMENTS.find((a) => a.id === id));
      }
    }

    if (profile.wins >= 1) unlock('first_win');
    if (profile.streak >= 3) unlock('streak_3');
    if (profile.alignment >= 90) unlock('light_paragon');
    if (profile.jediWins >= 1) unlock('jedi_code_win');

    if (roundResult && roundResult.outcome === 'won') {
      const st = roundResult.state;
      if (st.mode === 'binary') {
        if (st.efficiencyPct >= 90) unlock('binary_master');
        if (st.difficulty === 'maestro') unlock('maestro_500');
      } else if (st.mode === 'jedi' && st.jediLength === 4) {
        unlock('jedi_code_4');
      }
    }

    if (roundResult && roundResult.mathRecharge) {
      unlock('math_recharge');
    }

    return newlyUnlocked.filter(Boolean);
  }

  function getPublicState() {
    if (!roundState) return null;
    // Copia superficial segura sin incluir nunca 'secretValue'
    const clone = Object.assign({}, roundState);
    clone.history = roundState.history.slice();
    if (roundState.mode === 'binary') {
      clone.suggestedMid = getMidpoint(roundState.lowBound, roundState.highBound);
      clone.remainingCount = Math.max(1, roundState.highBound - roundState.lowBound + 1);
    } else if (roundState.mode === 'jedi') {
      clone.revealedDigits = roundState.revealedDigits.slice();
      clone.eliminatedDigits = roundState.eliminatedDigits.slice();
    }
    return clone;
  }

  NumberSW.Logic = {
    BINARY_DIFFICULTIES,
    JEDI_CONFIGS,
    ACHIEVEMENTS,
    startBinaryRound,
    startJediRound,
    submitBinaryGuess,
    submitJediGuess,
    forceTimeoutLoss,
    applyScannerPower,
    applySecondaryPower,
    generateMentalChallenge,
    getRankTitle,
    evaluateAchievements,
    getPublicState
  };
})(window);
