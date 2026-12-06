# Curadoria de ferramentas do Hermes Agent

`hermes-repos.json` é a fonte de verdade da página [`/ferramentas-hermes-agent`](../ferramentas-hermes-agent/).

## Estrutura

```json
{
  "id": "1",
  "name": "owner/repo",
  "title": "Nome curto exibido no card",
  "description": "Resumo prático em português (1 a 2 linhas).",
  "category": "Interfaces & Dashboards",
  "language": "TypeScript",
  "stars": 120,
  "url": "https://github.com/owner/repo",
  "featured": true,
  "tags": ["interface", "dashboard"]
}
```

Categorias válidas (não altere os rótulos):

- `Interfaces & Dashboards`
- `MCP Servers`
- `Skills & Agentes`
- `Memória & RAG`
- `Automação & Infra`

## Regras

- **Exatamente 15 itens com `featured: true`.** Eles aparecem sem blur, clicáveis e entram no JSON-LD/SEO. Os demais exigem cadastro.
- `id` e `name` são únicos. `url` precisa apontar para `https://github.com/...`.
- Descrição e tags são escritas manualmente; `stars` e `language` podem ser sincronizados pela API.

## Atualização

```bash
# 1. Atualiza estrelas e linguagem via API do GitHub (precisa de gh autenticado ou GITHUB_TOKEN)
node scripts/sync-hermes-repos.js

# 2. Regenera a página e o restante do site (sitemap, llms.txt, blog)
pnpm run build

# Só conferir diferenças, sem gravar:
node scripts/sync-hermes-repos.js --check
```

O build valida quantidade de destaques, categorias, ids, URLs e campos obrigatórios. Se a validação falhar, a página não é gerada.

## Adicionar um repositório novo

1. Inclua o objeto no JSON com `featured: false`.
2. Se quiser promovê-lo ao acesso livre, troque um dos 15 `featured: true` (o build exige exatamente 15).
3. Rode `pnpm run build`.

O JSON é a fonte de build e não é copiado para o servidor (o `sync_deploy.py` não inclui a pasta `data/`). A página embute os dados necessários para busca e filtros, mas os 114 itens bloqueados aparecem sem link clicável e com descrição desfocada até o desbloqueio.
