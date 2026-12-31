/**
 * head-normalize.js — normalização do <head> de todas as páginas geradas.
 *
 * Resolve, de forma IDEMPOTENTE, os problemas de carregamento que o Lighthouse apontava:
 *
 *   1. `charset`            → `<meta charset="UTF-8">` vira a PRIMEIRA tag dentro de <head>
 *                             (antes do GTM/Consent Mode). Remove duplicatas.
 *   2. Tailwind Play CDN     → remove `<script src="https://cdn.tailwindcss.com">` e o
 *                             `<script>tailwind.config = {...}</script>` inline; injeta
 *                             `<link rel="stylesheet" href="/static/tailwind.css?v=...">`
 *                             (ou `tailwind-cases.css` para pages com paleta própria).
 *                             O CSS é compilado por scripts/build-tailwind.js.
 *   3. Google Fonts          → remove TODOS os `<link>` para fonts.googleapis.com /
 *                             fonts.gstatic.com e os preconnects; injeta um único
 *                             `<link rel="stylesheet" href="/static/fonts.css?v=...">`
 *                             (woff2 self-hosted em /static/fonts/, ver build-fonts.py).
 *   4. Favicon              → injeta `<link rel="icon" href="/favicon.ico" sizes="any">`
 *                             + apple-touch-icon. Elimina o 404 do console.
 *   5. Preloads de fonte    → `<link rel="preload" as="font" type="font/woff2" crossorigin>`
 *                             só para Inter e Sora (as famílias do caminho crítico).
 *   6. modulepreload        → remove os `<link rel="modulepreload">` de mouse-swarm e
 *                             scroll-choreography do <head> (o import já é dinâmico).
 *   7. Preconnects inúteis  → remove unpkg.com, cdn.tailwindcss.com, googleapis/gstatic.
 *
 * Ordem final do <head> (o que importa para o navegador):
 *   charset → viewport → título/meta/JSON-LD existentes → preload de fonte →
 *   tailwind.css → fonts.css → favicon → resto.
 *
 * IMPORTANTE: os links injetados ficam entre marcadores
 * `<!-- IA_HEAD_ASSETS_START -->` / `<!-- IA_HEAD_ASSETS_END -->`, então rodar o build
 * duas vezes não duplica nada. Se o bloco já existe, ele é reescrito no lugar (o que
 * atualiza `?v=` quando SHELL_VERSION muda).
 */

import fs from 'node:fs';
import path from 'node:path';

export const HEAD_ASSETS_START = '<!-- IA_HEAD_ASSETS_START -->';
export const HEAD_ASSETS_END = '<!-- IA_HEAD_ASSETS_END -->';

/** Fontes do caminho crítico que valem um preload (Inter e Sora; ver build-fonts.py). */
const PRELOAD_FONTS = [
  { file: 'inter.woff2', family: 'Inter' },
  { file: 'sora.woff2', family: 'Sora' },
];

/**
 * Monta o bloco de <link> injetado no head.
 *
 * @param {object} opts
 * @param {string} opts.version        cache-buster (SHELL_VERSION)
 * @param {boolean} opts.hasSora       se a página usa Sora (só a home)
 * @param {string|null} opts.tailwindCss  nome do CSS do Tailwind desta página
 *                                        ('tailwind.css' | 'tailwind-cases.css' | null)
 * @returns {string}
 */
export function buildHeadAssets({ version, hasSora = false }) {
  const lines = [HEAD_ASSETS_START];

  // 1) Preload das fontes do caminho crítico. Só Sora quando a página realmente usa.
  for (const f of PRELOAD_FONTS) {
    if (f.family === 'Sora' && !hasSora) continue;
    lines.push(
      `  <link rel="preload" href="/static/fonts/${f.file}" as="font" type="font/woff2" crossorigin>`,
    );
  }

  // 2) Fontes self-hosted (substitui os 5 blocos duplicados do Google Fonts).
  //    Vem no topo de propósito: @font-face só declara a família, não disputa cascata,
  //    e assim o navegador começa a baixar a woff2 o quanto antes.
  lines.push(`  <link rel="stylesheet" href="/static/fonts.css?v=${version}">`);

  // 3) Favicon (elimina o 404 que aparecia no console).
  lines.push('  <link rel="icon" href="/favicon.ico" sizes="any">');
  lines.push('  <link rel="icon" type="image/png" href="/favicon-32.png" sizes="32x32">');
  lines.push('  <link rel="apple-touch-icon" href="/apple-touch-icon.png">');

  lines.push(HEAD_ASSETS_END);
  return lines.join('\n');
}

