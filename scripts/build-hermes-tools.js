#!/usr/bin/env node
/**
 * build-hermes-tools.js
 * Gera ferramentas-hermes-agent/index.html a partir de:
 *   - data/hermes-repos.json      (fonte de verdade da curadoria)
 *   - templates/hermes-tools-page.html      (design + copy)
 *
 * Uso: node scripts/build-hermes-tools.js
 * Requisitos: 15 itens com featured:true (acesso livre), categorias válidas,
 * ids únicos e URLs do GitHub.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSiteShell } from './build-site-shell.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_FILE = path.join(ROOT, 'data', 'hermes-repos.json');
const TEMPLATE_FILE = path.join(ROOT, 'templates', 'hermes-tools-page.html');
const OUTPUT_FILE = path.join(ROOT, 'ferramentas-hermes-agent', 'index.html');

const CATEGORIES = [
  { slug: 'iface', label: 'Interfaces & Dashboards', icon: 'layout-dashboard', className: 'cat-iface' },
  { slug: 'mcp', label: 'MCP Servers', icon: 'plug', className: 'cat-mcp' },
  { slug: 'skills', label: 'Skills & Agentes', icon: 'sparkles', className: 'cat-skills' },
  { slug: 'mem', label: 'Memória & RAG', icon: 'database', className: 'cat-mem' },
  { slug: 'infra', label: 'Automação & Infra', icon: 'server-cog', className: 'cat-infra' },
];
const CAT_BY_LABEL = new Map(CATEGORIES.map((c) => [c.label, c]));

const SITE = 'https://inteligenciaagentica.com.br';
const PAGE_URL = `${SITE}/ferramentas-hermes-agent`;
const OG_IMAGE = `${SITE}/static/images/card-agentica-os.png`;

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

function normalizeSearch(repo) {
  return stripAccents(
    [repo.name, repo.title, repo.description, repo.category, (repo.tags || []).join(' ')].join(' ')
  )
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const nf = new Intl.NumberFormat('pt-BR');

function validate(repos) {
  if (!Array.isArray(repos) || repos.length < 100) fail('A curadoria precisa ter pelo menos 100 repositórios.');
  const ids = new Set();
  const names = new Set();
  let featured = 0;

  repos.forEach((repo, index) => {
    const where = `item #${index + 1} (${repo.name || 'sem nome'})`;
    if (!repo.id || ids.has(String(repo.id))) fail(`id ausente ou duplicado em ${where}.`);
    ids.add(String(repo.id));
    if (!repo.name || !/^[\w.-]+\/[\w.-]+$/.test(repo.name)) fail(`name inválido em ${where}.`);
    if (names.has(repo.name.toLowerCase())) fail(`repositório duplicado: ${repo.name}.`);
    names.add(repo.name.toLowerCase());
    if (!repo.title || !repo.description) fail(`title/description ausente em ${where}.`);
    if (!CAT_BY_LABEL.has(repo.category)) fail(`categoria inválida em ${where}: ${repo.category}`);
    if (!repo.url || !/^https:\/\/github\.com\//.test(repo.url)) fail(`url inválida em ${where}.`);
    if (typeof repo.stars !== 'number' || repo.stars < 0) fail(`stars inválida em ${where}.`);
    if (!Array.isArray(repo.tags) || repo.tags.length === 0) fail(`tags ausentes em ${where}.`);
    if (repo.featured) featured++;
  });

  if (featured !== 15) fail(`A curadoria deve ter exatamente 15 itens featured (encontrado: ${featured}).`);
}

function renderCard(repo, locked) {
  const cat = CAT_BY_LABEL.get(repo.category);
  const search = normalizeSearch(repo).replace(/"/g, '&quot;');
  const action = locked
    ? `<button type="button" class="repo-action btn-ghost w-full mt-auto inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-bold" data-unlock-cta="card"><i data-lucide="lock" class="w-3.5 h-3.5"></i>Desbloquear acesso</button>`
    : `<a href="${esc(repo.url)}" target="_blank" rel="noopener noreferrer" class="repo-action btn-ghost w-full mt-auto inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-bold" data-repo-link="${esc(repo.name)}">Abrir no GitHub <i data-lucide="arrow-up-right" class="w-3.5 h-3.5"></i></a>`;
  const chip = locked
    ? `<span class="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-ouro/80"><i data-lucide="lock" class="w-3 h-3"></i> Bloqueado</span>`
    : `<span class="free-chip"><i data-lucide="unlock" class="w-3 h-3"></i> Acesso livre</span>`;

  return `<article class="repo-card rounded-2xl p-5 flex flex-col gap-3.5" data-id="${esc(repo.id)}" data-category="${esc(repo.category)}" data-locked="${locked}" data-search="${search}">
            <div class="flex items-start justify-between gap-2">
              <span class="cat-badge ${cat.className}"><i data-lucide="${cat.icon}" class="w-3 h-3"></i>${esc(repo.category)}</span>
              ${chip}
            </div>
            <div class="relative">
              <h3 class="text-base font-bold text-white leading-snug">${esc(repo.title)}</h3>
              <p class="text-[11px] font-mono text-gray-500 mt-1 break-all">${esc(repo.name)}</p>
            </div>
            <p class="repo-desc text-xs text-gray-400 leading-relaxed${locked ? ' is-blurred' : ''}">${esc(repo.description)}</p>
            <div class="flex items-center gap-4 text-[11px] text-gray-400 mt-auto pt-1">
              <span class="inline-flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-ciano/70"></span>${esc(repo.language || 'Markdown')}</span>
              <span class="inline-flex items-center gap-1.5"><i data-lucide="star" class="w-3 h-3 text-ouro"></i>${nf.format(repo.stars)}</span>
            </div>
            ${action}
          </article>`;
}

function renderCategoryTabs(repos, total) {
  const counts = new Map(CATEGORIES.map((c) => [c.label, 0]));
  repos.forEach((repo) => counts.set(repo.category, (counts.get(repo.category) || 0) + 1));
  const all = `<button type="button" class="filter-pill is-active" data-cat="all" aria-pressed="true">Todos <span class="pill-count">${total}</span></button>`;
  const rest = CATEGORIES.map((cat) => {
    const count = counts.get(cat.label) || 0;
    return `<button type="button" class="filter-pill" data-cat="${cat.slug}" aria-pressed="false">${esc(cat.label)} <span class="pill-count">${count}</span></button>`;
  });
  return [all, ...rest].join('\n            ');
}

function buildJsonLd(repos, featured, lockedCount, updatedISO) {
  const collection = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: '+100 Ferramentas e Repositórios para Hermes Agent (MCPs, Skills e Integrações)',
    description:
      'Acesse a curadoria com mais de 100 repositórios do GitHub selecionados para o Hermes Agent. Filtre por MCPs, skills, interfaces, memória e automações.',
    url: PAGE_URL,
    inLanguage: 'pt-BR',
    isPartOf: { '@type': 'WebSite', name: 'Inteligência Agêntica', url: `${SITE}/` },
    publisher: {
      '@type': 'Organization',
      name: 'Inteligência Agêntica',
      url: `${SITE}/`,
      logo: { '@type': 'ImageObject', url: `${SITE}/static/images/logo.png` },
    },
    about: {
      '@type': 'SoftwareApplication',
      name: 'Hermes Agent',
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Linux, macOS, Windows',
      url: 'https://github.com/NousResearch/hermes-agent',
    },
    keywords: 'hermes agent, mcp, skills, ferramentas hermes, repositórios github, memória rag, automação, interfaces',
    dateModified: updatedISO,
    mainEntity: { '@id': `${PAGE_URL}#repos` },
    hasPart: {
      '@type': 'ItemList',
      '@id': `${PAGE_URL}#repos`,
      name: `Os 15 repositórios com acesso livre da curadoria Hermes (de ${repos.length})`,
      numberOfItems: featured.length,
    },
  };

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${PAGE_URL}#repos`,
    name: 'Repositórios selecionados para o Hermes Agent',
    description: `Curadoria com ${repos.length} repositórios do GitHub para o Hermes Agent. Os 15 primeiros têm acesso livre; os outros ${lockedCount} são liberados com cadastro gratuito.`,
    numberOfItems: featured.length,
    itemListOrder: 'https://schema.org/ItemListOrderDescending',
    itemListElement: featured.map((repo, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'SoftwareSourceCode',
        name: repo.title,
        alternateName: repo.name,
        description: repo.description,
        codeRepository: repo.url,
        programmingLanguage: repo.language,
        keywords: (repo.tags || []).join(', '),
        applicationCategory: 'DeveloperApplication',
        interactionStatistic: {
          '@type': 'InteractionCounter',
          interactionType: 'https://schema.org/LikeAction',
          userInteractionCount: repo.stars,
        },
      },
    })),
  };

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'Ferramentas Hermes Agent', item: PAGE_URL },
    ],
  };

  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'O acesso à lista completa de ferramentas do Hermes Agent é realmente gratuito?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Sim. O cadastro libera os ${repos.length} repositórios da curadoria sem cobrança e sem cartão. Você pode sair da lista a qualquer momento.`,
        },
      },
      {
        '@type': 'Question',
        name: 'Preciso criar senha para desbloquear os repositórios?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Não. O desbloqueio fica salvo no navegador por até 1 ano. Em outro dispositivo, o link enviado por WhatsApp ou e-mail libera a lista automaticamente, sem login.',
        },
      },
      {
        '@type': 'Question',
        name: 'Como os repositórios são escolhidos e atualizados?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'A base parte da lista de estrelas "Hermes" mantida por Jean Schramm no GitHub e é complementada com projetos de infraestrutura, MCPs e memória usados no dia a dia do agente. Estrelas e linguagem são sincronizadas pela API do GitHub; descrições e categorias passam por revisão manual.',
        },
      },
      {
        '@type': 'Question',
        name: 'Os projetos são oficiais do Hermes Agent?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Não necessariamente. A curadoria mistura projetos oficiais da Nous Research, plugins da comunidade e ferramentas externas compatíveis. Cada card leva ao repositório original, onde você confere licença, manutenção e instruções de instalação.',
        },
      },
    ],
  };

  const json = JSON.stringify([collection, itemList, breadcrumb, faq], null, 2);
  return `<script type="application/ld+json">\n${json}\n</script>`;
}

function formatUpdatedShort(date) {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}

function main() {
  if (!fs.existsSync(DATA_FILE)) fail(`Arquivo de dados não encontrado: ${DATA_FILE}`);
  if (!fs.existsSync(TEMPLATE_FILE)) fail(`Template não encontrado: ${TEMPLATE_FILE}`);

  const repos = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  validate(repos);

  const template = fs.readFileSync(TEMPLATE_FILE, 'utf8');
  const featured = repos.filter((repo) => repo.featured);
  const lockedCount = repos.length - featured.length;
  const stats = fs.statSync(DATA_FILE);
  const updatedISO = stats.mtime.toISOString().slice(0, 10);
  const updatedShort = formatUpdatedShort(stats.mtime);

  const featuredCards = featured.map((repo) => renderCard(repo, false)).join('\n          ');
  const categoryTabs = renderCategoryTabs(repos, repos.length);
  const categoryCounts = CATEGORIES.map((cat) => {
    const count = repos.filter((repo) => repo.category === cat.label).length;
    return `${cat.label}: ${count}`;
  }).join(' | ');

  // JSON embutido: escapa "<" para não fechar o <script> por acidente.
  const repoJson = JSON.stringify(repos).replace(/</g, '\\u003c');

  const jsonLd = buildJsonLd(repos, featured, lockedCount, updatedISO);
  const shell = getSiteShell();

  const replacements = {
    __TOTAL__: String(repos.length),
    __LOCKED__: String(lockedCount),
    __FEATURED_COUNT__: String(featured.length),
    __UPDATED_SHORT__: updatedShort,
    __UPDATED_ISO__: updatedISO,
    __CATEGORY_TABS__: categoryTabs,
    __FEATURED_CARDS__: featuredCards,
    __REPO_JSON__: repoJson,
    __JSONLD__: jsonLd,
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

  fs.writeFileSync(OUTPUT_FILE, html, 'utf8');
  console.log(`✅ ${path.relative(ROOT, OUTPUT_FILE)} gerado`);
  console.log(`   ${repos.length} repositórios | ${featured.length} livres | ${lockedCount} bloqueados`);
  console.log(`   ${categoryCounts}`);
  console.log(`   atualizado em ${updatedShort} (mtime de data/hermes-repos.json)`);
}

main();
