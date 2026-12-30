/**
 * dedupe-inline-css.js — remove dos `<style>` inline as regras que o /static/tailwind.css
 * já fornece com a MESMA declaração.
 *
 * Contexto: as 538 páginas que usavam o Play CDN traziam, embutido no HTML, um snapshot do
 * Tailwind compilado (~30 KB cada). Agora que /static/tailwind.css existe, essas regras
 * são duplicadas: o navegador parseia e casa as duas cópias, o que aparecia no Lighthouse
 * como `Style & Layout` de ~1,4 s.
 *
 * REGRA DE SEGURANÇA (por isso não é um "strip de utilitários"):
 *   Só remove uma regra quando o seletor existe no tailwind.css E a declaração é
 *   IDENTICA, caractere a caractere, depois de normalizar espaços. Se o inline tiver
 *   qualquer diferença (valor, ordem, shorthand), a regra fica. Assim a remoção é
 *   comprovadamente um no-op de cascata.
 *   `@keyframes`, `@media`, `@font-face` e `@supports` NUNCA são tocados — são eles que
 *   carregam as animações (pulse, ctaGlow, onAirDot, ...) que o site usa.
 */

import fs from 'node:fs';
import path from 'node:path';

/** Normaliza declarações para comparar: colapsa espaços e padroniza `;` final. */
function normDecl(d) {
  return d.replace(/\s+/g, ' ').replace(/\s*([:;,>{}])\s*/g, '$1').replace(/;+$/, '').trim();
}

/** Extrai um mapa seletor-normalizado → declaração-normalizada do CSS global. */
export function indexGlobalCss(css) {
  const map = new Map();
  // remove at-rules inteiras (não interessam para o dedupe de utilitários)
  const flat = css.replace(/@(?:keyframes|media|supports|font-face)[^{]*\{(?:[^{}]|\{[^{}]*\})*\}/g, '');
  const ruleRe = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = ruleRe.exec(flat)) !== null) {
    const sels = m[1].split(',').map((s) => s.trim()).filter(Boolean);
    const decl = normDecl(m[2]);
    for (const s of sels) map.set(s, decl);
  }
  return map;
}

/**
 * Remove do HTML as regras inline já cobertas pelo CSS global.
 * @param {string} html
 * @param {Map<string,string>} globalIndex
 * @returns {{html: string, removed: number, bytesSaved: number}}
 */
export function dedupeInlineCss(html, globalIndex) {
  const styleRe = /<style\b([^>]*)>([\s\S]*?)<\/style>/gi;
  let removed = 0;
  let bytesSaved = 0;

  const out = html.replace(styleRe, (full, attrs, body) => {
    // banner de cookies e blocos pequenos ficam intactos
    if (!body.includes('--tw-') && body.length < 4000) return full;

    // 1) protege as at-rules: troca por marcadores, processa o resto, restaura
    const atRules = [];
    const protectedBody = body.replace(
      /@(?:keyframes|media|supports|font-face)[^{]*\{(?:[^{}]|\{[^{}]*\})*\}/g,
      (at) => {
        atRules.push(at);
        return `\u0000AT${atRules.length - 1}\u0000`;
      },
    );

    // 2) percorre as regras simples e descarta as idênticas ao CSS global
    let kept = 0;
    const rebuilt = protectedBody.replace(/([^{}\u0000]+)\{([^{}]*)\}/g, (ruleFull, selText, declText) => {
      const sels = selText.split(',').map((s) => s.trim()).filter(Boolean);
      if (sels.length === 0) return ruleFull;
      const decl = normDecl(declText);
      const allCovered = sels.every((s) => globalIndex.get(s) === decl);
      if (allCovered) {
        removed += sels.length;
        bytesSaved += ruleFull.length;
        return '';
      }
      kept++;
      return ruleFull;
    });

    // 3) restaura as at-rules
    const restored = rebuilt.replace(/\u0000AT(\d+)\u0000/g, (_, i) => atRules[Number(i)]);
    return `<style${attrs}>${restored}</style>`;
  });

  return { html: out, removed, bytesSaved };
}

/** Carrega e indexa os CSS globais do projeto (base + cases). */
export function loadGlobalIndex(root) {
  const index = new Map();
  for (const f of ['static/tailwind.css', 'static/tailwind-cases.css']) {
    const p = path.join(root, f);
    if (!fs.existsSync(p)) continue;
    for (const [k, v] of indexGlobalCss(fs.readFileSync(p, 'utf8'))) index.set(k, v);
  }
  return index;
}