/**
 * O CSS do Tailwind NÃO entra no bloco de assets: ele precisa ficar no FIM do <head>.
 *
 * Por quê: o Play CDN injetava o `<style>` gerado como ÚLTIMO filho do <head>, então as
 * utilities venciam o CSS próprio da página em caso de empate (ex.: `.glass` define
 * `border: 1px solid rgba(255,255,255,0.08)` e `border-white/10` gera `rgba(255,255,255,0.1)`
 * — no site atual vence o 0.1). Colocando o <link> no topo do head a cascata inverteria e
 * várias bordas/fundos mudariam de valor. Mantendo-o por último, a ordem relativa ao CSS
 * da página fica idêntica à do CDN.
 */
export function tailwindLink({ version, rel = '' }) {
  const usesCasesPalette = /(^|\/)cases\/index\.html$/.test(rel);
  // A home carrega um CSS compilado só para ela (mesma paleta, `content` restrito ao
  // index.html + partials): ~70% do tailwind.css global não era usado ali e o arquivo é
  // render-blocking no caminho crítico do LCP.
  const isHome = rel === 'index.html';
  const file = usesCasesPalette ? 'tailwind-cases.css' : isHome ? 'tailwind-home.css' : 'tailwind.css';
  return `  <link rel="stylesheet" href="/static/${file}?v=${version}">`;
}

