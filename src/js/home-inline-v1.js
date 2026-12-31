/* home-inline-v1.js — JavaScript da home que antes morava inline em index.html
 * (bloco de ~35 KB entre </footer> e o site-shell.js: menu mobile, controlador do vídeo
 * do hero + legendas, contador de urgência, acordeão do FAQ, ciclo de prova social e o
 * dataLayer de tracking). Foi extraído para cá porque o documento era o recurso crítico
 * do LCP: 195 KB de HTML contra 36 KB de Brotli. Servido minificado em
 * /static/js/home-inline-v1.js e carregado com `defer` (mesma ordem de execução: roda
 * antes do DOMContentLoaded, depois do parse).
 * Fonte legível: este arquivo. Saída: static/js/home-inline-v1.js (scripts/build-minify.js).
 */
// 1. Initialize Lucide Icons — condicional, sem timer.
//    O site não carrega o Lucide (não existe /static/js/lucide*.js nem data-lucide),
//    então o `setTimeout(renderLucideIcons, 40)` do else antigo se reagendava para
//    sempre: 3 cadeias (chamada direta + load + DOMContentLoaded) ≈ 64 timers/s em
//    toda visita, queimando CPU/bateria sem pintar ícone nenhum. Agora não há timer:
//    se o Lucide voltar, os três ganchos abaixo o executam nos momentos certos.
function renderLucideIcons() {
  if (typeof window.lucide !== 'undefined' && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}
if (typeof window.lucide !== 'undefined') {
  renderLucideIcons();
  window.addEventListener('load', renderLucideIcons);
  document.addEventListener('DOMContentLoaded', renderLucideIcons);
}

// 2. Mobile Menu Controller
(() => {
  const btn = document.getElementById('mobileMenuBtn');
  const menu = document.getElementById('mobileMenu');
  if (!btn || !menu) return;

  const openIcon = btn.querySelector('.menu-open-icon');
  const closeIcon = btn.querySelector('.menu-close-icon');

  function toggleMenu(forceOpen) {
    const isCurrentlyOpen = !menu.classList.contains('hidden');
    const shouldOpen = forceOpen !== undefined ? forceOpen : !isCurrentlyOpen;

    if (shouldOpen) {
      menu.classList.remove('hidden');
      btn.setAttribute('aria-expanded', 'true');
      if (openIcon) openIcon.classList.add('hidden');
      if (closeIcon) closeIcon.classList.remove('hidden');
    } else {
      menu.classList.add('hidden');
      btn.setAttribute('aria-expanded', 'false');
      if (openIcon) openIcon.classList.remove('hidden');
      if (closeIcon) closeIcon.classList.add('hidden');
    }
  }

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMenu();
  });

  menu.querySelectorAll('.mobile-nav-link').forEach(link => {
    link.addEventListener('click', () => toggleMenu(false));
  });

  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target) && !btn.contains(e.target) && !menu.classList.contains('hidden')) {
      toggleMenu(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.classList.contains('hidden')) {
      toggleMenu(false);
    }
  });
})();

