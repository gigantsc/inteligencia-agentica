#!/usr/bin/env node
/**
 * sync-hermes-repos.js
 * Sincroniza estrelas, linguagem e status de arquivamento de data/hermes-repos.json
 * com a API do GitHub. Não altera títulos, descrições, categorias, tags nem o flag featured.
 *
 * Uso:
 *   node scripts/sync-hermes-repos.js            # atualiza e grava
 *   node scripts/sync-hermes-repos.js --check    # só mostra diferenças
 *
 * Token: GITHUB_TOKEN, GH_TOKEN ou `gh auth token` (precisa de escopo read:org? não; basta ler repos públicos).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_FILE = path.join(ROOT, 'data', 'hermes-repos.json');
const CHECK_ONLY = process.argv.includes('--check');
const BATCH_SIZE = 30;

function getToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN.trim();
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN.trim();
  try {
    return execSync('gh auth token', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

const token = getToken();
if (!token) {
  console.error('❌ Defina GITHUB_TOKEN/GH_TOKEN ou autentique o gh CLI (gh auth login).');
  process.exit(1);
}

const repos = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
if (!Array.isArray(repos) || repos.length === 0) {
  console.error('❌ data/hermes-repos.json vazio ou inválido.');
  process.exit(1);
}

async function fetchBatch(batch, offset) {
  const fields = batch
    .map((repo, index) => {
      const [owner, name] = repo.name.split('/');
      return `r${offset + index}: repository(owner: "${owner}", name: "${name}") {
        nameWithOwner
        stargazerCount
        isArchived
        primaryLanguage { name }
      }`;
    })
    .join('\n');

  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'inteligencia-agentica-sync-tools',
    },
    body: JSON.stringify({ query: `query {\n${fields}\n}` }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub GraphQL ${response.status}: ${text.slice(0, 300)}`);
  }

  const payload = await response.json();
  if (payload.errors) {
    throw new Error(`GitHub GraphQL: ${JSON.stringify(payload.errors).slice(0, 500)}`);
  }
  return payload.data || {};
}

async function main() {
  const updates = [];
  let apiCalls = 0;

  for (let offset = 0; offset < repos.length; offset += BATCH_SIZE) {
    const batch = repos.slice(offset, offset + BATCH_SIZE);
    const data = await fetchBatch(batch, offset);
    apiCalls++;

    batch.forEach((repo, index) => {
      const remote = data[`r${offset + index}`];
      if (!remote) {
        console.warn(`⚠️  não encontrado no GitHub: ${repo.name}`);
        return;
      }
      const stars = Number(remote.stargazerCount) || 0;
      const language = remote.primaryLanguage?.name || repo.language || 'Markdown';
      if (stars !== repo.stars || language !== repo.language) {
        updates.push({ name: repo.name, fromStars: repo.stars, toStars: stars, fromLanguage: repo.language, toLanguage: language });
        if (!CHECK_ONLY) {
          repo.stars = stars;
          repo.language = language;
        }
      }
      if (remote.isArchived) console.warn(`ℹ️  arquivado no GitHub: ${repo.name}`);
    });
  }

  if (updates.length === 0) {
    console.log(`✅ Nada a atualizar (${repos.length} repositórios, ${apiCalls} chamadas).`);
    return;
  }

  console.log(`${CHECK_ONLY ? '🔎 Diferenças' : '✏️  Atualizações'} (${updates.length}):`);
  updates.forEach((u) => {
    const starText = u.fromStars !== u.toStars ? `⭐ ${u.fromStars} → ${u.toStars}` : '';
    const langText = u.fromLanguage !== u.toLanguage ? `linguagem ${u.fromLanguage} → ${u.toLanguage}` : '';
    console.log(`  ${u.name}: ${[starText, langText].filter(Boolean).join(' | ')}`);
  });

  if (!CHECK_ONLY) {
    fs.writeFileSync(DATA_FILE, `${JSON.stringify(repos, null, 2)}\n`, 'utf8');
    console.log(`\n✅ ${path.relative(ROOT, DATA_FILE)} atualizado. Rode "pnpm run build" para regenerar a página.`);
  }
}

main().catch((error) => {
  console.error(`❌ ${error.message}`);
  process.exit(1);
});
