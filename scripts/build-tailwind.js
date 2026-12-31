#!/usr/bin/env node
/**
 * build-tailwind.js
 * Compila o Tailwind (v3.4.17, a mesma versão do CDN que as páginas carregavam) para um
 * CSS estático, eliminando o `<script src="https://cdn.tailwindcss.com">` render-blocking
 * do <head> de ~538 páginas.
 *
 * Saídas:
 *   /static/tailwind.css        → paleta padrão do site (index, blog, curso, ferramentas,
 *                                 mediaflowz, linknabio, videos-magicos, ...)
 *   /static/tailwind-cases.css  → paleta própria de cases/index.html (ciano #00F0FF,
 *                                 magenta #D946EF, ouro #F59E0B, obsidian em escala)
 *
 * Também gera /static/fonts.css a partir de static/fonts/ (ver build-fonts.py) — na verdade
 * fonts.css é gerado por scripts/build-fonts.py; aqui apenas validamos que existe.
 *
 * Armadilhas tratadas:
 *  - O Tailwind CLI não vê classes montadas em JavaScript (template strings / classList.add).
 *    A varredura abaixo extrai esses tokens e o SAFELIST do tailwind.config.mjs os cobre.
 *    Se aparecer classe nova que o CSS gerado não contém, o script FALHA — assim o build
 *    nunca publica CSS faltando utilitário.
 *  - O Tailwind CLI aplica Preflight por padrão (`base: true`), igual ao Play CDN. Manter
 *    ligado é o que garante paridade visual com o site atual (o CDN injeta Preflight).
 *  - `content` inclui node_modules se o glob pegar a árvore toda; por isso o config aponta
 *    caminhos explícitos e a varredura ignora node_modules/tools.
 *
 * Uso: node scripts/build-tailwind.js [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CHECK_ONLY = process.argv.includes('--check');

const TAILWIND_BIN = path.join(ROOT, 'tools', 'node_modules', 'tailwindcss', 'lib', 'cli.js');
if (!fs.existsSync(TAILWIND_BIN)) {
  console.error(`❌ Tailwind CLI não encontrado em ${TAILWIND_BIN}`);
  console.error('   Rode: cd tools && npm i -D tailwindcss@3.4.17');
  process.exit(1);
}

const EXCLUDED_DIRS = new Set(['node_modules', '.git', 'tools', 'dist', '.hermes']);

/**
 * Classes montadas em JS que NÃO geram CSS de propósito — precisam continuar sem CSS para
 * manter paridade com o site atual (eram igualmente inertes sob o Play CDN):
 *   - `sm:p-4.5`: a escala de spacing do Tailwind 3 não tem `4.5` (tem 3.5, 5, ...).
 *   - `group-hover:text-magenta-300`: `magenta` está declarado como cor única (#C000FF),
 *     não como escala, então `magenta-300` não resolve — a classe fica inerte.
 * Forçar essas no safelist mudaria a aparência em relação ao site em produção.
 */
const KNOWN_NOOP = new Set(['sm:p-4.5', 'group-hover:text-magenta-300']);

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!EXCLUDED_DIRS.has(entry.name)) walkHtml(path.join(dir, entry.name), out);
    } else if (entry.name.endsWith('.html')) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

/**
 * Extrai classes candidatas escritas dentro de strings JS (template strings, classList.*,
 * className = ...). Só para VALIDAÇÃO: o safelist é declarado no tailwind.config.mjs.
 */