// 3. Hero Video Controller, Subtitle Sync, Replay Overlay & Unmute
(() => {
  const video = document.getElementById('heroVideo');
  const unmuteBtn = document.getElementById('unmuteOverlay');
  const replayOverlay = document.getElementById('replayOverlay');
  const replayBtn = document.getElementById('replayBtn');
  const captionText = document.getElementById('captionText');
  const wrapper = document.getElementById('videoWrapper');
  const playOverlay = document.getElementById('playOverlay');
  const startVideoBtn = document.getElementById('startVideoBtn');
  if (!video) return;

  let hasStarted = false;

  // Legendas com timestamps exatos sincronizados
  const subtitles = [
    { start: 0.5, end: 4.2, text: "Seja muito bem-vinda, seja muito bem-vindo à Inteligência Agêntica!" },
    { start: 4.3, end: 9.5, text: "Esse é o lugar onde você finalmente vai parar de perder tempo..." },
    { start: 9.6, end: 14.5, text: "...copiando e colando prompts em caixinhas de chat da internet." },
    { start: 14.8, end: 18.2, text: "Chega de ser o digitador da sua inteligência artificial!" },
    { start: 18.4, end: 23.0, text: "Aqui, você vai aprender a colocar assistentes virtuais inteligentes..." },
    { start: 23.1, end: 27.5, text: "...trabalhando pra você no piloto automático: 24 horas por dia, direto na nuvem..." },
    { start: 27.6, end: 32.8, text: "...com você no comando pelo celular e sem precisar escrever nenhuma linha de código." },
    { start: 33.2, end: 37.0, text: "Você vai ter acesso a aulas práticas e direto ao ponto..." },
    { start: 37.1, end: 41.5, text: "...modelos 100% prontos de agentes pra você simplesmente copiar e ativar..." },
    { start: 41.6, end: 45.8, text: "...nossa comunidade exclusiva de alunos e encontros semanais ao vivo comigo..." },
    { start: 45.9, end: 50.0, text: "...pra gente construir e destravar soluções juntos." },
    { start: 50.4, end: 55.2, text: "Se você quer parar de perder horas com trabalho manual..." },
    { start: 55.3, end: 59.8, text: "...e ter a sua própria equipe de robôs trabalhando por você todos os dias..." },
    { start: 60.0, end: 62.8, text: "...o seu próximo passo tá logo aqui." },
    { start: 63.0, end: 66.0, text: "Clique no botão abaixo, garanta a sua vaga e venha fazer parte!" },
    { start: 66.1, end: 67.5, text: "Te vejo lá dentro!" }
  ];

  // Sincronização de Legendas
  video.addEventListener('timeupdate', () => {
    if (!captionText) return;
    const ct = video.currentTime;
    const currentSub = subtitles.find(s => ct >= s.start && ct <= s.end);
    if (currentSub) {
      if (captionText.textContent !== currentSub.text) {
        captionText.textContent = currentSub.text;
      }
      captionText.style.opacity = '1';
    } else {
      captionText.style.opacity = '0';
    }
  });

  // Iniciar reprodução com som pelo botão de alerta / play
  const startVideo = (e) => {
    if (e) e.stopPropagation();
    hasStarted = true;
    if (playOverlay) {
      playOverlay.style.opacity = '0';
      playOverlay.style.pointerEvents = 'none';
    }
    video.muted = false;
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        video.muted = true;
        video.play().catch(() => {});
        if (unmuteBtn) {
          unmuteBtn.style.opacity = '1';
          unmuteBtn.style.pointerEvents = 'auto';
        }
      });
    }
  };

  if (startVideoBtn) {
    startVideoBtn.addEventListener('click', startVideo);
  }
  if (playOverlay) {
    playOverlay.addEventListener('click', startVideo);
  }

  // Ativar Áudio (Fallback)
  const toggleSound = (e) => {
    if (e) e.stopPropagation();
    if (video.muted) {
      video.muted = false;
      video.play().catch(() => {});
      if (unmuteBtn) {
        unmuteBtn.style.opacity = '0';
        unmuteBtn.style.pointerEvents = 'none';
      }
    }
  };

  if (unmuteBtn) {
    unmuteBtn.addEventListener('click', toggleSound);
  }

  // Pausar / Despausar
  if (wrapper) {
    wrapper.addEventListener('click', (e) => {
      if (e.target.closest('#replayOverlay') || e.target.closest('#unmuteOverlay') || e.target.closest('#playOverlay')) return;
      if (!hasStarted) {
        startVideo(e);
        return;
      }
      if (video.ended) {
        if (replayBtn) replayBtn.click();
      } else if (video.paused) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }

  // Vídeo concluído
  video.addEventListener('ended', () => {
    if (captionText) captionText.style.opacity = '0';
    if (replayOverlay) {
      replayOverlay.style.pointerEvents = 'auto';
      replayOverlay.style.opacity = '1';
    }
  });

  // Assistir Novamente
  if (replayBtn) {
    replayBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (replayOverlay) {
        replayOverlay.style.opacity = '0';
        replayOverlay.style.pointerEvents = 'none';
      }
      video.currentTime = 0;
      video.muted = false;
      video.play().catch(() => {});
      if (unmuteBtn) {
        unmuteBtn.style.opacity = '0';
        unmuteBtn.style.pointerEvents = 'none';
      }
    });
  }
})();

