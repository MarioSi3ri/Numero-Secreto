/**
 * Controlador principal de Number SW.
 * Conecta los eventos de usuario, temporizador, modales, audio y persistencia.
*/
(function (global) {
  'use strict';

  const NumberSW = (global.NumberSW = global.NumberSW || {});
  const { setText, parseStrictInt } = NumberSW.Security;
  const Storage = NumberSW.Storage;
  const Logic = NumberSW.Logic;
  const UI = NumberSW.UI;

  let profile = Storage.loadProfile();
  let jediBuffer = '';
  let jediNotes = {};
  let timerIntervalId = null;
  let secondsLeft = 0;
  let activeMathChallenge = null;
  let victoryDelayTimer = null;

  function cancelVictoryDelay() {
    if (victoryDelayTimer !== null) {
      global.clearTimeout(victoryDelayTimer);
      victoryDelayTimer = null;
    }
  }

  function stopRoundTimer() {
    if (timerIntervalId !== null) {
      global.clearInterval(timerIntervalId);
      timerIntervalId = null;
    }
  }

  function startRoundTimer(durationSec) {
    stopRoundTimer();
    if (!profile.settings.timerEnabled) {
      UI.renderTimer(0);
      return;
    }
    secondsLeft = durationSec;
    UI.renderTimer(secondsLeft);
    timerIntervalId = global.setInterval(() => {
      secondsLeft -= 1;
      UI.renderTimer(secondsLeft);
      if (secondsLeft <= 0) {
        stopRoundTimer();
        handleTimeoutLoss();
      }
    }, 1000);
  }

  function syncAll() {
    const state = Logic.getPublicState();
    if (!state) return;
    UI.renderHud(profile);
    UI.renderStatusPanel(state, profile);
    if (state.mode === 'binary') {
      UI.renderBinaryState(state, profile);
    } else {
      UI.renderJediState(state, profile, jediBuffer, jediNotes);
    }
  }

  function startNewRound() {
    cancelVictoryDelay();
    const els = UI.getEls();
    let state;
    if (profile.settings.mode === 'binary') {
      state = Logic.startBinaryRound(profile.settings.difficulty);
      els.binaryInput.value = '';
      UI.setFeedbackBanner(
        els.binaryFeedback,
        els.binaryThermalTag,
        els.binaryFeedbackText,
        null,
        'Listo',
        `Del ${state.config.min} al ${state.config.max} · empieza por ${state.suggestedMid}.`
      );
      if (global.innerWidth > 768) {
        els.binaryInput.focus();
      }
    } else {
      jediBuffer = '';
      jediNotes = {};
      state = Logic.startJediRound(profile.settings.jediLength);
      UI.setFeedbackBanner(
        els.jediFeedback,
        els.jediStatusTag,
        els.jediFeedbackText,
        null,
        'Encriptado',
        `${state.jediLength} dígitos únicos (Verde = exacto, Ámbar = otra posición).`
      );
    }

    startRoundTimer(state.config.timeSec);
    syncAll();
  }

  function processRoundEnd(result) {
    stopRoundTimer();
    const state = result.state;
    const prevRank = Logic.getRankTitle(profile);
    profile.gamesPlayed += 1;

    if (result.outcome === 'won') {
      profile.wins += 1;
      profile.streak += 1;
      if (profile.streak > profile.bestStreak) {
        profile.bestStreak = profile.streak;
      }
      profile.score += state.scoreEarned;
      profile.alignment = Math.min(100, profile.alignment + 8);
      if (profile.streak % 2 === 0 && profile.forceEnergy < 5) {
        profile.forceEnergy += 1;
      }
      if (state.mode === 'binary') {
        profile.binaryRounds += 1;
        profile.binaryEfficiencySum += state.efficiencyPct || 0;
      } else {
        profile.jediWins += 1;
        if (profile.jediBestAttempts === null || state.attempts < profile.jediBestAttempts) {
          profile.jediBestAttempts = state.attempts;
        }
      }
      UI.playSfx('win', profile.settings.soundEnabled);
    } else {
      profile.streak = 0;
      profile.alignment = Math.max(0, profile.alignment - 14);
      if (state.mode === 'binary') {
        profile.binaryRounds += 1;
        profile.binaryEfficiencySum += state.efficiencyPct || 0;
      }
      UI.playSfx('loss', profile.settings.soundEnabled);
    }

    const newlyUnlocked = Logic.evaluateAchievements(profile, result);
    profile = Storage.saveProfile(profile);

    for (let i = 0; i < newlyUnlocked.length; i++) {
      UI.showToast(`★ Logro desbloqueado: ${newlyUnlocked[i].title}`);
    }

    const newRank = Logic.getRankTitle(profile);
    const reachedMilestone =
      result.outcome === 'won' &&
      (profile.wins === 1 ||
        newRank !== prevRank ||
        profile.streak === 3 ||
        newlyUnlocked.length > 0 ||
        (state.mode === 'binary' && state.difficulty === 'maestro') ||
        (state.mode === 'jedi' && state.jediLength === 4));

    if (reachedMilestone) {
      cancelVictoryDelay();
      victoryDelayTimer = global.setTimeout(() => {
        victoryDelayTimer = null;
        openModal('victoryModal');
      }, 750);
    }

    syncAll();
  }

  function handleTimeoutLoss() {
    const els = UI.getEls();
    const result = Logic.forceTimeoutLoss();
    if (!result) return;

    if (result.state.mode === 'binary') {
      UI.setFeedbackBanner(
        els.binaryFeedback,
        els.binaryThermalTag,
        els.binaryFeedbackText,
        'error',
        'Tiempo',
        `Tiempo agotado. El número secreto era ${result.revealedSecret}.`
      );
    } else {
      UI.setFeedbackBanner(
        els.jediFeedback,
        els.jediStatusTag,
        els.jediFeedbackText,
        'error',
        'Tiempo',
        `Tiempo agotado. El Código Jedi era ${result.revealedSecret}.`
      );
    }
    processRoundEnd(result);
  }

  function handleBinarySubmit(event) {
    event.preventDefault();
    const els = UI.getEls();
    const raw = els.binaryInput.value;
    const bonusSec = profile.settings.timerEnabled ? secondsLeft : 0;
    const result = Logic.submitBinaryGuess(raw, bonusSec);

    if (!result.ok) {
      UI.playSfx('error', profile.settings.soundEnabled);
      UI.setFeedbackBanner(
        els.binaryFeedback,
        els.binaryThermalTag,
        els.binaryFeedbackText,
        'error',
        'Inválido',
        result.error
      );
      els.binaryInput.focus();
      return;
    }

    els.binaryInput.value = '';

    if (result.outcome === 'won') {
      UI.setFeedbackBanner(
        els.binaryFeedback,
        els.binaryThermalTag,
        els.binaryFeedbackText,
        'hit',
        '¡Exacto!',
        `Número ${result.revealedSecret} descifrado en ${result.state.attempts} intentos.`
      );
      processRoundEnd(result);
      return;
    }

    if (result.outcome === 'lost') {
      UI.setFeedbackBanner(
        els.binaryFeedback,
        els.binaryThermalTag,
        els.binaryFeedbackText,
        'error',
        'Sin escudos',
        `El número secreto era ${result.revealedSecret}.`
      );
      processRoundEnd(result);
      return;
    }

    UI.playSfx('hit', profile.settings.soundEnabled);
    const dirLabel = result.direction === 'high' ? 'MENOR ↓' : 'MAYOR ↑';
    const lastGuess = result.state.history[result.state.history.length - 1].guess;
    UI.setFeedbackBanner(
      els.binaryFeedback,
      els.binaryThermalTag,
      els.binaryFeedbackText,
      result.thermal.level,
      dirLabel,
      `Menor/Mayor que ${lastGuess} · ${result.thermal.label}`.replace(
        'Menor/Mayor',
        result.direction === 'high' ? 'Menor' : 'Mayor'
      )
    );
    syncAll();
    els.binaryInput.focus();
  }

  function handleJediSubmit() {
    const els = UI.getEls();
    const state = Logic.getPublicState();
    if (!state || state.mode !== 'jedi' || state.status !== 'playing') return;

    const bonusSec = profile.settings.timerEnabled ? secondsLeft : 0;
    const result = Logic.submitJediGuess(jediBuffer, bonusSec);
    if (!result.ok) {
      UI.playSfx('error', profile.settings.soundEnabled);
      UI.setFeedbackBanner(
        els.jediFeedback,
        els.jediStatusTag,
        els.jediFeedbackText,
        'error',
        'Error',
        result.error
      );
      return;
    }

    jediBuffer = '';

    if (result.outcome === 'won') {
      UI.setFeedbackBanner(
        els.jediFeedback,
        els.jediStatusTag,
        els.jediFeedbackText,
        'hit',
        '¡Descifrado!',
        `Código ${result.revealedSecret} resuelto en ${result.state.attempts} intentos (+${result.state.scoreEarned} pts).`
      );
      processRoundEnd(result);
      return;
    }

    if (result.outcome === 'lost') {
      UI.setFeedbackBanner(
        els.jediFeedback,
        els.jediStatusTag,
        els.jediFeedbackText,
        'error',
        'Bloqueado',
        `Escudos agotados. El Código Jedi era ${result.revealedSecret}.`
      );
      processRoundEnd(result);
      return;
    }

    UI.playSfx('hit', profile.settings.soundEnabled);
    UI.setFeedbackBanner(
      els.jediFeedback,
      els.jediStatusTag,
      els.jediFeedbackText,
      result.bulls > 0 ? 'warm' : 'cold',
      `${result.bulls} Verde · ${result.cows} Ámbar`,
      `${result.bulls} exactos y ${result.cows} en otra posición.`
    );
    syncAll();
  }

  function handlePowerUse(powerKind) {
    const els = UI.getEls();
    if (profile.forceEnergy < 1) {
      UI.playSfx('error', profile.settings.soundEnabled);
      UI.showToast('Sin Energía ⚡. Resuelve un reto mental para recargar.');
      openMathRechargeModal();
      return;
    }

    const res =
      powerKind === 'scanner' ? Logic.applyScannerPower() : Logic.applySecondaryPower();

    if (!res.ok) {
      UI.playSfx('error', profile.settings.soundEnabled);
      UI.showToast(res.error);
      return;
    }

    profile.forceEnergy = Math.max(0, profile.forceEnergy - 1);
    profile = Storage.saveProfile(profile);
    UI.playSfx('power', profile.settings.soundEnabled);

    const state = res.state;
    if (state.mode === 'binary') {
      UI.setFeedbackBanner(
        els.binaryFeedback,
        els.binaryThermalTag,
        els.binaryFeedbackText,
        'warm',
        'Fuerza ⚡',
        res.clue
      );
    } else {
      UI.setFeedbackBanner(
        els.jediFeedback,
        els.jediStatusTag,
        els.jediFeedbackText,
        'warm',
        'Fuerza ⚡',
        res.clue
      );
    }
    syncAll();
  }

  function openMathRechargeModal() {
    activeMathChallenge = Logic.generateMentalChallenge();
    setText(document.getElementById('mathPrompt'), activeMathChallenge.prompt);
    setText(document.getElementById('mathFeedback'), '');
    const mathInput = document.getElementById('mathInput');
    mathInput.value = '';
    openModal('mathModal');
    setTimeout(() => mathInput.focus(), 40);
  }

  function handleMathSubmit(event) {
    event.preventDefault();
    if (!activeMathChallenge) return;
    const mathInput = document.getElementById('mathInput');
    const feedback = document.getElementById('mathFeedback');
    const parsed = parseStrictInt(mathInput.value);

    if (parsed === null) {
      setText(feedback, 'Escribe un número entero.');
      return;
    }

    if (parsed !== activeMathChallenge.answer) {
      UI.playSfx('error', profile.settings.soundEnabled);
      setText(feedback, 'Incorrecto. Prueba este nuevo reto.');
      activeMathChallenge = Logic.generateMentalChallenge();
      setText(document.getElementById('mathPrompt'), activeMathChallenge.prompt);
      mathInput.value = '';
      mathInput.focus();
      return;
    }

    profile.forceEnergy = Math.min(5, profile.forceEnergy + 1);
    const newlyUnlocked = Logic.evaluateAchievements(profile, { mathRecharge: true });
    profile = Storage.saveProfile(profile);
    UI.playSfx('power', profile.settings.soundEnabled);
    closeModal('mathModal');
    UI.showToast('⚡ +1 Energía de la Fuerza recargada');
    for (let i = 0; i < newlyUnlocked.length; i++) {
      UI.showToast(`★ Logro desbloqueado: ${newlyUnlocked[i].title}`);
    }
    syncAll();
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    if (id === 'statsModal') {
      UI.renderStatsModal(profile);
    }
    modal.classList.remove('is-hidden');
    if (id === 'victoryModal' && profile.settings.soundEnabled) {
      const audio = document.getElementById('empireMusic');
      const playBtn = document.getElementById('btnEmpirePlay');
      if (audio && audio.paused) {
        audio
          .play()
          .then(() => {
            if (playBtn) setText(playBtn, '❚❚ Pausar Tema');
          })
          .catch(() => {
            if (playBtn) setText(playBtn, '▶ Reproducir Tema');
          });
      }
    }
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.add('is-hidden');
    if (id === 'victoryModal') {
      pauseEmpireAudio();
    }
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop').forEach((m) => {
      if (!m.classList.contains('is-hidden')) {
        closeModal(m.id);
      }
    });
  }

  function isAnyModalOpen() {
    const modals = document.querySelectorAll('.modal-backdrop');
    for (let i = 0; i < modals.length; i++) {
      if (modals[i].id === 'profileModal' && global.innerWidth >= 920) continue;
      if (!modals[i].classList.contains('is-hidden')) return true;
    }
    return false;
  }

  function pauseEmpireAudio() {
    const audio = document.getElementById('empireMusic');
    const playBtn = document.getElementById('btnEmpirePlay');
    if (audio && !audio.paused) {
      audio.pause();
    }
    if (playBtn) {
      setText(playBtn, '▶ Reproducir Tema');
    }
  }

  function setupEmpireAudio() {
    const audio = document.getElementById('empireMusic');
    const playBtn = document.getElementById('btnEmpirePlay');
    const wrap = document.getElementById('audioProgressWrap');
    const bar = document.getElementById('audioProgressBar');

    playBtn.addEventListener('click', () => {
      if (audio.paused) {
        audio.play().catch(() => {
          UI.showToast('Tu navegador bloqueó la reproducción automática.');
        });
        setText(playBtn, '❚❚ Pausar Tema');
      } else {
        audio.pause();
        setText(playBtn, '▶ Reproducir Tema');
      }
    });

    audio.addEventListener('timeupdate', () => {
      if (!audio.duration) return;
      const pct = Math.round((audio.currentTime / audio.duration) * 100);
      bar.style.width = `${pct}%`;
      wrap.setAttribute('aria-valuenow', String(pct));
    });

    wrap.addEventListener('click', (event) => {
      if (!audio.duration) return;
      const rect = wrap.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      audio.currentTime = ratio * audio.duration;
    });
  }

  function bindEvents() {
    const els = UI.getEls();

    // Cambio de modo
    els.modeBinaryBtn.addEventListener('click', () => {
      if (profile.settings.mode === 'binary') return;
      profile.settings.mode = 'binary';
      profile = Storage.saveProfile(profile);
      startNewRound();
    });

    els.modeJediBtn.addEventListener('click', () => {
      if (profile.settings.mode === 'jedi') return;
      profile.settings.mode = 'jedi';
      profile = Storage.saveProfile(profile);
      startNewRound();
    });

    // Dificultades y ajustes
    els.binaryDifficultyGroup.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-diff]');
      if (!btn) return;
      profile.settings.difficulty = btn.dataset.diff;
      profile = Storage.saveProfile(profile);
      closeModal('settingsModal');
      startNewRound();
    });

    els.jediDifficultyGroup.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-jedi-len]');
      if (!btn) return;
      profile.settings.jediLength = Number(btn.dataset.jediLen) === 4 ? 4 : 3;
      profile = Storage.saveProfile(profile);
      closeModal('settingsModal');
      startNewRound();
    });

    els.toggleTrainer.addEventListener('click', () => {
      profile.settings.trainerEnabled = !profile.settings.trainerEnabled;
      profile = Storage.saveProfile(profile);
      syncAll();
    });

    els.toggleTimer.addEventListener('click', () => {
      profile.settings.timerEnabled = !profile.settings.timerEnabled;
      profile = Storage.saveProfile(profile);
      startNewRound();
    });

    document.getElementById('btnSound').addEventListener('click', () => {
      profile.settings.soundEnabled = !profile.settings.soundEnabled;
      profile = Storage.saveProfile(profile);
      syncAll();
    });

    // Formulario Número Secreto
    document.getElementById('binaryForm').addEventListener('submit', handleBinarySubmit);
    els.binaryInput.addEventListener('input', () => {
      els.binaryInput.value = els.binaryInput.value.replace(/\D/g, '').slice(0, 4);
    });
    document.getElementById('btnBinaryNewRound').addEventListener('click', startNewRound);
    document.getElementById('btnBinaryPlayAgain').addEventListener('click', startNewRound);
    els.btnBinaryCinematic.addEventListener('click', () => openModal('victoryModal'));

    // Poderes Número Secreto
    els.btnPowerScanner.addEventListener('click', () => handlePowerUse('scanner'));
    els.btnPowerProperty.addEventListener('click', () => handlePowerUse('secondary'));
    document.getElementById('btnOpenRecharge').addEventListener('click', openMathRechargeModal);

    // Teclado Código Jedi
    els.jediKeypad.addEventListener('click', (event) => {
      const digitBtn = event.target.closest('[data-digit]');
      if (!digitBtn) return;
      const state = Logic.getPublicState();
      if (!state || state.mode !== 'jedi' || state.status !== 'playing') return;
      const d = digitBtn.dataset.digit;
      if (
        jediBuffer.length < state.jediLength &&
        !jediBuffer.includes(d) &&
        !state.eliminatedDigits.includes(d)
      ) {
        jediBuffer += d;
        syncAll();
      }
    });

    els.jediBackspace.addEventListener('click', () => {
      if (jediBuffer.length > 0) {
        jediBuffer = jediBuffer.slice(0, -1);
        syncAll();
      }
    });

    els.jediSubmit.addEventListener('click', handleJediSubmit);
    document.getElementById('btnJediNewRound').addEventListener('click', startNewRound);
    document.getElementById('btnJediPlayAgain').addEventListener('click', startNewRound);
    els.btnJediCinematic.addEventListener('click', () => openModal('victoryModal'));
    els.btnJediScanner.addEventListener('click', () => handlePowerUse('scanner'));
    els.btnJediDiscard.addEventListener('click', () => handlePowerUse('secondary'));
    document.getElementById('btnJediRecharge').addEventListener('click', openMathRechargeModal);

    // Bloc de notas Código Jedi
    els.jediNotesGrid.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-note-digit]');
      if (!btn) return;
      const d = btn.dataset.noteDigit;
      jediNotes[d] = UI.nextNoteMark(jediNotes[d]);
      syncAll();
    });

    document.getElementById('btnResetNotes').addEventListener('click', () => {
      jediNotes = {};
      syncAll();
    });

    // Mini-reto mental
    document.getElementById('mathForm').addEventListener('submit', handleMathSubmit);
    const mathInput = document.getElementById('mathInput');
    mathInput.addEventListener('input', () => {
      mathInput.value = mathInput.value.replace(/\D/g, '').slice(0, 4);
    });

    // Modales
    document.getElementById('btnProfile').addEventListener('click', () => {
      if (global.innerWidth < 920) {
        openModal('profileModal');
      }
    });
    document.getElementById('btnSettings').addEventListener('click', () => openModal('settingsModal'));
    document.getElementById('btnQuickDifficulty').addEventListener('click', () => openModal('settingsModal'));
    document.getElementById('btnHelp').addEventListener('click', () => openModal('helpModal'));
    document.getElementById('btnStats').addEventListener('click', () => openModal('statsModal'));
    els.btnStatsCinematic.addEventListener('click', () => {
      closeModal('statsModal');
      openModal('victoryModal');
    });
    document.getElementById('btnVictoryNextMission').addEventListener('click', () => {
      closeModal('victoryModal');
      startNewRound();
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop) {
          closeModal(backdrop.id);
        }
      });
    });

    // Reinicio seguro de estadísticas
    document.getElementById('btnAskReset').addEventListener('click', () => {
      els.resetConfirmBox.classList.remove('is-hidden');
    });
    document.getElementById('btnCancelReset').addEventListener('click', () => {
      els.resetConfirmBox.classList.add('is-hidden');
    });
    document.getElementById('btnConfirmReset').addEventListener('click', () => {
      profile = Storage.resetProfile();
      UI.renderStatsModal(profile);
      UI.showToast('Archivo Jedi reiniciado.');
      startNewRound();
    });

    // Teclado físico global
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isAnyModalOpen()) {
        closeAllModals();
        return;
      }
      if (event.altKey && (event.key === 'a' || event.key === 'A')) {
        event.preventDefault();
        openModal('helpModal');
        return;
      }
      if (event.altKey && (event.key === 's' || event.key === 'S')) {
        event.preventDefault();
        openModal('statsModal');
        return;
      }

      if (isAnyModalOpen()) return;

      const state = Logic.getPublicState();
      if (!state || state.mode !== 'jedi' || state.status !== 'playing') return;

      if (/^[0-9]$/.test(event.key)) {
        if (
          jediBuffer.length < state.jediLength &&
          !jediBuffer.includes(event.key) &&
          !state.eliminatedDigits.includes(event.key)
        ) {
          jediBuffer += event.key;
          syncAll();
        }
      } else if (event.key === 'Backspace') {
        if (jediBuffer.length > 0) {
          event.preventDefault();
          jediBuffer = jediBuffer.slice(0, -1);
          syncAll();
        }
      } else if (event.key === 'Enter') {
        if (jediBuffer.length === state.jediLength) {
          event.preventDefault();
          handleJediSubmit();
        }
      }
    });

    global.addEventListener('resize', () => {
      if (global.innerWidth >= 920) {
        const profileModal = document.getElementById('profileModal');
        if (profileModal) profileModal.classList.add('is-hidden');
      }
    });

    setupEmpireAudio();
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    startNewRound();
  });
})(window);