/** Regex de tudo que sai do head. */
const RE_TAILWIND_SCRIPT = /[ \t]*<script\b[^>]*\bsrc=["']https?:\/\/cdn\.tailwindcss\.com[^"']*["'][^>]*>\s*<\/script>[ \t]*\r?\n?/gi;
const RE_TAILWIND_CONFIG = /[ \t]*<script\b[^>]*>\s*(?:\/\*[\s\S]*?\*\/\s*)?tailwind\.config\s*=[\s\S]*?<\/script>[ \t]*\r?\n?/gi;
const RE_GOOGLE_FONTS_LINK = /[ \t]*<link\b[^>]*\bhref=["']https?:\/\/fonts\.(?:googleapis|gstatic)\.com[^"']*["'][^>]*>[ \t]*\r?\n?/gi;
const RE_PRECONNECT_JUNK = /[ \t]*<link\b[^>]*\brel=["']preconnect["'][^>]*\bhref=["']https?:\/\/(?:fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.tailwindcss\.com|unpkg\.com)[^"']*["'][^>]*>[ \t]*\r?\n?/gi;
const RE_MODULEPRELOAD_SWARM = /[ \t]*<link\b[^>]*\brel=["']modulepreload["'][^>]*\bhref=["'][^"']*(?:mouse-swarm|scroll-choreography)[^"']*["'][^>]*>[ \t]*\r?\n?/gi;
const RE_CHARSET = /[ \t]*<meta\b[^>]*\bcharset\s*=\s*["']?[^"'>]*["']?[^>]*>[ \t]*\r?\n?/gi;
const RE_COOKIECONSENT_CSS = /[ \t]*<link\b[^>]*\bhref=["']\/static\/cookieconsent-v3\.css[^"']*["'][^>]*>[ \t]*\r?\n?/gi;
// @import de Google Fonts dentro de <style>: é tão bloqueante quanto o <link> e, pior,
// bloqueia o parse da folha inteira. As famílias já vêm do /static/fonts.css self-hosted.
const RE_CSS_IMPORT_GOOGLE = /[ \t]*@import\s+(?:url\(\s*)?["']?https?:\/\/fonts\.(?:googleapis|gstatic)\.com[^;]*;?[ \t]*\r?\n?/gi;
// marca o <style> inlinado, para o build não empilhar cópias a cada execução
const RE_COOKIECONSENT_INLINE = /[ \t]*<style data-ia-cookieconsent>[\s\S]*?<\/style>[ \t]*\r?\n?/gi;

/**
 * Normaliza o conteúdo do <head> de uma página.
 *
 * @param {string} html  documento completo
 * @param {object} opts
 * @param {string} opts.version
 * @param {string} opts.rel  caminho relativo (unix) da página, ex. 'cases/index.html'
 * @param {string} [opts.cookieconsentCss] conteúdo do CSS a inlinar (opcional)
 * @returns {string}
 */
export function normalizeHead(html, { version, rel = '', cookieconsentCss = null }) {
  const headOpen = html.match(/<head\b[^>]*>/i);
  if (!headOpen) return html;

  const headStart = headOpen.index;
  const headTagEnd = headStart + headOpen[0].length;
  const headCloseIdx = html.toLowerCase().indexOf('</head>', headTagEnd);
  if (headCloseIdx === -1) return html;

  const before = html.slice(0, headTagEnd);
  let head = html.slice(headTagEnd, headCloseIdx);
  const after = html.slice(headCloseIdx);

  // --- 1. Remove tudo que é lixo de carregamento -------------------------
  head = head.replace(RE_TAILWIND_SCRIPT, '');
  head = head.replace(RE_TAILWIND_CONFIG, '');
  head = head.replace(RE_GOOGLE_FONTS_LINK, '');
  head = head.replace(RE_CSS_IMPORT_GOOGLE, '');
  head = head.replace(RE_PRECONNECT_JUNK, '');
  head = head.replace(RE_MODULEPRELOAD_SWARM, '');
  head = head.replace(RE_CHARSET, '');       // recolocado no topo logo abaixo

  // --- 2. Inlina o CSS do cookie banner (5,4 KB) para tirar 1 request ---
  // O <link> externo é uma folha de estilo bloqueante no <head> de todas as páginas,
  // para 5,4 KB de CSS que praticamente não muda. Inlinar elimina uma ida ao servidor
  // no caminho crítico sem mexer no comportamento (mesmas regras, mesma ordem).
  // O <style> entra NO LUGAR do <link> (mesma posição na cascata) em vez de no fim do
  // <head>: assim a ordem relativa ao CSS do Tailwind e ao CSS próprio da página não muda.
  // Se a página já tem o bloco inlinado (2ª execução do build), ele é substituído no lugar
  // pelo mesmo conteúdo — nunca removido sem reposição, senão o banner perde o estilo.
  if (cookieconsentCss) {
    const inlineTag = `<style data-ia-cookieconsent>${cookieconsentCss}</style>`;
    // Uma única passada cobre os dois casos (link externo de antes OU bloco já inlinado
    // por um build anterior), sem depender de .test() em regex com /g — que consome
    // lastIndex e faria o replace seguinte não casar.
    head = head.replace(RE_COOKIECONSENT_CSS, () => inlineTag);
    head = head.replace(RE_COOKIECONSENT_INLINE, () => inlineTag);
    // Se sobrar mais de uma cópia, mantém só a primeira.
    let seen = false;
    head = head.replace(RE_COOKIECONSENT_INLINE, (m) => {
      if (seen) return '';
      seen = true;
      return m;
    });
  } else {
    // Sem CSS disponível: apenas descarta restos de builds anteriores.
    head = head.replace(RE_COOKIECONSENT_CSS, '');
    head = head.replace(RE_COOKIECONSENT_INLINE, '');
  }

  // --- 3. Monta o novo bloco e o charset --------------------------------
  // Se já existe um bloco de assets de um build anterior, descarta antes de remontar.
  head = head.replace(
    new RegExp(`${HEAD_ASSETS_START}[\\s\\S]*?${HEAD_ASSETS_END}[ \\t]*\\r?\\n?`),
    '',
  );
  const hasSora = /\bSora\b/.test(html);
  const assets = buildHeadAssets({ version, hasSora });
  const charset = '  <meta charset="UTF-8">';

  // O charset precisa ser o PRIMEIRO filho do <head>. Os assets vêm logo em seguida,
  // antes de GTM/consent, para que os preloads de fonte comecem na primeira janela.
  // O CSS do Tailwind vai no FIM do head (ver tailwindLink) para preservar a cascata.
  const headBody = head.replace(/^\s+/, '');
  const twLink = tailwindLink({ version, rel });
  // Remove qualquer cópia anterior do <link> do Tailwind (idempotência / troca de versão).
  const headBodySemTw = headBody.replace(
    /[ \t]*<link\b[^>]*\bhref=["']\/static\/tailwind(?:-cases|-home)?\.css[^"']*["'][^>]*>[ \t]*\r?\n?/gi,
    '',
  );
  const newHead = `\n${charset}\n${assets}\n${headBodySemTw.replace(/\s+$/, '')}\n${twLink}\n`;

  return `${before}${newHead}${after}`;
}

/**
 * Aplica a normalização em todos os arquivos .html servidos.
 * Compartilha a lista de exclusões com build-site-shell.js.
 *
 * @param {object} opts
 * @param {string} opts.root
 * @param {string} opts.version
 * @param {string[]} opts.files  caminhos absolutos
 * @param {string|null} opts.cookieconsentCss
 * @param {boolean} opts.checkOnly
 * @returns {{updated: number, changed: string[], noHead: string[]}}
 */
export function normalizeFiles({ root, version, files, cookieconsentCss, checkOnly }) {
  let updated = 0;
  const changed = [];
  const noHead = [];

  for (const file of files) {
    const html = fs.readFileSync(file, 'utf8');
    if (!/<head\b/i.test(html)) {
      noHead.push(path.relative(root, file));
      continue;
    }
    const rel = path.relative(root, file).split(path.sep).join('/');
    const next = normalizeHead(html, { version, rel, cookieconsentCss });
    if (next === html) continue;
    if (!checkOnly) fs.writeFileSync(file, next, 'utf8');
    updated++;
    changed.push(rel);
  }
  return { updated, changed, noHead };
}