// 4. Urgency 30-Minute Countdown Timer
(() => {
  const minEl = document.getElementById('timerMinutes');
  const secEl = document.getElementById('timerSeconds');
  if (!minEl || !secEl) return;

  const STORAGE_KEY = 'ia_anual_offer_deadline_v2';
  const DURATION_MS = 30 * 60 * 1000;

  let deadline = parseInt(localStorage.getItem(STORAGE_KEY), 10);
  const now = Date.now();

  if (!deadline || isNaN(deadline) || (now - deadline > 24 * 60 * 60 * 1000)) {
    deadline = now + DURATION_MS;
    localStorage.setItem(STORAGE_KEY, deadline.toString());
  }

  function updateTimer() {
    const remaining = Math.max(0, deadline - Date.now());
    const totalSec = Math.floor(remaining / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;

    minEl.textContent = String(mins).padStart(2, '0');
    secEl.textContent = String(secs).padStart(2, '0');

    if (remaining <= 0) {
      clearInterval(interval);
    }
  }

  updateTimer();
  const interval = setInterval(updateTimer, 1000);
})();

// 5. FAQ Accordion Toggle
(() => {
  const btns = document.querySelectorAll('.faq-accordion-btn');
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const parent = btn.closest('.faq-item');
      const content = parent.querySelector('.faq-content');
      const icon = parent.querySelector('.faq-icon');
      const isOpen = content.classList.contains('grid-rows-[1fr]');

      // Close all items
      document.querySelectorAll('.faq-item').forEach(item => {
        const c = item.querySelector('.faq-content');
        const ic = item.querySelector('.faq-icon');
        const wr = item.querySelector('.faq-icon-wrapper');
        if (c) {
          c.classList.remove('grid-rows-[1fr]', 'opacity-100');
          c.classList.add('grid-rows-[0fr]', 'opacity-0');
          c.style.gridTemplateRows = '0fr';
          c.style.opacity = '0';
        }
        if (ic) ic.textContent = '+';
        if (wr) {
          wr.classList.remove('bg-white', 'text-black', 'border-white');
          wr.classList.add('bg-transparent', 'border-[var(--border)]', 'text-[var(--muted)]');
        }
      });

      // Toggle current
      if (!isOpen) {
        content.classList.remove('grid-rows-[0fr]', 'opacity-0');
        content.classList.add('grid-rows-[1fr]', 'opacity-100');
        content.style.gridTemplateRows = '1fr';
        content.style.opacity = '1';
        if (icon) icon.textContent = '−';
        const wr = parent.querySelector('.faq-icon-wrapper');
        if (wr) {
          wr.classList.remove('bg-transparent', 'border-[var(--border)]', 'text-[var(--muted)]');
          wr.classList.add('bg-white', 'text-black', 'border-white');
        }
      }
    });
  });
})();

