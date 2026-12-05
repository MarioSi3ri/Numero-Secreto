/**
 * Gestión segura y validada del progreso persistente en "localStorage".
 */
(function (global) {
  'use strict';

  const NumberSW = (global.NumberSW = global.NumberSW || {});
  const { clampInt } = NumberSW.Security;

  const STORAGE_KEY = 'number_sw_profile_v1';

  const VALID_DIFFICULTIES = ['padawan', 'caballero', 'maestro'];
  const VALID_JEDI_LENGTHS = [3, 4];
  const VALID_MODES = ['binary', 'jedi'];

  function createDefaultProfile() {
    return {
      version: 1,
      score: 0,
      streak: 0,
      bestStreak: 0,
      forceEnergy: 2,
      alignment: 65, // 0 = Lado Oscuro total, 100 = Lado Luminoso total
      gamesPlayed: 0,
      wins: 0,
      binaryRounds: 0,
      binaryEfficiencySum: 0,
      jediWins: 0,
      jediBestAttempts: null,
      unlockedAchievements: [],
      settings: {
        mode: 'binary',
        difficulty: 'caballero',
        jediLength: 3,
        trainerEnabled: true,
        timerEnabled: false,
        soundEnabled: true
      }
    };
  }

  function sanitizeProfile(raw) {
    const def = createDefaultProfile();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return def;
    }

    const profile = {
      version: 1,
      score: clampInt(raw.score, 0, 9999999, 0),
      streak: clampInt(raw.streak, 0, 9999, 0),
      bestStreak: clampInt(raw.bestStreak, 0, 9999, 0),
      forceEnergy: clampInt(raw.forceEnergy, 0, 5, 2),
      alignment: clampInt(raw.alignment, 0, 100, 65),
      gamesPlayed: clampInt(raw.gamesPlayed, 0, 999999, 0),
      wins: clampInt(raw.wins, 0, 999999, 0),
      binaryRounds: clampInt(raw.binaryRounds, 0, 999999, 0),
      binaryEfficiencySum: clampInt(raw.binaryEfficiencySum, 0, 99999900, 0),
      jediWins: clampInt(raw.jediWins, 0, 999999, 0),
      jediBestAttempts:
        raw.jediBestAttempts === null || raw.jediBestAttempts === undefined
          ? null
          : clampInt(raw.jediBestAttempts, 1, 50, null),
      unlockedAchievements: [],
      settings: Object.assign({}, def.settings)
    };

    if (profile.wins > profile.gamesPlayed) {
      profile.wins = profile.gamesPlayed;
    }
    if (profile.bestStreak < profile.streak) {
      profile.bestStreak = profile.streak;
    }

    if (Array.isArray(raw.unlockedAchievements)) {
      const seen = new Set();
      for (let i = 0; i < raw.unlockedAchievements.length; i++) {
        const id = raw.unlockedAchievements[i];
        if (typeof id === 'string' && /^[a-z0-9_]{1,40}$/.test(id) && !seen.has(id)) {
          seen.add(id);
          profile.unlockedAchievements.push(id);
        }
      }
    }

    if (raw.settings && typeof raw.settings === 'object') {
      if (VALID_MODES.includes(raw.settings.mode)) {
        profile.settings.mode = raw.settings.mode;
      }
      if (VALID_DIFFICULTIES.includes(raw.settings.difficulty)) {
        profile.settings.difficulty = raw.settings.difficulty;
      }
      const jLen = Number(raw.settings.jediLength);
      if (VALID_JEDI_LENGTHS.includes(jLen)) {
        profile.settings.jediLength = jLen;
      }
      if (typeof raw.settings.trainerEnabled === 'boolean') {
        profile.settings.trainerEnabled = raw.settings.trainerEnabled;
      }
      if (typeof raw.settings.timerEnabled === 'boolean') {
        profile.settings.timerEnabled = raw.settings.timerEnabled;
      }
      if (typeof raw.settings.soundEnabled === 'boolean') {
        profile.settings.soundEnabled = raw.settings.soundEnabled;
      }
    }

    return profile;
  }

  function loadProfile() {
    try {
      const rawText = global.localStorage.getItem(STORAGE_KEY);
      if (!rawText) return createDefaultProfile();
      const parsed = JSON.parse(rawText);
      return sanitizeProfile(parsed);
    } catch (_err) {
      return createDefaultProfile();
    }
  }

  function saveProfile(profile) {
    try {
      const clean = sanitizeProfile(profile);
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
      return clean;
    } catch (_err) {
      return profile;
    }
  }

  function resetProfile() {
    const def = createDefaultProfile();
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (_err) {
      // Ignorar si localStorage está restringido
    }
    return def;
  }

  NumberSW.Storage = {
    loadProfile,
    saveProfile,
    resetProfile,
    createDefaultProfile
  };
})(window);
