#!/usr/bin/env node
/**
 * build-site-shell.js
 * Injeta o header e o footer compartilhados (partials/site-*.html) em todas
 * as páginas do site que usam o nav padrão (class="top-bar").
 *
 * - Fonte única: partials/site-header.html e partials/site-footer.html
 * - CSS/JS únicos: /static/site-shell.css e /static/site-shell.js
 * - Idempotente: usa marcadores <!-- IA_SITE_HEADER_START --> etc.
 *
 * Uso: node scripts/build-site-shell.js [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const HEADER_FILE = path.join(ROOT, 'partials', 'site-header.html');
const FOOTER_FILE = path.join(ROOT, 'partials', 'site-footer.html');
const CHECK_ONLY = process.argv.includes('--check');
// Muda a versão sempre que site-shell.css ou site-shell.js mudar: o Cloudflare
// serve /static/* como immutable por 30 dias, então a query é o cache-buster.
const SHELL_VERSION = '20261205b';
const SHELL_CSS = `/static/site-shell.css?v=${SHELL_VERSION}`;
const SHELL_JS = `/static/site-shell.js?v=${SHELL_VERSION}`;
const EXCLUDED_DIRS = new Set(['node_modules', '.git', 'static', 'content', 'partials', 'templates', 'scripts']);
// Páginas especiais que não usam o menu do site (redirect, obrigado, link-in-bio, sala ao vivo).
const NO_SHELL = new Set([
  'ao-vivo/sala/index.html',
  'blog/hermes-agent-vs-muse-ai-video-ou-operacao/index.html',
  'linknabio/index.html',
  'obrigado/index.html',
  'zaalys/index.html',
]);

const HEADER_START = '<!-- IA_SITE_HEADER_START -->';
const HEADER_END = '<!-- IA_SITE_HEADER_END -->';
const FOOTER_START = '<!-- IA_SITE_FOOTER_START -->';
const FOOTER_END = '<!-- IA_SITE_FOOTER_END -->';

function readPartial(file, label) {
  if (!fs.existsSync(file)) {
    console.error(`❌ Partial não encontrado: ${label} (${file})`);
    process.exit(1);
  }
  return fs.readFileSync(file, 'utf8').trim();
}

const header = `${HEADER_START}\n${readPartial(HEADER_FILE, 'header')}\n${HEADER_END}`;
const footer = `${FOOTER_START}\n${readPartial(FOOTER_FILE, 'footer')}\n${FOOTER_END}`;

export function getSiteShell() {
  return {
    version: SHELL_VERSION,
    cssHref: SHELL_CSS,
    jsSrc: SHELL_JS,
    header,
    footer,
  };
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!EXCLUDED_DIRS.has(entry.name)) walk(path.join(dir, entry.name), out);
    } else if (entry.name.endsWith('.html')) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

function replaceHeader(html) {
  const markerRe = new RegExp(`${HEADER_START}[\\s\\S]*?${HEADER_END}`);
  if (markerRe.test(html)) return html.replace(markerRe, header);

  const navRe = /<nav class="top-bar[^"]*"[^>]*>[\s\S]*?<\/nav>/;
  if (!navRe.test(html)) return null;
  return html.replace(navRe, header);
}

function replaceFooter(html) {
  const markerRe = new RegExp(`${FOOTER_START}[\\s\\S]*?${FOOTER_END}`);
  if (markerRe.test(html)) return html.replace(markerRe, footer);

  const index = html.lastIndexOf('<footer');
  if (index === -1) return null;
  const end = html.indexOf('</footer>', index);
  if (end === -1) return null;
  return `${html.slice(0, index)}${footer}${html.slice(end + '</footer>'.length)}`;
}

function ensureAssets(html) {
  let next = html;
  if (next.includes('/static/site-shell.css')) {
    next = next.replace(/href="\/static\/site-shell\.css(?:\?[^"]*)?"/, `href="${SHELL_CSS}"`);
  } else if (/<\/head>/i.test(next)) {
    next = next.replace(/<\/head>/i, `  <link rel="stylesheet" href="${SHELL_CSS}">\n</head>`);
  }
  if (next.includes('/static/site-shell.js')) {
    next = next.replace(/src="\/static\/site-shell\.js(?:\?[^"]*)?"/, `src="${SHELL_JS}"`);
  } else if (/<\/body>/i.test(next)) {
    next = next.replace(/<\/body>/i, `  <script src="${SHELL_JS}" defer></script>\n</body>`);
  }
  return next;
}

function injectShell(html) {
  if (!/<body[^>]*>/i.test(html) || !/<\/body>/i.test(html)) return null;
  let next = html.replace(/<body([^>]*)>/i, (match, attrs) => `<body${attrs}>\n${header}`);
  next = next.replace(/<\/body>/i, `${footer}\n</body>`);
  return next;
}

export function runSiteShell() {
  const files = walk(ROOT);
  let updated = 0;
  let skipped = 0;
  let failures = 0;
  const changed = [];
  const missingShell = [];

  for (const file of files) {
    const rel = path.relative(ROOT, file);
    const relUnix = rel.split(path.sep).join('/');
    let html = fs.readFileSync(file, 'utf8');

    // Páginas sem o nav padrão: injeta o shell do zero (exceto as especiais).
    if (!html.includes('class="top-bar') && !html.includes(HEADER_START)) {
      if (NO_SHELL.has(relUnix)) {
        skipped++;
        continue;
      }
      const injected = injectShell(html);
      if (!injected) {
        missingShell.push(relUnix);
        skipped++;
        continue;
      }
      const finalHtml = ensureAssets(injected);
      if (!CHECK_ONLY) fs.writeFileSync(file, finalHtml, 'utf8');
      else console.log(`🔎 ${rel}`);
      updated++;
      changed.push(rel);
      continue;
    }

    const withHeader = replaceHeader(html);
    if (!withHeader) {
      console.warn(`⚠️  nav padrão sem fechamento </nav>: ${rel}`);
      failures++;
      continue;
    }

    const withFooter = replaceFooter(withHeader);
    if (!withFooter) {
      console.warn(`⚠️  footer não encontrado: ${rel}`);
      failures++;
      continue;
    }

    const finalHtml = ensureAssets(withFooter);
    if (finalHtml === html) {
      skipped++;
      continue;
    }

    if (CHECK_ONLY) {
      console.log(`🔎 ${rel}`);
    } else {
      fs.writeFileSync(file, finalHtml, 'utf8');
    }
    updated++;
    changed.push(rel);
  }

  console.log(`${CHECK_ONLY ? '🔎 Simulação' : '✅ Shell aplicado'}: ${updated} páginas | ${skipped} ignoradas | ${failures} falhas`);
  if (missingShell.length > 0) {
    console.warn(`⚠️  ${missingShell.length} página(s) sem shell e fora da lista NO_SHELL:`);
    missingShell.slice(0, 12).forEach((rel) => console.warn(`   - ${rel}`));
  }
  if (failures > 0) process.exitCode = 1;
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(path.resolve(process.argv[1])) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isMain) {
  runSiteShell();
}
