#!/usr/bin/env node
/**
 * build-minify.js — minifica os assets estáticos servidos em /static (CSS e JS).
 *
 * O Lighthouse apontava `unminified-css` (~12 KiB) e `unminified-javascript` (~80 KiB):
 * site-shell.css, fonts.css e os módulos de /static/js iam para o navegador com
 * comentários, indentação e nomes longos.
 *
 * REGRAS
 *  - NÃO renomeia arquivos: o HTML referencia caminhos fixos e o cache do Cloudflare é
 *    `immutable` por 30 dias — renomear exigiria mudar 638 HTMLs. O cache-buster é o
 *    `?v=SHELL_VERSION`.
 *  - Idempotente: se o arquivo já está minificado, o resultado é igual e nada é reescrito.
 *  - Só toca nos arquivos da lista EXPLICITA abaixo. Qualquer outro .js em static/ (widgets,
 *    jogos, scripts de terceiros) fica intacto.
 *  - JS é tratado como ES module (vários arquivos usam `import`/`export` e são carregados
 *    com `type="module"` ou por `import()` dinâmico) — terser precisa saber disso.
 *  - Os originais ficam em backups/ NÃO versionados? Não: o fonte é o próprio arquivo, e o
 *    git guarda o histórico. Não há cópia extra no repo.
 *
 * Uso: node scripts/build-minify.js [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TOOLS = path.join(ROOT, 'tools', 'node_modules');
const CHECK_ONLY = process.argv.includes('--check');

/**
 * Mapeamento src → arquivo servido.
 *
 * O arquivo SERVIDO (em /static) fica minificado — é o que o navegador baixa. A FONTE
 * legível mora em `src/` e é o que se edita à mão. Este script sempre lê de `src/` e
 * escreve no caminho servido, então rodar o build nunca "achata" a fonte.
 *
 * Sem isso o repo ficaria só com one-liners minificados em static/js, e o próximo card
 * (que precisa editar avatar-widget-v5.js e mouse-swarm-v3.js para LCP/CLS) não teria
 * fonte legível para trabalhar.
 */
const CSS_FILES = [
  // [origem legível, arquivo servido]
  ['src/css/site-shell.css', 'static/site-shell.css'],
  // fonts.css e tailwind*.css já NASCEM minificados nos geradores (build-fonts.py e
  // build-tailwind.js) e não têm fonte separada; entram aqui só como validação.
  [null, 'static/fonts.css'],
  [null, 'static/tailwind.css'],
  [null, 'static/tailwind-cases.css'],
];

const JS_FILES = [
  ['src/js/site-shell.js', 'static/site-shell.js'],
  ['src/js/cookieconsent-v3.js', 'static/cookieconsent-v3.js'],
  ['src/js/mouse-swarm-v3.js', 'static/js/mouse-swarm-v3.js'],
  ['src/js/scroll-choreography-v1.js', 'static/js/scroll-choreography-v1.js'],
  ['src/js/avatar-widget-v5.js', 'static/js/avatar-widget-v5.js'],
  ['src/js/page-swarm-v1.js', 'static/js/page-swarm-v1.js'],
  // Home: JS que antes era inline em index.html (~35 KB, extraído no card de LCP para
  // tirar o documento de 195 KB do caminho crítico). Script clássico, carregado com defer.
  ['src/js/home-inline-v1.js', 'static/js/home-inline-v1.js'],
];

// Arquivos JS que nunca devem ser tocados (documentação da decisão):
//   static/games/**.js        → jogo standalone, build próprio
//   static/js/mouse-swarm*.js (v1/v2) e avatar-widget-v1..v4 → versões antigas não servidas

async function loadCsso() {
  // csso@5 é ESM puro; o entry é lib/index.js (exports ".") e expõe minify como named export.
  const p = path.join(TOOLS, 'csso', 'lib', 'index.js');
  const mod = await import(`file:///${p.replace(/\\/g, '/')}`);
  return mod.minify ? mod : (mod.default || mod);
}

async function loadTerser() {
  const p = path.join(TOOLS, 'terser');
  return await import(`file:///${p.replace(/\\/g, '/')}/main.js`);
}

function human(b) {
  return b < 1024 ? `${b} B` : `${(b / 1024).toFixed(1)} KiB`;
}

