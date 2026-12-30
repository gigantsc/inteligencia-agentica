#!/usr/bin/env node
/**
 * build-comandos.js
 * Gera comandos/index.html a partir de:
 *   - data/comandos-hermes.json       (24 soluções por sintoma + 118 comandos do índice + textos)
 *   - templates/comandos-page.html    (design e estrutura)
 *
 * Uso: node scripts/build-comandos.js
 * Falha com exit 1 se o conteúdo não passar na validação (ids, categorias, pisos de
 * contagem, exemplos, aviso obrigatório em risco alto e links internos malformados).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSiteShell } from './build-site-shell.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_FILE = path.join(ROOT, 'data', 'comandos-hermes.json');
const TEMPLATE_FILE = path.join(ROOT, 'templates', 'comandos-page.html');
const OUTPUT_DIR = path.join(ROOT, 'comandos');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'index.html');

const SITE = 'https://inteligenciaagentica.com.br';
const PAGE_URL = `${SITE}/comandos/`;
const OG_IMAGE = `${SITE}/static/images/comandos-hermes-agent-padrao-20261230.jpg`;

const MIN_CARDS = 24;
const MIN_INDICE = 100;
const RISCO = new Set(['baixo', 'medio', 'alto']);
const ID_RE = /^[a-z0-9-]+$/;

const PLAT_LABEL = new Map([
  ['cli', 'Terminal'],
  ['desktop', 'Desktop'],
  ['dashboard', 'Dashboard'],
  ['telegram', 'Telegram'],
  ['whatsapp', 'WhatsApp'],
  ['slack', 'Slack'],
  ['web', 'Web'],
  ['api', 'API'],
]);

const TIPO_LABEL = new Map([
  ['cli', 'terminal'],
  ['slash', 'barra'],
  ['flag', 'flag'],
  ['conceito', 'conceito'],
  ['troubleshooting', 'solução'],
]);

function fail(message) {
  console.error(`\n❌ ${message}\n`);
  process.exit(1);
}

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const stripAccents = (value) =>
  String(value ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function normalizeSearch(parts) {
  return stripAccents(parts.filter(Boolean).join(' '))
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const slugify = (value) =>
  stripAccents(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Apelidos aceitos na ancora (#compress, #gateway-status): comando sem barra e sem "hermes". */
function commandAliases(comando) {
  const base = slugify(comando);
  const semHermes = base.replace(/^hermes-/, '');
  const aliases = new Set([base, semHermes]);
  aliases.delete('');
  return [...aliases].join(' ');
}

const nf = new Intl.NumberFormat('pt-BR');

/** Destaca `trechos entre crases` como <code> inline, sem innerHTML. */
function inlineCode(text) {
  const raw = String(text ?? '');
  const out = [];
  let cursor = 0;
  const re = /`([^`]+)`/g;
  let m;
  while ((m = re.exec(raw)) !== null) {
    if (m.index > cursor) out.push(esc(raw.slice(cursor, m.index)));
    out.push(`<code class="cmd-code-inline">${esc(m[1])}</code>`);
    cursor = m.index + m[0].length;
  }
  if (cursor < raw.length) out.push(esc(raw.slice(cursor)));
  return out.join('');
}

/** Texto puro (sem markup) para o JSON-LD, preservando o comando entre crases. */
function plain(text) {
  return String(text ?? '').replace(/`/g, '').replace(/\s+/g, ' ').trim();
}

