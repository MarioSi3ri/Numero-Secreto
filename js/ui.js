/**
 * Capa de renderizado minimalista estilo Holocron móvil, audio y retroalimentación visual.
 * Utiliza la manipulación segura del DOM (textContent / createElement).
 */
(function (global) {
  'use strict';

  const NumberSW = (global.NumberSW = global.NumberSW || {});
  const { setText, clearChildren, createEl } = NumberSW.Security;
  const Logic = NumberSW.Logic;

  const MARK_CYCLE = ['neutral', 'discarded', 'maybe', 'confirmed'];

  let audioCtx = null;

  function playTone(freq, durationSec, type, volume) {
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(volume || 0.05, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + durationSec);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + durationSec);
    } catch (_err) {
      // Ignorar si el navegador restringe Web Audio
    }
  }

  function playSfx(kind, enabled) {
    if (!enabled) return;
    if (kind === 'win') {
      playTone(523.25, 0.14, 'triangle', 0.06);
      setTimeout(() => playTone(659.25, 0.14, 'triangle', 0.06), 110);
      setTimeout(() => playTone(783.99, 0.24, 'triangle', 0.07), 220);
    } else if (kind === 'loss') {
      playTone(220, 0.18, 'sawtooth', 0.05);
      setTimeout(() => playTone(164.81, 0.28, 'sawtooth', 0.05), 140);
    } else if (kind === 'hit') {
      playTone(440, 0.09, 'sine', 0.04);
    } else if (kind === 'power') {
      playTone(587.33, 0.12, 'sine', 0.05);
      setTimeout(() => playTone(880, 0.15, 'sine', 0.05), 80);
    } else if (kind === 'error') {
      playTone(180, 0.12, 'square', 0.03);
    }
  }

  function getEls() {
    return {
      hudAvatar: document.getElementById('hudAvatar'),
      hudRank: document.getElementById('hudRank'),
      hudScore: document.getElementById('hudScore'),
      hudStreak: document.getElementById('hudStreak'),
      hudAchCount: document.getElementById('hudAchCount'),
      hudEnergy: document.getElementById('hudEnergy'),
      iconSoundOn: document.getElementById('iconSoundOn'),
      iconSoundOff: document.getElementById('iconSoundOff'),
      modeBinaryBtn: document.getElementById('modeBinaryBtn'),
      modeJediBtn: document.getElementById('modeJediBtn'),
      quickDiffLabel: document.getElementById('quickDiffLabel'),
      timerBadge: document.getElementById('timerBadge'),
      timerValue: document.getElementById('timerValue'),

      binarySettingBlock: document.getElementById('binarySettingBlock'),
      jediSettingBlock: document.getElementById('jediSettingBlock'),
      trainerSettingRow: document.getElementById('trainerSettingRow'),
      binaryDifficultyGroup: document.getElementById('binaryDifficultyGroup'),
      jediDifficultyGroup: document.getElementById('jediDifficultyGroup'),
      toggleTrainer: document.getElementById('toggleTrainer'),
      toggleTimer: document.getElementById('toggleTimer'),

      binaryView: document.getElementById('binaryView'),
      rangeBoundsLabel: document.getElementById('rangeBoundsLabel'),
      rangeCountLabel: document.getElementById('rangeCountLabel'),
      rangeTrackFill: document.getElementById('rangeTrackFill'),
      rangeTrackMid: document.getElementById('rangeTrackMid'),
      optimalAttemptsLabel: document.getElementById('optimalAttemptsLabel'),
      trainerMidHint: document.getElementById('trainerMidHint'),
      suggestedMidValue: document.getElementById('suggestedMidValue'),
      binaryFeedback: document.getElementById('binaryFeedback'),
      binaryThermalTag: document.getElementById('binaryThermalTag'),
      binaryFeedbackText: document.getElementById('binaryFeedbackText'),
      binaryInput: document.getElementById('binaryInput'),
      btnBinaryVerify: document.getElementById('btnBinaryVerify'),
      btnPowerScanner: document.getElementById('btnPowerScanner'),
      btnPowerProperty: document.getElementById('btnPowerProperty'),
      binaryHistoryList: document.getElementById('binaryHistoryList'),
      binaryCoachCard: document.getElementById('binaryCoachCard'),
      btnBinaryCinematic: document.getElementById('btnBinaryCinematic'),
      coachSummaryText: document.getElementById('coachSummaryText'),
      coachEfficiencyBadge: document.getElementById('coachEfficiencyBadge'),
      coachStepsList: document.getElementById('coachStepsList'),

      jediView: document.getElementById('jediView'),
      jediSlots: document.getElementById('jediSlots'),
      jediFeedback: document.getElementById('jediFeedback'),
      jediStatusTag: document.getElementById('jediStatusTag'),
      jediFeedbackText: document.getElementById('jediFeedbackText'),
      jediKeypad: document.getElementById('jediKeypad'),
      jediSubmit: document.getElementById('jediSubmit'),
      jediBackspace: document.getElementById('jediBackspace'),
      btnJediScanner: document.getElementById('btnJediScanner'),
      btnJediDiscard: document.getElementById('btnJediDiscard'),
      jediNotesGrid: document.getElementById('jediNotesGrid'),
      jediHistoryList: document.getElementById('jediHistoryList'),
      jediRoundActions: document.getElementById('jediRoundActions'),
      btnJediCinematic: document.getElementById('btnJediCinematic'),

      rankTitle: document.getElementById('rankTitle'),
      btnStatsCinematic: document.getElementById('btnStatsCinematic'),
      shieldsText: document.getElementById('shieldsText'),
      shieldsRow: document.getElementById('shieldsRow'),
      alignmentPercent: document.getElementById('alignmentPercent'),
      alignmentBarFill: document.getElementById('alignmentBarFill'),
      portraitImg: document.getElementById('portraitImg'),
      portraitCaption: document.getElementById('portraitCaption'),
      nextAchievementHint: document.getElementById('nextAchievementHint'),

      toastStack: document.getElementById('toastStack'),
      statGames: document.getElementById('statGames'),
      statWins: document.getElementById('statWins'),
      statBestStreak: document.getElementById('statBestStreak'),
      statAvgEff: document.getElementById('statAvgEff'),
      achievementsGrid: document.getElementById('achievementsGrid'),
      resetConfirmBox: document.getElementById('resetConfirmBox')
    };
  }

  function showToast(message) {
    const els = getEls();
    const toast = createEl('div', { className: 'toast', text: message });
    els.toastStack.appendChild(toast);
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 4200);
  }

  function setFeedbackBanner(bannerEl, tagEl, textEl, variant, tag, text) {
    bannerEl.className = 'status-line';
    if (variant) {
      bannerEl.classList.add(`status-line--${variant}`);
    }
    setText(tagEl, tag);
    setText(textEl, text);
  }

  function renderHud(profile) {
    const els = getEls();
    const rank = Logic.getRankTitle(profile);
    setText(els.hudRank, rank);
    setText(els.hudScore, profile.score);
    setText(els.hudStreak, profile.streak);
    setText(els.hudEnergy, profile.forceEnergy);
    setText(
      els.hudAchCount,
      `${profile.unlockedAchievements.length}/${Logic.ACHIEVEMENTS.length}`
    );

    const soundOn = profile.settings.soundEnabled;
    els.iconSoundOn.classList.toggle('is-hidden', !soundOn);
    els.iconSoundOff.classList.toggle('is-hidden', soundOn);

    const isBinary = profile.settings.mode === 'binary';
    els.modeBinaryBtn.classList.toggle('is-active', isBinary);
    els.modeJediBtn.classList.toggle('is-active', !isBinary);

    els.binaryView.classList.toggle('is-hidden', !isBinary);
    els.jediView.classList.toggle('is-hidden', isBinary);

    els.binarySettingBlock.classList.toggle('is-hidden', !isBinary);
    els.trainerSettingRow.classList.toggle('is-hidden', !isBinary);
    els.jediSettingBlock.classList.toggle('is-hidden', isBinary);

    if (isBinary) {
      const cfg =
        Logic.BINARY_DIFFICULTIES[profile.settings.difficulty] ||
        Logic.BINARY_DIFFICULTIES.caballero;
      setText(els.quickDiffLabel, `${cfg.min}–${cfg.max}`);
    } else {
      setText(els.quickDiffLabel, `${profile.settings.jediLength} Dígitos`);
    }

    const diffButtons = els.binaryDifficultyGroup.querySelectorAll('[data-diff]');
    diffButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.diff === profile.settings.difficulty);
    });

    const jediButtons = els.jediDifficultyGroup.querySelectorAll('[data-jedi-len]');
    jediButtons.forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.jediLen) === profile.settings.jediLength);
    });

    els.toggleTrainer.classList.toggle('is-active', profile.settings.trainerEnabled);
    els.toggleTrainer.setAttribute('aria-pressed', String(profile.settings.trainerEnabled));
    setText(els.toggleTrainer, profile.settings.trainerEnabled ? 'ON' : 'OFF');

    els.toggleTimer.classList.toggle('is-active', profile.settings.timerEnabled);
    els.toggleTimer.setAttribute('aria-pressed', String(profile.settings.timerEnabled));
    setText(els.toggleTimer, profile.settings.timerEnabled ? 'ON' : 'OFF');
    els.timerBadge.classList.toggle('is-hidden', !profile.settings.timerEnabled);
  }

  function renderTimer(secondsLeft) {
    const els = getEls();
    setText(els.timerValue, `${Math.max(0, secondsLeft)}s`);
    els.timerBadge.classList.toggle('is-urgent', secondsLeft <= 10);
  }

  function renderStatusPanel(state, profile) {
    const els = getEls();
    setText(els.rankTitle, Logic.getRankTitle(profile));

    // Escudos compactos
    setText(els.shieldsText, `${state.shieldsLeft}/${state.shieldsMax}`);
    clearChildren(els.shieldsRow);
    for (let i = 0; i < state.shieldsMax; i++) {
      const pip = createEl('span', {
        className: i < state.shieldsLeft ? 'shield-pip' : 'shield-pip is-lost'
      });
      els.shieldsRow.appendChild(pip);
    }

    // Alineación
    setText(els.alignmentPercent, `${profile.alignment}%`);
    els.alignmentBarFill.style.width = `${profile.alignment}%`;

    // Retrato reactivo (reflejado en el mini avatar del HUD y en el modal de perfil)
    const lowShieldRatio = state.shieldsLeft / state.shieldsMax;
    const isSithDanger =
      profile.alignment < 40 || (state.status === 'playing' && lowShieldRatio <= 0.3);
    document.body.classList.toggle('theme-sith', isSithDanger);

    let imgSrc = './img/anakin.png';
    let caption = 'Tu mente está en calma. Usa la lógica para mantener el equilibrio.';

    if (state.status === 'lost') {
      imgSrc = './img/vader.png';
      caption = 'El Lado Oscuro aprovechó la brecha. Analiza tus pasos e inténtalo de nuevo.';
    } else if (state.status === 'won' && profile.streak >= 3) {
      imgSrc = './img/darkvaderSW.png';
      caption = 'Dominio galáctico total: tu precisión impone respeto en la galaxia.';
    } else if (isSithDanger) {
      imgSrc = './img/dark.png';
      caption = 'Escudos críticos: concentra tu deducción antes de caer al Lado Oscuro.';
    } else if (profile.alignment >= 80) {
      imgSrc = './img/anakin.png';
      caption = 'Fuerza en armonía: cada movimiento divide el problema con precisión Jedi.';
    }

    if (els.portraitImg.getAttribute('src') !== imgSrc) {
      els.portraitImg.setAttribute('src', imgSrc);
    }
    if (els.hudAvatar.getAttribute('src') !== imgSrc) {
      els.hudAvatar.setAttribute('src', imgSrc);
    }
    setText(els.portraitCaption, caption);

    const nextAch = Logic.ACHIEVEMENTS.find((a) => !profile.unlockedAchievements.includes(a.id));
    setText(
      els.nextAchievementHint,
      nextAch ? `Próximo logro: ${nextAch.title}` : '¡Todos los logros desbloqueados!'
    );
  }

  function renderBinaryState(state, profile) {
    const els = getEls();
    const { min, max } = state.config;

    setText(els.rangeBoundsLabel, `${state.lowBound} – ${state.highBound}`);
    setText(els.rangeCountLabel, state.remainingCount);
    setText(els.optimalAttemptsLabel, state.optimalAttempts);
    setText(els.suggestedMidValue, state.suggestedMid);

    const showMid = profile.settings.trainerEnabled && state.status === 'playing';
    els.trainerMidHint.classList.toggle('is-hidden', !showMid);
    els.rangeTrackMid.classList.toggle('is-hidden', !showMid);

    const totalSpan = max - min + 1;
    const leftPct = ((state.lowBound - min) / totalSpan) * 100;
    const widthPct = Math.max(2, (state.remainingCount / totalSpan) * 100);
    const midPct = ((state.suggestedMid - min) / Math.max(1, max - min)) * 100;

    els.rangeTrackFill.style.left = `${leftPct}%`;
    els.rangeTrackFill.style.width = `${widthPct}%`;
    els.rangeTrackMid.style.left = `${midPct}%`;

    const isPlaying = state.status === 'playing';
    els.binaryInput.disabled = !isPlaying;
    els.btnBinaryVerify.disabled = !isPlaying;
    els.btnPowerScanner.disabled =
      !isPlaying || state.usedScanner || profile.forceEnergy < 1 || state.remainingCount <= 2;
    els.btnPowerProperty.disabled = !isPlaying || state.usedProperty || profile.forceEnergy < 1;

    clearChildren(els.binaryHistoryList);
    for (let i = 0; i < state.history.length; i++) {
      const step = state.history[i];
      const arrow = step.direction === 'high' ? '↓' : step.direction === 'low' ? '↑' : '✓';
      els.binaryHistoryList.appendChild(
        createEl('span', {
          className: `attempt-chip attempt-chip--${step.direction}`,
          text: `${step.guess} ${arrow}`
        })
      );
    }

    if (state.status === 'playing') {
      els.binaryCoachCard.classList.add('is-hidden');
      els.btnBinaryCinematic.classList.add('is-hidden');
    } else {
      els.binaryCoachCard.classList.remove('is-hidden');
      els.btnBinaryCinematic.classList.toggle('is-hidden', state.status !== 'won');
      setText(els.coachEfficiencyBadge, `${state.efficiencyPct || 0}%`);

      const summary =
        state.status === 'won'
          ? `En ${state.attempts} intentos (óptimo: ${state.optimalAttempts}) · +${state.scoreEarned} pts`
          : `Sin escudos tras ${state.attempts} intentos (óptimo: ${state.optimalAttempts}).`;
      setText(els.coachSummaryText, summary);

      clearChildren(els.coachStepsList);
      for (let i = 0; i < state.history.length; i++) {
        const s = state.history[i];
        const row = createEl('div', { className: 'coach-step' });
        row.appendChild(
          createEl('span', {
            text: `#${s.attempt}: ${s.guess} (${s.lowBefore}–${s.highBefore}, mitad ${s.optimalMid})`
          })
        );
        row.appendChild(
          createEl('span', {
            className: `coach-step__badge--${s.quality}`,
            text: s.quality === 'optimal' ? 'Óptimo' : s.quality === 'good' ? 'Bien' : 'Mejorable'
          })
        );
        els.coachStepsList.appendChild(row);
      }
    }
  }

  function renderJediNotes(notesMap, eliminatedDigits) {
    const els = getEls();
    clearChildren(els.jediNotesGrid);
    for (let d = 0; d <= 9; d++) {
      const digit = String(d);
      const isEliminatedByPower = eliminatedDigits.includes(digit);
      const mark = isEliminatedByPower ? 'discarded' : notesMap[digit] || 'neutral';
      const btn = createEl('button', {
        className: 'note-digit',
        text: digit,
        attrs: { type: 'button', title: `Marcar dígito ${digit}` },
        dataset: { noteDigit: digit, mark }
      });
      els.jediNotesGrid.appendChild(btn);
    }
  }

  function renderJediState(state, profile, currentBuffer, notesMap) {
    const els = getEls();
    const len = state.jediLength;
    const isPlaying = state.status === 'playing';

    clearChildren(els.jediSlots);
    for (let i = 0; i < len; i++) {
      const revealedObj = state.revealedDigits.find((r) => r.index === i);
      const char =
        currentBuffer[i] !== undefined ? currentBuffer[i] : revealedObj ? revealedObj.digit : '';
      let cls = 'jedi-slot';
      if (char !== '') cls += ' is-filled';
      if (revealedObj && currentBuffer[i] === undefined) cls += ' is-revealed';
      els.jediSlots.appendChild(createEl('div', { className: cls, text: char || '·' }));
    }

    const digitBtns = els.jediKeypad.querySelectorAll('[data-digit]');
    digitBtns.forEach((btn) => {
      const d = btn.dataset.digit;
      const usedInBuffer = currentBuffer.includes(d);
      const eliminated = state.eliminatedDigits.includes(d);
      btn.disabled = !isPlaying || currentBuffer.length >= len || usedInBuffer || eliminated;
    });
    els.jediBackspace.disabled = !isPlaying || currentBuffer.length === 0;
    els.jediSubmit.disabled = !isPlaying || currentBuffer.length !== len;

    els.btnJediScanner.disabled = !isPlaying || state.usedScanner || profile.forceEnergy < 1;
    els.btnJediDiscard.disabled = !isPlaying || state.usedDiscard || profile.forceEnergy < 1;
    els.jediRoundActions.classList.toggle('is-hidden', isPlaying);
    els.btnJediCinematic.classList.toggle('is-hidden', state.status !== 'won');

    renderJediNotes(notesMap, state.eliminatedDigits);

    clearChildren(els.jediHistoryList);
    if (state.history.length === 0) {
      els.jediHistoryList.appendChild(
        createEl('span', { className: 'empty-note', text: 'Envía una combinación para comenzar.' })
      );
    } else {
      for (let i = state.history.length - 1; i >= 0; i--) {
        const entry = state.history[i];
        const row = createEl('div', { className: 'jedi-row' });
        row.appendChild(createEl('span', { className: 'jedi-row__code', text: entry.code }));

        const crystals = createEl('div', {
          className: 'jedi-row__crystals',
          attrs: { title: `${entry.bulls} exactos, ${entry.cows} en otra posición` }
        });
        for (let b = 0; b < entry.bulls; b++) {
          crystals.appendChild(createEl('span', { className: 'crystal crystal--bull' }));
        }
        for (let c = 0; c < entry.cows; c++) {
          crystals.appendChild(createEl('span', { className: 'crystal crystal--cow' }));
        }
        for (let m = 0; m < entry.misses; m++) {
          crystals.appendChild(createEl('span', { className: 'crystal crystal--miss' }));
        }
        row.appendChild(crystals);
        els.jediHistoryList.appendChild(row);
      }
    }
  }

  function renderStatsModal(profile) {
    const els = getEls();
    const winPct = profile.gamesPlayed > 0 ? Math.round((profile.wins / profile.gamesPlayed) * 100) : 0;
    const avgEff =
      profile.binaryRounds > 0
        ? `${Math.round(profile.binaryEfficiencySum / profile.binaryRounds)}%`
        : '—';

    setText(els.statGames, profile.gamesPlayed);
    setText(els.statWins, `${profile.wins} (${winPct}%)`);
    setText(els.statBestStreak, profile.bestStreak);
    setText(els.statAvgEff, avgEff);

    clearChildren(els.achievementsGrid);
    const unlockedSet = new Set(profile.unlockedAchievements);
    for (let i = 0; i < Logic.ACHIEVEMENTS.length; i++) {
      const ach = Logic.ACHIEVEMENTS[i];
      const unlocked = unlockedSet.has(ach.id);
      const card = createEl('div', {
        className: unlocked ? 'ach-card is-unlocked' : 'ach-card'
      });
      card.appendChild(
        createEl('div', {
          className: 'ach-card__title',
          text: `${unlocked ? '★ ' : '○ '}${ach.title}`
        })
      );
      card.appendChild(createEl('div', { className: 'ach-card__desc', text: ach.desc }));
      els.achievementsGrid.appendChild(card);
    }

    els.btnStatsCinematic.classList.toggle('is-hidden', profile.wins < 1);
    els.resetConfirmBox.classList.add('is-hidden');
  }

  function nextNoteMark(current) {
    const idx = MARK_CYCLE.indexOf(current || 'neutral');
    return MARK_CYCLE[(idx + 1) % MARK_CYCLE.length];
  }

  NumberSW.UI = {
    playSfx,
    getEls,
    showToast,
    setFeedbackBanner,
    renderHud,
    renderTimer,
    renderStatusPanel,
    renderBinaryState,
    renderJediState,
    renderStatsModal,
    nextNoteMark
  };
})(window);
