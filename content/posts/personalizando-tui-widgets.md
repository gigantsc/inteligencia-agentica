---
title: "Hermes Agent na Área de Trabalho: Desktop Plugins, Widgets de TUI e a Arte de Customizar a Interface do Seu Agente"
date: "2026-12-09"
lastmod: "2026-12-09"
summary: "O Hermes Agent não se resume ao terminal. Ele aceita plugins de desktop que criam páginas na barra lateral, widgets de TUI que exibem métricas ao lado do chat e pets que reagem ao estado do agente. Este artigo mostra como instalar, configurar e usar essas camadas de personalização na sua VPS ou máquina local, com foco em quem gerencia agentes 24/7 para o negócio."
tags: ["Hermes Agent", "Desktop Plugin", "TUI Widget", "Interface", "Personalização", "Agentes de IA", "Automação Empresarial"]
keywords: ["hermes agent desktop plugin", "tui widget hermes agent", "personalizar interface hermes agent", "hermes desktop plugins catalogo", "widgets terminal agente ia"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/personalizando-tui-widgets-padrao-20261209.jpg"
draft: false
---

> **Em resumo:** O Hermes Agent roda na linha de comando, mas sua interface é muito mais do que um chat de texto. Com plugins de desktop você adiciona páginas na barra lateral do aplicativo — como um dashboard de GitHub ou um bloco de notas de pesquisa — e com widgets de TUI você exibe métricas de cota, uso de tokens e status do agente diretamente no terminal. Tudo isso funciona na sua VPS ou máquina local, sem depender de um frontend externo. Este artigo explica como instalar, configurar e usar essas camadas, com exemplos práticos para quem gerencia agentes 24/7 no negócio.

---

## Por Que a Interface Importa no Agente 24/7

Quem opera um agente de IA em produção passa boa parte do dia olhando para ele: lendo respostas, acompanhando tool calls, verificando se um cron job rodou ou checando o saldo de tokens. No modelo padrão do Hermes — terminal clássico ou TUI (Ink) — essa informação vem em blocos de texto misturados com a conversa. Funciona, mas não escala quando você tem vários agentes rodando rotinas diferentes ao mesmo tempo.

O Hermes Agent resolve isso oferecendo três camadas de interface que você pode configurar sozinho:

1. **Plugins de desktop** — adicionam páginas na barra lateral do aplicativo Hermes Desktop, com navegação própria, ações na barra de título e integração com o agente.
2. **Widgets de TUI** — painéis fixos no terminal que exibem métricas ao lado do chat (cota de provedor, uso de tokens, status de conexão).
3. **Pets (Petdex)** — mascotes animadas que reagem ao estado do agente (idle, pensando, executando ferramenta, erro) no CLI, TUI e desktop.

Nenhuma dessas camadas exige que você escreva frontend do zero. O Hermes disponibiliza um catálogo de plugins revisados e SHA-pinados, além de SDKs para quem quiser criar o seu próprio.

## O Que São Plugins de Desktop

Um plugin de desktop é um pacote que roda dentro do aplicativo Hermes Desktop (Electron). Ele tem duas partes opcionais:

- **Interface (`desktop/plugin.js`)** — define rotas, itens de navegação na barra lateral, ações na barra de título, comandos de paleta (Ctrl+K) e atalhos de teclado. Não usa `eval`, não faz monkey-patching e não acessa hosts de terceiros por conta própria.
- **Backend (`dashboard/plugin_api.py`)** — um router FastAPI que expõe rotas HTTP para o plugin, com acesso ao sistema de arquivos, credenciais do agente e ferramentas do Hermes.

A instalação segue um modelo de confiança: plugins do catálogo oficial são revisados por humanos e instalados em um commit SHA de 40 caracteres (pinado). Plugins de fontes externas (git ou pasta local) passam por um diálogo de revisão antes de serem ativados. Uma vez instalado, o plugin aparece na seção **Capabilities → Plugins** do desktop, onde você pode habilitar ou desabilitar.

> **Importante:** um plugin de desktop não é sandboxado. Ele roda com a mesma autoridade do aplicativo. Só instale plugins que você escreveu ou revisou. Para plugins de catálogo, a proteção é o modelo de confiança + allowlist de importação, não isolamento de processo.

Exemplos reais do catálogo:
- **git-tasks** — mostra issues e PRs do GitHub de todos os seus repositórios em uma visão tipo Orca Tasks, com botão para criar um git worktree e iniciar uma sessão do Hermes já no contexto da issue.
- **plan-usage** — coloca chips de uso de plano na barra de status: créditos do Nous Portal, janelas de uso do ChatGPT/Codex e Claude, e gasto mensal por API key.
- **hermes-chat-share** — exporta conversas do Hermes Desktop como PNG, HTML autônomo ou Markdown, selecionando exatamente os turns que você quer compartilhar.

## Widgets de TUI: Métricas ao Lado do Chat

O TUI (Terminal User Interface) do Hermes é lançado com `hermes --tui`. Diferente do CLI clássico, ele tem overlays modais, seleção com mouse e painéis ao vivo. Dentro desse ecossistema existem os **widgets de TUI** — componentes opcionais que você copia para a pasta `tui-widgets` do seu perfil e ativa por comando de barra.

Um exemplo prático é o **widget de quota**: um chip alinhado à direita, colorido pelo tema da skin, que mostra o percentual de uso da cota do provedor (Nous, OpenAI, Anthropic) com um seletor interativo de conta. Você instala o backend do plugin, copia o arquivo `.mjs` para `tui-widgets/`, inicia o TUI e usa comandos como `/quota-select` para escolher a conta e `/quota-panel` para mostrar ou esconder o chip.

Esse tipo de widget é útil para quem gerencia agentes em produção porque expõe, em tempo real, informações que antes exigiam sair do chat e consultar dashboards externos: quanto de token resta na janela atual, qual provedor está ativo e se há risco de parar no meio de uma rotina automatizada.

## Instalação Passo a Passo (VPS ou Local)

A seguir, o procedimento para adicionar um plugin de desktop e um widget de TUI no Hermes Agent. Os comandos valem para Windows, macOS e Linux, ajustando apenas os caminhos de pasta.

### 1. Verificar a versão do Hermes

Plugins de desktop exigem Hermes 0.23.0 ou superior. Confirme com:

```bash
hermes doctor
```

Se a versão estiver desatualizada, atualize antes de continuar. O instalador oficial faz o bootstrap do gerenciador de pacotes, Python, dependências e o launcher.

### 2. Instalar um plugin de desktop via catálogo

No Hermes Desktop, acesse **Capabilities → Plugins**. Procure o plugin que deseja (ex.: `plan-usage`, `git-tasks`, `hermes-chat-share`) e clique em **Install**. O sistema baixa a versão-pinada do catálogo, verifica a integridade pelo SHA e ativa o plugin.

Para instalar via CLI:

```bash
hermes plugins install plan-usage
hermes plugins enable plan-usage
```

Após a instalação, reinicie o Hermes Desktop para que o gateway carregue o backend do plugin.

### 3. Instalar um plugin de desktop de fonte externa

Se o plugin não está no catálogo (ex.: um plugin da comunidade ou desenvolvido por você), use **Install from Git** no desktop ou o comando:

```bash
hermes plugins install <usuario>/<repositorio>
```

Durante a instalação, marque a opção **Desktop UI** e, se disponível, preencha **Pin to commit** com o SHA de 40 caracteres para travar a versão. Isso evita que atualizações futuras quebrem a compatibilidade sem seu consentimento.

### 4. Instalar um widget de TUI

Widgets de TUI não vêm pelo catálogo de plugins. O procedimento é manual:

1. Instale o backend do plugin (se houver um, ex.: um plugin de quota que inclui `dashboard/plugin_api.py`).
2. Crie a pasta de widgets no seu perfil:

```bash
mkdir -p "$HOME/.hermes/tui-widgets"
```

3. Copie o arquivo do widget (ex.: `quota-panel.mjs`) para essa pasta.
4. Inicie o TUI:

```bash
hermes --tui
```

5. Use `/quota-select` para escolher a conta e `/quota-panel` para alternar a visibilidade do chip de cota.

## Onde Cada Camada Se Encaixa no Negócio

| Camada | Onde roda | Para que serve | Exemplo de uso no negócio |
|---|---|---|---|
| Plugin de desktop | Hermes Desktop (Electron) | Páginas na barra lateral, ações na barra de título | Acompanhar issues do GitHub sem sair do chat do Hermes |
| Widget de TUI | Terminal (TUI) | Métricas ao lado do chat | Ver cota de tokens e status do provedor durante uma rotina automatizada |
| Pet (Petdex) | CLI, TUI, desktop | Feedback visual do estado do agente | Saber se o agente está pensando, executando ou com erro, de olho |

> **Regra prática:** Se você opera o Hermes principalmente pelo terminal (VPS, SSH), os widgets de TUI são a camada mais relevante. Se você usa o Hermes Desktop no dia a dia (Windows ou Mac), os plugins de desktop agregam mais valor porque transformam o aplicativo em um verdadeiro centro de comando visual.

## Honestidade: Onde Outras Ferramentas Levam Vantagem

A personalização de interface do Hermes Agent é poderosa, mas não é gratuita em complexidade. Plugins de desktop exigem que você revise o código antes de instalar (não há sandbox), e widgets de TUI exigem instalação manual de arquivos — não há um "catálogo de widgets" com um clique como existe para plugins de desktop.

Por outro lado, ferramentas como **Open WebUI** ou **LibreChat** oferecem interfaces web prontas para qualquer agente OpenAI-compatível, com temas, pastas de chat e compartilhamento de conversas já integrados. Se o que você quer é apenas uma interface bonita para conversar com o Hermes via navegador, essas alternativas podem ser mais rápidas de colocar no ar do que montar plugins e widgets no Hermes.

O diferencial do Hermes não está na beleza da interface, mas na integração profunda: um plugin de desktop pode chamar ferramentas do agente, ler o estado da sessão e acionar rotinas de automação — algo que uma interface web genérica não faz sem programação adicional.

## Custos e Recursos

Plugins de desktop e widgets de TUI não têm custo de assinatura: rodam na sua máquina ou VPS, usando os recursos já alocados ao Hermes. O único custo indireto é o de memória RAM do aplicativo Desktop (Electron) e o pequeno overhead do backend FastAPI do plugin, se houver.

Não há cobrança por token adicional para usar plugins ou widgets. O que consome tokens é o uso do próprio agente (chamadas de ferramenta, geração de texto, etc.). Se você instala um widget de cota, ele apenas exibe informações que o Hermes já rastreia — não gera novas chamadas à API.

> **Ressalva padrão do curso:** agente consome mais token por tarefa que chatbot, porque executa ferramentas, mantém contexto de sessão e pode rodar loops autônomos. Planeje sua cota de provedor com isso em mente.

## Veredito

Plugins de desktop e widgets de TUI são camadas de interface opcionais, não obrigatórias. Para quem opera Hermes apenas por terminal em uma VPS, os widgets de TUI trazem visibilidade útil sobre cotas e status sem sair do chat. Para quem usa o Hermes Desktop como centro de operações, os plugins de desktop transformam o aplicativo em um painel de controle personalizável para o negócio.

A recomendação é começar pequeno: instale um plugin do catálogo (ex.: `plan-usage` para monitorar gastos) e avalie se a camada visual agrega valor à sua rotina antes de investir em plugins customizados ou widgets próprios.

---

## Referências

1. Hermes Desktop — https://hermesagent.com/docs/user-guide/desktop
2. Plugins de Desktop — https://hermesagent.com/marketplace/git-tasks
3. Plugin Catalog — https://hermesagent.com/docs/user-guide/features/plugin-catalog
4. TUI — https://hermesagent.com/docs/user-guide/tui
5. Pets (Petdex Mascots) — https://hermesagent.com/docs/user-guide/features/pets
6. Hermes Marketplace — https://hermesagent.com/marketplace

> **Participe da comunidade Inteligência Agêntica:** [inteligenciaagentica.com.br](https://inteligenciaagentica.com.br)
