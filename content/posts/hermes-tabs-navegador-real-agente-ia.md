---
title: "Hermes Tabs: Agent de IA Operando Seu Navegador Real com Permissões por Site"
date: "2026-12-02"
lastmod: "2026-12-02"
summary: "O hermes-tabs conecta o Hermes Agent ao seu navegador real (Chrome, Edge, Brave, Vivaldi) via extensão MV3 e relay MCP, permitindo que o agente clique, digite, role e leia páginas com suas credenciais — enquanto você assiste e pode parar tudo a qualquer momento."
tags: ["Agentes de IA", "Browser Use", "MCP", "Segurança", "Hermes OS", "Negócios"]
keywords: ["hermes-tabs", "browser extension", "hermes agent", "computer use", "MCP relay", "chrome debugger", "automacao navegador"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/hermes-tabs-navegador-real-agente-ia-padrao-novo-20261202.jpg"
draft: false
---

> **Em resumo:** O hermes-tabs é uma extensão MV3 para Chromium (Chrome, Edge, Brave, Vivaldi) desenvolvida pela comunidade, conectada ao Hermes Agent via relay MCP. Permite que o agente opere abas do seu navegador real — com seus logins, cookies e sessões — visivelmente, sob aprovação por site e com botão de Stop. É a camada de "computer use" definitiva para sites sem API ou atrás de login, sem precisar entregar credenciais ao LLM.

---

## O Problema: Agentes Ciegos Diante de Sites Reais

Todo empresário que automatizou um agente de IA esbarra no mesmo muro: os sistemas mais importantes da empresa não têm API. O sistema de课时 da contadora roda num portal web desatualizado. O ERP da fábrica só aceita interação via navegador. O CRM do time comercial exige login e MFA a cada acesso.

As soluções tradicionais de *browser use* têm trade-offs dolorosos:

- **Navegador isolado com perfil próprio:** o agente não vê suas sessões ativas, precisa fazer login do zero e não herda cookies de MFA.
- **Screenshot → LLM → ação:** lambatíssimo, caro, e propenso a erros de координации entre leitura e clique.
- **Conceder credenciais ao agente:** risco gravíssimo de exfiltração de dados, surtout com injeção de prompt em páginas externas.

O hermes-tabs resolve os três ao trabalhar *dentro* do seu navegador real — não um navegador separado, não screenshots, não credenciais compartilhadas.

---

## Arquitetura: Três Peças que Encapsulam a Confiança

```
┌─────────────────────────────────────────────────────────────────┐
│                    hermes-tabs Architecture                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   ┌──────────────────┐       ┌────────────────────────────┐     │
│   │   Chromium +      │       │     relay.py  (:8766)       │     │
│   │   extensão MV3    │──────▶│  WebSocket  │  /ext        │     │
│   │  (chrome.debugger)│       │  HTTP MCP   │  /mcp        │     │
│   │                   │◀──────│             │  /admin      │     │
│   └──────────────────┘       └─────────────┬──────────────┘     │
│                                              │                    │
│                                              │ MCP (streamable    │
│                                              │ HTTP, stateless)   │
│                                              ▼                    │
│                                     ┌──────────────────┐         │
│                                     │  Hermes Agent    │         │
│                                     │  (MCP client)    │         │
│                                     └──────────────────┘         │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Modelo de segurança:** a extensão abre a conexão *para fora* (WebSocket do navegador → relay). O relay então conversa com o agente via MCP. Isso significa que a máquina do navegador **não precisa ter nenhuma porta aberta** — nem o relay precisa estar acessível da internet para o navegador.

---

## Como Funciona: O Ciclo Completo

### 1. Instalação do Relay (Python 3.11+)

```bash
git clone https://github.com/ai-ag2026/hermes-tabs.git
cd hermes-tabs
uv sync

# Gerar token criptográfico forte
export HERMES_TABS_TOKEN="$(python3 -c 'import secrets; print(secrets.token_urlsafe(32))')"
echo "Token: $HERMES_TABS_TOKEN"

# Iniciar relay (escuta em 127.0.0.1:8766)
uv run python relay.py
```

O token é o único segredo. Sem ele, nem o agente nem a extensão podem se conectar ao relay.

### 2. Extensão no Navegador (Chrome, Edge, Brave, Vivaldi)

1. Abra `chrome://extensions` e ative **Modo do desenvolvedor**.
2. Escolha **Carregar expandido** e selecione a pasta `extension/` do repositório.
3. Abra as opções da extensão: cole o endereço do relay (`ws://127.0.0.1:8766/ext`) e o token, depois **Save and connect**.
4. O ícone na barra de ferramentas mostra um badge enquanto desconectado; uma vez conectado, o badge some.

> A extensão não está na Chrome Web Store porque a permissão `debugger` não é aceita lá — precisa ser carregada como extensão de desenvolvedor.

### 3. Conectar ao Hermes Agent

```bash
# config.yaml
mcp_servers:
  tabs:
    url: http://127.0.0.1:8766/mcp
    headers:
      Authorization: Bearer ${HERMES_TABS_TOKEN}
    transport: http
```

Reinicie o gateway:

```bash
hermes gateway restart
```

Pronto. O agente agora tem.tools chamadas `mcp__tabs__*` disponíveis.

---

## Ferramentas Disponíveis no Contexto do Navegador

| Ferramenta | Função |
|---|---|
| `tabs_context`, `tabs_create`, `tabs_close` | Listar abas compartilhadas, abrir e fechar abas do agente |
| `list_connected_browsers`, `select_browser` | Escolher qual navegador (desktop/laptop) controlar |
| `navigate` | Ir para URL, `back` / `forward` |
| `read_page` | Árvore de acessibilidade com `ref_N` — elementos clicáveis, texto, formulários |
| `find` | Encontrar elementos por texto (inglês e alemão) |
| `form_input` | Preencher campos, checkboxes, selects por `ref` (senhas desabilitadas por padrão) |
| `computer` | `left_click`, `right_click`, `double_click`, `hover`, `scroll`, `screenshot`, `type`, `key` |
| `get_page_text` | Texto da página, conteúdo principal preferido |
| `javascript` | Executar JS na página (estilo REPL, `await` funciona) |
| `read_console_messages`, `read_network_requests` | Logs do console e requisições de rede (credenciais em URLs censuradas) |
| `file_upload`, `upload_image` | Enviar arquivos ou screenshots para campos de upload |
| `resize_window` | Redimensionar janela |
| `gif_creator` | Gravar sessão como GIF animado |
| `browser_batch` | Agrupar várias chamadas em uma etapa |
| `handle_dialog` | Responder `alert` / `confirm` / `prompt` |

---

## Modelo de Permissões: Você no Controle Total

O hermes-tabs implementa segurança em camadas:

### Camada 1 — Permissão por Site

Ao tentar operar um site pela primeira vez, o agente **para e pergunta**:

> *"Posso clicar neste site?"*

Aparece um overlay visual com borda colorida, ponteiro do mouse animado, barra inferior com botão **Stop** e uma mensagem clara do que o agente pretende fazer. Você Approva, Recusa ou Para.

O Stop retira a permissão da aba, remove-a do grupo de abas do agente e desanexa o debugger. A página não pode simular um clique de aprovação — botões só reagem a cliques reais do mouse.

### Camada 2 — Níveis de Segurança

O plugin Hermes (desktop half) permite configurar quatro níveis:

| Nível | O que permite |
|---|---|
| `read` | Só ler páginas e texto |
| `standard` | Ler + navegar + clicar em links e botões |
| `extended` | Standard + preencher formulários |
| `full` | Tudo exceto senhas |

Além dos níveis globais, cada сайт individually pode ser Allowed, Blocked ou Asked.

### Camada 3 — Bloqueio de Hosts Próprios

```yaml
# ~/.hermes/.env
HERMES_TABS_OWN_HOSTS=localhost,127.0.0.1
```

Hosts da própria interface do agente nunca são operados via extensão — impedindo que o agente se conceda permissões através do navegador.

### Camada 4 — Proteções Técnicas

- **Proteção contra escrita de scripts:** em sites não-approved, requisições `POST` feitas por JavaScript (`fetch`, `XMLHttpRequest`) são bloqueadas até o próximo page load.
- **Senhases não-digitadas por padrão:** senhas só são aceitas se você explicitamente permitir campo a campo.
- **Nenhum CAPTCHAs:** sites que exigem CAPTCHA precisam ser resolvidos por você.
- **Overlays e notificações:** se uma página tenta remover o overlay, a extensão luta de volta (até um limite), notifica por desktop e avisa o agente até sair do site.

---

## Casos de Uso Empresariais Concretos

### 1. Preenchimento Automático de Contratos

O contador passa a noite preenchendo o mesmo formulário de imposto de renda de 47 clientes. O agente entra no portal com sua sessão, preenche os campos um a um e salva — ele assite cada ação, aprova os cliques finais.

### 2. Extração de Dados de Portais sem API

O portal de课时 do governo não tem API de consulta. O agente consulta cada CNPJ, captura a tela e extrai os dados via OCR ou leitura do HTML.

### 3. Monitoramento de Preços em Tempo Real

Um agente 24/7 na VPS consulta sites de concorrentes, extrai preços de produtos e gera planilha no Google Sheets — tudo via navegador real, sem precisar de browser headless.

### 4. Preenchimento de CRM a Partir de E-mails

Um agente monitora a caixa de entrada, detecta Leads novos, abre o CRM no navegador, cria o registro com os dados do e-mail e notifica o vendedor por Telegram.

---

## hermes-tabs vs. browser_exec vs. browser_cdp: Qual Usar?

| Critério | hermes-tabs | browser_exec | browser_cdp |
|---|---|---|---|
| Navegador | Seu navegador real (com seus logins) | Navegador isolado próprio do agente | Browser automatizado |
| Permissão visual por site | ✅ Sim, com Stop | ❌ Não | ❌ Não |
| Vê suas sessões ativas | ✅ Sim | ❌ Não | ❌ Não |
| Funciona com MFA | ✅ Sim (você faz login uma vez) | ❌ Não | ❌ Não |
| Requer extensão instalada | ✅ Sim | ❌ Não | ❌ Não |
| Para sites sem API ou login | ✅ Ideal | 🟡 Possível | 🟡 Possível |
| Custo por operação | Zero (local) | Zero (local) | Zero (local) |

**Recomendação:** Use hermes-tabs como camada primária para automações que exigem login; use `browser_exec` como fallback para páginas públicas onde você não quer instalar extensão.

---

## Instalação Rápida em 10 Minutos

```bash
# 1. Relay (máquina onde roda o Hermes)
cd ~
git clone https://github.com/ai-ag2026/hermes-tabs.git
cd hermes-tabs
uv sync

HERMES_TABS_TOKEN="$(python3 -c 'import secrets; print(secrets.token_urlsafe(32))')"
echo "Guarde este token: $HERMES_TABS_TOKEN"

uv run python relay.py &
sleep 2

# 2. Extensão (máquina com navegador Chrome/Edge)
# Abra chrome://extensions → Modo desenvolvedor → Carregar expandido → selecione extension/
# Abra opções da extensão → cole ws://127.0.0.1:8766/ext + o token

# 3. Hermes (máquina do relay)
# ~/.hermes/.env
echo HERMES_TABS_TOKEN="$HERMES_TABS_TOKEN" >> ~/.hermes/.env

# config.yaml
# mcp_servers:
#   tabs:
#     url: http://127.0.0.1:8766/mcp
#     headers:
#       Authorization: Bearer ${HERMES_TABS_TOKEN}
#     transport: http

hermes gateway restart
```

---

## Plugin Desktop (Opcional mas Recomendado)

O plugin adiciona configurações visuais ao desktop Hermes:

```bash
# 1. Copie os arquivos do plugin
cp -r hermes-tabs/hermes-plugin ~/.hermes/plugins/hermes-tabs/
cp -r hermes-tabs/desktop/plugin.js ~/.hermes/desktop-plugins/hermes-tabs/

# 2. Ative no config.yaml
# plugins:
#   enabled:
#     - hermes-tabs

# 3. Reinicie
hermes gateway restart
```

O plugin adiciona em **Settings → Plugins → Hermes in the Browser**:
- Seleção visual de qual navegador conectado controlar
- Master switch global
- Níveis de segurança configuráveis por interface
- Lista de sites permitidos e bloqueados
- Switch "Also block for Hermes' other web tools"

---

## Considerações de Segurança

- **Não coloque dados sensíveis em topics ntfy públicos.** Use ntfy.self-hosted ou token para topics privados.
- **O relay escuta em localhost por padrão.** Para rodar em rede, use proxy TLS.
- **O agente trabalha com seus logins.** Em abas compartilhadas ele pode fazer tudo que você pode — aprovações por site são obrigatórias.
- **Screenshots brevemente trazem a aba para frente** (navegadores não renderizam abas em background). A aba anterior volta ativa depois.
- **Gerenciador de senhas:** popups de autofill podem desanexar o debugger — a extensão reanexa automaticamente.

---

## Integração com Cron Jobs e Agentes 24/7

Um agente na VPS pode operar o navegador na sua máquina local via relay exposto na rede (com TLS). Isso abre o caso de uso mais poderoso:

> **Seu laptop desligado, seu agente na VPS automatizando seu navegador pessoal.**

Configure o relay com `--host 0.0.0.0` atrás de um proxy Nginx com TLS e exponha a URL segura. O agente na VPS se conecta ao relay e opera o Chrome do seu desktop — com você aprovando cada site antes da primeira ação.

---

Junte-se à comunidade **Inteligência Agêntica** para acompanhar os desenvolvimentos mais recentes em automação de agentes e browser use corporativo:

🔗 [https://inteligenciaagentica.com.br](https://inteligenciaagentica.com.br)