function validate(data) {
  if (!data || typeof data !== 'object') fail('data/comandos-hermes.json inválido.');

  const grupos = new Map((data.grupos || []).map((g) => [g.slug, g]));
  if (grupos.size !== 6) fail(`Esperava 6 grupos de dor, encontrei ${grupos.size}.`);

  const categorias = new Set(data.categorias || []);
  const plataformas = new Set((data.plataformas || []).map((p) => p.slug));

  const cards = data.cards || [];
  const indice = data.indice || [];
  if (cards.length < MIN_CARDS) fail(`Precisa de pelo menos ${MIN_CARDS} cards de solução (tem ${cards.length}).`);
  if (indice.length < MIN_INDICE) fail(`Precisa de pelo menos ${MIN_INDICE} entradas no índice (tem ${indice.length}).`);

  const ids = new Set();
  const porGrupo = new Map();

  cards.forEach((card, index) => {
    const where = `card #${index + 1} (${card.id || 'sem id'})`;
    if (!card.id || !ID_RE.test(card.id)) fail(`id inválido em ${where}: use [a-z0-9-].`);
    if (ids.has(card.id)) fail(`id duplicado em ${where}.`);
    ids.add(card.id);
    if (!card.titulo || !card.resposta_curta || !card.o_que_faz) fail(`título/resposta/descrição ausente em ${where}.`);
    if (!grupos.has(card.grupo)) fail(`grupo inválido em ${where}: ${card.grupo}`);
    if (!categorias.has(card.categoria)) fail(`categoria inválida em ${where}: ${card.categoria}`);
    if (!card.comando) fail(`comando ausente em ${where}.`);
    if (!Array.isArray(card.sintomas) || card.sintomas.length < 2) fail(`sintomas insuficientes em ${where}.`);
    if (!Array.isArray(card.exemplos) || card.exemplos.length < 1) fail(`precisa de pelo menos 1 exemplo em ${where}.`);
    card.exemplos.forEach((ex) => {
      if (!ex || !ex.codigo || !ex.descricao) fail(`exemplo incompleto em ${where}.`);
    });
    if (!Array.isArray(card.disponivel_em) || card.disponivel_em.length === 0) fail(`disponivel_em vazio em ${where}.`);
    card.disponivel_em.forEach((p) => {
      if (!plataformas.has(p)) fail(`plataforma desconhecida em ${where}: ${p}`);
    });
    if (!RISCO.has(card.risco)) fail(`risco inválido em ${where}: ${card.risco}`);
    if (card.risco === 'alto' && !card.aviso) fail(`risco alto sem aviso em ${where}.`);
    if (card.risco !== 'alto' && card.aviso) fail(`aviso em card de risco ${card.risco} em ${where}.`);
    (card.links || []).forEach((link) => {
      if (!link || !link.url) fail(`link sem url em ${where}.`);
      if (!link.url.startsWith('/') && !link.url.startsWith('https://')) fail(`url inválida em ${where}: ${link.url}`);
      if (link.url.startsWith('/') && link.url.startsWith('//')) fail(`url interna malformada em ${where}: ${link.url}`);
    });
    (card.relacionados || []).forEach((rel) => {
      if (!ids.has(rel) && !cards.some((c) => c.id === rel)) fail(`relacionado inexistente em ${where}: ${rel}`);
    });
    porGrupo.set(card.grupo, (porGrupo.get(card.grupo) || 0) + 1);
  });

  grupos.forEach((g) => {
    if (!porGrupo.get(g.slug)) fail(`grupo sem cards: ${g.slug}`);
  });

  const idxIds = new Set();
  indice.forEach((cmd, index) => {
    const where = `índice #${index + 1} (${cmd.comando || 'sem comando'})`;
    if (!cmd.id || !ID_RE.test(cmd.id)) fail(`id inválido no ${where}.`);
    if (idxIds.has(cmd.id)) fail(`id duplicado no ${where}.`);
    if (ids.has(cmd.id)) fail(`id do índice colide com card no ${where}.`);
    idxIds.add(cmd.id);
    if (!cmd.comando || !cmd.o_que_faz) fail(`comando/descrição ausente no ${where}.`);
    if (!categorias.has(cmd.categoria)) fail(`categoria inválida no ${where}: ${cmd.categoria}`);
    if (!Array.isArray(cmd.disponivel_em) || !cmd.disponivel_em.length) fail(`disponivel_em vazio no ${where}.`);
    cmd.disponivel_em.forEach((p) => {
      if (!plataformas.has(p)) fail(`plataforma desconhecida no ${where}: ${p}`);
    });
  });

  if (!Array.isArray(data.chips) || data.chips.length < 1) fail('Precisa de pelo menos 1 chip de exemplo.');
  if (!Array.isArray(data.faq) || data.faq.length !== 10) fail(`FAQ precisa ter 10 perguntas (tem ${(data.faq || []).length}).`);
  data.faq.forEach((f, i) => {
    if (!f.pergunta || !f.resposta) fail(`FAQ #${i + 1} incompleta.`);
  });
  if (!data.textos) fail('Bloco textos ausente.');

  const travessao = [...cards.map((c) => c.titulo + c.resposta_curta + c.o_que_faz), ...data.faq.map((f) => f.pergunta + f.resposta)];
  travessao.forEach((txt) => {
    if (String(txt).includes('\u2014')) fail('Texto autoral com travessão (—). Troque por vírgula ou ponto.');
  });
}