// 6. Social Proof Toast Cycler — SOCIAL PROOF V2: mensagens de venda em ordem aleatoria
(() => {
  const toast = document.getElementById('socialProofToast');
  const toastInitial = document.getElementById('toastInitial');
  const toastName = document.getElementById('toastName');
  const toastAction = document.getElementById('toastAction');
  if (!toast || !toastName) return;

  const proofs = [
    {
            "name": "Marcos de Itajaí",
            "action": "adquiriu o curso Inteligência Agêntica",
            "min": 1
    },
    {
            "name": "Rafaela de São José",
            "action": "entrou na Comunidade Agêntica",
            "min": 2
    },
    {
            "name": "Diego de São Paulo",
            "action": "garantiu o acesso aos 7 agentes",
            "min": 3
    },
    {
            "name": "Juliana de Belo Horizonte",
            "action": "comprou o acesso vitalício",
            "min": 4
    },
    {
            "name": "Patrícia de Recife",
            "action": "ativou os funcionários de IA",
            "min": 5
    },
    {
            "name": "Anderson de Vitória",
            "action": "garantiu o 2º lote do plano anual",
            "min": 6
    },
    {
            "name": "Camila de Blumenau",
            "action": "assinou o plano anual",
            "min": 7
    },
    {
            "name": "Rodrigo de Jaraguá do Sul",
            "action": "liberou o acesso imediato",
            "min": 8
    },
    {
            "name": "Fernanda de Maringá",
            "action": "garantiu a vaga no 2º lote",
            "min": 9
    },
    {
            "name": "Leandro de Rio de Janeiro",
            "action": "comprou o curso Inteligência Agêntica",
            "min": 10
    },
    {
            "name": "Bruna de Brasília",
            "action": "travou o preço de R$497/ano",
            "min": 11
    },
    {
            "name": "Thiago de Porto Alegre",
            "action": "comprou o plano anual",
            "min": 1
    },
    {
            "name": "Vanessa de Campo Grande",
            "action": "pegou o 2º lote",
            "min": 2
    },
    {
            "name": "Everton de Florianópolis",
            "action": "adquiriu o plano anual",
            "min": 3
    },
    {
            "name": "Aline de Palhoça",
            "action": "adquiriu o curso Inteligência Agêntica",
            "min": 4
    },
    {
            "name": "Gustavo de Campinas",
            "action": "entrou na Comunidade Agêntica",
            "min": 5
    },
    {
            "name": "Joice de Uberlândia",
            "action": "garantiu o acesso aos 7 agentes",
            "min": 6
    },
    {
            "name": "Marcelo de Fortaleza",
            "action": "comprou o acesso vitalício",
            "min": 7
    },
    {
            "name": "Tatiane de Belém",
            "action": "ativou os funcionários de IA",
            "min": 8
    },
    {
            "name": "Fábio de Joinville",
            "action": "garantiu o 2º lote do plano anual",
            "min": 9
    },
    {
            "name": "Priscila de Chapecó",
            "action": "assinou o plano anual",
            "min": 10
    },
    {
            "name": "Sandro de Londrina",
            "action": "liberou o acesso imediato",
            "min": 11
    },
    {
            "name": "Cristiane de Niterói",
            "action": "garantiu a vaga no 2º lote",
            "min": 1
    },
    {
            "name": "Wagner de Salvador",
            "action": "comprou o curso Inteligência Agêntica",
            "min": 2
    },
    {
            "name": "Débora de Caxias do Sul",
            "action": "travou o preço de R$497/ano",
            "min": 3
    },
    {
            "name": "Adilson de Brusque",
            "action": "comprou o plano anual",
            "min": 4
    },
    {
            "name": "Simone de Balneário Camboriú",
            "action": "pegou o 2º lote",
            "min": 5
    },
    {
            "name": "Rogério de Curitiba",
            "action": "adquiriu o plano anual",
            "min": 6
    },
    {
            "name": "Michele de Santos",
            "action": "adquiriu o curso Inteligência Agêntica",
            "min": 7
    },
    {
            "name": "Cléber de Goiânia",
            "action": "entrou na Comunidade Agêntica",
            "min": 8
    },
    {
            "name": "Larissa de Natal",
            "action": "garantiu o acesso aos 7 agentes",
            "min": 9
    },
    {
            "name": "Vitor de Manaus",
            "action": "comprou o acesso vitalício",
            "min": 10
    },
    {
            "name": "Eliane de Itajaí",
            "action": "ativou os funcionários de IA",
            "min": 11
    },
    {
            "name": "Jonas de São José",
            "action": "garantiu o 2º lote do plano anual",
            "min": 1
    },
    {
            "name": "Késsia de São Paulo",
            "action": "assinou o plano anual",
            "min": 2
    },
    {
            "name": "Rafael de Belo Horizonte",
            "action": "liberou o acesso imediato",
            "min": 3
    },
    {
            "name": "Sabrina de Recife",
            "action": "garantiu a vaga no 2º lote",
            "min": 4
    },
    {
            "name": "Gilberto de Vitória",
            "action": "comprou o curso Inteligência Agêntica",
            "min": 5
    },
    {
            "name": "Mônica de Blumenau",
            "action": "travou o preço de R$497/ano",
            "min": 6
    },
    {
            "name": "Tiago de Jaraguá do Sul",
            "action": "comprou o plano anual",
            "min": 7
    },
    {
            "name": "Andréia de Maringá",
            "action": "pegou o 2º lote",
            "min": 8
    },
    {
            "name": "Felipe de Rio de Janeiro",
            "action": "adquiriu o plano anual",
            "min": 9
    },
    {
            "name": "Carolina de Brasília",
            "action": "adquiriu o curso Inteligência Agêntica",
            "min": 10
    },
    {
            "name": "Renato de Porto Alegre",
            "action": "entrou na Comunidade Agêntica",
            "min": 11
    },
    {
            "name": "Marcos de Campo Grande",
            "action": "garantiu o acesso aos 7 agentes",
            "min": 1
    },
    {
            "name": "Rafaela de Florianópolis",
            "action": "comprou o acesso vitalício",
            "min": 2
    },
    {
            "name": "Diego de Palhoça",
            "action": "ativou os funcionários de IA",
            "min": 3
    },
    {
            "name": "Juliana de Campinas",
            "action": "garantiu o 2º lote do plano anual",
            "min": 4
    },
    {
            "name": "Patrícia de Uberlândia",
            "action": "assinou o plano anual",
            "min": 5
    },
    {
            "name": "Anderson de Fortaleza",
            "action": "liberou o acesso imediato",
            "min": 6
    },
    {
            "name": "Camila de Belém",
            "action": "garantiu a vaga no 2º lote",
            "min": 7
    },
    {
            "name": "Rodrigo de Joinville",
            "action": "comprou o curso Inteligência Agêntica",
            "min": 8
    },
    {
            "name": "Fernanda de Chapecó",
            "action": "travou o preço de R$497/ano",
            "min": 9
    },
    {
            "name": "Leandro de Londrina",
            "action": "comprou o plano anual",
            "min": 10
    },
    {
            "name": "Bruna de Niterói",
            "action": "pegou o 2º lote",
            "min": 11
    },
    {
            "name": "Thiago de Salvador",
            "action": "adquiriu o plano anual",
            "min": 1
    },
    {
            "name": "Vanessa de Caxias do Sul",
            "action": "adquiriu o curso Inteligência Agêntica",
            "min": 2
    },
    {
            "name": "Everton de Brusque",
            "action": "entrou na Comunidade Agêntica",
            "min": 3
    },
    {
            "name": "Aline de Balneário Camboriú",
            "action": "garantiu o acesso aos 7 agentes",
            "min": 4
    },
    {
            "name": "Gustavo de Curitiba",
            "action": "comprou o acesso vitalício",
            "min": 5
    },
    {
            "name": "Joice de Santos",
            "action": "ativou os funcionários de IA",
            "min": 6
    },
    {
            "name": "Marcelo de Goiânia",
            "action": "garantiu o 2º lote do plano anual",
            "min": 7
    },
    {
            "name": "Tatiane de Natal",
            "action": "assinou o plano anual",
            "min": 8
    },
    {
            "name": "Fábio de Manaus",
            "action": "liberou o acesso imediato",
            "min": 9
    },
    {
            "name": "Priscila de Itajaí",
            "action": "garantiu a vaga no 2º lote",
            "min": 10
    },
    {
            "name": "Sandro de São José",
            "action": "comprou o curso Inteligência Agêntica",
            "min": 11
    },
    {
            "name": "Cristiane de São Paulo",
            "action": "travou o preço de R$497/ano",
            "min": 1
    },
    {
            "name": "Wagner de Belo Horizonte",
            "action": "comprou o plano anual",
            "min": 2
    },
    {
            "name": "Débora de Recife",
            "action": "pegou o 2º lote",
            "min": 3
    },
    {
            "name": "Adilson de Vitória",
            "action": "adquiriu o plano anual",
            "min": 4
    },
    {
            "name": "Simone de Blumenau",
            "action": "adquiriu o curso Inteligência Agêntica",
            "min": 5
    },
    {
            "name": "Rogério de Jaraguá do Sul",
            "action": "entrou na Comunidade Agêntica",
            "min": 6
    },
    {
            "name": "Michele de Maringá",
            "action": "garantiu o acesso aos 7 agentes",
            "min": 7
    },
    {
            "name": "Cléber de Rio de Janeiro",
            "action": "comprou o acesso vitalício",
            "min": 8
    },
    {
            "name": "Larissa de Brasília",
            "action": "ativou os funcionários de IA",
            "min": 9
    },
    {
            "name": "Vitor de Porto Alegre",
            "action": "garantiu o 2º lote do plano anual",
            "min": 10
    },
    {
            "name": "Eliane de Campo Grande",
            "action": "assinou o plano anual",
            "min": 11
    },
    {
            "name": "Jonas de Florianópolis",
            "action": "liberou o acesso imediato",
            "min": 1
    },
    {
            "name": "Késsia de Palhoça",
            "action": "garantiu a vaga no 2º lote",
            "min": 2
    },
    {
            "name": "Rafael de Campinas",
            "action": "comprou o curso Inteligência Agêntica",
            "min": 3
    },
    {
            "name": "Sabrina de Uberlândia",
            "action": "travou o preço de R$497/ano",
            "min": 4
    },
    {
            "name": "Gilberto de Fortaleza",
            "action": "comprou o plano anual",
            "min": 5
    },
    {
            "name": "Mônica de Belém",
            "action": "pegou o 2º lote",
            "min": 6
    },
    {
            "name": "Tiago de Joinville",
            "action": "adquiriu o plano anual",
            "min": 7
    },
    {
            "name": "Andréia de Chapecó",
            "action": "adquiriu o curso Inteligência Agêntica",
            "min": 8
    },
    {
            "name": "Felipe de Londrina",
            "action": "entrou na Comunidade Agêntica",
            "min": 9
    },
    {
            "name": "Carolina de Niterói",
            "action": "garantiu o acesso aos 7 agentes",
            "min": 10
    },
    {
            "name": "Renato de Salvador",
            "action": "comprou o acesso vitalício",
            "min": 11
    },
    {
            "name": "Marcos de Caxias do Sul",
            "action": "ativou os funcionários de IA",
            "min": 1
    },
    {
            "name": "Rafaela de Brusque",
            "action": "garantiu o 2º lote do plano anual",
            "min": 2
    },
    {
            "name": "Diego de Balneário Camboriú",
            "action": "assinou o plano anual",
            "min": 3
    },
    {
            "name": "Juliana de Curitiba",
            "action": "liberou o acesso imediato",
            "min": 4
    },
    {
            "name": "Patrícia de Santos",
            "action": "garantiu a vaga no 2º lote",
            "min": 5
    },
    {
            "name": "Anderson de Goiânia",
            "action": "comprou o curso Inteligência Agêntica",
            "min": 6
    },
    {
            "name": "Camila de Natal",
            "action": "travou o preço de R$497/ano",
            "min": 7
    },
    {
            "name": "Rodrigo de Manaus",
            "action": "comprou o plano anual",
            "min": 8
    },
    {
            "name": "Fernanda de Itajaí",
            "action": "pegou o 2º lote",
            "min": 9
    },
    {
            "name": "Leandro de São José",
            "action": "adquiriu o plano anual",
            "min": 10
    },
    {
            "name": "Bruna de São Paulo",
            "action": "adquiriu o curso Inteligência Agêntica",
            "min": 11
    },
    {
            "name": "Thiago de Belo Horizonte",
            "action": "entrou na Comunidade Agêntica",
            "min": 1
    },
    {
            "name": "Vanessa de Recife",
            "action": "garantiu o acesso aos 7 agentes",
            "min": 2
    },
    {
            "name": "Everton de Vitória",
            "action": "comprou o acesso vitalício",
            "min": 3
    },
    {
            "name": "Aline de Blumenau",
            "action": "ativou os funcionários de IA",
            "min": 4
    },
    {
            "name": "Gustavo de Jaraguá do Sul",
            "action": "garantiu o 2º lote do plano anual",
            "min": 5
    },
    {
            "name": "Joice de Maringá",
            "action": "assinou o plano anual",
            "min": 6
    },
    {
            "name": "Marcelo de Rio de Janeiro",
            "action": "liberou o acesso imediato",
            "min": 7
    },
    {
            "name": "Tatiane de Brasília",
            "action": "garantiu a vaga no 2º lote",
            "min": 8
    },
    {
            "name": "Fábio de Porto Alegre",
            "action": "comprou o curso Inteligência Agêntica",
            "min": 9
    },
    {
            "name": "Priscila de Campo Grande",
            "action": "travou o preço de R$497/ano",
            "min": 10
    },
    {
            "name": "Sandro de Florianópolis",
            "action": "comprou o plano anual",
            "min": 11
    },
    {
            "name": "Cristiane de Palhoça",
            "action": "pegou o 2º lote",
            "min": 1
    },
    {
            "name": "Wagner de Campinas",
            "action": "adquiriu o plano anual",
            "min": 2
    },
    {
            "name": "Débora de Uberlândia",
            "action": "adquiriu o curso Inteligência Agêntica",
            "min": 3
    },
    {
            "name": "Adilson de Fortaleza",
            "action": "entrou na Comunidade Agêntica",
            "min": 4
    },
    {
            "name": "Simone de Belém",
            "action": "garantiu o acesso aos 7 agentes",
            "min": 5
    },
    {
            "name": "Rogério de Joinville",
            "action": "comprou o acesso vitalício",
            "min": 6
    },
    {
            "name": "Michele de Chapecó",
            "action": "ativou os funcionários de IA",
            "min": 7
    },
    {
            "name": "Cléber de Londrina",
            "action": "garantiu o 2º lote do plano anual",
            "min": 8
    },
    {
            "name": "Larissa de Niterói",
            "action": "assinou o plano anual",
            "min": 9
    },
    {
            "name": "Vitor de Salvador",
            "action": "liberou o acesso imediato",
            "min": 10
    }
];

  let queue = [];
  let lastIndex = -1;
  const shuffled = (n) => {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  // Sorteio em "saco": percorre todas as mensagens antes de repetir e nunca
  // repete a mesma logo em seguida — ordem diferente a cada visita.
  const pickNext = () => {
    if (!queue.length) {
      queue = shuffled(proofs.length);
      if (queue.length > 1 && queue[0] === lastIndex) {
        const t = queue[0]; queue[0] = queue[1]; queue[1] = t;
      }
    }
    lastIndex = queue.shift();
    return proofs[lastIndex];
  };
  const when = (min) => (min <= 0 ? 'agora mesmo' : (min === 1 ? 'há 1 min' : 'há ' + min + ' min'));
  const render = (item) => {
    if (toastInitial) toastInitial.textContent = item.name.charAt(0);
    if (toastName) toastName.textContent = item.name;
    if (toastAction) toastAction.textContent = item.action + ' ' + when(item.min);
  };
  const show = () => {
    toast.classList.remove('opacity-0', 'translate-y-3');
    toast.classList.add('opacity-100', 'translate-y-0');
  };
  const hide = () => {
    toast.classList.remove('opacity-100', 'translate-y-0');
    toast.classList.add('opacity-0', 'translate-y-3');
  };

  // Exposto para inspecao/teste em sessao de navegador.
  window.__socialProof = { proofs: proofs, next: pickNext, render: render };

  // Aparece depois de 4 s (para nao colidir com a Hero) e troca em intervalos variaveis.
  setTimeout(() => {
    render(pickNext());
    show();
    const step = () => {
      hide();
      setTimeout(() => {
        const item = pickNext();
        render({ name: item.name, action: item.action, min: item.min + Math.floor(Math.random() * 3) });
        show();
        setTimeout(step, 4200 + Math.floor(Math.random() * 2600));
      }, 420);
    };
    setTimeout(step, 4500 + Math.floor(Math.random() * 2000));
  }, 4000);
})();

// 7. DataLayer Event Tracking & E-commerce (GA4 + Meta Pixel)
window.dataLayer = window.dataLayer || [];

// View Item on page load
window.dataLayer.push({
  event: 'view_item',
  ecommerce: {
    currency: 'BRL',
    value: 497.00,
    items: [{
      item_id: 'ia-anual-lote2',
      item_name: 'Comunidade Inteligência Agêntica - Plano Anual',
      item_category: 'Comunidade & Assinatura',
      price: 497.00,
      quantity: 1
    }]
  }
});

// Main checkout button click
const mainBuyBtn = document.getElementById('mainBuyButton');
if (mainBuyBtn) {
  mainBuyBtn.addEventListener('click', () => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: 'begin_checkout',
      event_category: 'Ecommerce',
      event_action: 'Begin Checkout',
      event_label: 'Comunidade Inteligência Agêntica - Plano Anual',
      ecommerce: {
        currency: 'BRL',
        value: 497.00,
        items: [{
          item_id: 'ia-anual-lote2',
          item_name: 'Comunidade Inteligência Agêntica - Plano Anual',
          item_category: 'Comunidade & Assinatura',
          price: 497.00,
          quantity: 1
        }]
      }
    });
    window.dataLayer.push({
      event: 'initiate_checkout',
      product_name: 'Comunidade Inteligência Agêntica - Plano Anual',
      value: 497.00,
      currency: 'BRL'
    });
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'InitiateCheckout', {
        content_name: 'Comunidade Inteligência Agêntica - Plano Anual',
        value: 497.00,
        currency: 'BRL',
        num_items: 1
      });
    }
  });
}

