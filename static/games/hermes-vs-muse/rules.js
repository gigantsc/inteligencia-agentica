// Pure deterministic rules for "Quem é o Dono da Máquina?" (and any modular scenario pack).
// No DOM, no Math.random, no Date: only S and the kernel tools.
(() => {
  // === EMBEDDED_SCENARIO_START ===
  const EMBEDDED_PACK = {"version":1,"id":"hermes-vs-muse","title":"Quem é o Dono da Máquina?","subtitle":"Hermes Agent vs. Muse — Simulador de Decisões Arquiteturais","badge":"Simulador Interativo • 5 Missões","goal":"Decida em 5 missões: Muse (nuvem) ou Hermes (sua máquina).","thesis":"Ambos são agentes de verdade — a linha que decide tudo é quem é dono do computador.","goldenRule":"Catálogo é uma promessa de suporte; ferramenta é uma promessa de alcance.","articleUrl":"https://inteligenciaagentica.com.br/blog/hermes-agent-vs-muse-agente-da-meta-ou-o-seu/","ecosystemUrl":"https://inteligenciaagentica.com.br","ecosystemCta":"Conhecer o Ecossistema Inteligência Agêntica","contenders":{"muse":{"id":"muse","name":"Muse (Meta)","shortName":"Muse","badge":"Nuvem Meta / Catálogo","actionLabel":"Delegar ao Muse","subtitle":"Muse Secure VM • Muse Spark • Conectores curados","owner":"Meta (VM na nuvem)","theme":"muse","summary":"Agente pessoal de consumo da Meta Superintelligence Labs (set/2026), código fechado, com zero setup e conectores curados.","highlights":["Roda na Muse Secure VM (Linux na nuvem da Meta) com modelo Muse Spark","Catálogo curado: e-mail, agenda, Instagram, Spotify, compras, checkout e WhatsApp nativo","Memória no estado da conta; gratuito no cotidiano ou planos ~US$ 20 e ~US$ 100/mês (início EUA, 18+)","Ganha em zero instalação, produto polido, checkout embutido e guardrails de fábrica"]},"hermes":{"id":"hermes","name":"Hermes Agent","shortName":"Hermes","badge":"Sua Máquina / Runtime","actionLabel":"Operar com Hermes Agent","subtitle":"Open-Source • VPS/Local • Terminal, SSH & MCP","owner":"Você (Local / VPS)","theme":"hermes","summary":"Runtime open-source de operação na sua máquina, VPS ou container, com ferramentas sem catálogo e controle total.","highlights":["Roda na sua máquina, VPS ou container com qualquer provedor ou modelo local","Ferramentas sem catálogo: terminal, SSH, navegador, HTTP e servidores MCP","Memória declarativa em arquivos versionáveis no Git, perfis isolados e gatilhos 24/7 (cron, webhook, mensagem, loop)","Custo marginal (VPS + token por tarefa, ou quase zero com modelo local)"]}},"indicators":[{"id":"sovereignty","label":"Soberania & Dados","shortLabel":"Soberania","hint":"Onde ficam sessões, logs e credenciais","initial":50},{"id":"reach","label":"Alcance Técnico","shortLabel":"Alcance","hint":"Catálogo fechado vs. terminal, SSH e MCP","initial":50},{"id":"simplicity","label":"Praticidade / Zero Setup","shortLabel":"Zero Setup","hint":"Onboarding imediato vs. manutenção própria","initial":50},{"id":"cost","label":"Eficiência de Custo","shortLabel":"Custo","hint":"Assinatura fixa vs. custo marginal/local","initial":50}],"rounds":[{"id":"r1-personal-checkout","number":1,"ruleId":"K1","title":"Uso Pessoal & Checkout","briefing":"Organizar agenda, negociar preço e finalizar a compra de uma viagem com pagamento e zero manutenção de servidor.","constraints":["Uso pessoal","Checkout com pagamento","Zero manutenção de servidor"],"signals":{"privateNetwork":false,"auditGit":false,"batchLocal":false,"consumerConnector":true,"checkout":true},"optimal":"muse","deltas":{"muse":{"sovereignty":-8,"reach":6,"simplicity":24,"cost":12},"hermes":{"sovereignty":12,"reach":8,"simplicity":-22,"cost":-6}},"feedback":{"muse":{"headline":"Decisão ótima — Catálogo vence no checkout pessoal","body":"O Muse já entrega agenda, compras, pagamento embutido e guardrails de fábrica sem manter servidor. Regra do artigo: \"Catálogo é uma promessa de suporte; ferramenta é uma promessa de alcance.\""},"hermes":{"headline":"Trade-off desnecessário — Overhead de setup","body":"Funciona no Hermes, mas você teria de montar autenticação, fluxo de pagamento e manter automação à toa. Regra do artigo: \"Catálogo é uma promessa de suporte; ferramenta é uma promessa de alcance.\""}}},{"id":"r2-internal-ssh-db","number":2,"ruleId":"K1","title":"Sistema Interno & Banco de Dados","briefing":"Às 3h da manhã, ler um banco interno da empresa via SSH, cruzar com planilha, rodar script de deploy e avisar no canal interno.","constraints":["Cron às 03h (24/7)","Rede privada & SSH","Banco interno & Deploy"],"signals":{"privateNetwork":true,"auditGit":false,"batchLocal":false,"consumerConnector":false,"checkout":false},"optimal":"hermes","deltas":{"hermes":{"sovereignty":18,"reach":26,"simplicity":-6,"cost":10},"muse":{"sovereignty":-12,"reach":-26,"simplicity":4,"cost":-8}},"feedback":{"hermes":{"headline":"Decisão ótima — Alcance fora do catálogo","body":"O Hermes dispara via cron 24/7, acessa SSH, terminal e MCP na sua rede privada e fecha o deploy. Regra do artigo: \"Catálogo é uma promessa de suporte; ferramenta é uma promessa de alcance.\""},"muse":{"headline":"Bloqueio de catálogo — Fora da rede privada","body":"Na Muse Secure VM o agente não entra na sua rede privada via SSH nem roda scripts de deploy fora do catálogo curado. Regra do artigo: \"Catálogo é uma promessa de suporte; ferramenta é uma promessa de alcance.\""}}},{"id":"r3-privacy-git-audit","number":3,"ruleId":"K2","title":"Privacidade & Auditoria de Credenciais","briefing":"Operar fluxos sensíveis de clientes onde você precisa auditar logs, separar perfis isolados, versionar a memória no Git e garantir que credenciais não passem por VM de terceiros.","constraints":["Dados sensíveis de clientes","Logs auditáveis + Git","Sem VM de terceiros"],"signals":{"privateNetwork":true,"auditGit":true,"batchLocal":false,"consumerConnector":false,"checkout":false},"optimal":"hermes","deltas":{"hermes":{"sovereignty":26,"reach":14,"simplicity":-6,"cost":8},"muse":{"sovereignty":-28,"reach":-10,"simplicity":6,"cost":-4}},"feedback":{"hermes":{"headline":"Decisão ótima — Soberania na sua máquina","body":"O Hermes mantém memória declarativa em disco versionável no Git, perfis isolados e logs auditáveis sem VM de terceiros. Regra do artigo: \"A linha que decide tudo é quem é dono do computador.\""},"muse":{"headline":"Risco de soberania — Sessões na nuvem da Meta","body":"No Muse, o estado da conta e as credenciais operam dentro da Muse Secure VM fechada da Meta, sem versionamento em Git. Regra do artigo: \"A linha que decide tudo é quem é dono do computador.\""}}},{"id":"r4-batch-scale-local","number":4,"ruleId":"K3","title":"Escala em Lote (500 rotinas/dia)","briefing":"Executar centenas de tarefas repetitivas por dia sem teto de plano fechado, podendo trocar para um modelo local para derrubar o custo por tarefa.","constraints":["500 rotinas/dia","Sem teto de assinatura","Troca para modelo local"],"signals":{"privateNetwork":false,"auditGit":false,"batchLocal":true,"consumerConnector":false,"checkout":false},"optimal":"hermes","deltas":{"hermes":{"sovereignty":14,"reach":16,"simplicity":-6,"cost":26},"muse":{"sovereignty":-8,"reach":-14,"simplicity":6,"cost":-24}},"feedback":{"hermes":{"headline":"Decisão ótima — Custo marginal & modelo local","body":"No Hermes você roda em VPS com custo marginal por tarefa ou aponta para um modelo local levando o custo de token a quase zero. Regra do artigo: \"Catálogo é uma promessa de suporte; ferramenta é uma promessa de alcance.\""},"muse":{"headline":"Gargalo de escala — Teto e modelo fechado","body":"O Muse fica preso ao modelo Muse Spark e às faixas de assinatura (~US$ 20 e ~US$ 100/mês), sem troca para modelo local. Regra do artigo: \"Catálogo é uma promessa de suporte; ferramenta é uma promessa de alcance.\""}}},{"id":"r5-consumer-connectors","number":5,"ruleId":"K3","title":"Conector Rápido de Consumo (Instagram + Spotify + Casa Inteligente)","briefing":"Integrar contas pessoais de consumo no celular com aprovação nativa e sem configurar VPS, Docker ou chaves de API.","constraints":["Instagram + Spotify + Casa","Aprovação nativa mobile","Zero VPS, Docker ou API"],"signals":{"privateNetwork":false,"auditGit":false,"batchLocal":false,"consumerConnector":true,"checkout":false},"optimal":"muse","deltas":{"muse":{"sovereignty":-6,"reach":8,"simplicity":24,"cost":10},"hermes":{"sovereignty":10,"reach":6,"simplicity":-24,"cost":-6}},"feedback":{"muse":{"headline":"Decisão ótima — Concessão pragmática ao catálogo","body":"Para contas pessoais de consumo e conectores prontos no celular, o Muse é a escolha certa sem provisionar VPS ou Docker. Regra do artigo: \"Catálogo é uma promessa de suporte; ferramenta é uma promessa de alcance.\""},"hermes":{"headline":"Fricção desnecessária — Infraestrutura demais","body":"Subir VPS, Docker e gerenciar chaves OAuth para ligar Spotify e casa inteligente viola o critério de zero setup. Regra do artigo: \"Catálogo é uma promessa de suporte; ferramenta é uma promessa de alcance.\""}}}],"profiles":[{"id":"pragmatic-architect","title":"Arquiteto Pragmático","tagline":"Sabe quando usar catálogo pronto e quando assumir a máquina.","description":"Você entendeu a tese central: delega ao Muse quando o catálogo curado e o checkout embutido resolvem sem manutenção, e assume o Hermes Agent quando precisa de SSH, rede privada, auditoria em Git, modelo local ou escala 24/7.","badge":"Equilíbrio Arquitetural"},{"id":"catalog-dependent","title":"Dependente de Catálogo","tagline":"Priorizou zero setup até onde a nuvem fechada bloqueia a operação.","description":"A praticidade da Muse Secure VM seduziu sua arquitetura, mas ao tentar entrar em banco interno, auditar credenciais ou escalar 500 rotinas/dia você esbarrou nos limites do catálogo fechado e da assinatura fixa.","badge":"Preso ao Catálogo"},{"id":"sovereign-operator","title":"Operador Soberano","tagline":"Garantiu controle total, mas subiu infraestrutura até no uso pessoal.","description":"Você protegeu dados, logs e custos com o Hermes Agent, porém assumiu manutenção de servidor, autenticação e setup manual mesmo em fluxos de consumo onde conectores nativos do Muse entregam valor imediato.","badge":"Soberania Máxima"},{"id":"calibrating-strategist","title":"Estrategista em Calibração","tagline":"Alternou catálogo e runtime próprio nos cenários invertidos.","description":"Vale revisar onde termina a promessa de suporte do catálogo (checkout e consumo rápido) e onde começa a promessa de alcance da ferramenta (SSH, Git, cron 24/7 e modelo local).","badge":"Em Calibração"}],"comparisonSummary":{"title":"Dono da Máquina: Meta (Muse) vs. Você (Hermes Agent)","rows":[{"criterion":"Onde roda","muse":"Muse Secure VM (nuvem Linux da Meta)","hermes":"Sua máquina, VPS ou container"},{"criterion":"Modelo de IA","muse":"Muse Spark (código fechado)","hermes":"Qualquer provedor ou modelo local"},{"criterion":"Integrações","muse":"Catálogo curado (e-mail, agenda, IG, Spotify, checkout, WhatsApp)","hermes":"Sem catálogo: terminal, SSH, navegador, HTTP, MCP"},{"criterion":"Memória & Auditoria","muse":"Estado da conta na nuvem (EUA 18+ inicial)","hermes":"Arquivos em disco versionáveis no Git + perfis isolados"},{"criterion":"Custo & Operação","muse":"Grátis no cotidiano ou ~US$ 20 / ~US$ 100/mês","hermes":"Marginal (VPS + token) ou ~zero local; gatilhos 24/7"}]}};
  // === EMBEDDED_SCENARIO_END ===

  const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

  function getPack() {
    const pack = (typeof window !== 'undefined' && window.GAME_SCENARIO_PACK) || EMBEDDED_PACK;
    if (!pack || !Array.isArray(pack.rounds) || !Array.isArray(pack.indicators)) {
      throw new Error('GAME_SCENARIO_PACK is missing or invalid');
    }
    return pack;
  }

  function initialMetrics(pack) {
    const m = {};
    for (const ind of pack.indicators) {
      m[ind.id] = Number.isFinite(ind.initial) ? ind.initial : 50;
    }
    return m;
  }

  function resolveProfile(s, pack) {
    const total = pack.rounds.length;
    if (s.score >= total - 1) return 'pragmatic-architect';
    if (s.museCount >= 3) return 'catalog-dependent';
    if (s.hermesCount >= 4) return 'sovereign-operator';
    return 'calibrating-strategist';
  }

  function currentRound(s, pack) {
    const pos = Math.min(s.roundIndex, pack.rounds.length - 1);
    const idx = Array.isArray(s.order) && Number.isInteger(s.order[pos]) ? s.order[pos] : pos;
    return pack.rounds[Math.min(idx, pack.rounds.length - 1)];
  }

  function computePressure(s, pack) {
    const step = s.history.length * 2 + (s.phase === 'feedback' ? 1 : 0);
    const maxStep = pack.rounds.length * 2;
    return Math.round((0.1 + 0.9 * (step / Math.max(1, maxStep))) * 1000) / 1000;
  }

  function actions(s) {
    if (s.phase === 'done') return [];
    const waitAction = { id: 'wait', type: 'wait', idle: true, input: { kind: 'key', key: 'Space' } };
    if (s.phase === 'feedback') return [{ id: 'next', type: 'next' }, waitAction];
    return [
      { id: 'muse', type: 'muse' },
      { id: 'hermes', type: 'hermes' },
      waitAction,
    ];
  }

  function apply(s, action) {
    const pack = getPack();
    if (action.id === 'wait' || action.idle) {
      s.waitTicks = (s.waitTicks || 0) + 1;
      if (s.waitTicks >= 8) {
        s.phase = 'done';
        s.profileId = resolveProfile(s, pack);
        s.pressure = 1;
      }
      return;
    }
    if (s.phase === 'decide' && (action.id === 'muse' || action.id === 'hermes')) {
      const round = currentRound(s, pack);
      const deltas = round.deltas[action.id] || {};
      const appliedDeltas = {};
      for (const ind of pack.indicators) {
        const d = Number(deltas[ind.id] || 0);
        appliedDeltas[ind.id] = d;
        s.metrics[ind.id] = clamp((s.metrics[ind.id] ?? 50) + d);
      }
      const isOptimal = action.id === round.optimal;
      if (isOptimal) s.score += 1;
      if (action.id === 'muse') s.museCount += 1;
      else s.hermesCount += 1;

      s.lastChoice = action.id;
      s.lastOptimal = isOptimal;
      s.lastDeltas = appliedDeltas;
      s.history.push({
        round: round.number,
        roundId: round.id,
        title: round.title,
        choice: action.id,
        optimal: round.optimal,
        isOptimal,
      });
      s.phase = 'feedback';
      s.pressure = computePressure(s, pack);
      return;
    }

    if (s.phase === 'feedback' && action.id === 'next') {
      if (s.roundIndex + 1 >= pack.rounds.length) {
        s.roundIndex = pack.rounds.length;
        s.phase = 'done';
        s.profileId = resolveProfile(s, pack);
      } else {
        s.roundIndex += 1;
        s.phase = 'decide';
      }
      s.pressure = computePressure(s, pack);
    }
  }

  function status(s) {
    if (s.phase !== 'done') return 'playing';
    const pack = getPack();
    const target = s.targetScore ?? pack.rounds.length;
    return s.score >= target ? 'won' : 'lost';
  }

  function verify(s) {
    const pack = getPack();
    const target = s.targetScore ?? pack.rounds.length;
    const won = s.phase === 'done' && s.score >= target;
    return {
      metrics: {
        score: s.score,
        sovereignty: s.metrics.sovereignty ?? 0,
        reach: s.metrics.reach ?? 0,
      },
      success: won,
      score: s.score,
      outcome: won ? 'won' : 'lost',
    };
  }

  window.GAME_RULES = {
    init() {
      const pack = getPack();
      return {
        roundIndex: 0,
        order: pack.rounds.map((_, idx) => idx),
        phase: 'decide',
        score: 0,
        targetScore: pack.rounds.length,
        museCount: 0,
        hermesCount: 0,
        metrics: initialMetrics(pack),
        lastChoice: null,
        lastOptimal: null,
        lastDeltas: null,
        history: [],
        profileId: null,
        pressure: 0.1,
        waitTicks: 0,
        active: 'player',
        _hiddenNote: 0,
      };
    },
    actions,
    apply,
    status,
    progress(s) {
      const pack = getPack();
      const total = pack.rounds.length;
      const stepPos = Math.min(total * 2, s.roundIndex * 2 + (s.phase === 'feedback' ? 1 : 0));
      return Math.min(1, (stepPos / (total * 2)) * 0.65 + (s.score / total) * 0.35);
    },
    phase(s) {
      const pack = getPack();
      if (s.phase === 'done') return 'done';
      return currentRound(s, pack).id;
    },
    tags(s, action) {
      if (action.id === 'wait' || action.idle) return [];
      if (s.phase !== 'decide') return [];
      const pack = getPack();
      const round = currentRound(s, pack);
      const ruleId = round.ruleId || 'K1';
      return [`${ruleId}:${action.id === round.optimal ? 'follow' : 'violate'}`];
    },
    env: {
      seats: () => ['player'],
      active: (s) => s.active,
      observe(s) {
        const pack = getPack();
        const round = currentRound(s, pack);
        return {
          round: Math.min(s.roundIndex + 1, pack.rounds.length),
          totalRounds: pack.rounds.length,
          phase: s.phase,
          score: s.score,
          targetScore: s.targetScore ?? pack.rounds.length,
          sovereignty: s.metrics.sovereignty ?? 50,
          reach: s.metrics.reach ?? 50,
          simplicity: s.metrics.simplicity ?? 50,
          cost: s.metrics.cost ?? 50,
          signals: round.signals ? { ...round.signals } : {},
        };
      },
      reward(s) {
        if (s.phase !== 'feedback') return 0;
        return s.lastOptimal ? 1 : -0.5;
      },
      task(task, random) {
        const pack = getPack();
        const difficulty = task?.difficulty ?? 2;
        const targetScore = difficulty === 1 ? 3 : difficulty === 2 ? 4 : 5;
        const order = pack.rounds.map((_, idx) => idx);
        for (let i = order.length - 1; i > 0; i--) {
          const j = Math.floor(random() * (i + 1));
          [order[i], order[j]] = [order[j], order[i]];
        }
        return {
          difficulty,
          targetScore,
          order,
        };
      },
      setup(s, { spec }) {
        if (spec) {
          s.targetScore = spec.targetScore ?? s.targetScore;
          if (Array.isArray(spec.order) && spec.order.length === s.order.length) {
            s.order = spec.order.slice();
          }
        }
      },
      verify,
      counterfactual(s) {
        return [
          { ...s, _rng: (s._rng + 99991) >>> 0 },
          { ...s, seed: (s.seed ^ 0x5555) >>> 0 },
          { ...s, _hiddenNote: (s._hiddenNote ?? 0) + 42 },
        ];
      },
    },
  };
})();
