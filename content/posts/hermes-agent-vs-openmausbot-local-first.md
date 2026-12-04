---
title: "Hermes Agent vs OpenMausBot: Local-First é Suficiente?"
date: "2026-12-02"
lastmod: "2026-12-02"
summary: "OpenMausBot e Hermes Agent são local-first, open source e rodam na sua máquina — mas um é um app de chat com agentes, o outro é um runtime de operação. Comparamos o que cada um cobre, a dependência dos CLIs de terceiros, licença e custo."
tags: ["Comparativo", "Hermes Agent", "OpenMausBot", "Local-First"]
keywords: ["hermes agent vs openmausbot", "openmausbot local first", "agente local open source", "openmausbot apache 2.0", "agente que roda no desktop", "agente 24 7 headless", "alternativa openmausbot", "agente com cron e webhook"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/hermes-agent-vs-openmausbot-local-first-padrao-novo-20261202.jpg"
featured: false
draft: false
---

> **Em resumo:**
> **OpenMausBot** e **Hermes Agent** compartilham a promessa local-first: dados na sua máquina, código aberto, sem intermediário obrigatório.
> O OpenMausBot é um aplicativo de desktop que transforma agentes em contatos de chat, rodando sobre os CLIs que você já tem instalados e as assinaturas que já paga.
> O Hermes é um runtime de operação: roda headless, aceita cron, webhook e mensagem, e mantém memória e habilidades em arquivo versionável.
> "Local-first" não significa a mesma coisa nos dois: num, é o app; no outro, é a máquina onde o serviço vive.
> Para uso pessoal e conversa com vários bots, o OpenMausBot é mais simples. Para operação que precisa acontecer sem o desktop ligado, o Hermes.

---

## Dois produtos local-first, duas definições

"Local-first" virou etiqueta de marketing, e vale desmontar antes de comparar. Nos dois produtos, o dado fica na sua máquina por padrão. O que muda é **o que a máquina precisa estar fazendo** para o agente existir.

O **OpenMausBot** é um aplicativo de desktop, open source sob Apache 2.0, que apresenta agentes como contatos de chat. Cada bot tem personalidade, modelo, memória de conversa e um computador próprio. Os bots rodam sobre os CLIs já instalados na máquina — `claude`, `codex`, `grok` — usando os logins e assinaturas existentes, sem proxy no meio. As transcrições, chaves e eventos ficam em `~/.openmausbot`.

O **Hermes Agent** é um runtime. Ele pode rodar no seu notebook ou numa VPS, mas o desenho é de serviço: loop de ferramentas, memória em arquivo, agendador, gateways de mensagem, subagentes e perfis. A interface principal é o terminal e os canais, não uma lista de contatos.

Os dois são locais; só um é operável sem alguém na frente da tela.

## O que o OpenMausBot faz bem

O acerto do OpenMausBot é reduzir o agente a uma metáfora que qualquer pessoa entende: um contato na lista. Você abre a conversa, escreve, e o bot responde com a personalidade e a memória definidas. Não há orquestração para configurar.

O produto entrega:

- **Atrito baixo para começar.** `npx openmausbot` ou um binário, com harness server embutido. Sem VPS, sem Docker, sem chave de API para colar.
- **Roster de bots.** Vários agentes convivendo, cada um com seu modelo e sua memória — útil para separar contextos de trabalho, estudo e projetos pessoais.
- **Reaproveitamento de assinatura.** Se você já paga Claude Code, Codex ou Grok, o custo marginal de rodar um bot é próximo de zero, dentro dos limites do plano.
- **Dados sob seu controle.** Transcrições, chaves e eventos em `~/.openmausbot`, sem conta em nuvem de terceiro para o estado das conversas.
- **Apps companheiros.** macOS, Windows, Ubuntu e apps iOS/Android para conversar de outro dispositivo.

Para uso pessoal, é uma combinação difícil de bater: instalação curta e custo apoiado na assinatura existente.

## O que "local-first" cobre — e o que fica de fora

| Dimensão | OpenMausBot | Hermes Agent |
| --- | --- | --- |
| Onde o estado fica | `~/.openmausbot`, na máquina | Diretório do perfil, na máquina ou VPS |
| O que executa o agente | CLIs de terceiros já instalados | Runtime próprio, com provedores configurados |
| Funciona com o desktop desligado | Não é o desenho; o app e o harness precisam estar ativos | Sim, como serviço headless |
| Gatilho | Conversa no app | Cron, webhook, mensagem, loop |
| Memória | Histórico por bot | Arquivos declarativos, sessões pesquisáveis, habilidades |
| Isolamento | Bots separados | Perfis e subagentes com contexto próprio |
| Licença | Apache 2.0 | MIT |

A linha mais importante é a terceira. Nos dois casos o dado é local; no OpenMausBot, a **operação** também depende do aplicativo em execução. No Hermes, o dado pode estar numa VPS e o serviço continua de pé sem interface gráfica.

## O que roda fora do desktop

A diferença aparece quando a tarefa vira rotina. No Hermes, quatro mecanismos existem justamente para isso:

1. **Gateways de mensageria.** O mesmo agente, com a mesma memória, atende por Telegram, Discord, Slack, WhatsApp, Signal, Matrix ou e-mail. O chat deixa de ser uma janela e passa a ser um canal.
2. **Agendador.** Uma rotina roda às 7h, verifica o resultado e entrega onde você escolher. Não depende de você lembrar de abrir o app.
3. **Webhooks.** Um evento de pagamento, deploy ou formulário aciona o agente sem intervenção humana.
4. **Subagentes e perfis.** Delegar uma subtarefa com contexto isolado, ou separar clientes com memória própria, sem misturar histórico.

Nada disso é impossível de construir em volta do OpenMausBot — ele tem harness embutido e é open source. Mas não é o eixo do produto: você escreveria a camada de operação por fora de um app cujo centro é a conversa. É viável, apenas mais longo.

## Dependência dos CLIs de terceiros

O OpenMausBot não fala com provedores de modelo: ele fala com os CLIs que você instalou. Essa é a fonte da simplicidade e também o seu maior risco estrutural.

O lado bom é considerável: você herda autenticação, ferramentas e limites da assinatura sem configurar nada. Não há chave de API nem proxy para manter. O CLI resolve sessão, permissões e execução.

O lado ruim é que o produto depende de binários que não controla. Quando o CLI muda uma flag, um formato de saída ou o login, o wrapper precisa acompanhar. Quando o fornecedor aperta os limites do plano ou muda os termos, o bot sente. E cada bot fica restrito ao que o CLI da vez oferece.

O Hermes segue o caminho oposto: runtime próprio, com adaptadores para vários provedores e suporte a modelo local por Ollama ou LM Studio. Você configura chave, escolhe modelo e define fallback. Em troca, assume a configuração e a manutenção dessa camada. É mais trabalho e mais controle — a troca clássica.

## Licença: Apache 2.0 e MIT lado a lado

As duas licenças são permissivas, e não há vencedor moral aqui.

**Apache 2.0** permite uso comercial, modificação, distribuição e venda. Exige preservar avisos de licença e alterações, e concede explicitamente licença de patente dos contribuidores — proteção relevante para empresas que temem disputa de propriedade intelectual. Não concede direitos sobre marcas.

**MIT** é mais curta: permite uso, cópia, modificação e venda, com o aviso de copyright preservado, e vem sem garantia. Não trata de patentes de forma explícita.

Para o usuário individual, a diferença é próxima de zero. Para o jurídico de uma empresa, a cláusula de patente do Apache 2.0 pode ser um detalhe a favor; para quem quer o texto mais simples possível, MIT resolve. Nenhuma das duas restringe uso comercial, e nenhuma das duas obriga a abrir o seu código.

## Custo: assinatura reaproveitada ou token mais VPS

| Item | OpenMausBot | Hermes Agent |
| --- | --- | --- |
| Software | US$ 0 (Apache 2.0) | US$ 0 (MIT) |
| Modelo | Assinatura já contratada, dentro dos limites do plano | Token por uso; na casa de US$ 5 a 20 por mês no dia a dia |
| Infraestrutura | Seu computador | VPS na faixa de US$ 5 a 12 por mês, ou máquina local |
| Custo para começar | Zero, se você já assina um CLI suportado | Variável desde o primeiro dia |
| Previsibilidade | Alta, enquanto o plano cobrir o uso | Média |
| Custo de operação | Manter o desktop ligado | Administrar o serviço |

O OpenMausBot tem a proposta econômica mais simples: nenhuma conta nova. O custo é a assinatura que você já paga, e o limite é o dela. Para uso pessoal moderado, costuma ser suficiente.

O Hermes troca previsibilidade por controle. O token é uma linha de custo variável, mas você escolhe o modelo e pode usar um local para tarefas sensíveis. A ressalva vale para os dois: **agente consome mais token por tarefa do que chatbot**, porque carrega prompt de sistema, ferramentas, memória e histórico em cada chamada. No OpenMausBot, esse consumo está dentro do plano; no Hermes, aparece na fatura.

## Onde o OpenMausBot ganha

- **A interface mais simples.** Agente como contato de chat é um modelo mental que não exige manual. O Hermes exige entender terminal, gateway e configuração.
- **Roster pronto.** Vários bots com personalidades e memórias separadas, sem montar perfis e diretórios.
- **Reaproveita assinatura existente.** Custo marginal perto de zero para quem já paga um CLI, com autenticação herdada.
- **Instalação curta.** `npx openmausbot` ou binário, com harness embutido. Não há VPS para provisionar.
- **Local por padrão.** Transcrições e chaves em `~/.openmausbot`, sem conta de nuvem para o estado.

Em casos concretos:

| Se o seu caso é… | Caminho |
| --- | --- |
| Conversar com vários bots no desktop | OpenMausBot |
| Uso pessoal, assinatura já paga | OpenMausBot |
| Prototipar personalidades e memórias rápido | OpenMausBot |
| Rotina diária que roda sem o desktop ligado | Hermes Agent |
| Atendimento por Telegram ou WhatsApp | Hermes Agent |
| Vários clientes com memória isolada | Hermes Agent |
| Operação em VPS, por SSH | Hermes Agent |

O motivo técnico é a redução de superfície: menos peças para configurar, menos decisões de arquitetura, menos lugares onde quebrar. O motivo econômico é a assinatura reaproveitada. Para quem quer um agente pessoal e não uma operação, é a escolha mais racional.

## Perguntas frequentes

**O OpenMausBot é gratuito?**
Sim, o software é Apache 2.0. O custo é a assinatura dos CLIs que ele usa — Claude Code, Codex, Grok — e os limites de cada plano. Não há cobrança de licença pelo app.

**Preciso deixar o computador ligado?**
Para o app e o harness funcionarem, sim. O desenho é de aplicativo de desktop com apps companheiros, não de serviço headless. Se a rotina precisa rodar com a máquina desligada, o Hermes é o encaixe.

**Onde ficam as transcrições e as chaves?**
Em `~/.openmausbot`, na sua máquina. É a proposta local-first do produto: sem conta de nuvem intermediando o estado das conversas.

**Apache 2.0 é melhor que MIT?**
Não necessariamente. As duas são permissivas e permitem uso comercial. Apache 2.0 inclui concessão explícita de patente e exige preservar avisos; MIT é mais curta e silenciosa sobre patentes. Para uso individual, a diferença é irrelevante.

**Qual dos dois é melhor para operação 24/7?**
O Hermes. Ele foi desenhado para rodar como serviço, com cron, webhook, gateways e memória em arquivo. O OpenMausBot é excelente na conversa, mas depende do aplicativo em execução.

## Veredito

O OpenMausBot é a resposta certa para **uso pessoal com simplicidade**: agentes como contatos, vários bots, assinatura reaproveitada, instalação curta e dados em casa. É local-first no sentido mais confortável da expressão — tudo no desktop, nada para administrar.

O Hermes é a resposta certa para **operação**: serviço headless, gatilhos por tempo e evento, canais de mensageria, subagentes e perfis, memória versionável em arquivo. É local-first no sentido de soberania: a máquina é sua, mesmo quando é uma VPS.

A pergunta que decide: **o seu agente precisa existir quando o aplicativo está fechado?** Se a resposta é não, o OpenMausBot entrega mais com menos. Se é sim, o Hermes foi feito para isso.

### Comece pela comunidade, não pelo tutorial solto

A diferença entre um bot que conversa e uma operação que roda sozinha está nos detalhes que ninguém documenta: persistência, credenciais, custo de token, o que fazer quando o serviço cai. Na **Comunidade Inteligência Agêntica** você encontra encontros ao vivo toda semana, a biblioteca de automações prontas e suporte de quem já opera agentes em produção.

Não é curso gravado: é operação acompanhada, com gente resolvendo o mesmo tipo de problema que você.

**→ [Entrar na comunidade Inteligência Agêntica](https://inteligenciaagentica.com.br/#oferta)**