// Delegated listener for data-event and CTA links (preserves mainBuyButton & swarmControls)
document.addEventListener('click', (ev) => {
  const dataEl = ev.target && ev.target.closest ? ev.target.closest('[data-event]') : null;
  if (dataEl) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: dataEl.dataset.event,
      timestamp: new Date().toISOString()
    });
  }

  const el = ev.target && ev.target.closest ? ev.target.closest('a, button') : null;
  if (!el || el.id === 'mainBuyButton' || el.id === 'mobileMenuBtn' || el.closest('#swarmControls') || el.classList.contains('cookie-consent-banner-open')) return;

  const href = el.getAttribute('href') || '';
  const isCta =
    href === '#oferta' ||
    href === '/#oferta' ||
    el.classList.contains('on-air-badge') ||
    href.startsWith('/ao-vivo') ||
    href.startsWith('/cinemaker') ||
    href.startsWith('/mediaflowmz');
  if (!isCta) return;

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: 'cta_click',
    event_category: 'CTA',
    event_action: href.includes('#oferta') ? 'Click Anchor Oferta' : 'Click CTA',
    event_label: (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').substring(0, 60) || 'CTA Oferta',
    cta_location: el.closest('nav') ? 'navbar' : (el.closest('footer') ? 'footer' : 'page_body'),
    destination_url: href,
    page_path: window.location.pathname
  });
});

