/**
 * minify-inline.js — minifica os blocos `<style>` INLINE das páginas.
 *
 * Por que: mesmo depois de minificar os arquivos de /static, o Lighthouse continuava
 * acusando `unminified-css` (~12 KiB). O que sobra é o CSS que cada página carrega dentro
 * do próprio HTML — sobretudo o Tailwind pré-compilado que já vinha embutido em 538 páginas
 * e os blocos de estilo específicos de cada landing.
 *
 * Por que SÓ CSS e não os <script> inline:
 *   As 543 páginas têm scripts inline escritos à mão (consent mode, GTM, guardas de
 *   checkout, tracking de CTA). Passar terser com `mangle` neles é risco de regressão sem
 *   ganho proporcional: o JS inline já responde por uma fração pequena do peso, e qualquer
 *   renomeação silenciosa quebraria tracking/conversão — exatamente o que o card manda
 *   preservar. Os arquivos JS de /static (que são a maior parte do JS) já são minificados
 *   por scripts/build-minify.js.
 *
 * Segurança:
 *   - csso com `restructure: false`: não reordena, não funde seletores e não remove
 *     declarações "duplicadas" — a cascata dentro do bloco fica idêntica.
 *   - csso preserva os canais RGB originais (o `colormin` do cssnano, que o `--minify` do
 *     Tailwind usa, converte para HSL e arredonda 223,186,107 → 223,187,109).
 *   - Se o parse falhar, o bloco ORIGINAL fica intacto: minificação nunca derruba o build.
 *   - O resultado é comparado por tamanho; se não encolheu, o original é mantido.
 */

import path from 'node:path';

const cache = new Map();

export async function loadInlineMinifier(root) {
  const cssoPath = path.join(root, 'tools', 'node_modules', 'csso', 'lib', 'index.js');
  const csso = await import(`file:///${cssoPath.replace(/\\/g, '/')}`);
  return csso;
}

async function minCss(csso, css) {
  if (cache.has(css)) return cache.get(css);
  let out = css;
  try {
    const r = csso.minify(css, { restructure: false });
    if (r && r.css && r.css.length < css.length) out = r.css;
  } catch {
    out = css;
  }
  cache.set(css, out);
  return out;
}

/**
 * Minifica os blocos `<style>` inline de um documento HTML.
 * Blocos `<style>` vazios ou com atributos são preservados na posição.
 *
 * @param {string} html
 * @param {any} csso  módulo csso carregado por loadInlineMinifier()
 * @returns {Promise<string>}
 */
export async function minifyInlineStyles(html, csso) {
  const styleRe = /<style\b([^>]*)>([\s\S]*?)<\/style>/gi;
  const blocks = [...html.matchAll(styleRe)];
  if (blocks.length === 0) return html;

  let out = html;
  for (const [full, attrs, body] of blocks) {
    if (!body.trim()) continue;
    const min = await minCss(csso, body);
    if (min !== body) out = out.replace(full, `<style${attrs}>${min}</style>`);
  }
  return out;
}