function renderCard(card) {
  const search = normalizeSearch([
    card.titulo,
    card.comando,
    (card.comandos_alternativos || []).join(' '),
    (card.sintomas || []).join(' '),
    card.categoria,
    card.o_que_faz,
    (card.exemplos || []).map((e) => e.codigo).join(' '),
  ]).replace(/"/g, '&quot;');

  const plats = (card.disponivel_em || [])
    .map((p) => `<span class="plat-badge">${esc(PLAT_LABEL.get(p) || p)}</span>`)
    .join('');

  const riscoLabel = card.risco === 'alto' ? 'risco alto' : card.risco === 'medio' ? 'risco médio' : 'risco baixo';
  const riscoBadge =
    card.risco === 'baixo'
      ? ''
      : `<span class="risk-badge risk-${card.risco}"><i data-lucide="${card.risco === 'alto' ? 'triangle-alert' : 'info'}" class="w-2.5 h-2.5"></i>${riscoLabel}</span>`;

  const aviso = card.aviso
    ? `
            <div class="warn-band" role="note">
              <i data-lucide="triangle-alert" class="w-3.5 h-3.5 shrink-0 mt-0.5"></i>
              <span>${esc(card.aviso)}</span>
            </div>`
    : '';

  const exemplos = card.exemplos
    .map(
      (ex) => `
              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-gray-500">${esc(ex.descricao)}</p>
                  <button type="button" class="copy-btn" data-copy="${esc(ex.codigo)}" aria-label="Copiar o comando ${esc(card.comando)}">
                    <i data-lucide="copy" class="w-3 h-3"></i><span data-copy-label>Copiar</span>
                  </button>
                </div>
                <pre class="cmd-code">${esc(ex.codigo)}</pre>
              </div>`
    )
    .join('');

  const seNao = (card.se_nao_funcionar || [])
    .map(
      (item) => `
                <li class="flex items-start gap-2"><span class="text-gray-600 shrink-0 mt-0.5">&#8627;</span><span>${inlineCode(item)}</span></li>`
    )
    .join('');

  const links = (card.links || [])
    .map(
      (link) => `<a href="${esc(link.url)}" class="text-[11px] font-bold text-ciano hover:text-white transition-colors">${esc(link.titulo)} &rarr;</a>`
    )
    .join('');

  const relacionados = (card.relacionados || [])
    .map((rel) => {
      const alvo = rel;
      return `<a href="#${esc(alvo)}" class="text-[11px] text-gray-400 hover:text-ciano transition-colors">${esc(rel.replace(/-/g, ' '))}</a>`;
    })
    .join('');

  return `
          <article id="${esc(card.id)}" class="cmd-card rounded-2xl p-5 flex flex-col gap-3.5"
                   data-command-id="${esc(card.id)}" data-command-alias="${esc(commandAliases(card.comando))}"
                   data-cat="${esc(card.categoria)}" data-cat-slug="${esc(slugify(card.categoria))}"
                   data-plat="${esc((card.disponivel_em || []).join(' '))}" data-risk="${esc(card.risco)}"
                   data-search="${search}">
            <div class="flex items-start justify-between gap-2 flex-wrap">
              <span class="text-[10px] font-extrabold uppercase tracking-wider text-ciano/80">${esc(card.categoria)}</span>
              ${riscoBadge}
            </div>

            <h3 class="cmd-title text-base sm:text-lg font-bold leading-snug">${inlineCode(card.titulo)}</h3>

            <p class="cmd-symptom text-[13px] text-gray-300 leading-relaxed">${inlineCode(card.resposta_curta)}</p>

            <div class="flex flex-wrap items-center gap-1.5">
              <code class="cmd-code-inline">${esc(card.comando)}</code>
              ${plats}
            </div>
${aviso}
            <div class="space-y-2.5">
${exemplos}
            </div>

            <details class="mt-1">
              <summary class="cursor-pointer list-none text-[11px] font-bold uppercase tracking-wider text-gray-500 hover:text-ciano transition-colors">Se não funcionar</summary>
              <ul class="mt-2 space-y-1.5 text-[12px] text-gray-400 leading-relaxed">
${seNao}
              </ul>
            </details>

            <div class="mt-auto pt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
${links}
${relacionados ? `<span class="text-gray-700">|</span>${relacionados}` : ''}
            </div>
          </article>`;
}

function renderGrupos(data) {
  const counts = new Map();
  data.cards.forEach((c) => counts.set(c.grupo, (counts.get(c.grupo) || 0) + 1));

  return data.grupos
    .map((grupo) => {
      const cards = data.cards.filter((c) => c.grupo === grupo.slug);
      return `
    <section id="grupo-${esc(grupo.slug)}" class="px-4 sm:px-6 lg:px-8 pb-10" data-group-block data-group="${esc(grupo.slug)}">
      <div class="max-w-6xl mx-auto">
        <div class="group-head mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 class="text-lg sm:text-xl font-black text-white tracking-tight">${esc(grupo.label)}</h2>
            <p class="text-xs sm:text-[13px] text-gray-400 mt-1 leading-relaxed">${esc(grupo.apoio)}</p>
          </div>
          <span class="shrink-0 text-[10px] font-bold text-gray-500 border border-white/10 rounded-full px-2 py-0.5 stat-num">${counts.get(grupo.slug) || 0}</span>
        </div>
        <div class="cmd-grid grid gap-4 md:grid-cols-2">
${cards.map(renderCard).join('\n')}
        </div>
      </div>
    </section>`;
    })
    .join('\n');
}

function chaveIndice(comando) {
  let t = String(comando).trim();
  if (/^hermes\s+/i.test(t)) t = t.replace(/^hermes\s+/i, '');
  t = t.replace(/^--?/, '').replace(/^\//, '').trim();
  return t;
}

function letraIndice(comando) {
  const chave = chaveIndice(comando);
  const first = (chave[0] || '#').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return /[A-Z]/.test(first) ? first : '#';
}

function renderIndice(data) {
  const buckets = new Map();
  data.indice.forEach((cmd) => {
    const letra = letraIndice(cmd.comando);
    if (!buckets.has(letra)) buckets.set(letra, []);
    buckets.get(letra).push(cmd);
  });

  const letras = [...buckets.keys()].sort((a, b) => a.localeCompare(b, 'pt-BR'));

  return letras
    .map((letra) => {
      const rows = buckets
        .get(letra)
        .map((cmd) => {
          const plats = (cmd.disponivel_em || []).map((p) => PLAT_LABEL.get(p) || p).join(', ');
          const tipo = TIPO_LABEL.get(cmd.tipo) || cmd.tipo;
          return `
              <div class="idx-row" id="${esc(cmd.id)}" data-index-id="${esc(cmd.id)}" data-index-search="${esc(normalizeSearch([cmd.comando, cmd.nome_curto, cmd.categoria, cmd.o_que_faz]).replace(/"/g, '&quot;'))}">
                <div class="idx-cmd">${esc(cmd.comando)}</div>
                <div class="idx-meta"><span class="text-gray-300">${esc(cmd.nome_curto)}</span> &middot; ${esc(cmd.categoria)} &middot; ${esc(tipo)} &middot; ${esc(plats)}<br>${esc(cmd.o_que_faz)}</div>
              </div>`;
        })
        .join('');
      return `
            <div class="mt-4">
              <p class="idx-letter">${esc(letra)}</p>
${rows}
            </div>`;
    })
    .join('');
}

function renderChips(data) {
  return data.chips
    .map(
      (chip) => `          <button type="button" class="chip" data-chip="${esc(chip)}">${esc(chip)}</button>`
    )
    .join('\n');
}

function renderEmptyChips(data) {
  return (data.textos.vazioChips || [])
    .map((chip) => `          <button type="button" class="chip" data-chip="${esc(chip)}">${esc(chip)}</button>`)
    .join('\n');
}

function renderCatPills(data) {
  const counts = new Map();
  data.cards.forEach((c) => counts.set(slugify(c.categoria), (counts.get(slugify(c.categoria)) || 0) + 1));

  const usadas = [...new Set(data.cards.map((c) => c.categoria))]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
    .map((label) => {
      const slug = slugify(label);
      return `          <button type="button" class="filter-pill" data-cat-filter="${esc(slug)}" aria-pressed="false">${esc(label)} <span class="pill-count">${counts.get(slug) || 0}</span></button>`;
    });

  return [
    `          <button type="button" class="filter-pill is-active" data-cat-filter="all" aria-pressed="true">Todos <span class="pill-count">${data.cards.length}</span></button>`,
    ...usadas,
  ].join('\n');
}

function renderPlatPills(data) {
  const counts = new Map();
  data.cards.forEach((c) => (c.disponivel_em || []).forEach((p) => counts.set(p, (counts.get(p) || 0) + 1)));

  const usadas = data.plataformas
    .filter((p) => counts.get(p.slug))
    .map(
      (p) => `          <button type="button" class="filter-pill" data-plat-filter="${esc(p.slug)}" aria-pressed="false">${esc(p.label)} <span class="pill-count">${counts.get(p.slug)}</span></button>`
    );

  return [
    `          <button type="button" class="filter-pill is-active" data-plat-filter="all" aria-pressed="true">Todas <span class="pill-count">${data.cards.length}</span></button>`,
    ...usadas,
  ].join('\n');
}

function renderCuidado(data) {
  return data.cards
    .filter((c) => c.risco === 'alto')
    .map(
      (c) => `          <li class="rounded-xl border border-white/10 bg-black/25 p-4">
            <div class="flex flex-wrap items-center gap-2">
              <code class="cmd-code-inline">${esc(c.comando)}</code>
              <a href="#${esc(c.id)}" class="text-[11px] font-bold text-ouro hover:text-white transition-colors">ver o card &rarr;</a>
            </div>
            <p class="text-[12px] text-gray-300 mt-2 leading-relaxed">${esc(c.aviso)}</p>
          </li>`
    )
    .join('\n');
}

function renderFaq(data) {
  return data.faq
    .map(
      (f, i) => `          <details class="faq-item glass rounded-xl group"${i === 0 ? ' open' : ''}>
            <summary class="flex items-center justify-between gap-4 cursor-pointer list-none px-5 py-4">
              <span class="text-sm font-semibold text-white">${esc(f.pergunta)}</span>
              <i data-lucide="plus" class="faq-plus w-4 h-4 text-ciano shrink-0 transition-transform"></i>
            </summary>
            <div class="px-5 pb-4 text-sm text-gray-400 leading-relaxed">${inlineCode(f.resposta)}</div>
          </details>`
    )
    .join('\n');
}

function buildJsonLd(data) {
  const collection = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Comandos do Hermes Agent: cheatsheet pesquisável',
    description:
      'Digite o problema em português e encontre o comando do Hermes Agent que resolve, com exemplo pronto para copiar. 24 soluções por sintoma e o índice completo de comandos.',
    url: PAGE_URL,
    inLanguage: 'pt-BR',
    isPartOf: { '@type': 'WebSite', name: 'Inteligência Agêntica', url: `${SITE}/` },
    publisher: {
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: 'Inteligência Agêntica',
      url: `${SITE}/`,
      logo: { '@type': 'ImageObject', url: `${SITE}/static/images/logo.png` },
    },
    about: {
      '@type': 'SoftwareApplication',
      name: 'Hermes Agent',
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Linux, macOS, Windows',
      url: 'https://hermes-agent.app/docs',
    },
    keywords:
      'comandos hermes agent, cheatsheet hermes agent, comandos do hermes, hermes agent em português, slash commands hermes, cli hermes agent',
    dateModified: data.atualizado_em,
    mainEntity: { '@id': `${PAGE_URL}#comandos` },
    hasPart: [
      { '@type': 'ItemList', '@id': `${PAGE_URL}#comandos`, name: 'Índice completo de comandos do Hermes Agent', numberOfItems: data.indice.length },
      { '@type': 'FAQPage', '@id': `${PAGE_URL}#faq` },
    ],
  };

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${PAGE_URL}#comandos`,
    name: 'Comandos do Hermes Agent de A a Z',
    description: `Índice com ${data.indice.length} comandos do Hermes Agent, cada um com a categoria, as plataformas onde funciona e o que faz.`,
    numberOfItems: data.indice.length,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    itemListElement: data.indice.map((cmd, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'DefinedTerm',
        name: cmd.comando,
        description: plain(cmd.o_que_faz),
        inDefinedTermSet: { '@type': 'DefinedTermSet', name: 'Comandos do Hermes Agent', url: PAGE_URL },
      },
    })),
  };

  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${PAGE_URL}#faq`,
    mainEntity: data.faq.map((f) => ({
      '@type': 'Question',
      name: f.pergunta,
      acceptedAnswer: { '@type': 'Answer', text: plain(f.resposta) },
    })),
  };

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'Comandos do Hermes Agent', item: PAGE_URL },
    ],
  };

  const json = JSON.stringify([collection, itemList, faq, breadcrumb], null, 2);
  return `<script type="application/ld+json">\n${json}\n</script>`;
}

