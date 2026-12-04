---
title: "Web Search & Extract no Hermes Agent: Inteligência Competitiva com SearXNG Self-Hosted e Custo Zero de API"
date: "2026-12-01"
lastmod: "2026-12-01"
summary: "Como montar uma esteira de pesquisa de mercado e monitoramento competitivo 24/7 no Hermes Agent sem pagar por volume de buscas. Veja como combinar SearXNG em Docker na sua VPS com provedores de extração, aproveitar o anel keyless automático e economizar créditos com cache compartilhado e coalescência de subagentes."
tags: ["Agentes de IA", "Hermes Agent", "SearXNG", "Web Search", "Docker", "VPS", "Negócios"]
keywords: ["SearXNG Hermes Agent", "web_search web_extract Hermes", "pesquisa de mercado IA custo zero", "Docker SearXNG VPS", "inteligência competitiva agentes IA", "cache web agentes IA"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/web-search-searxng-inteligencia-competitiva-custo-zero-hermes-padrao-novo-20261202.jpg"
draft: false
---

> **Em resumo:** No **Hermes Agent**, a busca e a leitura de páginas da web funcionam por meio de duas ferramentas nativas — `web_search` e `web_extract` — compatíveis com **11 provedores** diferentes, incluindo **SearXNG self-hosted em Docker** com custo zero de API e sem limites de requisição.[1] Ao separar o motor de busca (`web.search_backend: "searxng"`) do motor de extração (`web.extract_backend: "firecrawl"` ou `tavily`), você opera radares de mercado 24/7 na própria VPS com privacidade total, cache compartilhado entre subagentes e orçamento determinístico de contexto.[1][2]

Empresas que colocam agentes de IA para monitorar concorrentes, acompanhar preços, rastrear editais ou produzir briefings diários esbarram rápido em dois gargalos: **faturas crescentes de APIs de busca** e **alucinações causadas por leituras superficiais de páginas**.

Quando um agente depende apenas de resumos prontos ou de um único buscador comercial, cada rotina agendada no cron e cada subagente em paralelo multiplica os custos — e, pior, qualquer *rate limit* ou erro `403` derruba a operação da manhã. O **Hermes Agent** resolve isso separando a descoberta de links (`web_search`) da extração limpa em Markdown (`web_extract`), com roteamento por capacidade, anel de contingência sem chave (*keyless*) e suporte nativo ao **SearXNG** rodando em container Docker na sua infraestrutura.[1][2][3]

---

## Como funciona a arquitetura `web_search` + `web_extract`

Em vez de acoplar o agente a um único fornecedor, o Hermes trata busca e extração como capacidades independentes dentro do toolset `web`:[1][2][3]

```
                 Tarefa do Gestor / Cron Job / Subagente
                                    │
                                    ▼
                        ┌───────────────────────┐
                        │   tools/web_tools.py  │
                        └──────────┬────────────┘
                                   │
             ┌─────────────────────┴─────────────────────┐
             ▼                                           ▼
     [ web_search ]                              [ web_extract ]
  web.search_backend                          web.extract_backend
             │                                           │
             ▼                                           ▼
  SearXNG (Docker na VPS)                  Firecrawl / Tavily / Exa / Parallel
  70+ motores • R$ 0 / query               Markdown limpo • Orçamento 15k chars
             │                                           │
             └──────────────► Fallbacks ◄────────────────┘
                     Anel Keyless (Exa, Parallel,
                       Firecrawl, Keenable)
```

A ordem de prioridade para cada ferramenta segue uma hierarquia previsível no `~/.hermes/config.yaml`: primeiro a chave específica da capacidade (`web.search_backend` ou `web.extract_backend`), depois o fallback compartilhado (`web.backend`) e, por fim, a detecção automática pelas variáveis de ambiente no `.env`.[1]

### Os 11 provedores suportados no Hermes Agent

| Provedor | Variável no `.env` | `web_search` | `web_extract` | Nível gratuito / Custo |
|---|---|---|---|---|
| **Firecrawl** (padrão) | `FIRECRAWL_API_KEY` (ou `FIRECRAWL_API_URL`) | ✔ | ✔ | 500 créditos/mês ou self-hosted[1] |
| **SearXNG** | `SEARXNG_URL` | ✔ | — | **100% gratuito (self-hosted)**[1] |
| **Brave Search** | `BRAVE_SEARCH_API_KEY` | ✔ | — | 2.000 queries/mês[1] |
| **DDGS (DuckDuckGo)** | — (sem chave) | ✔ | — | Gratuito[1] |
| **Exa** | `EXA_API_KEY` (opcional) | ✔ | ✔ | Anel *keyless* ou 1.000/mês com chave[1] |
| **Parallel** | `PARALLEL_API_KEY` (opcional) | ✔ | ✔ | Anel *keyless* ou pago com chave[1] |
| **Tavily** | `TAVILY_API_KEY` (opcional) | ✔ | ✔ | *Keyless* opcional ou pago[1] |
| **Perplexity** | `PERPLEXITY_API_KEY` | ✔ | ✔ (trechos) | Pago por requisição (ou via Nous)[1] |
| **Keenable** | `KEENABLE_API_KEY` (opcional) | ✔ | ✔ | Anel *keyless* ou pago com chave[1] |
| **xAI (Grok)** | `XAI_API_KEY` / `xai-oauth` | ✔ | — | SuperGrok ou por token[1] |
| **OpenAI Native (Codex)** | `hermes auth add openai-codex` | ✔ | — | Assinatura ChatGPT/Codex[1] |

> **Atenção operacional para xAI e OpenAI Native:** diferentemente de índices tradicionais (SearXNG, Brave, Tavily, Exa), o modo `xai` gera resultados pelo próprio modelo na Responses API — o que significa que títulos, descrições e URLs passam por inferência do LLM e devem ser validados antes de serem acessados em fluxos críticos.[1] Já assinantes do **Nous Portal** podem rotear `web_search` e `web_extract` diretamente pelo **Tool Gateway** (`nous`) sem gerenciar chaves extras.[1][3]

---

## Anel Keyless e Resgate Automático (*One-Shot Rescue*)

Um diferencial pouco conhecido do Hermes é que uma instalação limpa — **sem nenhuma chave de API configurada** — já sai pesquisando e extraindo páginas da web.[1]

1. **Rotação *round-robin*:** sem credenciais, o Hermes distribui as chamadas entre as camadas públicas gratuitas de **Exa, Parallel, Firecrawl e Keenable**, usando apenas um ID de sessão aleatório por processo (sem identificadores do usuário).[1]
2. **Retentativa *multi-hop*:** se um provedor do anel retornar bloqueio (`401`, `402`, `403`) ou instabilidade (`5xx`), a chamada salta automaticamente para o próximo fornecedor disponível até obter resposta.[1]
3. **Resgate *one-shot* para backends pagos:** mesmo quando você configura um provedor pago (ou o Nous Tool Gateway), se a cota acabar ou o serviço oscilar, aquela chamada específica é resgatada pelo anel *keyless* sem alterar sua configuração fixa — na chamada seguinte, o Hermes volta a tentar seu provedor principal.[1] Caso sua política de compliance exija desativar esse fallback público, basta definir `web.keyless_fallback: false` ou `web.keyless_rescue: false`.[1]

---

## Passo a passo: SearXNG Self-Hosted em Docker na VPS

Instâncias públicas do SearXNG (listadas em `searx.space`) sofrem com limites de taxa, quedas frequentes e podem desativar a saída JSON sem aviso.[1] Para operações empresariais contínuas, rodar seu próprio container Docker na mesma VPS do Hermes leva cinco minutos e elimina qualquer custo por consulta.[1]

### 1. Suba o container com Docker Compose

Crie um diretório dedicado (`~/searxng`) e adicione o `docker-compose.yml`:[1]

```yaml
services:
  searxng:
    image: searxng/searxng:latest
    container_name: searxng
    ports:
      - "8888:8080"
    volumes:
      - ./searxng:/etc/searxng:rw
    environment:
      - SEARXNG_BASE_URL=http://localhost:8888/
    restart: unless-stopped
```

Inicie o serviço com `docker compose up -d`.[1]

### 2. Habilite a API JSON (obrigatório)

Por padrão, o SearXNG vem com o formato JSON desabilitado (retornando `403 Forbidden` para APIs).[1] Copie o `settings.yml` gerado, adicione `json` na lista de formatos e reinicie o container:[1]

```yaml
use_default_settings: true
server:
  secret_key: "sua-chave-secreta-aleatoria"
  image_proxy: true
search:
  formats:
    - html
    - json
```

Valide imediatamente pelo terminal que a instância responde em JSON:[1]

```bash
curl -s "http://localhost:8888/search?q=test&format=json"
```

### 3. Conecte no Hermes com divisão por capacidade

Adicione a URL local no `~/.hermes/.env` e configure a separação entre busca gratuita e extração de alta fidelidade no `~/.hermes/config.yaml`:[1]

```ini
# ~/.hermes/.env
SEARXNG_URL=http://localhost:8888
FIRECRAWL_API_KEY=fc-sua-chave-opcional
```

```yaml
# ~/.hermes/config.yaml
web:
  search_backend: "searxng"      # usado pelo web_search (custo zero, 70+ motores)
  extract_backend: "firecrawl"   # usado pelo web_extract (ou tavily / exa / parallel)
```

Execute `hermes setup` (ou `python -m tools.web_tools` em instalações via código-fonte) para confirmar o status `✅ Web Search & Extract (searxng)`.[1]

---

## Orçamento determinístico de extração: por que o Hermes não resume páginas com outro LLM

Muitos frameworks de agentes passam a página inteira por um modelo secundário para "resumir" o HTML antes de entregar ao agente principal. Esse atalho costuma apagar números de tabelas, preços exatos, datas e cláusulas contratuais.

O `web_extract` do Hermes adota um **orçamento determinístico de caracteres** sem sumarização por LLM:[1]

| Tamanho da página extraída | Comportamento do `web_extract` |
|---|---|
| **Até 15.000 caracteres** (padrão) | O Markdown limpo completo é entregue diretamente ao agente.[1] |
| **Acima de 15.000 caracteres** | Entrega janela **75% início + 25% fim** respeitando quebras de linha, com rodapé `[TRUNCATED]` apontando o arquivo completo salvo em disco e o comando exato de `read_file` para paginar o meio.[1] |
| **Acima de 2.000.000 caracteres** | O arquivo armazenado em disco é limitado a 2 MB.[1] |

Esse teto pode ser ajustado no `config.yaml` via `web.extract_char_limit` (entre 2.000 e 500.000) ou por chamada via argumento `char_limit`, protegido ainda por um timeout configurável (`web.extract_timeout: 120` segundos) para evitar que um site lento trave toda a execução.[1] Já para páginas altamente dependentes de JavaScript em que o Markdown vier vazio, o fluxo recomendado é acionar `browser_exec` via CDP sobre o DOM renderizado.[1]

---

## Cache compartilhado e coalescência de subagentes

Em operações multi-agente (como uma *Fábrica de Swarm* com cinco subagentes pesquisando o mesmo concorrente ou um cron job verificando fontes repetidas), o Hermes evita pagar duas vezes pela mesma informação:[1]

- **`web_search` em memória:** buscas equivalentes (ignorando maiúsculas e espaços extras) são reutilizadas no processo, com agrupamento de limites (`10`, `20`, `50`, `100`) para que pedidos como `limit=5` e `limit=8` compartilhem o mesmo cache.[1]
- **Coalescência simultânea:** se vários subagentes dispararem exatamente a mesma pesquisa no mesmo instante, apenas uma requisição vai ao provedor e todos compartilham o retorno.[1]
- **`web_extract` em disco (`~/.hermes/cache/web/`):** o texto extraído fica disponível entre CLI, Gateway, Cron e subagentes dentro da janela configurável (`web.cache_ttl_minutes: 20`, de 1 a 1.440 minutos).[1]
- **Exceções inteligentes:** endereços locais ou privados (`localhost`, `127.0.0.1`, `*.local`, `192.168.*`, `10.*`, `172.16-31.*`), URLs bloqueadas por `security.website_blocklist`, falhas e domínios listados em `web.cache_exempt_hosts` **nunca** são servidos do cache.[1]

---

## Extensibilidade para intranets e fontes proprietárias

Para empresas que precisam conectar o agente a um portal interno, repositório documental privado ou buscador comercial customizado, todos os provedores nativos do Hermes seguem a mesma arquitetura de plugins em `plugins/web/<nome>/`.[2] Ao estender a classe abstrata `WebSearchProvider` (`name`, `is_available()`, `supports_search()`, `supports_extract()`, `search()` e `extract()`, inclusive de forma assíncrona com `async def`), o novo conector aparece automaticamente no menu `hermes tools` com o mesmo contrato de resposta e cache.[2]

---

## Da teoria à operação previsível

Combinar **SearXNG em Docker** para busca ilimitada com **extração determinística**, **cache compartilhado** e **anel de contingência *keyless*** transforma pesquisa web de custo variável e frágil em infraestrutura estável para inteligência de mercado, compras e acompanhamento regulatório.[1][2]

Se você quer estruturar agentes de IA operando 24/7 em VPS com arquitetura profissional, controle de custos e casos reais de negócio, conheça a comunidade **Inteligência Agêntica** em [inteligenciaagentica.com.br](https://inteligenciaagentica.com.br).

## Sources

[1] https://hermes-agent.nousresearch.com/docs/user-guide/features/web-search — Web Search & Extract | Hermes Agent
[2] https://hermes-agent.nousresearch.com/docs/developer-guide/web-search-provider-plugin — Building a Web Search Provider Plugin | Hermes Agent
[3] https://hermes-agent.nousresearch.com/docs/user-guide/features/tools — Tools & Toolsets | Hermes Agent
