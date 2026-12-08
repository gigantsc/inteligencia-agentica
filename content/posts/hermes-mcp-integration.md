---
title: "MCP no Hermes Agent: Conectando Agentes a Bancos de Dados, CRMs e APIs Corporativas sem Escrever Código"
date: "2026-12-07"
lastmod: "2026-12-07"
summary: "O Model Context Protocol (MCP) transformou o Hermes Agent em uma ponte universal para dados corporativos. Neste artigo, você vê como instalar servidores MCP (Notion, Linear, PostgreSQL, Stripe, Vercel, Supabase, Atlassian, Sentry) em minutos, gerenciar múltiplas contas por app e usar o Tool Search de três camadas para escalar milhares de ferramentas sem estourar o contexto — tudo rodando na sua VPS, com custos declarados por ferramenta e limites por conversa."
tags: ["Agentes de IA", "MCP", "Model Context Protocol", "Bancos de Dados", "APIs Corporativas", "Hermes Agent", "Automação Empresarial"]
keywords: ["mcp hermes agent", "model context protocol hermes", "mcp servers noton linear postgres", "hermes agent conectores corporativos", "tool search tiered disclosure"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/hermes-mcp-integration-padrao-20261207.jpg"
draft: false
---

> **Em resumo:** O Hermes Agent v0.23+ roda servidores MCP (Model Context Protocol) como plugins nativos — você roda `hermes mcp install notion` ou `hermes mcp install postgres`, faz login uma vez no navegador e o agente passa a consultar bancos, CRMs, planilhas e APIs direto do chat. O **Tool Search** (`tool_search`, `tool_describe`, `tool_call`) carrega apenas os schemas que o agente realmente usa (busca BM25 + regra do token mais raro + degradação em 3 tiers), reduzindo o custo de contexto em até 95% mesmo com catálogos de milhares de endpoints. Custos são declarados por ferramenta; limites aplicam-se por conversa. Tudo roda na sua VPS, sem expor credenciais ao LLM.

---

## Por Que MCP é o "USB-C" dos Agentes Corporativos

Durante anos, conectar um agente a um sistema interno exigia: (1) criar uma integração customizada, (2) gerenciar chaves de API manualmente, (3) manter o código quando a API mudava. O **Model Context Protocol (MCP)** padroniza essa camada: o servidor MCP expõe *tools* (funções), *resources* (dados) e *prompts* (templates) via JSON-RPC sobre stdio ou HTTP/SSE. O Hermes Agent consome esse contrato nativamente — zero código de integração, zero chaves no `.env` do agente.

> **Analogia executiva:** MCP faz para ferramentas de IA o que USB-C fez para periféricos: um conector único, padronizado, hot-pluggable, que funciona independentemente do fabricante do "dispositivo" (banco, CRM, Git, monitoramento).

---

## O Que Muda no Hermes Agent v0.23.6 (Patch de 1º/12/2026)

| Item | Antes (v0.23.5) | Depois (v0.23.6) |
|---|---|---|
| **Feishu, QQ Bot, DingTalk, Weixin** | No core do gateway | Plugins instalados automaticamente (Feishu por default, idle até configurar) |
| **Memory providers ByteRover / RetainDB** | Bundled | Removidos — use `neocore` (plugin catalog) ou MCP servers de memória |
| **Plugin catalog** | v4.x | v4.17.0 (compartment update) |
| **MCP auto-protocol** | SDK v1 | SDK v2 server/discover-first com 404 handling 2026-07-28 |
| **CLI `hermes mcp`** | Verboso | 6 verbos + `get/logout/--json`, sem `--connect-timeout`, reload por diff-reconcile |
| **Prompt cache visibility** | Oculto | `/usage` e status bars mostram *live* ou *cold* (com tempo restante) |
| **Slash commands** | Fragmentados | Consolidados: `/verbose` vira o único detail command; outros dobrados nos pais |
| **llm-wiki skill** | Básico | **Typed-graph mode opt-in** (relações tipadas, multi-hop, merge de entidades) |
| **Cron Inbox** | Ausente | Resultados de jobs agendados no Desktop/Web, continuáveis in-place |
| **Loop & Mute** | Básicos | `/loop --forever`, `--later`; `/mute` toggle por chat |
| **Matrix catch-up** | Não existia | Opt-in de mensagens enviadas enquanto gateway estava down |
| **Agent-CLI provider pooling** | Single login | Múltiplos logins por perfil |
| **Cost multipliers** | Não existia | Window-plan model pickers com multiplicadores de custo |
| **WhatsApp Web build** | Dinâmico | Pinned no `config.yaml` |

> **Nota:** As *curated release notes* completas da janela v0.23.0 → v0.23.6 virão no **v0.24.0** (ainda sem data). Nada será pulado.

---

## Duas Rotas: MCP Servers vs. Connectors Hospedados

O Hermes oferece **duas portas de entrada** para o mesmo destino (dados corporativos). Escolha pela sua arquitetura:

| Critério | **MCP Servers** (catálogo remoto) | **Connectors Hospedados** (Nous Tool Gateway) |
|---|---|---|
| **Exemplos** | Notion, Linear, PostgreSQL, Stripe, Vercel, Supabase, Atlassian, Sentry, GitHub, GitLab, Redis, MySQL, MongoDB, ClickHouse, Snowflake, BigQuery | Gmail, Google Calendar, Drive, Docs, Sheets, Contacts, Notion, Linear |
| **Onde roda** | Seu servidor (via `hermes mcp install`) ou remoto (URL MCP) | Infraestrutura da Nous (Tool Gateway) |
| **Autenticação** | OAuth do próprio serviço (você faz login no browser) | OAuth do próprio serviço via Nous Gateway (free connectors-only identity) |
| **Múltiplas contas** | Gerenciado no servidor MCP | `connector_alias` obrigatório quando há contas nomeadas (ex: `work`/`home`) |
| **Custo** | Zero (sua infra) | Incluído na assinatura Nous Portal; *free tool pool* para contas sem assinatura |
| **Controle de ferramentas** | Total (você escolhe quais expor) | Definido pelo connector |
| **Descoberta** | `hermes mcp catalog` + `hermes mcp install <name>` | Desktop Connectors page, `/connectors` (TUI), `hermes connectors` (CLI) |
| **Ferramentas expostas** | Prefixo `mcp__<server>__<tool>` | Prefixo `connectors__<connector>__<tool>` |

> **Regra prática:** Se você já roda MCP servers próprios ou quer controle granular — use **MCP Servers**. Se quer o caminho mais curto para Gmail/Notion/Linear sem manter infra — use **Connectors**. Ambos convivem e são descobertos pelo mesmo **Tool Search**.

---

## Tool Search & Tiered Disclosure: Como Escalar Mil Ferramentas sem Estourar Contexto

O problema clássico: 50 servidores MCP × 20 tools cada = 1.000 schemas JSON no system prompt a cada turno. O Hermes resolve com **três camadas progressivas**:

```
┌─────────────────────────────────────────────────────────────────┐
│                    TOOL SEARCH (3 TIERS)                        │
├─────────────────────────────────────────────────────────────────┤
│  TIER 0 — Core Tools (sempre carregados)                        │
│  • read_file, write_file, patch, search_files, terminal,       │
│    web_search, web_extract, task_tool, delegate_task, etc.     │
│  • ~30 tools essenciais — zero overhead de descoberta           │
├─────────────────────────────────────────────────────────────────┤
│  TIER 1 — Descoberta sob demanda (tool_search)                  │
│  • Busca BM25 + "rarest-token rule" sobre nomes/descrições      │
│  • Retorna apenas IDs + resumos (1-2 linhas por tool)           │
│  • Conecta: MCP servers, Plugins, Connectors, Skills           │
├─────────────────────────────────────────────────────────────────┤
│  TIER 2 — Descrição completa (tool_describe)                    │
│  • Schema JSON completo da tool escolhida                       │
│  • Carregado apenas quando o agente decide invocar              │
├─────────────────────────────────────────────────────────────────┤
│  TIER 3 — Invocação (tool_call)                                 │
│  • Execução real com argumentos validados                       │
│  • Timeout bounded (30s gateway, configurável)                  │
└─────────────────────────────────────────────────────────────────┘
```

**Resultado prático:** Em catálogos com 5.000+ tools, o agente carrega ~30 (Tier 0) + ~5-10 (Tier 1 results) + 1 (Tier 2) por turno — **redução de 95-98% no token budget de ferramentas**.

---

## Instalação Passo a Passo: MCP no Hermes Agent (VPS ou Local)

### 1. Pré-requisitos
- Hermes Agent ≥ v0.23.0 instalado (`hermes doctor` limpo)
- Gateway rodando (`hermes gateway status` → `running`)
- Acesso à internet para baixar manifests do catalog

### 2. Listar servidores MCP disponíveis
```bash
hermes mcp catalog
```
Saída típica (trecho):
```
atlassian          → Jira, Confluence (OAuth)
linear             → Linear (OAuth)
notion             → Notion (OAuth)
postgres           → PostgreSQL (connection string)
stripe             → Stripe (API key)
vercel             → Vercel (OAuth)
supabase           → Supabase (OAuth)
sentry             → Sentry (API key)
github             → GitHub (OAuth/PAT)
gitlab             → GitLab (OAuth/PAT)
redis              → Redis (connection string)
mysql              → MySQL (connection string)
mongodb            → MongoDB (connection string)
clickhouse         → ClickHouse (connection string)
snowflake          → Snowflake (OAuth)
bigquery           → BigQuery (OAuth)
```

### 3. Instalar o servidor desejado
```bash
# Exemplo: Notion
hermes mcp install notion

# Exemplo: PostgreSQL (local ou remoto)
hermes mcp install postgres

# Exemplo: Stripe
hermes mcp install stripe
```
O CLI abre o browser no fluxo OAuth do serviço, você autoriza, e o Hermes salva o token criptografado no seu perfil.

### 4. Verificar instalação e ferramentas expostas
```bash
hermes mcp list          # servers instalados
hermes mcp tools notion  # tools do servidor Notion
```
Exemplo de tools do Notion:
```
mcp__notion__search_pages
mcp__notion__create_page
mcp__notion__update_page
mcp__notion__query_database
mcp__notion__get_block_children
mcp__notion__append_block_children
```

### 5. Usar no chat (o agente descobre sozinho via Tool Search)
```
Você: "Liste os 5 últimos itens do database 'Roadmap Q1' no Notion"
Agente: [tool_search → mcp__notion__query_database → tool_call → resposta]
```

---

## Múltiplas Contas Corporativas: Isolamento por `connector_alias`

Quando a empresa vincula **duas ou mais contas do mesmo serviço** (ex: Notion `work` e `home`, ou Stripe `prod` e `staging`), as tools expõem o parâmetro obrigatório `connector_alias`:

```json
{
  "tool": "connectors__notion__query_database",
  "arguments": {
    "database_id": "abc123",
    "connector_alias": "work"
  }
}
```

**Regras:**
- Nomes: 1-32 chars, lowercase, dígitos ou `-`, começando com letra/dígito
- Sem conta default — o agente **deve** especificar `connector_alias` quando houver contas nomeadas
- O agente nomeia a nova conta a partir do que você disse; pergunta se inseguro
- `hermes connectors rename <app> <old> <new>` ou peça ao agente
- Reconnect substitui mantendo a conta antiga como *retired* (dobrada)
- Só **você** remove contas (`hermes connectors disconnect`)

> **Governança:** Em ambientes corporativos (Managed Scope / Remote Config), o admin trava quais connectors podem ser instalados via `/etc/hermes` imutável — o agente nem vê o que não está permitido.

---

## Custos Declarados por Ferramenta e Limites por Conversa

| Camada | Como é cobrado | Onde você vê |
|---|---|---|
| **MCP Servers (sua VPS)** | Zero custo de API — apenas compute da sua VPS | `hermes mcp tools <server>` mostra estimativa de tokens por chamada |
| **Connectors (Nous Gateway)** | Pay-as-you-use contra assinatura Nous Portal | `hermes portal info` → tool pool balance + custo por tool |
| **Free tool pool** | Pequena cota gerenciada (sem assinatura) | Mesmo painel acima |
| **Limites por conversa** | Configurável em `config.yaml` (`tools.max_calls_per_turn`, `tools.max_tokens_per_turn`) | `/usage` mostra consumo em tempo real |

> **Dica de produção:** Defina `tools.max_calls_per_turn: 5` e `tools.max_tokens_per_turn: 8000` para automações financeiras — evita loops caros e força o agente a ser cirúrgico.

---

## Arquitetura de Referência: VPS + Gateway + MCP + Connectors

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                         SUA VPS (Ubuntu 24.04, 2-4 GB RAM)                   │
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────────────┐  │
│  │  Hermes Agent   │───▶│  Gateway (systemd│───▶│  Telegram / WhatsApp /  │  │
│  │  (CLI/TUI/API)  │    │  user service)  │    │  Slack / Discord / API  │  │
│  └────────┬────────┘    └────────┬────────┘    └─────────────────────────┘  │
│           │                      │                                         │
│           ▼                      ▼                                         │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    TOOL SEARCH (3 TIERS)                            │   │
│  │  Tier 0: Core tools (read_file, terminal, web_search, ...)         │   │
│  │  Tier 1: Descoberta BM25 (MCP servers + Plugins + Connectors)      │   │
│  │  Tier 2: Schema completo (tool_describe)                            │   │
│  │  Tier 3: Execução (tool_call)                                       │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│           │                      │                      │                 │
│           ▼                      ▼                      ▼                 │
│  ┌───────────────┐      ┌───────────────┐      ┌───────────────┐         │
│  │  MCP SERVERS  │      │   PLUGINS     │      │  CONNECTORS   │         │
│  │  (locais/remotos)        │  (catalog)    │      │  (Nous GW)    │         │
│  ├───────────────┤      ├───────────────┤      ├───────────────┤         │
│  │ notion        │      │ swarm-studio  │      │ gmail         │         │
│  │ linear        │      │ neocore       │      │ google-cal    │         │
│  │ postgres      │      │ hermes-lectern│      │ notion        │         │
│  │ stripe        │      │ atria         │      │ linear        │         │
│  │ vercel        │      │ wigoo         │      │ ...           │         │
│  │ supabase      │      │ deepseek-meter│      │               │         │
│  │ atlassian     │      │ opendockit    │      │               │         │
│  │ sentry        │      │ kiwi-shopping │      │               │         │
│  │ github/gitlab │      │ ...           │      │               │         │
│  │ redis/mysql   │      │               │      │               │         │
│  │ mongodb       │      │               │      │               │         │
│  │ clickhouse    │      │               │      │               │         │
│  │ snowflake     │      │               │      │               │         │
│  │ bigquery      │      │               │      │               │         │
│  └───────────────┘      └───────────────┘      └───────────────┘         │
└──────────────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
         ┌────────────────────────────────────────┐
         │         SERVIÇOS CORPORATIVOS          │
         │  Notion • Linear • PostgreSQL • Stripe │
         │  Vercel • Supabase • Atlassian • Sentry│
         │  GitHub • GitLab • Redis • MySQL       │
         │  MongoDB • ClickHouse • Snowflake      │
         │  BigQuery • Gmail • Google Workspace   │
         └────────────────────────────────────────┘
```

---

## Casos de Uso Reais para Donos de Negócio (40-55+)

| Cenário | Antes (Manual/Código) | Com MCP no Hermes |
|---|---|---|
| **Fechar mês no financeiro** | Exportar CSV do Stripe → Excel → fórmulas → PDF → enviar no Slack | "Gere o relatório de receita Stripe de novembro, compare com outubro, salve no Notion 'Financeiro' e mande no Telegram do CFO" |
| **Acompanhar deploys** | Abrir Vercel → ver logs → copiar erros → criar issue no Linear | "Liste deploys falhos da última semana no Vercel, crie tickets no Linear 'Engenharia' com logs e assigne para @tech-lead" |
| **Pipeline de vendas** | CRM no Notion → filtrar manual → atualizar status → notificar no Slack | "Mova todos deals 'Proposta Enviada' > 14 dias para 'Follow-up Urgente' no Notion e avise o vendedor no Telegram" |
| **Auditoria de infra** | `kubectl get pods` → grep → planilha → relatório | "Liste pods em CrashLoopBackOff no cluster `prod`, correlacione com deploys recentes no GitHub, gere relatório PDF e salve no Supabase 'Auditoria'" |
| **BI conversacional** | SQL no Metabase → exportar → gráfico → apresentação | "Qual o CAC por canal nos últimos 90 dias? (PostgreSQL → gráfico → salva no Notion 'Board Mensal')" |

---

## Segurança: O Que Fica Onde

| Dado | Onde fica | Quem acessa |
|---|---|---|
| **Tokens OAuth (MCP/Connectors)** | Criptografados no perfil Hermes (`~/.hermes/auth.json`) | Apenas o gateway do seu usuário |
| **Senhas / API Keys legacy** | **Nunca no Hermes** — use Credential Vault (Bitwarden/1Password) + `hermes plugins install credential-vault` | Agente pede ao vault no momento da execução |
| **Dados retornados (rows, issues, pages)** | Memória da sessão (SQLite + FTS5 em `~/.hermes/state.db`) | Apenas conversas do seu perfil |
| **Logs de tool calls** | `~/.hermes/sessions/*.jsonl` + `journalctl -u hermes-gateway` | Auditoria interna (você) |
| **Configuração de limites** | `~/.hermes/config.yaml` (não-secret) | Versionável em Git (sem segredos) |

> **Hardening extra (produção):**
> - `terminal.backend: docker` + `container_memory: 2048` + `container_persistent: true`
> - `egress_proxy.enabled: true` + `iron_proxy.enabled: true` (bloqueia SSRF/IMDS, injeta segredos no container, impede exfiltração)
> - `tools.connectors.enabled: false` se não usa Connectors
> - `nous.guest: false` para não criar identidade gratuita automática

---

## O Que Vem a Seguir (Roadmap MCP no Hermes)

| Feature | Status | Impacto |
|---|---|---|
| **MCP Resource Templates** (parâmetros dinâmicos em `resources://`) | Em desenvolvimento (canary) | Consultas parametrizadas sem novo tool call |
| **MCP Sampling** (agente pede LLM ao servidor MCP) | Especificação v2026-11 | Servidores MCP podem pedir reasoning ao agente |
| **MCP Elicitation** (servidor pergunta ao usuário) | Especificação v2026-11 | Fluxos interativos (ex: "qual database?") vindo do servidor |
| **Plugin Catalog: MCP + Skill bundles portáteis** (formato `snyk`) | v0.23.3+ | Distribuição atômica de servidor MCP + skill de orquestração |
| **Typed-graph mode no llm-wiki** (opt-in) | v0.23.6 canary | Relações tipadas entre entidades MCP (ex: `DEPLOYED_ON`, `QUERIES`) |
| **Remote Config / Managed Scope para MCP** | v0.23.4+ | Admin trava quais servers MCP a frota corporativa pode instalar |

---

## Checklist Rápido: MCP Pronto para Produção

- [ ] Hermes ≥ v0.23.6 (`hermes doctor` → clean)
- [ ] Gateway instalado como systemd user service + `loginctl enable-linger`
- [ ] `terminal.backend: docker` configurado + `container_memory` adequado
- [ ] `egress_proxy.enabled: true` + `iron_proxy.enabled: true`
- [ ] Servidores MCP instalados: `hermes mcp install <notion|postgres|stripe|...>`
- [ ] OAuth concluído no browser para cada servidor
- [ ] `tools.max_calls_per_turn` e `tools.max_tokens_per_turn` definidos
- [ ] `hermes mcp tools <server>` testado — ferramentas aparecem no Tool Search
- [ ] Limites de custo no Nous Portal configurados (se usa Connectors)
- [ ] Backup do `~/.hermes` agendado (cron job `hermes send` ou script-only)
- [ ] Documentação interna (SOUL.md do agente) inclui quais MCP servers usa

---

## Conclusão

O **Model Context Protocol** tirou a fricção de conectar agentes a dados corporativos. No Hermes Agent, a combinação **MCP Servers + Connectors + Tool Search de 3 tiers** permite que um gestor peça "qual o MRR atual?" e o agente consulte Stripe → calcule → salve no Notion → avise no Telegram — **sem você escrever uma linha de integração, sem chaves no `.env`, rodando 24/7 na sua VPS**.

Para empresas que já vivem no Notion, Linear, PostgreSQL, Stripe, Vercel, Supabase, Atlassian, GitHub: o caminho mais curto é `hermes mcp install <serviço>` + autorizar no browser. O resto é conversa.

> **Participe da comunidade Inteligência Agêntica:** [inteligenciaagentica.com.br](https://inteligenciaagentica.com.br)

---

## Referências Técnicas (para implementação)

1. **Release Notes v0.23.6** — https://github.com/NousResearch/hermes-agent/releases/tag/v0.23.6
2. **MCP Catalog & CLI** — https://hermes-agent.nousresearch.com/docs/user-guide/features/mcp
3. **Connectors & Tool Gateway** — https://hermes-agent.nousresearch.com/docs/user-guide/features/tool-gateway
4. **Tool Search & Tiered Disclosure** — https://hermes-agent.nousresearch.com/docs/user-guide/features/tool-search
5. **Credential Vault Plugin** — https://hermes-agent.nousresearch.com/docs/user-guide/plugins/credential-vault
6. **Egress Proxy & Iron Proxy** — https://hermes-agent.nousresearch.com/docs/user-guide/security/egress-proxy
7. **Managed Scope / Remote Config** — https://hermes-agent.nousresearch.com/docs/user-guide/enterprise/managed-scope
8. **Karpathy LLM Wiki (skill bundled)** — https://hermes-agent.nousresearch.com/docs/user-guide/skills/bundled/research/research-llm-wiki
9. **Andrej Karpathy — LLM Wiki Pattern (gist original)** — https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f