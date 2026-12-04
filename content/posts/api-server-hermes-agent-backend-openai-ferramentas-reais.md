---
title: "API Server do Hermes Agent: Conecte Open WebUI e Sistemas Internos a um Agente com Ferramentas Reais"
date: "2026-11-29"
lastmod: "2026-11-29"
summary: "O API Server nativo do Hermes Agent expõe um endpoint HTTP compatível com a API da OpenAI na porta 8642, permitindo conectar Open WebUI, LibreChat, LobeChat ou sistemas internos da empresa a um agente completo com terminal, arquivos, busca web, memória e skills."
tags: ["Agentes de IA", "API Server", "Open WebUI", "Hermes Agent", "Integração", "Negócios"]
keywords: ["API Server Hermes Agent", "OpenAI compatible agent backend", "Open WebUI Hermes Agent", "integrar agente IA ERP CRM", "Idempotency-Key agentes IA"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/api-server-hermes-agent-backend-openai-ferramentas-reais-padrao-novo-20261202.jpg"
draft: false
---

> **Em resumo:** O **API Server** do Hermes Agent (`API_SERVER_ENABLED=true`, porta padrão `8642`) transforma o agente em um backend HTTP compatível com o padrão OpenAI (`/v1/chat/completions`, `/v1/responses` e `/v1/models`), além de oferecer rotas próprias para execuções duráveis (`/v1/runs`) e gestão de sessões (`/api/sessions/*`).[1] Diferente de um proxy de texto comum, cada requisição aciona o runtime completo do `AIAgent` no servidor — com terminal, arquivos, busca web, memória persistente e *skills* — permitindo plugar interfaces como Open WebUI, LobeChat, LibreChat ou portais internos da empresa sem reescrever o frontend.[1][2]

Empresários e gestores de tecnologia frequentemente esbarram em um dilema ao levar IA para a equipe: ou obrigam colaboradores não técnicos a usar o terminal, ou adotam uma interface web amigável (como Open WebUI ou um portal interno) que funciona apenas como um chat passivo, sem acesso a arquivos, bancos de dados ou automações reais.[1][2]

O **API Server** embutido no `hermes gateway` resolve essa desconexão pela raiz.[1] Em vez de construir uma interface do zero ou abrir mão das ferramentas do agente, você aponta qualquer cliente compatível com a OpenAI para `http://127.0.0.1:8642/v1` — e o frontend passa a conversar com um funcionário digital completo.[1]

---

## Como o API Server funciona (Runtime de Agente vs. Proxy de LLM)

A diferença arquitetural mais importante do API Server do Hermes é que ele **não é um simples repassador de prompts para um LLM**.[2] Para cada requisição autenticada, o servidor instancia ou retoma um `AIAgent` completo no host onde o gateway está rodando.[1][2]

Isso significa que, quando um colaborador envia uma pergunta pelo Open WebUI ou quando seu sistema interno dispara uma chamada HTTP, ferramentas como terminal, leitura/escrita de arquivos, navegador, busca web e servidores MCP são executadas **no ambiente seguro do servidor Hermes** (por exemplo, sua VPS), retornando ao frontend a resposta final já consolidada — com indicadores de progresso de ferramentas em tempo real via *Server-Sent Events* (SSE).[1][2]

```
+-----------------------------------------------------------------------+
|               FRONTENDS & SISTEMAS DA EMPRESA (CLIENTES)              |
|  Open WebUI (126k★)  |  LibreChat / LobeChat  |  ERP / CRM / Python   |
+-----------------------------------+-----------------------------------+
                                    |
          HTTP + Bearer Auth (API_SERVER_KEY) / Idempotency-Key
                                    v
+-----------------------------------------------------------------------+
|            HERMES API SERVER (hermes gateway — Porta 8642)            |
|  • /v1/chat/completions  (Stateless / OpenAI clássico + SSE tools)    |
|  • /v1/responses         (Estado no servidor via previous_response_id)|
|  • /v1/runs              (Execução durável, /stop, /approval, /events)|
|  • /api/sessions/*       (Histórico, fork e stream REST)              |
|  • /api/jobs/*           (CRUD e disparo de cron jobs via API)        |
+-----------------------------------+-----------------------------------+
                                    |
                                    v
+-----------------------------------------------------------------------+
|                   RUNTIME AIAgent NO HOST / VPS                       |
|  Memória Persistente  |  Skills  |  Terminal  |  MCPs  |  Subagentes  |
+-----------------------------------------------------------------------+
```

Além disso, quando o frontend envia um `system` prompt (em Chat Completions) ou o campo `instructions` (na Responses API), o Hermes **empilha essas regras sobre o seu prompt de sistema principal**, preservando integralmente todas as *skills*, memórias e ferramentas do agente.[1]

---

## Três formas de integração: Chat Completions, Responses e Runs API

O API Server atende desde interfaces prontas de mercado até orquestradores corporativos críticos por meio de três famílias de endpoints:[1]

| Endpoint / Família | Estilo de Uso | Melhor Cenário Empresarial | Diferencial Técnico |
|---|---|---|---|
| **`POST /v1/chat/completions`** | Padrão clássico da OpenAI (cliente envia histórico) | Conectar **Open WebUI**, **LobeChat**, **LibreChat**, **AnythingLLM** ou **NextChat** em minutos | Emite eventos `hermes.tool.progress` no SSE e suporta raciocínio em `reasoning_content`[1] |
| **`POST /v1/responses`** | OpenAI Responses API (estado gerenciado no servidor) | Aplicações que não querem reenviar todo o histórico a cada turno | Encadeamento via `previous_response_id` ou parâmetro `conversation` nomeado[1] |
| **`POST /v1/runs`** | API assíncrona durável orientada a eventos | Portais internos, automações longas e dashboards com reconexão | Retorna `run_id`, aceita `Idempotency-Key`, suporta `/stop`, `/approval` e `/clarify`[1] |
| **`/api/sessions/*` e `/api/jobs/*`** | Controle REST completo de sessões e agendamentos | Painéis administrativos próprios da empresa | Listar/ramificar sessões (`/fork`), pausar ou disparar cron jobs remotamente[1] |
| **`GET /v1/capabilities`** | Descoberta automática de recursos | Sistemas externos que precisam checar suporte antes de agir | Informa flags de streaming, aprovação humana, raciocínio e endpoints ativos[1] |

Na release estável **v0.23.5**, o ecossistema do gateway também recebeu compactação automática em segundo plano para chats ociosos em todas as rotas e aprimoramentos no controle de sessões e plugins, reforçando a estabilidade para integrações contínuas.[3]

---

## Governança corporativa: Idempotência, Concorrência e Aprovação Humana

Colocar um agente com acesso a terminal e APIs atrás de uma interface HTTP exige salvaguardas de produção.[1] O API Server do Hermes traz quatro controles nativos pensados para operação real:

1. **Prevenção de execução duplicada (`Idempotency-Key`):** Em redes instáveis ou retentativas automáticas de clientes, enviar o cabeçalho `Idempotency-Key` faz o Hermes reservar a operação antes de executá-la.[1] Uma retentativa idêntica retorna o mesmo resultado (inclusive após reinício do gateway), enquanto tentar reutilizar a mesma chave com um *payload* diferente é bloqueado com HTTP `409` (`idempotency_key_conflict`).[1]
2. **Controle de carga (`max_concurrent_runs`):** O servidor limita quantas execuções simultâneas podem rodar (padrão **10**).[1] Ao atingir o teto, novas requisições recebem HTTP `429` (`Too many concurrent runs`), protegendo CPU, memória e orçamento da empresa.[1]
3. **Aprovação humana via API (`/v1/runs/{run_id}/approval`):** Se uma ferramenta sensível exigir autorização ou consentimento de confiança MCP (`trust: untrusted`), a execução pausa em `waiting_for_approval` e aguarda a decisão explícita do operador antes de prosseguir.[1]
4. **Isolamento estrito de sessões:** Clientes da API não podem sequestrar ou interferir em sessões ativas do CLI, TUI, Desktop ou Telegram — tentativas de vincular uma sessão de outra superfície são recusadas com HTTP `409` (`permission_denied`).[1]

---

## Passo a passo: conectando o Open WebUI em menos de 5 minutos

O [Open WebUI](https://github.com/open-webui/open-webui) (mais de 126 mil estrelas no GitHub) é uma das interfaces auto-hospedadas mais populares para equipes.[2] Veja como conectá-lo ao Hermes Agent na mesma máquina ou VPS:[2]

### 1. Ative o API Server e defina a chave de autenticação
No terminal da VPS ou máquina onde o Hermes roda, habilite o servidor e configure a `API_SERVER_KEY` (obrigatória em qualquer implantação, inclusive em `127.0.0.1`):[1][2]

```bash
hermes config set API_SERVER_ENABLED true
hermes config set API_SERVER_KEY "sua-chave-secreta-forte"
hermes gateway stop && hermes gateway
```

Quando o gateway subir, você verá a confirmação `[API Server] API server listening on http://127.0.0.1:8642`.[1][2]

### 2. Valide o endpoint antes de abrir o frontend
Confirme se o servidor está respondendo e autenticando corretamente:[2]

```bash
curl -s http://127.0.0.1:8642/health
curl -s -H "Authorization: Bearer sua-chave-secreta-forte" http://127.0.0.1:8642/v1/models
```

O segundo comando deve listar o modelo `hermes-agent` (ou o nome do perfil ativo).[1][2]

### 3. Suba o Open WebUI apontando para o Hermes
Com Docker, basta apontar `OPENAI_API_BASE_URL` para a porta `8642` (usando `host.docker.internal` no Docker Desktop ou `--add-host=host.docker.internal:host-gateway` no Linux):[2]

```bash
docker run -d -p 3000:8080 \
  -e OPENAI_API_BASE_URL=http://host.docker.internal:8642/v1 \
  -e OPENAI_API_KEY="sua-chave-secreta-forte" \
  -e ENABLE_OLLAMA_API=false \
  --add-host=host.docker.internal:host-gateway \
  -v open-webui:/app/backend/data \
  --name open-webui \
  --restart always \
  ghcr.io/open-webui/open-webui:main
```

Acesse `http://localhost:3000`, crie sua conta de administrador e selecione `hermes-agent` no menu de modelos.[2] Como o Open WebUI conversa com o Hermes de servidor para servidor, não é necessário abrir CORS no navegador (`API_SERVER_CORS_ORIGINS` só é usado quando um frontend web chama a porta `8642` diretamente do browser).[1][2]

---

## Escala por departamento: Multi-Usuário com Perfis e Proxy Mode

Quando a empresa cresce e precisa dar a cada colaborador ou setor um agente próprio — com memória, *skills* e permissões separadas — você não precisa contratar uma VPS por pessoa.[1][2]

Com **Hermes Profiles**, cada perfil cria seu próprio ambiente isolado e sobe em uma porta dedicada (ou sob rotas `/p/<profile>/v1/...` no modo multiplexado, onde cada perfil exige sua própria `API_SERVER_KEY` e rejeita a chave do perfil padrão):[1][2]

```bash
hermes profile create financeiro
hermes profile create comercial
```

Ao configurar `API_SERVER_PORT=8650` no `.env` do perfil `financeiro` e `8651` no perfil `comercial`, basta cadastrar ambas as URLs no painel administrativo do Open WebUI.[2] O seletor exibirá `financeiro` e `comercial` como agentes distintos, permitindo restringir o acesso por grupo de usuários.[2]

Para arquiteturas ainda mais segmentadas, o API Server também funciona como destino do **Gateway Proxy Mode** (`GATEWAY_PROXY_URL`): um container isolado dedicado a um canal específico (como Matrix E2EE) pode encaminhar todas as mensagens com segurança para o agente central rodando no host.[1]

---

## Limitações conhecidas que o gestor deve observar

Antes de colocar em produção, vale considerar três limites documentados do API Server:[1]

- **Retenção de respostas encadeadas:** O armazenamento em SQLite para `previous_response_id` mantém até 100 respostas recentes por padrão (política LRU).[1]
- **Anexos via API:** Imagens embutidas (`image_url` ou `data:image/...`) são suportadas em `/v1/chat/completions` e `/v1/responses`, mas upload direto de arquivos genéricos (`file`, `input_file`, `file_id`) retorna erro `400 unsupported_content_type` — para fluxos com documentos, o ideal é o agente ler arquivos do workspace ou integrações dedicadas.[1]
- **Seleção dinâmica de modelo por requisição:** Por segurança, clientes OpenAI genéricos que enviam nomes fixos como `gpt-4o` sem especificar `provider` têm esse campo ignorado (usando o modelo padrão do gateway), a menos que você habilite explicitamente `gateway.platforms.api_server.direct_model_requests: true` ou envie `provider` + `model` juntos.[1]

---

## Conclusão: a interface muda, o cérebro operacional permanece

Com o **API Server** do Hermes Agent, sua empresa não fica refém de um único chat ou de uma interface proprietária cara.[1] Você pode oferecer aos colaboradores a experiência familiar do Open WebUI, conectar seu ERP via Python SDK (`OpenAI(base_url="http://localhost:8642/v1")`) e manter toda a inteligência, memória e governança centralizadas em um único runtime auditável.[1][2]

Quer dominar a arquitetura completa de agentes em produção para reduzir custos operacionais e escalar sua empresa com segurança? Conheça a comunidade **Inteligência Agêntica** em [https://inteligenciaagentica.com.br](https://inteligenciaagentica.com.br).

## Sources

[1] https://hermes-agent.nousresearch.com/docs/user-guide/features/api-server — API Server | Hermes Agent
[2] https://hermes-agent.nousresearch.com/docs/user-guide/messaging/open-webui — Open WebUI Integration | Hermes Agent
[3] https://github.com/NousResearch/hermes-agent/releases/tag/v0.23.5 — Hermes Agent v0.23.5 Release Notes