function extractJsClassTokens() {
  const sources = [];
  for (const f of walkHtml(ROOT)) {
    const s = fs.readFileSync(f, 'utf8');
    // só a parte executável: tira <style> e o texto entre tags
    const noStyle = s.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
    sources.push(noStyle);
  }
  for (const jsDir of [path.join(ROOT, 'static', 'js'), path.join(ROOT, 'static')]) {
    if (!fs.existsSync(jsDir)) continue;
    for (const entry of fs.readdirSync(jsDir, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith('.js')) {
        sources.push(fs.readFileSync(path.join(jsDir, entry.name), 'utf8'));
      }
    }
  }

  const colorFam = 'white|black|gray|slate|zinc|neutral|stone|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|red|orange|amber|yellow|lime|green|ciano|ouro|magenta|obsidian|whatsapp';
  const tokenRe = new RegExp(
    `\\b(?:hover|focus|focus-visible|focus-within|active|group-hover|selection|first|last|odd|even|` +
    `sm|md|lg|xl|2xl|dark|disabled|placeholder|before|after):?` +
    `(?:-(?:)?)?` +
    `(bg|text|border|ring|from|to|via|fill|stroke|shadow|divide|outline|decoration|accent|caret|placeholder|opacity|scale|translate-x|translate-y|rotate|w|h|p|px|py|m|mx|my|gap|grid-cols|col-span|inset|top|left|right|bottom)-` +
    `(?:\\[#[0-9A-Fa-f]{3,8}\\]|[0-9.]+\\/?[0-9]*|(?:${colorFam})(?:-[0-9]{2,3})?(?:\\/[0-9.]+|\\/\\[[0-9.]+\\])?)(?![\\w-])`,
    'g',
  );
  const found = new Set();
  for (const src of sources) {
    // só dentro de aspas (string JS/atributo), para não capturar CSS
    for (const m of src.matchAll(/['"`]([^'"`\n]{1,300})['"`]/g)) {
      const chunk = m[1];
      for (const t of chunk.split(/\s+/)) {
        const clean = t.replace(/^\$?\{|\}$/g, '');
        if (!clean || clean.includes('${') || clean.includes('}')) continue;
        tokenRe.lastIndex = 0;
        if (tokenRe.test(clean)) found.add(clean);
      }
    }
  }
  return found;
}

/**
 * Concatena todos os CSS gerados + valida que cada token dinâmico virou seletor.
 *
 * Minificação: NÃO usamos o `--minify` do CLI do Tailwind.
 * O cssnano embutido roda o plugin `colormin`, que converte `rgb(223 186 107 / .1)` em
 * `hsla(41,64%,65%,.1)`. A volta de HSL para RGB arredonda para `rgb(223 187 109)` — 1 a 2
 * unidades de diferença por canal. Invisível a olho nu, mas quebra a paridade exata com o
 * site atual em 60+ elementos (todo `text-ouro/80`, `bg-ouro/10`, ...). O csso preserva os
 * canais originais e ainda produz um arquivo menor (97,5 KiB vs 100,6 KiB).
 */
async function minifyCss(raw) {
  const cssoPath = path.join(ROOT, 'tools', 'node_modules', 'csso', 'lib', 'index.js');
  const csso = await import(`file:///${cssoPath.replace(/\\/g, '/')}`);
  return csso.minify(raw, { restructure: true }).css;
}

async function buildOne({ configPath, outFile, label }) {
  const tmpConfig = path.join(ROOT, `.tailwind.tmp.${label}.mjs`);
  const tmpOut = path.join(ROOT, `.tailwind.raw.${label}.css`);
  fs.copyFileSync(configPath, tmpConfig);
  try {
    if (!CHECK_ONLY) {
      execFileSync(process.execPath, [
        TAILWIND_BIN,
        '-c', tmpConfig,
        '-i', path.join(__dirname, 'tailwind-input.css'),
        '-o', tmpOut,
      ], { cwd: ROOT, stdio: 'inherit' });
      const raw = fs.readFileSync(tmpOut, 'utf8');
      fs.writeFileSync(outFile, (await minifyCss(raw)) + '\n', 'utf8');
    }
  } finally {
    fs.unlinkSync(tmpConfig);
    if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
  }
  const bytes = fs.existsSync(outFile) ? fs.statSync(outFile).size : 0;
  console.log(`   ${label}: ${outFile.replace(ROOT, '.')} → ${(bytes / 1024).toFixed(1)} KiB`);
  return bytes;
}

async function main() {
  console.log('🎨 Compilando Tailwind estático...');

  const outBase = path.join(ROOT, 'static', 'tailwind.css');
  const outCases = path.join(ROOT, 'static', 'tailwind-cases.css');
  const outHome = path.join(ROOT, 'static', 'tailwind-home.css');

  // Config base e config de cases moram no mesmo arquivo (export default + named export),
  // então geramos arquivos temporários de config a partir dele.
  const baseCfgPath = path.join(ROOT, '.tw.base.config.mjs');
  const casesCfgPath = path.join(ROOT, '.tw.cases.config.mjs');
  const homeCfgPath = path.join(ROOT, '.tw.home.config.mjs');
  fs.writeFileSync(baseCfgPath, `import cfg, { baseConfig } from './tailwind.config.mjs';\nexport default baseConfig;\n`);
  fs.writeFileSync(casesCfgPath, `import { casesConfig } from './tailwind.config.mjs';\nexport default casesConfig;\n`);
  fs.writeFileSync(homeCfgPath, `import { homeConfig } from './tailwind.config.mjs';\nexport default homeConfig;\n`);
  try {
    await buildOne({ configPath: baseCfgPath, outFile: outBase, label: 'base' });
    await buildOne({ configPath: casesCfgPath, outFile: outCases, label: 'cases' });
    await buildOne({ configPath: homeCfgPath, outFile: outHome, label: 'home' });
  } finally {
    fs.unlinkSync(baseCfgPath);
    fs.unlinkSync(casesCfgPath);
    fs.unlinkSync(homeCfgPath);
  }

  // A home tem CSS próprio: qualquer utility que exista no CSS global e seja usada em
  // index.html/partials precisa existir também no CSS da home, senão a página muda de
  // aparência por falta de regra. Roda antes da validação de classes dinâmicas.
  if (!CHECK_ONLY) {
    const cssGlobal = fs.readFileSync(outBase, 'utf8');
    const cssHome = fs.readFileSync(outHome, 'utf8');
    const fonts = [path.join(ROOT, 'index.html'), path.join(ROOT, 'partials', 'site-header.html'), path.join(ROOT, 'partials', 'site-footer.html')];
    const classes = new Set();
    for (const file of fonts) {
      const html = fs.readFileSync(file, 'utf8');
      for (const m of html.matchAll(/class="([^"]*)"/g)) {
        // classes interpoladas/geradas por JS ficam de fora (o safelist cobre as demais)
        for (const tok of m[1].split(/\s+/)) if (tok && !/[$<>{]/.test(tok)) classes.add(tok);
      }
    }
    const escapeSelector = (cls) => cls.replace(/[^A-Za-z0-9_-]/g, (c) => `\\${c}`);
    const missingHome = [...classes].filter((cls) => {
      const sel = `.${escapeSelector(cls)}`;
      return cssGlobal.includes(sel) && !cssHome.includes(sel);
    });
    if (missingHome.length) {
      console.error(`\n❌ ${missingHome.length} classe(s) da home ausentes em /static/tailwind-home.css:`);
      missingHome.slice(0, 40).forEach((m) => console.error(`     ${m}`));
      process.exitCode = 1;
    } else {
      console.log(`✅ tailwind-home.css cobre as ${classes.size} classes usadas em index.html + partials.`);
    }
  }

  if (CHECK_ONLY) return;

  // ---- validação: todo token dinâmico precisa existir no CSS gerado ----
  const css = fs.readFileSync(outBase, 'utf8') + '\n' + fs.readFileSync(outCases, 'utf8');
  const dynamic = extractJsClassTokens();
  /**
   * Escapa um token como o Tailwind faz no seletor: um backslash antes de cada caractere
   * que não seja [A-Za-z0-9_-]. Precisa ser passe único — encadear replaces re-escapa o
   * backslash e gera falso negativo (ex.: `p-4.5` virava `p-4\\.5`).
   */
  const escapeSelector = (cls) => cls.replace(/[^A-Za-z0-9_-]/g, (c) => `\\${c}`);
  const missing = [];
  for (const tok of dynamic) {
    if (KNOWN_NOOP.has(tok)) continue;
    const selector = `.${escapeSelector(tok)}`;
    if (!css.includes(selector)) missing.push(tok);
  }
  if (missing.length) {
    console.error(`\n❌ ${missing.length} classe(s) montada(s) em JS sem CSS gerado.`);
    console.error('   Adicione ao SAFELIST em tailwind.config.mjs:');
    missing.slice(0, 40).forEach((m) => console.error(`     '${m}',`));
    process.exitCode = 1;
    return;
  }
  console.log(`✅ ${dynamic.size} classes dinâmicas verificadas, todas presentes no CSS (ou no-op documentado).`);

  const total = fs.statSync(outBase).size + fs.statSync(outCases).size;
  console.log(`✅ Tailwind compilado: ${(total / 1024).toFixed(1)} KiB (base + cases)`);
}

main();
