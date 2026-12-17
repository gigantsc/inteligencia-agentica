// Controller for "Quem é o Dono da Máquina? (Hermes Agent vs. Muse)".
// Safe DOM rendering (textContent only), iframe auto-height bridge, and GTM telemetry.
(function () {
  const pack = window.GAME_SCENARIO_PACK;
  const kernel = window.GAKernel(window.GAME_RULES);
  const $ = (id) => document.getElementById(id);

  // Expose kernel API and fast-mode detection for Game-Anything harness.
  window.__GA__ = kernel.api;
  const params = new URLSearchParams(window.location.search);
  const seedParam = Number(params.get('seed'));
  let activeSeed = Number.isSafeInteger(seedParam) && seedParam > 0 ? seedParam : 1;
  let uiState = 'ready'; // 'ready' | 'playing' | 'paused' | 'ended'
  let startTracked = false;
  let completeTracked = false;

  const els = {
    badge: $('game-badge'),
    roundChip: $('round-chip'),
    pauseBtn: $('btn-pause'),
    title: $('hero-title'),
    sub: $('hero-sub'),
    metersGrid: $('meters-grid'),
    introScreen: $('intro-screen'),
    introThesis: $('intro-thesis'),
    introRule: $('intro-rule'),
    contendersPreview: $('contenders-preview'),
    btnStart: $('btn-start'),
    playScreen: $('play-screen'),
    missionTag: $('mission-tag'),
    missionDots: $('mission-dots'),
    missionTitle: $('mission-title'),
    missionBriefing: $('mission-briefing'),
    missionConstraints: $('mission-constraints'),
    choicePrompt: $('choice-prompt'),
    choicesGrid: $('choices-grid'),
    btnMuse: $('btn-choose-muse'),
    btnHermes: $('btn-choose-hermes'),
    museBadge: $('muse-badge'),
    museActionLabel: $('muse-action-label'),
    museSub: $('muse-sub'),
    hermesBadge: $('hermes-badge'),
    hermesActionLabel: $('hermes-action-label'),
    hermesSub: $('hermes-sub'),
    feedbackCard: $('feedback-card'),
    feedbackPill: $('feedback-pill'),
    feedbackTitle: $('feedback-title'),
    feedbackBody: $('feedback-body'),
    nextPrompt: $('next-prompt'),
    btnNext: $('btn-next'),
    pauseOverlay: $('pause-overlay'),
    btnResume: $('btn-resume'),
    btnReset: $('btn-reset'),
    endScreen: $('end'),
    endBadge: $('end-badge'),
    endScore: $('end-score'),
    endTitle: $('end-title'),
    endTagline: $('end-tagline'),
    endDesc: $('end-desc'),
    endRuleBox: $('end-rule-box'),
    comparisonTitle: $('comparison-title'),
    comparisonTbody: $('comparison-tbody'),
    ctaEcosystem: $('cta-ecosystem'),
    btnShare: $('btn-share'),
    btnRestart: $('btn-restart'),
    shareStatus: $('share-status'),
  };

  const stage = window.createStageView($('stage'));

  function setGaState(nextState) {
    uiState = nextState;
    document.documentElement.dataset.gaState = nextState;
  }

  function meterTone(value) {
    if (value >= 65) return 'tone-high';
    if (value >= 35) return 'tone-mid';
    return 'tone-low';
  }

  function isSafeHttpUrl(raw) {
    try {
      const u = new URL(String(raw));
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch (_) {
      return false;
    }
  }

  function initStaticContent() {
    document.title = `${pack.title} (${pack.contenders.hermes.name} vs. ${pack.contenders.muse.shortName || pack.contenders.muse.name})`;
    els.badge.textContent = pack.badge || 'Simulador Interativo';
    els.title.textContent = pack.title;
    els.sub.textContent = pack.subtitle;
    if (pack.goal) $('hero-goal').textContent = pack.goal;
    els.introThesis.textContent = pack.thesis;
    els.introRule.textContent = `Regra-chave: "${pack.goldenRule}"`;

    // Contender previews on ready screen
    els.contendersPreview.replaceChildren();
    for (const key of ['muse', 'hermes']) {
      const c = pack.contenders[key];
      const box = document.createElement('div');
      box.className = `preview-box ${c.theme}`;
      const strong = document.createElement('strong');
      strong.textContent = `${c.name} — ${c.badge}`;
      const span = document.createElement('span');
      span.textContent = c.summary;
      box.append(strong, span);
      els.contendersPreview.appendChild(box);
    }

    // Choice button labels
    const m = pack.contenders.muse;
    els.museBadge.textContent = m.badge;
    els.museActionLabel.textContent = m.actionLabel;
    els.museSub.textContent = m.subtitle;

    const h = pack.contenders.hermes;
    els.hermesBadge.textContent = h.badge;
    els.hermesActionLabel.textContent = h.actionLabel;
    els.hermesSub.textContent = h.subtitle;

    // Comparison table
    const colMuse = document.querySelector('.comparison-table th.col-muse');
    const colHermes = document.querySelector('.comparison-table th.col-hermes');
    if (colMuse) colMuse.textContent = m.name;
    if (colHermes) colHermes.textContent = `${h.name} (Você)`;
    els.comparisonTitle.textContent = pack.comparisonSummary.title;
    els.comparisonTbody.replaceChildren();
    for (const row of pack.comparisonSummary.rows) {
      const tr = document.createElement('tr');
      const tdCrit = document.createElement('td');
      tdCrit.textContent = row.criterion;
      const tdMuse = document.createElement('td');
      tdMuse.textContent = row.muse;
      const tdHermes = document.createElement('td');
      tdHermes.textContent = row.hermes;
      tr.append(tdCrit, tdMuse, tdHermes);
      els.comparisonTbody.appendChild(tr);
    }

    if (pack.ecosystemUrl && isSafeHttpUrl(pack.ecosystemUrl)) els.ctaEcosystem.href = pack.ecosystemUrl;
    if (pack.ecosystemCta) els.ctaEcosystem.textContent = pack.ecosystemCta;
    els.endRuleBox.textContent = `Regra prática do artigo: "${pack.goldenRule}"`;

    // Build meter cards
    els.metersGrid.replaceChildren();
    for (const ind of pack.indicators) {
      const item = document.createElement('div');
      item.className = 'meter-item';
      item.dataset.gaMeter = `metrics.${ind.id}`;

      const top = document.createElement('div');
      top.className = 'meter-top';

      const label = document.createElement('span');
      label.className = 'meter-label';
      label.dataset.gaMeterLabel = '';
      label.textContent = ind.shortLabel || ind.label;
      label.title = ind.label;

      const valWrap = document.createElement('span');
      valWrap.className = 'meter-val-wrap';

      const delta = document.createElement('span');
      delta.className = 'meter-delta';
      delta.id = `delta-${ind.id}`;
      delta.hidden = true;

      const val = document.createElement('span');
      val.className = 'meter-value';
      val.id = `val-${ind.id}`;
      val.textContent = String(ind.initial ?? 50);

      valWrap.append(delta, val);
      top.append(label, valWrap);

      const track = document.createElement('div');
      track.className = 'meter-track';

      const fill = document.createElement('div');
      fill.className = 'meter-fill tone-mid';
      fill.id = `fill-${ind.id}`;
      fill.style.width = `${ind.initial ?? 50}%`;

      track.appendChild(fill);
      item.append(top, track);
      els.metersGrid.appendChild(item);
    }
  }

  function renderMeters(state) {
    const showDeltas = state.phase === 'feedback' && state.lastDeltas;
    for (const ind of pack.indicators) {
      const v = state.metrics[ind.id] ?? 50;
      const valEl = $(`val-${ind.id}`);
      const fillEl = $(`fill-${ind.id}`);
      const deltaEl = $(`delta-${ind.id}`);
      valEl.textContent = String(v);
      fillEl.style.width = `${v}%`;
      fillEl.className = `meter-fill ${meterTone(v)}`;

      if (showDeltas) {
        const d = state.lastDeltas[ind.id] || 0;
        deltaEl.hidden = d === 0;
        deltaEl.textContent = d > 0 ? `+${d}` : String(d);
        deltaEl.className = `meter-delta ${d >= 0 ? 'pos' : 'neg'}`;
      } else {
        deltaEl.hidden = true;
      }
    }
  }

  function renderDots(state) {
    els.missionDots.replaceChildren();
    pack.rounds.forEach((r, idx) => {
      const dot = document.createElement('span');
      dot.className = 'mission-dot';
      const entry = state.history[idx];
      if (entry) {
        dot.classList.add(entry.isOptimal ? 'done' : 'wrong');
      } else if (idx === state.roundIndex && state.phase !== 'done') {
        dot.classList.add('active');
      }
      els.missionDots.appendChild(dot);
    });
  }

  function render() {
    const s = kernel.S;
    const total = pack.rounds.length;
    renderMeters(s);

    // Sync canvas stage
    stage.update({
      round: Math.min(s.roundIndex + 1, total),
      totalRounds: total,
      phase: uiState === 'ready' ? 'ready' : s.phase,
      choice: s.phase === 'feedback' ? s.lastChoice : null,
      optimal: s.phase === 'feedback' ? s.lastOptimal : null,
      paused: uiState === 'paused',
      lastAction: s.phase === 'feedback' ? s.lastChoice : (s.history.length ? 'next' : null),
      stepTurn: kernel.S.turn,
    });

    // Screen visibility based on uiState
    const round = pack.rounds[
      Array.isArray(s.order) && Number.isInteger(s.order[Math.min(s.roundIndex, total - 1)])
        ? s.order[Math.min(s.roundIndex, total - 1)]
        : Math.min(s.roundIndex, total - 1)
    ];
    els.introScreen.hidden = uiState !== 'ready';
    els.playScreen.hidden = uiState !== 'playing' && uiState !== 'paused';
    els.pauseOverlay.hidden = uiState !== 'paused';
    els.endScreen.hidden = uiState !== 'ended';
    els.roundChip.hidden = uiState === 'ready' || uiState === 'ended';
    els.pauseBtn.hidden = uiState !== 'playing';
    $('stage-window').hidden = uiState === 'ended';

    if (uiState === 'playing' || uiState === 'paused') {
      const roundNum = Math.min(s.roundIndex + 1, total);
      els.roundChip.textContent = `Missão ${roundNum}/${total}`;
      els.missionTag.textContent = `Missão ${roundNum} de ${total}`;
      els.missionTitle.textContent = round.title;
      els.missionBriefing.textContent = round.briefing;
      els.missionBriefing.hidden = s.phase === 'feedback';
      els.missionConstraints.hidden = s.phase === 'feedback';

      els.missionConstraints.replaceChildren();
      for (const c of round.constraints) {
        const li = document.createElement('li');
        li.textContent = c;
        els.missionConstraints.appendChild(li);
      }
      renderDots(s);

      if (s.phase === 'decide') {
        els.choicePrompt.hidden = false;
        els.choicesGrid.hidden = false;
        els.feedbackCard.hidden = true;
        els.nextPrompt.hidden = true;
        els.btnNext.hidden = true;
      } else if (s.phase === 'feedback') {
        els.choicePrompt.hidden = true;
        els.choicesGrid.hidden = true;
        els.feedbackCard.hidden = false;
        els.nextPrompt.hidden = false;
        els.btnNext.hidden = false;
        const fb = round.feedback[s.lastChoice] || { headline: '', body: '' };
        els.feedbackCard.className = `card feedback-card ${s.lastOptimal ? 'tone-ok' : 'tone-warn'}`;
        els.feedbackPill.dataset.gaConfirmed = s.lastChoice || 'muse';
        els.feedbackPill.textContent = s.lastOptimal ? 'Escolha Ótima' : 'Trade-off Arquitetural';
        els.feedbackTitle.textContent = fb.headline;
        els.feedbackBody.textContent = fb.body;
        els.btnNext.textContent = s.roundIndex >= total - 1 ? 'Ver Diagnóstico Final' : 'Próxima Missão';
      }
    }

    if (uiState === 'ended') {
      const profile = pack.profiles.find((p) => p.id === s.profileId) || pack.profiles[0];
      els.endBadge.textContent = profile.badge;
      els.endScore.textContent = `${s.score}/${total} decisões ótimas`;
      els.endTitle.textContent = profile.title;
      els.endTagline.textContent = profile.tagline;
      els.endDesc.textContent = profile.description;
      els.shareStatus.hidden = true;
    }

    notifyIframeHeight();
  }

  function startSimulation(source) {
    if (!startTracked) {
      startTracked = true;
      window.trackEvent('game_start', { source: source || 'start_button' });
    }
    setGaState('playing');
    render();
    if (!document.activeElement || document.activeElement === document.body || !document.activeElement.offsetParent) {
      els.btnMuse.focus();
    }
  }

  function chooseOption(choiceId) {
    if (uiState !== 'playing') return;
    const roundNumber = kernel.S.roundIndex + 1;
    if (!kernel.api.step(choiceId)) return;
    window.trackEvent('game_round_complete', {
      round: roundNumber,
      choice: choiceId,
      optimal: Boolean(kernel.S.lastOptimal),
    });
    render();
    if (document.activeElement && !document.activeElement.offsetParent) {
      els.btnNext.focus();
    }
  }

  function advanceRound() {
    if (uiState !== 'playing') return;
    if (!kernel.api.step('next')) return;
    if (kernel.S.phase === 'done') {
      setGaState('ended');
      if (!completeTracked) {
        completeTracked = true;
        window.trackEvent('game_complete', {
          score: kernel.S.score,
          profile: kernel.S.profileId || 'pragmatic-architect',
        });
      }
      render();
      if (document.activeElement && !document.activeElement.offsetParent) {
        els.ctaEcosystem.focus();
      }
      return;
    }
    render();
    if (document.activeElement && !document.activeElement.offsetParent) {
      els.btnMuse.focus();
    }
  }

  function pauseSimulation() {
    if (uiState !== 'playing') return;
    setGaState('paused');
    render();
    els.btnResume.focus();
  }

  function resumeSimulation() {
    if (uiState !== 'paused') return;
    setGaState('playing');
    render();
    els.pauseBtn.focus();
  }

  function resetToReady() {
    startTracked = false;
    completeTracked = false;
    kernel.api.reset(activeSeed);
    setGaState('ready');
    render();
    if (document.activeElement && document.activeElement !== document.body) {
      els.btnStart.focus();
    }
  }

  function restartPlaying() {
    activeSeed = (activeSeed % 100000) + 1;
    startTracked = false;
    completeTracked = false;
    kernel.api.reset(activeSeed);
    window.trackEvent('game_cta_click', { cta_name: 'play_again' });
    startSimulation('play_again');
  }

  async function shareResult() {
    const s = kernel.S;
    const profile = pack.profiles.find((p) => p.id === s.profileId) || pack.profiles[0];
    const summary =
      `Quem é o Dono da Máquina? (Hermes Agent vs. Muse)\n` +
      `Diagnóstico: ${profile.title} (${s.score}/${pack.rounds.length} decisões ótimas)\n` +
      `Soberania ${s.metrics.sovereignty} | Alcance ${s.metrics.reach} | Zero Setup ${s.metrics.simplicity} | Custo ${s.metrics.cost}\n` +
      `Teste você também: ${pack.articleUrl || pack.ecosystemUrl}`;

    window.trackEvent('game_cta_click', { cta_name: 'share_result' });

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(summary);
        els.shareStatus.textContent = 'Resultado copiado para a área de transferência!';
        els.shareStatus.hidden = false;
        notifyIframeHeight();
        return;
      }
    } catch (_) {
      // Fallback below
    }

    const area = document.createElement('textarea');
    area.value = summary;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
      els.shareStatus.textContent = 'Resultado copiado!';
    } catch (_) {
      els.shareStatus.textContent = summary;
    }
    document.body.removeChild(area);
    els.shareStatus.hidden = false;
    notifyIframeHeight();
  }

  // Keep UI synchronized when Game-Anything agents drive window.__GA__ directly.
  kernel.on((ev) => {
    if (ev === 'reset' || ev === 'restore') {
      if (kernel.S.phase === 'done') {
        setGaState('ended');
      } else if (uiState === 'ended') {
        setGaState('playing');
      }
      render();
      return;
    }
    if (ev === 'step') {
      if (kernel.S.phase === 'done') {
        setGaState('ended');
        if (!completeTracked) {
          completeTracked = true;
          window.trackEvent('game_complete', {
            score: kernel.S.score,
            profile: kernel.S.profileId || 'pragmatic-architect',
          });
        }
      } else if (uiState === 'ready') {
        setGaState('playing');
      }
      render();
    }
  });

  // Event bindings
  els.btnStart.addEventListener('click', () => startSimulation('start_button'));
  els.btnMuse.addEventListener('click', () => chooseOption('muse'));
  els.btnHermes.addEventListener('click', () => chooseOption('hermes'));
  els.btnNext.addEventListener('click', advanceRound);
  els.pauseBtn.addEventListener('click', pauseSimulation);
  els.btnResume.addEventListener('click', resumeSimulation);
  els.btnReset.addEventListener('click', resetToReady);
  els.btnRestart.addEventListener('click', restartPlaying);
  els.btnShare.addEventListener('click', shareResult);
  els.ctaEcosystem.addEventListener('click', () => {
    window.trackEvent('game_cta_click', { cta_name: 'ecosystem_home' });
  });

  // Desktop accessibility & GA controls-suite keyboard bindings (mobile remains 100% touch-first)
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && uiState === 'ready') {
      event.preventDefault();
      startSimulation('keyboard_enter');
    } else if (event.key === 'Escape') {
      if (uiState === 'playing') {
        pauseSimulation();
      } else if (uiState === 'paused') {
        resumeSimulation();
      }
    } else if ((event.key === 'r' || event.key === 'R') && uiState === 'paused') {
      event.preventDefault();
      resetToReady();
    } else if (event.key === 'Tab' && uiState === 'paused') {
      event.preventDefault();
      const next = document.activeElement === els.btnResume ? els.btnReset : els.btnResume;
      next.focus();
    } else if (event.code === 'Space' && uiState === 'playing' && event.target === document.body) {
      event.preventDefault();
      kernel.api.step('wait');
    }
  });

  // Auto-resize postMessage for responsive WordPress/Elementor iframe embedding
  let lastPostedHeight = 0;
  function notifyIframeHeight() {
    if (window.parent === window) return;
    const shell = $('app-shell');
    const h = Math.ceil((shell ? shell.getBoundingClientRect().height : document.documentElement.scrollHeight) + 12);
    if (Math.abs(h - lastPostedHeight) >= 4) {
      lastPostedHeight = h;
      try {
        window.parent.postMessage({ type: 'ia-game-resize', height: h, game: pack.id }, '*');
      } catch (_) {}
    }
  }

  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => notifyIframeHeight());
    ro.observe($('app-shell'));
  }

  initStaticContent();
  kernel.api.reset(activeSeed);
  setGaState('ready');
  render();
})();