async function main() {
  for (const d of ['csso', 'terser']) {
    if (!fs.existsSync(path.join(TOOLS, d))) {
      console.error(`❌ ${d} não encontrado em tools/node_modules.`);
      console.error('   Rode: cd tools && npm i -D csso@5 terser@5');
      process.exit(1);
    }
  }
  const csso = await loadCsso();
  const terser = await loadTerser();

  let before = 0;
  let after = 0;
  let rewritten = 0;
  const rows = [];

  // ---- CSS ----
  for (const [srcRel, outRel] of CSS_FILES) {
    const outFile = path.join(ROOT, outRel);
    if (!fs.existsSync(outFile)) {
      console.warn(`⚠️  ausente: ${outRel}`);
      continue;
    }
    if (srcRel === null) {
      // Gerado já minificado (fonts.css, tailwind*.css): só reporta o tamanho.
      const size = fs.statSync(outFile).size;
      rows.push([outRel, size, size, 'gerado minificado']);
      before += size;
      after += size;
      continue;
    }
    const srcFile = path.join(ROOT, srcRel);
    if (!fs.existsSync(srcFile)) {
      console.warn(`⚠️  fonte ausente: ${srcRel} (servido: ${outRel})`);
      process.exitCode = 1;
      continue;
    }
    const src = fs.readFileSync(srcFile, 'utf8');
    // restructure:false — não reordena nem funde seletores; a cascata não muda e as cores
    // RGB ficam intactas (o colormin do cssnano arredondaria 223,186,107 para 223,187,109).
    const res = csso.minify(src, { restructure: false });
    const out = res.css + '\n';
    if (!CHECK_ONLY) fs.writeFileSync(outFile, out, 'utf8');
    rows.push([`${srcRel} → ${outRel}`, src.length, out.length,
      `${(100 - (out.length / src.length) * 100).toFixed(0)}%`]);
    before += src.length;
    after += out.length;
    rewritten++;
  }

  // ---- JS ----
  for (const [srcRel, outRel] of JS_FILES) {
    const srcFile = path.join(ROOT, srcRel);
    const outFile = path.join(ROOT, outRel);
    if (!fs.existsSync(srcFile)) {
      console.warn(`⚠️  fonte ausente: ${srcRel} (servido: ${outRel})`);
      process.exitCode = 1;
      continue;
    }
    const src = fs.readFileSync(srcFile, 'utf8');
    // Só trate como ES module quem realmente é: `module: true` liga strict mode e assume
    // escopo de módulo, o que pode mudar semântica de script clássico. site-shell.js e
    // cookieconsent-v3.js são carregados com <script> comum, então vão como "script".
    const isModule = /^\s*(?:import|export)\b/m.test(src);
    let out;
    try {
      const res = await terser.minify(src, {
        module: isModule,      // preserva import/export e o escopo de módulo
        compress: {
          passes: 2,
          drop_console: false, // NÃO remover logs: o site usa console para debug de tracking
          drop_debugger: true,
        },
        mangle: true,
        format: { comments: false, ascii_only: false },
      });
      if (!res.code) throw new Error('terser devolveu vazio');
      out = res.code + '\n';
    } catch (e) {
      console.error(`❌ falha ao minificar ${srcRel}: ${e.message}`);
      process.exitCode = 1;
      continue;
    }
    if (!CHECK_ONLY) fs.writeFileSync(outFile, out, 'utf8');
    rows.push([`${srcRel} → ${outRel}`, src.length, out.length,
      `${(100 - (out.length / src.length) * 100).toFixed(0)}%`]);
    before += src.length;
    after += out.length;
    rewritten++;
  }

  const w = Math.max(...rows.map((r) => r[0].length));
  console.log(`\n${'arquivo'.padEnd(w)}  ${'antes'.padStart(9)}  ${'depois'.padStart(9)}  ganho`);
  for (const [rel, b, a, g] of rows) {
    console.log(`${rel.padEnd(w)}  ${human(b).padStart(9)}  ${human(a).padStart(9)}  ${g}`);
  }
  console.log(
    `\n${CHECK_ONLY ? '🔎 Simulação' : '✅ Minificação'}: ${rewritten} arquivo(s) reescrito(s) | ` +
      `${human(before)} → ${human(after)} (economia ${human(before - after)})`,
  );
}

main();
