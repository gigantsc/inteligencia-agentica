// Interactive full-backdrop architectural topology canvas.
// Draws the blueprint grid across the entire viewport and centers the Muse VM <-> Mission Hub <-> Hermes Runtime
// routing diagram inside #stage-window so it stays cleanly framed on mobile, desktop, and iframe embeds.
(function () {
  window.createStageView = function createStageView(canvas) {
    const ctx = canvas.getContext('2d');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fastMode = new URLSearchParams(window.location.search).has('fast');
    const stageWindow = document.getElementById('stage-window');

    let vw = 820;
    let vh = 760;
    let dpr = 1;
    let bgCanvas = null;
    let pulseStart = 0;
    let activeChoice = null;
    let activeOptimal = null;
    let currentRound = 1;
    let totalRounds = 5;
    let phase = 'ready';
    let paused = false;
    let timerId = 0;

    function getLabels() {
      const contenders = window.GAME_SCENARIO_PACK?.contenders;
      return {
        leftTitle: contenders?.muse?.name || 'Muse (Meta)',
        leftCompact: contenders?.muse?.shortName || 'Muse',
        leftSub: contenders?.muse?.badge || 'Nuvem / Catálogo',
        rightTitle: contenders?.hermes?.name || 'Hermes Agent',
        rightCompact: contenders?.hermes?.shortName || 'Hermes',
        rightSub: contenders?.hermes?.badge || 'Sua Máquina / Runtime',
      };
    }

    function buildBg() {
      bgCanvas = document.createElement('canvas');
      bgCanvas.width = canvas.width;
      bgCanvas.height = canvas.height;
      const b = bgCanvas.getContext('2d');
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      b.fillStyle = '#070b14';
      b.fillRect(0, 0, vw, vh);

      // Architectural blueprint grid
      b.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      b.lineWidth = 1;
      const step = 28;
      for (let x = 0; x < vw; x += step) {
        b.beginPath();
        b.moveTo(x, 0);
        b.lineTo(x, vh);
        b.stroke();
      }
      for (let y = 0; y < vh; y += step) {
        b.beginPath();
        b.moveTo(0, y);
        b.lineTo(vw, y);
        b.stroke();
      }

      // Ambient diagonal circuit traces in margins
      b.strokeStyle = 'rgba(56, 189, 248, 0.07)';
      b.lineWidth = 1.5;
      b.beginPath();
      b.moveTo(0, vh * 0.25);
      b.lineTo(vw * 0.18, vh * 0.25);
      b.lineTo(vw * 0.24, vh * 0.42);
      b.moveTo(vw, vh * 0.72);
      b.lineTo(vw * 0.82, vh * 0.72);
      b.lineTo(vw * 0.76, vh * 0.54);
      b.stroke();
    }

    function resize() {
      vw = Math.max(300, window.innerWidth || 820);
      vh = Math.max(260, window.innerHeight || 760);
      dpr = Math.max(1, Math.min(4, window.devicePixelRatio || 1));
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      buildBg();
      draw(performance.now());
    }

    function drawRoundRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function drawNode(cx, cy, w, h, title, sub, accent, active, statusTone) {
      drawRoundRect(cx - w / 2, cy - h / 2, w, h, 10);
      ctx.fillStyle = active ? '#131d33' : '#0d1424';
      ctx.fill();
      ctx.lineWidth = active ? 2.5 : 1.5;
      ctx.strokeStyle = statusTone === 'warn' ? '#f59e0b' : active ? accent : '#263248';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx - w / 2 + 13, cy - h / 2 + 16, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = statusTone === 'warn' ? '#f59e0b' : accent;
      ctx.fill();

      ctx.fillStyle = '#f1f5f9';
      ctx.font = `700 ${w < 130 ? 12 : 14}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, cx - w / 2 + 24, cy - 8);

      ctx.fillStyle = '#94a3b8';
      ctx.font = `500 ${w < 130 ? 10 : 12}px ui-monospace, SFMono-Regular, monospace`;
      ctx.fillText(sub, cx - w / 2 + 13, cy + 13);
    }

    function getStageBox() {
      if (stageWindow) {
        const r = stageWindow.getBoundingClientRect();
        if (r.width >= 260 && r.height >= 90) {
          return { x: r.left, y: r.top, w: r.width, h: r.height };
        }
      }
      return { x: Math.max(12, (vw - 760) / 2), y: 120, w: Math.min(760, vw - 24), h: 132 };
    }

    function draw(now) {
      const t = (now || 0) * 0.001;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (bgCanvas) {
        ctx.drawImage(bgCanvas, 0, 0);
      } else {
        ctx.fillStyle = '#070b14';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const box = getStageBox();
      // Subtle frame around the active topology window
      drawRoundRect(box.x, box.y, box.w, box.h, 12);
      ctx.fillStyle = 'rgba(10, 16, 30, 0.72)';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#26344d';
      ctx.stroke();

      const compact = box.w < 480;
      const nodeW = compact ? 106 : 176;
      const nodeH = compact ? 54 : 62;
      const padX = compact ? 10 : 24;
      const leftX = box.x + padX + nodeW / 2;
      const rightX = box.x + box.w - padX - nodeW / 2;
      const midX = box.x + box.w / 2;
      const cy = box.y + box.h / 2;

      const museActive = activeChoice === 'muse';
      const hermesActive = activeChoice === 'hermes';
      const toneMuse = museActive ? (activeOptimal ? 'ok' : 'warn') : 'idle';
      const toneHermes = hermesActive ? (activeOptimal ? 'ok' : 'warn') : 'idle';

      // Left cable (Muse)
      ctx.beginPath();
      ctx.moveTo(midX, cy);
      ctx.lineTo(leftX + nodeW / 2, cy);
      ctx.lineWidth = museActive ? 3 : 1.5;
      ctx.strokeStyle = museActive ? (activeOptimal ? '#6366f1' : '#f59e0b') : 'rgba(99, 102, 241, 0.45)';
      ctx.stroke();

      // Right cable (Hermes)
      ctx.beginPath();
      ctx.moveTo(midX, cy);
      ctx.lineTo(rightX - nodeW / 2, cy);
      ctx.lineWidth = hermesActive ? 3 : 1.5;
      ctx.strokeStyle = hermesActive ? (activeOptimal ? '#10b981' : '#f59e0b') : 'rgba(16, 185, 129, 0.45)';
      ctx.stroke();

      const animate = !fastMode && !reducedMotion.matches && !paused;
      const phaseLeft = animate ? ((t * 0.65) % 1) : 0.45;
      const phaseRight = animate ? ((t * 0.65 + 0.5) % 1) : 0.45;

      // Ambient scanning beam + active packet stream so live animation crosses multiple grid cells cleanly.
      if (animate) {
        const scanX = ((t * 0.35) % 1) * vw;
        const grad = ctx.createLinearGradient(scanX - 54, 0, scanX + 54, 0);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.32)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(scanX - 54, box.y + 4, 108, box.h - 8);
      }

      const drawPacket = (x1, x2, p, fill, glow, radius) => {
        const px = x1 + (x2 - x1) * p;
        ctx.beginPath();
        ctx.arc(px, cy, radius + 7, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, cy, radius + 1.5, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
      };

      if (!hermesActive) {
        drawPacket(midX, leftX + nodeW / 2, phaseLeft, '#818cf8', 'rgba(99, 102, 241, 0.25)', museActive ? 5 : 4);
      }
      if (!museActive) {
        drawPacket(midX, rightX - nodeW / 2, phaseRight, '#34d399', 'rgba(16, 185, 129, 0.25)', hermesActive ? 5 : 4);
      }

      const labels = getLabels();
      drawNode(
        leftX,
        cy,
        nodeW,
        nodeH,
        compact ? labels.leftCompact : labels.leftTitle,
        labels.leftSub,
        '#6366f1',
        museActive,
        toneMuse,
      );

      drawNode(
        rightX,
        cy,
        nodeW,
        nodeH,
        compact ? labels.rightCompact : labels.rightTitle,
        labels.rightSub,
        '#10b981',
        hermesActive,
        toneHermes,
      );

      const hubR = compact ? 23 : 28;
      const pulse = animate ? (Math.sin(t * 3.0) * 0.5 + 0.5) : 0.5;
      ctx.beginPath();
      ctx.arc(midX, cy, hubR + 4 + pulse * 4, 0, Math.PI * 2);
      ctx.fillStyle = phase === 'feedback'
        ? (activeOptimal ? 'rgba(16, 185, 129, 0.18)' : 'rgba(245, 158, 11, 0.18)')
        : 'rgba(56, 189, 248, 0.14)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(midX, cy, hubR, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = phase === 'feedback'
        ? (activeOptimal ? '#10b981' : '#f59e0b')
        : '#38bdf8';
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.font = `700 ${compact ? 11 : 12}px ui-monospace, SFMono-Regular, monospace`;
      const hubLabel = phase === 'done' ? 'FIM' : `M${Math.min(currentRound, totalRounds)}/${totalRounds}`;
      ctx.fillText(hubLabel, midX, cy + 1);

      if (phase === 'feedback' && activeChoice) {
        const age = Math.min(1, (now - pulseStart) / 400);
        ctx.globalAlpha = 0.8 + 0.2 * age;
        ctx.fillStyle = activeOptimal ? '#34d399' : '#fbbf24';
        ctx.font = '700 11px ui-monospace, SFMono-Regular, monospace';
        const msg = activeOptimal
          ? `ROTA ÓTIMA -> ${activeChoice.toUpperCase()}`
          : `TRADE-OFF -> ${activeChoice.toUpperCase()}`;
        ctx.fillText(msg, midX, box.y + box.h - 11);
        ctx.globalAlpha = 1;
      }
    }

    function schedule() {
      if (fastMode) return;
      timerId = window.setInterval(() => {
        if (!paused && !reducedMotion.matches) {
          draw(performance.now());
        }
      }, 90);
    }

    resize();
    window.addEventListener('resize', resize);
    schedule();

    return {
      update(next) {
        currentRound = next.round ?? currentRound;
        totalRounds = next.totalRounds ?? totalRounds;
        phase = next.phase ?? phase;
        paused = Boolean(next.paused);
        if (next.choice !== activeChoice || next.optimal !== activeOptimal) {
          pulseStart = performance.now();
        }
        activeChoice = next.choice ?? null;
        activeOptimal = next.optimal ?? null;
        draw(performance.now());
      },
      destroy() {
        if (timerId) window.clearInterval(timerId);
        window.removeEventListener('resize', resize);
      },
    };
  };
})();