/* Config do widget de avatar + mensagem no WhatsApp */
window.iaAvatarConfig = {
  channelUrl: 'https://whatsapp.com/channel/0029Vb6EWVUJENyBISoLIj0Q',
  whatsappNumber: '5547984331647',
  enableListmonk: true,
  listmonkEndpoint: 'https://email.inteligenciaagentica.com.br/subscription/form',
  listmonkListUuid: '7b9cdf5f-ee62-45cf-98ce-4b1753c8554c'
};
(function () {
  var boot = function () {
    import('/static/js/avatar-widget-v5.js?v=20261230c')
      .then(function (m) { m.initAvatarWidget(); })
      .catch(function (err) { console.warn('[avatar-widget] indisponível:', err); });
  };
  // DOMContentLoaded (e não `load`): o markup do avatar passa a existir assim que o HTML
  // é lido, sem esperar imagens/fontes — o elemento que já foi LCP não pode depender do
  // fim do carregamento. A sequência de queda continua igual, disparada depois.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();

/* Reveal do hero por cursores (mouse-swarm) + controles */
(function () {
  const track = (payload) => {
    try { window.dataLayer = window.dataLayer || []; window.dataLayer.push(Object.assign({ event: 'swarm_reveal' }, payload)); } catch (e) {}
  };
  const elControls = document.getElementById('swarmControls');
  const elProgress = document.getElementById('swarmProgress');
  const elAnnounce = document.getElementById('swarmStatus');
  const btnPause = document.getElementById('swarmPause');
  const btnSkip = document.getElementById('swarmSkip');
  const btnReplay = document.getElementById('swarmReplay');
  // Demonstração/depuração: ?swarm=1 (ou #swarm) mantém os controles após a montagem.
  // A preferência de movimento reduzido NÃO desativa a animação: o visitante
  // solicitou explicitamente uma Hero montada por cursores ao abrir a página.
  const force = location.search.indexOf('swarm=1') !== -1 || location.hash === '#swarm';

  const setPhase = (phase) => {
    if (!elControls) return;
    elControls.hidden = phase === 'done' && !force;
    if (btnPause) { btnPause.hidden = phase === 'done'; btnPause.textContent = phase === 'paused' ? 'Retomar' : 'Pausar'; }
    if (btnSkip) btnSkip.hidden = phase === 'done';
    if (btnReplay) btnReplay.hidden = phase !== 'done' || !force;
  };

  (async () => {
    try {
      const { createSwarmReveal } = await import('/static/js/mouse-swarm-v3.js?v=20261230c');
      const narrow = window.matchMedia('(max-width: 767px)').matches;
      const heroRoot = document.querySelector('main > section') || document;
      const reveal = createSwarmReveal({
        root: heroRoot,
        selector: '[data-swarm-item]',
        cursors: narrow ? 10 : 16,
        interval: narrow ? 220 : 240,
        colors: ['#ff4d00', '#ff9a5c', '#70c9f9', '#c9acff', '#8ee6ce'],
        botEvery: 4,
        cursorSize: 16,
        cursorSpeed: 620,
        labels: [],
        selection: true,
        typeText: false,
        autoScroll: false,
        forceMotion: true,
        onStep: ({ current, total }) => {
          if (elProgress) elProgress.textContent = 'Montando a página com agentes… ' + current + '/' + total;
        },
        onComplete: ({ reason, total }) => {
          const msg = reason === 'skipped' ? 'Montagem pulada — página liberada.'
            : reason === 'reduced-motion' ? 'Página pronta (movimento reduzido).'
            : 'Página montada pelos agentes.';
          if (elProgress) elProgress.textContent = msg;
          if (elAnnounce) elAnnounce.textContent = msg;
          setPhase('done');
          track({ swarm_action: reason, swarm_items: total });
        },
        onError: (error) => {
          console.warn('[mouse-swarm] animação interrompida:', error);
          setPhase('done');
        }
      });

      if (btnPause) btnPause.addEventListener('click', () => {
        const status = reveal.getState().status;
        if (status === 'running') { reveal.pause(); setPhase('paused'); }
        else if (status === 'paused') { reveal.resume(); setPhase('running'); }
      });
      if (btnSkip) btnSkip.addEventListener('click', () => reveal.skip());
      if (btnReplay) btnReplay.addEventListener('click', () => {
        setPhase('running');
        if (elProgress) elProgress.textContent = 'Montando a página com agentes…';
        track({ swarm_action: 'replay' });
        reveal.replay();
      });

      setPhase('running');
      reveal.start();
      track({ swarm_action: 'start', swarm_items: reveal.getState().total });
      window.__mouseSwarm = reveal;  // handle de inspeção (progresso/estado)
      try {
        const { initScrollChoreography } = await import('/static/js/scroll-choreography-v1.js');
        window.__scrollFx = initScrollChoreography();
      } catch (fxErr) {
        console.warn('[scroll-fx] indisponível:', fxErr);
      }
    } catch (error) {
      console.warn('[mouse-swarm] animação indisponível:', error);
      if (elControls) elControls.hidden = true;
    }
  })();
})();