function main() {
  if (!fs.existsSync(DATA_FILE)) fail(`Arquivo de dados não encontrado: ${DATA_FILE}`);
  if (!fs.existsSync(TEMPLATE_FILE)) fail(`Template não encontrado: ${TEMPLATE_FILE}`);

  const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  validate(data);

  const template = fs.readFileSync(TEMPLATE_FILE, 'utf8');
  const shell = getSiteShell();

  const replacements = {
    __TOTAL_CARDS__: String(data.cards.length),
    __TOTAL_INDICE__: String(data.indice.length),
    __CHIPS__: renderChips(data),
    __EMPTY_CHIPS__: renderEmptyChips(data),
    __CAT_PILLS__: renderCatPills(data),
    __PLAT_PILLS__: renderPlatPills(data),
    __GRUPOS__: renderGrupos(data),
    __INDICE__: renderIndice(data),
    __CUIDADO__: renderCuidado(data),
    __FAQ__: renderFaq(data),
    __JSONLD__: buildJsonLd(data),
    __SHELL_CSS__: shell.cssHref,
    __SHELL_JS__: shell.jsSrc,
    __SITE_HEADER__: shell.header,
    __SITE_FOOTER__: shell.footer,
  };

  let html = template;
  for (const [token, value] of Object.entries(replacements)) {
    html = html.split(token).join(value);
  }

  const leftovers = html.match(/__[A-Z_]+__/g);
  if (leftovers) fail(`Placeholders não substituídos: ${[...new Set(leftovers)].join(', ')}`);

  // Travessão é proibido no texto autoral; o aria-label do shell compartilhado é a exceção conhecida.
  const autoral = html
    .split(shell.header).join('')
    .split(shell.footer).join('');
  if ((autoral.match(/\u2014/g) || []).length) fail('HTML gerado contém travessão (—) em texto autoral.');

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, html, 'utf8');

  const kb = (fs.statSync(OUTPUT_FILE).size / 1024).toFixed(1);
  console.log(`✅ ${path.relative(ROOT, OUTPUT_FILE)} gerado (${kb} KB)`);
  console.log(`   ${data.cards.length} soluções | ${data.indice.length} comandos no índice | ${data.faq.length} perguntas no FAQ`);
  console.log(`   ${data.grupos.map((g) => `${g.slug}:${data.cards.filter((c) => c.grupo === g.slug).length}`).join(' ')}`);
  console.log(`   atualizado em ${data.atualizado_em} (Hermes v${data.versao_hermes})`);
}

main();
