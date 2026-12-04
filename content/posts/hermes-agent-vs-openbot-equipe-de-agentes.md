---
title: "Hermes Agent vs OpenBot: Equipe de Agentes ou Operação 24/7?"
date: "2026-12-02"
lastmod: "2026-12-02"
summary: "OpenBot e Hermes Agent defendem a mesma tese — uma equipe de agentes com papéis, workspace e handoff — mas resolvem problemas diferentes. Comparamos gatilho, persistência, licença e custo, e dizemos em que caso o aplicativo de desktop é a escolha mais sensata."
tags: ["Comparativo", "Hermes Agent", "OpenBot", "Agentes de IA"]
keywords: ["hermes agent vs openbot", "equipe de agentes de ia", "openbot equipe de agentes", "agente com handoff", "agente 24 7 em vps", "licenca polyform noncommercial", "automacao com agentes de ia", "openbot alternativa"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/hermes-agent-vs-openbot-equipe-de-agentes-padrao-novo-20261202.jpg"
featured: false
draft: false
---

> **Em resumo:**
> **OpenBot** e **Hermes Agent** partem da mesma tese: trabalho real pede uma equipe de agentes com papéis, workspace e handoff, não um chat único.
> A semelhança para aí. O OpenBot é um aplicativo de desktop com interface visual para operar essa equipe; o Hermes é um runtime que roda headless num servidor e aceita gatilhos de tempo, evento ou mensagem.
> O eixo da decisão é **gatilho e persistência**: quem começa a tarefa quando ninguém está olhando, e onde o estado fica entre uma execução e a próxima.
> A licença pesa: PolyForm Noncommercial libera uso pessoal e exige licença própria para uso comercial; MIT não faz essa distinção.
> Para uso pessoal, com aprovação visual e vários humanos no mesmo canal, o OpenBot é o caminho mais direto. Para operação 24/7 em VPS, com cron, webhooks e memória versionada, o Hermes é o encaixe natural.

---

## Duas equipes de agentes, dois eixos diferentes

**OpenBot** e **Hermes Agent** chegaram à mesma conclusão por caminhos distintos: um agente isolado resolve pouco; o que resolve trabalho é uma equipe com papéis, contexto compartilhado e handoff.

No OpenBot, essa equipe mora num aplicativo de desktop. Cada agente tem nome, instruções e workspace próprios; eles trocam mensagens, fazem handoff e compartilham arquivos, com interface para ver quem faz o quê.

No Hermes, a mesma ideia aparece como subagentes com contexto isolado, perfis por cliente ou projeto, delegação de subtarefas e memória em arquivo que sobrevive à sessão. Não há janela com o roster da equipe; há um runtime que executa, registra e entrega.

A diferença está no eixo do produto: **o que dispara o trabalho e onde o estado fica entre uma execução e a próxima**.

## O que o OpenBot acerta

O OpenBot trata a equipe como unidade de primeira classe, e isso produz ganhos concretos:

- **Orquestração visível.** Ver a troca de mensagens entre agentes reduz o custo de depurar um fluxo com várias etapas. Em terminal, o mesmo diagnóstico exige reconstruir a árvore de delegação a partir de logs.
- **Workflows com etapas e aprovação.** Um pipeline em que o humano aprova antes da próxima ação é nativo. Não é um recurso acessório: é o modelo de trabalho.
- **Multiplayer.** Humanos e agentes em canais compartilhados permitem que uma equipe pequena acompanhe e intervenha no mesmo fluxo, sem cada pessoa montar o próprio ambiente.
- **Fallback de provedor.** Quando o plano de um fornecedor estoura, a troca para um modelo reserva mantém workspace e conversa — evita parar a operação no meio do dia.
- **Dados na máquina.** Sem servidor intermediário, sem conta em nuvem de terceiro para o estado do time.

Some-se a distribuição em macOS, Windows, Linux e apps móveis. A barreira de entrada é baixa, e o produto é gratuito para uso pessoal sob a licença PolyForm Noncommercial.

## A diferença de eixo: gatilho e persistência

Um chatbot espera que alguém escreva. Uma equipe de desktop espera que alguém abra o aplicativo e atribua trabalho. O centro continua sendo a sessão conduzida por uma pessoa.

O Hermes parte de outro pressuposto: a tarefa pode começar sem ninguém na frente da tela. Os gatilhos são quatro:

1. **Tempo.** A rotina agendada roda no horário, verifica o resultado e entrega no canal escolhido.
2. **Evento.** Um webhook de pagamento, repositório ou CRM aciona o agente sem intervenção.
3. **Mensagem.** O mesmo agente, com a mesma memória, atende por Telegram, Discord, Slack, WhatsApp, Signal, Matrix ou e-mail.
4. **Loop supervisionado.** O agente reavalia um estado em intervalos e só interrompe quando algo sai do padrão.

Persistência é a outra metade. No Hermes, o estado não depende de uma janela aberta: memória declarativa em arquivo, histórico pesquisável e habilidades que descrevem procedimentos validados. É texto no disco, versionável em git e legível por outra pessoa. O serviço roda em background — numa VPS, sem interface gráfica, por SSH.

## Persistência na prática

| Dimensão | OpenBot | Hermes Agent |
| --- | --- | --- |
| Onde o time vive | Aplicativo de desktop, com dados na máquina | Serviço headless em máquina local ou VPS |
| Gatilho típico | Pessoa abre o app e atribui trabalho; workflow iniciado por humano | Cron, webhook, mensagem recebida, loop |
| Estado entre execuções | Workspace por agente e histórico de conversas | Memória em arquivo, sessões indexadas, habilidades |
| Aprovação humana | Nativa, em etapas de workflow | Confirmação de ação destrutiva e hooks; sem construtor visual |
| Colaboração | Multiplayer com humanos em canais compartilhados | Canais de mensageria por gateway, sem sala de equipe |
| Operação remota | App desktop, com oferta corporativa de servidores mantidos pelo fornecedor | SSH, systemd/Docker, sem dependência de GUI |
| Licença | PolyForm Noncommercial para uso pessoal | MIT |

O OpenBot organiza a **interação** da equipe; o Hermes organiza a **execução** ao longo do tempo, inclusive sem ninguém para iniciar.

## Licença: o detalhe que decide uso comercial

Aqui existe uma diferença que costuma passar batido e pode custar caro depois.

O OpenBot é distribuído sob **PolyForm Noncommercial**: uso gratuito para fins pessoais e não comerciais — estudo, projetos próprios, uso doméstico. Qualquer finalidade comercial exige licença própria, negociada com o fornecedor. E "comercial" não é só vender o produto: prestar serviço a cliente com o agente, ou usá-lo na operação de uma empresa que fatura, entra nessa definição. Nesse caso, o custo do software deixa de ser zero.

O Hermes é **MIT**: uso comercial, modificação, redistribuição e venda são permitidos, sem royalties e sem autorização prévia. A contrapartida é a habitual — sem garantia, e a responsabilidade operacional é sua.

Nenhuma das duas escolhas é errada: são modelos de negócio distintos. Mas mudam o cálculo de quem presta serviço. Um freelancer que entrega trabalho a clientes com o OpenBot não está no caso gratuito — e deve orçar a licença antes de padronizar o fluxo.

## Custo: assinatura de terceiro ou token mais VPS

O OpenBot roda sobre planos que o usuário já paga: Codex/ChatGPT, Claude Code, Gemini, Grok, Cursor, Cline, OpenCode, agentes via ACP, endpoint compatível com OpenAI e modelos locais por Ollama ou LM Studio. O custo marginal de começar pode ser zero se você já mantém uma dessas assinaturas — mas o uso fica sujeito aos limites do plano, e o fallback pode significar outro plano ou um modelo mais fraco.

O Hermes não depende de assinatura de terceiro. O software é zero; o gasto vem de inferência por token e de infraestrutura.

| Item | OpenBot | Hermes Agent |
| --- | --- | --- |
| Software | Gratuito para uso pessoal; licença comercial à parte | US$ 0 (MIT) |
| Inferência | Assinatura já contratada, dentro dos limites do plano | Token por uso; na casa de US$ 5 a 20 por mês no dia a dia |
| Infraestrutura | Seu computador ou servidor | VPS modesta, na faixa de US$ 5 a 12 por mês, ou máquina local |
| Custo ao começar | Zero, se você já assina um dos provedores suportados | Variável desde o primeiro dia |
| Previsibilidade | Alta, enquanto o plano cobrir o uso | Média; depende de volume e de modelo escolhido |

A ressalva vale para os dois: **agente consome mais token por tarefa do que chatbot**. Prompt de sistema, esquema de ferramentas, memória e histórico ocupam contexto em cada chamada. A conta só fecha quando a alternativa é você executando a tarefa.

## Onde o OpenBot ganha

O OpenBot ganha em pontos que importam:

- **Aprovação visual é recurso técnico, não estético.** Um workflow com revisão humana reduz risco de ação destrutiva sem exigir hooks ou políticas próprias.
- **Depuração de equipe é mais barata.** Quando três agentes discordam, ver a conversa em tela custa menos tempo do que reconstruir a delegação por log.
- **Multiplayer resolve coordenação.** Para uma agência pequena, humanos e agentes no mesmo canal é um modelo que o Hermes não replica com a mesma naturalidade.
- **Não há servidor para administrar.** Atualização, backup e disponibilidade ficam na máquina que você já usa. Para quem não quer operar Linux, isso é decisivo.
- **O custo inicial é menor.** Licença pessoal gratuita mais uma assinatura que você já paga é a combinação mais barata para experimentar uma equipe de agentes.

O motivo econômico é direto: o OpenBot transfere o custo para uma assinatura existente e cobra pela licença comercial; o Hermes transfere para token e tempo de operação.

## Quando cada caminho faz sentido

| Se o seu caso é… | Caminho |
| --- | --- |
| Equipe pequena revisando fluxos com agentes em tela | OpenBot |
| Aprovação humana obrigatória antes de cada etapa | OpenBot |
| Uso pessoal, com assinatura já paga | OpenBot |
| Relatório diário entregue no Telegram às 7h | Hermes Agent |
| Agente que reage a webhook de pagamento ou deploy | Hermes Agent |
| Vários clientes com memória e perfil isolados | Hermes Agent |
| Operação sem interface gráfica, por SSH, em VPS | Hermes Agent |
| Uso comercial sem negociar licença de software | Hermes Agent |

## Perguntas frequentes

**O OpenBot é gratuito para uso comercial?**
Não. A PolyForm Noncommercial cobre uso pessoal e não comercial. Uso comercial exige licença própria, negociada com o fornecedor. Se você fatura usando o agente, esse custo entra no orçamento.

**Dá para rodar o OpenBot num servidor sem interface gráfica?**
O produto é um aplicativo de desktop, e a operação gira em torno dele. Existe oferta corporativa com servidores mantidos pelo fornecedor, que resolve parte do limite. Se o requisito é serviço headless por SSH, o Hermes é o encaixe mais direto.

**Qual dos dois gasta menos token?**
Depende do arranjo. O OpenBot reaproveita uma assinatura, então o gasto visível pode ser zero até o limite do plano. O Hermes cobra por token, mas permite modelo econômico ou local. Em ambos, agente gasta mais por tarefa do que chatbot.

**Posso usar os dois ao mesmo tempo?**
Pode, mas evite manter dois cérebros. O risco é memória e procedimentos divergindo entre ambientes. Eleja um como fonte de verdade — normalmente o que executa a operação — e use o outro como bancada.

**Preciso de VPS para usar o Hermes?**
Não para testar. Para operação 24/7, sim: um serviço que acorda às 7h e responde no Telegram não deve depender do seu notebook ligado. Uma VPS pequena resolve, na faixa de uma assinatura modesta.

## Veredito

O OpenBot ganha quando o trabalho precisa ser **visto e aprovado por pessoas**: equipe pequena, fluxo com etapas, uso pessoal sobre assinatura já paga. O motivo é técnico e econômico — orquestração nativa e custo marginal baixo.

O Hermes é a melhor escolha quando o trabalho precisa **acontecer sem ninguém abrir um aplicativo**: cron, webhook, mensageria, subagentes isolados, memória em arquivo versionável, operação headless em VPS e licença MIT para uso comercial sem negociação.

A pergunta que decide não é qual tem mais recursos. É: **quem inicia a tarefa às 3h da manhã, e onde o estado dela estará quando você acordar?** Se a resposta envolve uma pessoa abrindo o app, o OpenBot é mais confortável. Se envolve um relógio, o Hermes.

### Comece pela comunidade, não pelo tutorial solto

Montar uma equipe de agentes sozinho é o caminho mais longo e mais caro. Na **Comunidade Inteligência Agêntica** você encontra encontros ao vivo toda semana, a biblioteca de automações prontas e suporte de quem já opera agentes em produção.

Não é curso gravado: é operação acompanhada, com gente resolvendo o mesmo tipo de problema que você.

**→ [Entrar na comunidade Inteligência Agêntica](https://inteligenciaagentica.com.br/#oferta)**
