/* comandos-search.js
 * Busca da pagina /comandos/: casamento por tokens com sinonimos em PT-BR,
 * filtros de categoria e plataforma, deep-link (?q=&cat=&plat=), ancora (#id),
 * copiar comando, atalho "/" e tracking no dataLayer.
 *
 * Regras do projeto:
 *  - Sem dependencia, sem fetch. O conteudo ja esta no HTML (cards estaticos).
 *  - O JS so le o DOM. Nada de conteudo montado dinamicamente.
 *  - NUNCA innerHTML com a consulta: o destaque usa textContent + <mark>.
 *
 * O nucleo (normalize/prepare/rankItems) tambem roda no Node para teste.
 */
(function () {
  'use strict';

  /* Palavras que nao ajudam a separar um card do outro. Ficam fora dos "tokens
     de conteudo" mas continuam valendo no casamento por frase inteira. */
  var STOP = {
    a: 1, o: 1, as: 1, os: 1, um: 1, uma: 1, uns: 1, umas: 1,
    de: 1, da: 1, do: 1, das: 1, dos: 1, no: 1, na: 1, nos: 1, nas: 1,
    num: 1, numa: 1, em: 1, por: 1, para: 1, pra: 1, com: 1, sem: 1,
    que: 1, se: 1, eu: 1, ele: 1, ela: 1, me: 1, meu: 1, minha: 1,
    ja: 1, esta: 1, estou: 1, era: 1, foi: 1, ser: 1, muito: 1, mais: 1,
    aqui: 1, isso: 1, esse: 1, essa: 1, como: 1, onde: 1, quando: 1,
  };

  /* Dicionario PT-BR escrito a mao. A chave e o termo digitado (normalizado) e o
     valor sao os termos que tambem valem no texto dos cards. Cobre os 6 chips e
     os 24 titulos da pagina. */
  var DICT = {
    // pedido / prompt
    prompt: 'prompt pedido instruction instrucao mensagem ordem',
    pedido: 'pedido prompt pedir instrucao mensagem',
    pergunta: 'pergunta pedido prompt mensagem',
    detalhe: 'detalhe detalhes faltou incompleto',
    // desfazer, repetir, parar
    undo: 'undo desfazer corrigir refazer',
    desfazer: 'desfazer undo voltar reverter',
    corrigir: 'corrigir consertar ajustar refazer',
    repetir: 'repetir refazer retry tentar',
    resposta: 'resposta responde responder retorno',
    errada: 'errada errado ruim resposta',
    parar: 'parar pare stop interromper cancelar abortar',
    interromper: 'interromper parar cancelar abortar stop',
    besteira: 'besteira errado gastar queimando',
    // modelo / provider
    modelo: 'modelo model gpt claude provedor provider',
    trocar: 'trocar mudar alterar outro',
    provedor: 'provedor provider modelo model',
    credito: 'credito limite quota 429 auth',
    limite: 'limite quota 429 custo estourar',
    '429': '429 rate limit quota exceeded auth',
    // contexto
    contexto: 'contexto context compress',
    cheio: 'cheio lotado acabou compress compressao',
    lento: 'lento burro devagar confuso contexto',
    cortada: 'cortada truncada metade incompleto compress',
    metade: 'metade cortada truncada incompleto compress',
    // memoria e sessao
    memoria: 'memoria memory lembrar lembra',
    lembrar: 'lembrar lembra memoria memory',
    esqueceu: 'esqueceu esqueci esquecer lembrar faltou',
    esqueci: 'esqueci esqueceu esquecer faltou',
    sessao: 'sessao session',
    conversa: 'conversa conversas chat',
    conversas: 'conversas conversa chat',
    nome: 'nome title apelido titulo',
    salvar: 'salvar save exportar guardar',
    exportar: 'exportar save salvar arquivo markdown',
    // cron / automacao
    cron: 'cron agendar agenda tarefa automacao recorrente',
    agendar: 'agendar cron agenda tarefa recorrente',
    todo: 'todo cron diaria recorrente',
    dia: 'dia diaria diario cron manha',
    sozinho: 'sozinho autonomo goal continuar concluir',
    autonomo: 'autonomo goal continuar concluir',
    // gateway / mensageria
    bot: 'bot gateway telegram whatsapp',
    telegram: 'telegram whatsapp gateway bot',
    whatsapp: 'whatsapp telegram gateway bot',
    responder: 'responder responde',
    responde: 'responde responder',
    mudo: 'mudo offline caiu parado',
    offline: 'offline caiu parado',
    codigo: 'codigo pairing autorizar acesso',
    pareamento: 'pareamento pairing codigo autorizar',
    // arquivos / risco
    arquivo: 'arquivo arquivos file',
    mexeu: 'mexeu alterou estragou apagou sobrescreveu',
    apagou: 'apagou apagar perdeu sobrescreveu estragou',
    apagar: 'apagar apagou perdeu desfazer rollback',
    rollback: 'rollback checkpoint checkpoints desfazer voltar',
    checkpoints: 'checkpoints checkpoint rollback desfazer',
    perigo: 'perigo risco cuidado seguranca permissao',
    permissao: 'permissao permissoes seguranca autorizar risco',
    // custo
    gastando: 'gastando gasto custo usage insights quota',
    gasto: 'gasto gastando custo usage insights',
    dinheiro: 'dinheiro custo gasto gastando insights',
    custo: 'custo gasto gastando usage insights',
    consumo: 'consumo usage custo tokens',
    tokens: 'tokens token usage custo',
    // instalacao / mcp / skills
    atualizar: 'atualizar atualizacao update doctor',
    atualizei: 'atualizei atualizar update doctor',
    quebrou: 'quebrou erro falhou doctor',
    mcp: 'mcp ferramenta tool toolsets servidor',
    ferramenta: 'ferramenta tools mcp toolset',
  };

  /* Tokens curtos demais aparecem em qualquer texto e so atrapalham o destaque. */
  var MIN_HIGHLIGHT = 3;

  function stripAccents(value) {
    return String(value == null ? '' : value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function normalize(value) {
    return stripAccents(value)
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function prepare(query) {
    var phrase = normalize(query);
    var tokens = phrase ? phrase.split(' ').filter(function (t) { return t.length > 1; }) : [];
    var content = tokens.filter(function (t) { return !STOP[t]; });
    if (!content.length) content = tokens;
    return { phrase: phrase, tokens: tokens, content: content };
  }

  function alternatives(token) {
    var extra = DICT[token];
    return extra ? extra.split(' ') : null;
  }

  function tokenPresent(hay, token) {
    if (hay.indexOf(token) !== -1) return true;
    var alts = alternatives(token);
    if (!alts) return false;
    for (var i = 0; i < alts.length; i++) {
      if (alts[i] && hay.indexOf(alts[i]) !== -1) return true;
    }
    return false;
  }

  /* Pontuacao em degraus: frase exata > todos os tokens > todos os tokens de
     conteudo > parte dos tokens de conteudo (so usada se nada melhor existir). */
  function scoreHay(hay, prepared) {
    var tokens = prepared.tokens;
    if (!tokens.length) return { score: 1, tier: 'todos' };
    if (hay.indexOf(prepared.phrase) !== -1) return { score: 1000, tier: 'exato' };

    var allDirect = true;
    for (var i = 0; i < tokens.length; i++) {
      if (hay.indexOf(tokens[i]) === -1) { allDirect = false; break; }
    }
    if (allDirect) return { score: 800, tier: 'todos' };

    var content = prepared.content;
    var matched = 0;
    for (var j = 0; j < content.length; j++) {
      if (tokenPresent(hay, content[j])) matched++;
    }
    if (content.length && matched === content.length) return { score: 600, tier: 'conteudo' };

    var ratio = content.length ? matched / content.length : 0;
    if (content.length >= 2 && ratio >= 0.5) {
      return { score: Math.round(300 * ratio), tier: 'parcial' };
    }
    return { score: 0, tier: 'nenhum' };
  }

  /* items: [{ id, search }]. Devolve a lista de ids que devem aparecer. */
  function rankItems(items, prepared) {
    if (!prepared.tokens.length) {
      return { all: true, ids: items.map(function (item) { return item.id; }) };
    }
    var scored = [];
    for (var i = 0; i < items.length; i++) {
      var result = scoreHay(items[i].search || '', prepared);
      if (result.score > 0) scored.push({ id: items[i].id, tier: result.tier, score: result.score });
    }
    var strong = scored.filter(function (item) { return item.tier !== 'parcial'; });
    var chosen = strong.length ? strong : scored;
    return { all: false, ids: chosen.map(function (item) { return item.id; }) };
  }

  var CORE = {
    normalize: normalize,
    prepare: prepare,
    scoreHay: scoreHay,
    rankItems: rankItems,
    DICT: DICT,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CORE;
    if (typeof document === 'undefined') return;
  }
  if (typeof document === 'undefined') return;

  /* ------------------------------------------------------------------ *
   * Camada de interface (roda so no navegador).
   * ------------------------------------------------------------------ */
  var copyTimer = null;

  function init() {
    var input = document.getElementById('cmdSearch');
    var cardsRoot = document.getElementById('solucoes');
    if (!input || !cardsRoot) return;

    var cards = Array.prototype.slice.call(document.querySelectorAll('.cmd-card'));
    if (!cards.length) return;

    var total = cards.length;
    var clearBtn = document.getElementById('cmdClear');
    var resetBtn = document.getElementById('cmdReset');
    var countEl = document.getElementById('cmdCount');
    var emptyEl = document.getElementById('emptyState');
    var toast = document.getElementById('toast');
    var groups = Array.prototype.slice.call(document.querySelectorAll('[data-group-block]'));
    var catPills = Array.prototype.slice.call(document.querySelectorAll('[data-cat-filter]'));
    var platPills = Array.prototype.slice.call(document.querySelectorAll('[data-plat-filter]'));
    var chips = Array.prototype.slice.call(document.querySelectorAll('[data-chip]'));
    var filtersToggle = document.getElementById('cmdFiltersToggle');
    var filtersPanel = document.getElementById('cmdFilters');
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var state = { q: '', cat: 'all', plat: 'all' };
    var lastCount = -1;
    var searchTimer = null;
    var debounceTimer = null;
    var trackTimer = null;

    // catalog: { id, search } + referencia ao elemento
    var catalog = cards.map(function (card) {
      return {
        id: card.getAttribute('data-command-id') || card.id,
        search: card.getAttribute('data-search') || '',
        el: card,
        cat: card.getAttribute('data-cat-slug') || '',
        plats: ' ' + (card.getAttribute('data-plat') || '') + ' ',
        risk: card.getAttribute('data-risk') || 'baixo',
        title: card.querySelector('.cmd-title'),
        symptom: card.querySelector('.cmd-symptom'),
      };
    });

    function byId(id) {
      for (var i = 0; i < catalog.length; i++) {
        if (catalog[i].id === id) return catalog[i];
      }
      return null;
    }

    function track(event, payload) {
      window.dataLayer = window.dataLayer || [];
      var data = { event: event };
      if (payload) {
        for (var key in payload) {
          if (Object.prototype.hasOwnProperty.call(payload, key)) data[key] = payload[key];
        }
      }
      window.dataLayer.push(data);
    }

    function showToast(text) {
      if (!toast) return;
      toast.textContent = text;
      toast.classList.add('show');
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () { toast.classList.remove('show'); }, 2000);
    }

    /* ---------- destaque sem innerHTML ---------- */

    function normalizeWithMap(text) {
      var norm = '';
      var map = [];
      for (var i = 0; i < text.length; i++) {
        var piece = stripAccents(text.charAt(i)).toLowerCase();
        for (var j = 0; j < piece.length; j++) {
          norm += piece.charAt(j);
          map.push(i);
        }
      }
      return { text: norm, map: map };
    }

    function highlightWords(prepared) {
      var words = [];
      prepared.tokens.forEach(function (token) {
        if (token.length >= MIN_HIGHLIGHT && words.indexOf(token) === -1) words.push(token);
      });
      return words;
    }

    function clearMarks(root) {
      var marks = root.querySelectorAll('mark');
      if (!marks.length) return;
      for (var i = 0; i < marks.length; i++) {
        var mark = marks[i];
        var parent = mark.parentNode;
        if (parent) parent.replaceChild(document.createTextNode(mark.textContent), mark);
      }
      root.normalize();
    }

    function markElement(el, words) {
      if (!el || !words.length) return;
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      var nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);

      nodes.forEach(function (node) {
        var value = node.nodeValue;
        if (!value || !value.trim()) return;
        var parentTag = node.parentNode ? node.parentNode.tagName : '';
        if (parentTag === 'CODE' || parentTag === 'MARK' || parentTag === 'SCRIPT' || parentTag === 'STYLE') return;

        var mapped = normalizeWithMap(value);
        var hits = [];
        words.forEach(function (word) {
          var from = 0;
          var pos = mapped.text.indexOf(word, from);
          while (pos !== -1) {
            hits.push([pos, pos + word.length]);
            from = pos + 1;
            pos = mapped.text.indexOf(word, from);
          }
        });
        if (!hits.length) return;

        hits.sort(function (a, b) { return a[0] - b[0]; });
        var merged = [];
        hits.forEach(function (hit) {
          var last = merged[merged.length - 1];
          if (last && hit[0] <= last[1]) last[1] = Math.max(last[1], hit[1]);
          else merged.push([hit[0], hit[1]]);
        });

        var frag = document.createDocumentFragment();
        var cursor = 0;
        merged.forEach(function (hit) {
          var start = mapped.map[hit[0]];
          var end = hit[1] - 1 < mapped.map.length ? mapped.map[hit[1] - 1] + 1 : value.length;
          if (start > cursor) frag.appendChild(document.createTextNode(value.slice(cursor, start)));
          var mark = document.createElement('mark');
          mark.textContent = value.slice(start, end);
          frag.appendChild(mark);
          cursor = end;
        });
        if (cursor < value.length) frag.appendChild(document.createTextNode(value.slice(cursor)));
        node.parentNode.replaceChild(frag, node);
      });
    }

    /* ---------- contador acessivel ---------- */

    function setCount(shown, filtered) {
      if (!countEl) return;
      if (shown === lastCount) return;
      lastCount = shown;
      while (countEl.firstChild) countEl.removeChild(countEl.firstChild);
      if (!filtered) {
        var totalSpan = document.createElement('span');
        totalSpan.className = 'stat-num font-bold text-white';
        totalSpan.textContent = String(total);
        countEl.appendChild(totalSpan);
        countEl.appendChild(document.createTextNode(total === 1 ? ' solução' : ' soluções'));
        return;
      }
      countEl.appendChild(document.createTextNode('Mostrando '));
      var shownSpan = document.createElement('span');
      shownSpan.className = 'stat-num font-bold text-white';
      shownSpan.textContent = String(shown);
      countEl.appendChild(shownSpan);
      countEl.appendChild(document.createTextNode(' de '));
      var totalSpan2 = document.createElement('span');
      totalSpan2.className = 'stat-num font-bold text-white';
      totalSpan2.textContent = String(total);
      countEl.appendChild(totalSpan2);
      countEl.appendChild(document.createTextNode(total === 1 ? ' solução' : ' soluções'));
    }

    /* ---------- filtros ---------- */

    function activeCatSlug() { return state.cat; }

    function apply(options) {
      var opts = options || {};
      var prepared = prepare(state.q);
      var candidates = catalog.filter(function (item) {
        if (state.cat !== 'all' && item.cat !== state.cat) return false;
        if (state.plat !== 'all' && item.plats.indexOf(' ' + state.plat + ' ') === -1) return false;
        return true;
      });

      var ranked = rankItems(candidates, prepared);
      var visible = {};
      ranked.ids.forEach(function (id) { visible[id] = true; });

      var words = highlightWords(prepared);
      var shown = 0;
      catalog.forEach(function (item) {
        var isVisible = !!visible[item.id];
        clearMarks(item.title || item.el);
        if (item.symptom) clearMarks(item.symptom);
        item.el.hidden = !isVisible;
        if (isVisible) {
          shown++;
          if (!ranked.all) {
            markElement(item.title, words);
            markElement(item.symptom, words);
          }
        }
      });

      groups.forEach(function (block) {
        block.hidden = !block.querySelector('.cmd-card:not([hidden])');
      });

      var filtered = !!state.q || state.cat !== 'all' || state.plat !== 'all';
      setCount(shown, filtered);
      if (emptyEl) emptyEl.classList.toggle('hidden', shown > 0);
      if (clearBtn) clearBtn.classList.toggle('hidden', !filtered);

      catPills.forEach(function (pill) {
        var on = pill.getAttribute('data-cat-filter') === state.cat;
        pill.classList.toggle('is-active', on);
        pill.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      platPills.forEach(function (pill) {
        var on = pill.getAttribute('data-plat-filter') === state.plat;
        pill.classList.toggle('is-active', on);
        pill.setAttribute('aria-pressed', on ? 'true' : 'false');
      });

      if (opts.syncUrl !== false) syncUrl();
      if (opts.track !== false) scheduleTrack(shown);
      return shown;
    }

    /* ---------- tracking ---------- */

    function scheduleTrack(shown) {
      clearTimeout(trackTimer);
      trackTimer = setTimeout(function () {
        var queryLen = state.q ? state.q.trim().length : 0;
        if (!queryLen && state.cat === 'all' && state.plat === 'all') return;
        if (queryLen) {
          track('commands_search', {
            query_len: queryLen,
            results: shown,
            has_results: shown > 0,
          });
        }
        if (!shown) {
          track('commands_zero_results', {
            query_len: queryLen,
            cat: state.cat,
            plat: state.plat,
          });
        }
      }, 700);
    }

    /* ---------- URL ---------- */

    function syncUrl() {
      if (!window.history || !window.history.replaceState) return;
      var url = new URL(window.location.href);
      var params = url.searchParams;
      if (state.q) params.set('q', state.q); else params.delete('q');
      if (state.cat !== 'all') params.set('cat', state.cat); else params.delete('cat');
      if (state.plat !== 'all') params.set('plat', state.plat); else params.delete('plat');
      var search = params.toString();
      var next = url.pathname + (search ? '?' + search : '');
      var current = window.location.pathname + window.location.search;
      if (next !== current) window.history.replaceState(null, '', next);
    }

    function validCat(slug) {
      if (!slug) return 'all';
      for (var i = 0; i < catPills.length; i++) {
        if (catPills[i].getAttribute('data-cat-filter') === slug) return slug;
      }
      return 'all';
    }

    function validPlat(slug) {
      if (!slug) return 'all';
      for (var i = 0; i < platPills.length; i++) {
        if (platPills[i].getAttribute('data-plat-filter') === slug) return slug;
      }
      return 'all';
    }

    function restoreFromUrl() {
      var params = new URLSearchParams(window.location.search);
      var q = params.get('q') || '';
      var cat = normalize(params.get('cat') || '').replace(/\s+/g, '-');
      var plat = normalize(params.get('plat') || '').replace(/\s+/g, '-');
      var source = [];
      state.q = q;
      input.value = q;
      state.cat = validCat(cat);
      state.plat = validPlat(plat);
      if (q) source.push('query');
      if (state.cat !== 'all' || state.plat !== 'all') source.push('filter');
      if (source.length) track('commands_deeplink', { source: source.join('+') });
      return source.length > 0;
    }

    /* ---------- ancora ---------- */

    /* A ancora aceita o id do card, o id de uma linha do indice A-Z e tambem o
       nome do comando: /comandos/#compress e /comandos/#gateway-status. */
    function resolveTarget(id) {
      var direct = document.getElementById(id);
      if (direct) return direct;
      var slug = normalize(id).replace(/\s+/g, '-');
      if (!slug) return null;
      var byAlias = document.querySelector('.cmd-card[data-command-alias~="' + slug.replace(/"/g, '') + '"]');
      return byAlias || null;
    }

    function focusTarget(rawId) {
      var id = rawId;
      try { id = decodeURIComponent(rawId); } catch (err) { id = rawId; }
      if (!id) return false;

      var target = resolveTarget(id);
      if (!target) return false;

      var details = target.closest('details');
      if (details) details.open = true;
      var block = target.closest('[data-group-block]');
      if (block) block.hidden = false;
      target.hidden = false;

      target.classList.add('is-target');
      if (target.scrollIntoView) {
        target.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
      }
      setTimeout(function () { target.classList.remove('is-target'); }, 2000);
      return true;
    }

    /* ---------- copiar ---------- */

    function legacyCopy(text) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'absolute';
      area.style.left = '-9999px';
      area.style.top = '0';
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      document.body.removeChild(area);
      return ok;
    }

    function copyText(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).then(
          function () { return true; },
          function () { return legacyCopy(text); }
        );
      }
      return Promise.resolve(legacyCopy(text));
    }

    document.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-copy]');
      if (!btn) return;
      var text = btn.getAttribute('data-copy') || '';
      var label = btn.querySelector('[data-copy-label]');
      var previous = label ? label.textContent : '';
      var card = btn.closest('.cmd-card');
      var commandId = card ? card.getAttribute('data-command-id') || card.id : '';
      var risk = card ? card.getAttribute('data-risk') || 'baixo' : 'baixo';

      copyText(text).then(function (ok) {
        if (ok) {
          btn.classList.add('is-done');
          if (label) label.textContent = 'Copiado';
          showToast('Comando copiado');
          setTimeout(function () {
            btn.classList.remove('is-done');
            if (label) label.textContent = previous;
          }, 2000);
          track('commands_copy', { command_id: commandId, risk: risk });
        } else {
          showToast('Selecione o comando e copie');
        }
      });
    });

    /* ---------- eventos ---------- */

    function setQuery(value, options) {
      state.q = value || '';
      if (input.value !== state.q) input.value = state.q;
      apply(options);
    }

    input.addEventListener('input', function () {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(function () { setQuery(input.value); }, 120);
    });

    input.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' || event.key === 'Esc') {
        event.preventDefault();
        setQuery('');
      }
    });

    catPills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        var value = pill.getAttribute('data-cat-filter');
        state.cat = state.cat === value ? 'all' : value;
        apply();
        track('commands_filter', { filter_type: 'cat', filter_value: state.cat });
      });
    });

    platPills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        var value = pill.getAttribute('data-plat-filter');
        state.plat = state.plat === value ? 'all' : value;
        apply();
        track('commands_filter', { filter_type: 'plat', filter_value: state.plat });
      });
    });

    function clearAll() {
      state.cat = 'all';
      state.plat = 'all';
      setQuery('');
      input.focus();
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        state.cat = 'all';
        state.plat = 'all';
        setQuery(chip.getAttribute('data-chip') || '');
      });
    });

    if (clearBtn) clearBtn.addEventListener('click', clearAll);
    if (resetBtn) resetBtn.addEventListener('click', clearAll);

    if (filtersToggle && filtersPanel) {
      filtersToggle.addEventListener('click', function () {
        var open = filtersToggle.getAttribute('aria-expanded') === 'true';
        filtersToggle.setAttribute('aria-expanded', open ? 'false' : 'true');
        filtersPanel.classList.toggle('hidden', open);
      });
    }

    document.addEventListener('keydown', function (event) {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      var el = document.activeElement;
      var tag = el ? el.tagName : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el && el.isContentEditable)) return;
      event.preventDefault();
      input.focus();
      input.select();
    });

    window.addEventListener('hashchange', function () {
      if (window.location.hash.length > 1) focusTarget(window.location.hash.slice(1));
    });

    /* ---------- init ---------- */

    var fromUrl = restoreFromUrl();
    apply({ track: false, syncUrl: false });

    // Com ?q= junto, a ancora roda depois do filtro (card ja pode estar escondido).
    if (window.location.hash.length > 1) {
      var scrolled = focusTarget(window.location.hash.slice(1));
      if (scrolled && fromUrl) {
        track('commands_deeplink', { source: 'hash' });
      }
      // Uma segunda passada garante o scroll com a barra sticky ja posicionada.
      setTimeout(function () { focusTarget(window.location.hash.slice(1)); }, 260);
    } else if (fromUrl) {
      syncUrl();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
