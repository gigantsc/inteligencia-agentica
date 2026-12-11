---
title: "Kanban Multi-Agente no Hermes Agent: Como Transformar Pedidos Soltos em uma Fila de Trabalho com Aprovação Humana e Histórico Auditável"
date: "2026-12-11"
lastmod: "2026-12-11"
summary: "O Hermes Agent tem um quadro Kanban nativo, com banco SQLite próprio e um dispatcher que distribui cartões entre agentes nomeados. Você cria a tarefa, define responsável e dependências; o agente executa, pede revisão ou bloqueia pedindo informação. Este guia mostra o modelo de dados, o ciclo de vida de uma tarefa, quando ele vale mais que o delegate_task e quando não vale a pena."
tags: ["Kanban", "Multi-Agente", "Orquestração", "Hermes Agent", "Automação Empresarial", "Operação 24/7"]
keywords: ["kanban hermes agent", "kanban multi-agente", "fila de trabalho agentes ia", "orquestração de agentes", "hermes kanban cli", "dispatcher agentes", "tarefas com aprovação humana"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/kanban-multi-agente-padrao-20261211.jpg"
draft: false
---

> **Em resumo:** O Hermes Agent tem um Kanban nativo — um quadro durável em SQLite (`~/.hermes/kanban.db`) compartilhado por todos os seus agentes, com um dispatcher que verifica a fila a cada 60 segundos e entrega cada cartão ao agente responsável. Diferente de uma conversa ou de um subagente descartável, a tarefa sobrevive a reinício de VPS, guarda histórico de cada tentativa e aceita interferência humana no meio do caminho. Você cria o cartão com critério de aceite, define dependências e o agente executa, pede revisão ou bloqueia pedindo informação. É a peça que falta entre "meu agente responde mensagens" e "minha operação tem uma fila de trabalho com dono, prazo e prova".

---

## O Trabalho que Mora na Cabeça do Dono e Desaparece no WhatsApp

Toda empresa pequena tem a mesma cena: o pedido chega por WhatsApp, é anotado num caderno ou numa planilha, alguém promete resolver, e três dias depois ninguém sabe se foi feito. O problema nunca foi falta de ferramenta de gestão — é que organizar a fila dá trabalho e não gera receita. Então a fila fica na cabeça de uma pessoa.

Agentes de IA mudam a equação porque executam trabalho de verdade, mas trazem um problema novo: onde essa execução mora? Numa conversa, você tem um assistente; num cron job, uma rotina. Em nenhum dos dois casos você tem uma **fila de trabalho**: algo que qualquer pessoa consulta, qualquer agente pega, e que sobrevive a uma queda de servidor sem perder o que estava no meio.

O Kanban do Hermes Agent é exatamente isso: um banco de dados com tabela de tarefas, um loop de despacho e agentes rodando como processos do sistema operacional.

---

## O Que É o Kanban Nativo (e o Que Ele Não É)

A definição curta: **um quadro de tarefas durável, compartilhado por todos os seus agentes, onde cada handoff é uma linha que qualquer agente ou pessoa pode ler e escrever**.

Três consequências práticas dessa arquitetura:

**Cada tarefa é uma linha, não uma mensagem.** Título, corpo, responsável, status e registro de todas as tentativas — inclusive qual modelo rodou e qual foi o resumo de entrega, persistidos em `~/.hermes/kanban.db` depois que o processo morre.

**Cada worker é um processo completo, com identidade própria.** O dispatcher executa `hermes -p <nome-do-agente>`: sobe o perfil daquele agente com a memória, as skills e o modelo configurado para ele.

**Cada transição é um evento auditável.** `promoted`, `claimed`, `heartbeat`, `completed`, `blocked`, `review_requested`, `changes_requested`, `gave_up`, `crashed`, `reclaimed`. Você responde "por que esse cartão está parado há dois dias" olhando o histórico, não perguntando para alguém.

Até agora, a automação séria no Hermes se dividia entre **cron** (faz tal coisa no horário X) e **delegate_task** (delega esta subtarefa e espera o resumo). O Kanban é a terceira primitiva: uma fila onde o trabalho espera por quem estiver livre. As diferenças técnicas entre as quatro abordagens mudam a decisão:

| Critério | Kanban nativo | `delegate_task` | Cron job | `KANBAN.md` (Orca) |
|---|---|---|---|---|
| **O que é** | Fila durável + máquina de estados | Chamada de ferramenta que roda subagentes dentro da sessão | Disparo por horário ou intervalo | Arquivo de texto com colunas, lido pelo agente de código |
| **Sobrevive a reinício?** | Sim — linha em SQLite | Não — morre com o processo | Sim, o agendamento; a execução não | Sim, o arquivo; o estado é implícito |
| **Identidade do executor** | Agente nomeado, com memória própria | Subagente anônimo | O perfil que disparou o job | O agente que está lendo o arquivo |
| **Intervenção humana no meio** | Comentar, desbloquear, aprovar revisão | Só steer/stop enquanto roda | Não há meio | Editando o arquivo à mão |
| **Auditoria** | Runs, eventos, logs por cartão | Transcrição da sessão do filho | Log do job | Histórico do Git, se versionado |
| **Quando usar** | Trabalho que cruza agentes, precisa de aprovação ou de rastro | Resultado pertence à conversa atual | Rotina periódica sem fila | Organização do trabalho de desenvolvimento |

A diferença que mais importa na prática é a linha "intervenção humana". Em um `delegate_task`, o subagente não consegue perguntar nada — e é por isso que ele falha silenciosamente em tarefas ambíguas. No Kanban, o worker tem um verbo explícito para dizer "não sei continuar": `kanban_block`.

---

## A Anatomia de um Cartão

Uma tarefa no board tem oito estados possíveis. Entender a máquina de estados é o que evita a confusão entre "aguardando" e "travado".

| Estado | Significado | Quem move |
|---|---|---|
| `triage` | Ideia crua; o decompositor pode quebrar em subtarefas | Você, o dashboard ou o decompositor |
| `todo` | Criada, mas esperando dependência ou responsável | Sistema (promoção de dependência) |
| `ready` | Atribuída e aguardando o dispatcher | Dispatcher |
| `running` | Um worker está executando agora | Dispatcher (claim atômico) |
| `blocked` | Worker parou e pediu ajuda | Worker ou circuit breaker |
| `review` | Implementação pronta, aguardando aprovação | Worker (`kanban_request_review`) |
| `done` | Concluída, com resumo e metadados de entrega | Worker ou revisor |
| `archived` | Fora do quadro ativo, mantida para histórico | Você ou `hermes kanban gc` |

Além do status, o cartão carrega três coisas que fazem a diferença:

**Dependências.** Uma linha em `task_links` registra "esta tarefa só começa quando aquela terminar". O dispatcher promove `todo → ready` automaticamente quando todos os pais estão `done`. Isso resolve o clássico "conferir o contrato" que precisa vir depois de "baixar o contrato" — sem você montar encadeamento manual de cron.

**Comentários.** São o protocolo de comunicação entre agentes e humanos. Quando um worker é respawnado, ele lê a thread inteira como contexto. É assim que a segunda tentativa sabe o que a primeira errou.

**Anexos.** PDFs, planilhas e imagens de até 25 MB por cartão, com o caminho absoluto entregue ao worker.

**Workspace.** `scratch` é temporário e apagado no fim da tarefa (bom para rascunho); `dir:<caminho absoluto>` preserva uma pasta compartilhada (vault, notas fiscais, diretório por cliente); `worktree` cria checkout Git isolado (bom para código). Escolher `scratch` para tarefa que precisa deixar arquivo é erro que só aparece quando o diretório já foi apagado.

---

## O Dispatcher, o Worker e a Aprovação Humana

O dispatcher é o gerente que não dorme. Ele roda **dentro do gateway**, a cada 60 segundos por padrão (`kanban.dispatch_interval_seconds`), e faz sempre a mesma sequência: recupera claims vencidos, recupera workers mortos, promove tarefas prontas, faz o claim atômico de uma tarefa e sobe o agente responsável como processo.

O detalhe que separa isso de um script caseiro é o tratamento de falha:

- **Claim morto** — worker que pegou a tarefa e sumiu é reclamado; se o processo ainda está vivo (um modelo lento pensando por 20 minutos), o claim é estendido em vez de morto.
- **Worker travado** — `task.max_runtime_seconds` impõe um teto de tempo de parede por execução, mesmo com processo vivo.
- **Falha repetida** — após `kanban.failure_limit` tentativas seguidas (padrão 2), o cartão é bloqueado com o último erro escrito nele, em vez de respawnar em loop. Um 401/403 do provedor, por sua vez, bloqueia na primeira ocorrência: não adianta reenviar contra credencial inválida.
- **Cartão órfão** — tarefa `ready` cujo responsável nunca aparece entra em `hermes kanban diagnostics` como `stranded_in_ready`, o que pega de uma vez nome digitado errado, agente apagado e worker externo fora do ar.

Do lado do worker, o ciclo é sempre o mesmo, e ele é injetado no prompt automaticamente — não há nada para instalar:

1. `kanban_show()` lê título, corpo, handoffs dos pais, tentativas anteriores e todos os comentários.
2. Executa o trabalho no workspace da tarefa, com as ferramentas normais.
3. `kanban_heartbeat(note="...")` sinaliza vida em operações longas (obrigatório pelo menos uma vez por hora se passar de uma hora).
4. Termina com **exatamente uma** chamada de encerramento: `kanban_complete` (feito), `kanban_request_review` (pronto para revisão) ou `kanban_block` (travado).

Se o processo morre sem chamar nenhuma das três, o kernel registra violação de protocolo e aplica retry limitado. Worker que apenas "para de responder" não passa por concluído — e essa é a diferença entre um agente que finge trabalhar e um que entrega.

### O handoff estruturado

`kanban_complete(summary=..., metadata={...})` separa duas coisas: o resumo legível por humano e o pacote legível por máquina. O `metadata` é o que o próximo agente lê para não refazer trabalho — arquivos alterados, verificações executadas, dependências, o que ficou em aberto.

Na prática, isso é o que permite a um cartão filho começar já sabendo as decisões do pai, sem você colar contexto à mão. E é o que torna o quadro auditável: cada run guarda o próprio `log_path`, o código de saída e o resumo.

### Aprovação sem babá

Aqui está o ponto que faz o Kanban servir para operação de empresa e não só para fábrica de software: **o agente tem como pedir ajuda em vez de inventar**.

`kanban_request_review` manda o cartão para `review` sem bloquear. Um revisor — agente ou humano — aprova com `kanban_complete`, devolve com `kanban_request_changes` (com motivo específico) ou escala com `kanban_block`. Quando `kanban.review_dispatch: false`, a revisão é 100% humana: o cartão fica em `review` até alguém aprovar no dashboard. É o "quatro olhos" obrigatório para aquelas tarefas que não podem sair sem assinatura.

`kanban_block` exige um motivo tipado, e o tipo muda o destino do cartão:

| Tipo de bloqueio | Quando usar | O que acontece |
|---|---|---|
| `dependency` | Falta o resultado de outra tarefa | Espera em `todo` e volta sozinho quando o pai termina |
| `needs_input` | Falta uma informação que só humano tem | Aparece para você resolver |
| `capability` | Falta ferramenta, acesso ou credencial | Aparece para você resolver |
| `transient` | Falha passageira de infraestrutura | Aparece para você resolver |

Bloqueios repetidos do mesmo tipo escalam automaticamente para `triage` — o sistema assume que a tarefa está mal formulada, não que o agente é incompetente. É uma decisão de design inteligente: em vez de insistir, o cartão volta para a mesa de quem o escreveu.

Para tarefas abertas, existe o modo `--goal`: em vez de uma tentativa única, o worker roda em loop com um juiz auxiliar avaliando, a cada turno, se o resultado já atende o critério de aceite escrito no corpo do cartão. Se o juiz concluir que a meta é impossível como está escrita, o cartão é bloqueado na hora — nunca marcado como concluído. O padrão é 20 turnos, ajustável com `--goal-max-turns`.

---

## Departamentos, Clientes e Idempotência

**Boards.** Cada board tem banco SQLite, diretório de workspaces e logs próprios, em `~/.hermes/kanban/boards/<slug>/`. Um por departamento, por projeto ou por cliente. O isolamento é físico: o worker de um board não enxerga tarefas de outro, porque o dispatcher fixa `HERMES_KANBAN_BOARD` no ambiente do processo.

**Tenants.** Um namespace mais leve dentro do mesmo board, útil quando uma mesma equipe de especialistas atende vários clientes. O isolamento aqui é por caminho de workspace e prefixo de memória — é filtro, não cerca. Boards são a fronteira dura; tenants são a organização.

**Chave de idempotência.** `--idempotency-key "fechamento-$(date -u +%Y-%m-%d)"` garante que chamadas repetidas da mesma automação devolvam o mesmo cartão em vez de criar duplicatas. Isso é o que permite ligar um webhook de formulário, de Stripe ou de sistema interno ao quadro sem acordar com 14 cópias da mesma tarefa.

E há a cola com o resto do Hermes: hooks de plugin disparam em `kanban_task_claimed`, `kanban_task_completed` e `kanban_task_blocked`, sempre depois do commit no banco. Na prática, você conecta o quadro ao Telegram: `hermes kanban notify-subscribe --platform telegram` avisa quando um cartão específico termina ou trava. É a diferença entre "vou olhar o painel" e "o painel me avisa".

---

## Onde o Kanban Não Serve (e Quanto Custa)

Uma seção de honestidade, porque comparativo sem ela é propaganda.

**Volume baixo não paga o pedágio.** Se você tem três tarefas por semana, um cron job e um chat resolvem. O Kanban acrescenta estados, eventos e um dispatcher — custo de complexidade que só se paga quando a fila é real.

**É single-host por design.** O banco é SQLite local. Rodar o mesmo `kanban.db` em várias máquinas é possível, mas nomes de agente são locais e todo home tem um agente `default`, o que gera colisão de claim sem `kanban.dispatch_profiles` por máquina. Para frota distribuída, a documentação aponta para multi-gateway com dispatcher único. E, como o dispatcher vive dentro do gateway, gateway parado significa cartões em `ready` parados: o quadro precisa de processo supervisionado, como qualquer serviço de produção.

**A qualidade do resultado é a qualidade do cartão.** Um cartão com corpo vago produz entrega vaga com resumo confiante — e o pior tipo de falha é a que passa por `done`. Critério de aceite explícito no corpo não é formalidade: é o contrato que o worker e o juiz do modo `--goal` vão usar para decidir se terminaram.

**Trabalho que pertence à conversa atual não deveria virar cartão.** Se a resposta precisa aparecer no chat que a pediu, `delegate_task` é mais direto e mais barato. O Kanban brilha quando o trabalho atravessa fronteiras — entre agentes, entre turnos, entre pessoas.

### Custo: orquestrador de fronteira, worker barato

Cada cartão é uma sessão completa de agente: system prompt, skills, ferramentas, várias chamadas de LLM. Ou seja, **consome muito mais token por tarefa do que uma mensagem de chatbot** — e a conta cresce com o número de cartões, não com o número de conversas.

A arquitetura recomendada é econômica de propósito: quem **decompõe** o trabalho roda em modelo de fronteira, porque escopar cartões exige julgamento; quem **executa** roda em modelo barato, porque o cartão já carrega meta, contexto e evidência. Onde a qualidade pesa, fixe o modelo só naquele cartão:

```bash
hermes kanban create "Revisar cláusula de rescisão" --assignee juridico \
    --model <modelo-forte> --provider <provedor>
```

O `--goal` também tem custo: um juiz auxiliar avalia a cada turno. Para tarefa barata e de uma tacada, ele não compensa — o retry do dispatcher já cobre falha transitória.

Em faixa: um cartão simples fica na casa de centavos; um cartão com 15 turnos de ferramentas pode ir de dezenas de centavos a alguns reais, conforme o modelo. Os valores mudam com provedor, câmbio e contexto — por isso a referência é faixa, nunca preço fechado. A conta que importa é a comparação com a hora de trabalho humano que a fila substitui.

---

## Como Começar em Uma Tarde

O caminho mínimo, na ordem em que funciona:

```bash
# 1. Inicializar o quadro (o primeiro comando já auto-inicializa)
hermes kanban init

# 2. Garantir que o gateway está de pé — é ele que hospeda o dispatcher
hermes gateway start

# 3. Criar o primeiro cartão, com critério de aceite no corpo
hermes kanban create "Conferir notas fiscais pendentes de novembro" \
    --assignee financeiro \
    --body "Aceite: cada nota conferida contra o XML, divergências listadas em planilha, nenhuma nota sem status." \
    --priority 2

# 4. Acompanhar
hermes kanban list
hermes kanban watch
hermes kanban stats
```

Três ajustes de configuração que valem a primeira hora:

```yaml
kanban:
  dispatch_in_gateway: true      # padrão: o dispatcher vive no gateway
  dispatch_interval_seconds: 60  # cadência de verificação da fila
  review_dispatch: false         # true = revisor agente; false = revisão humana
```

E uma escolha de desenho que muda tudo: **comece com um board e três agentes**. Um orquestrador que só decompõe, um executor e um revisor. Volume e especialização vêm depois — quadro com 12 agentes no primeiro dia é o jeito mais rápido de descobrir que metade dos nomes estava errada e as tarefas estão órfãs.

Se a operação precisa de aprovação humana, derive o quadro de um canal: o agente com o toolset `kanban` habilitado cria o cartão do Telegram, é inscrito na conclusão e devolve o resultado na mesma thread (`hermes -p <perfil> tools enable kanban --platform telegram`). O chat vira interface; o banco continua sendo a verdade.

---

## FAQ

**Kanban substitui o cron job?**
Não. São camadas diferentes: o cron dispara no horário e não tem fila; o Kanban tem fila e não tem horário. O padrão maduro é usar os dois — o cron cria o cartão, o Kanban garante que ele seja executado por alguém e com rastro.

**Preciso de vários perfis de agente para usar?**
Precisa de pelo menos um agente nomeado que exista de fato. Nome de responsável que não corresponde a um perfil instalado deixa o cartão órfão em `ready` — e o `hermes kanban diagnostics` mostra isso como `stranded_in_ready`.

**O agente pode concluir uma tarefa sem fazer nada?**
Pode tentar, e é por isso que o corpo do cartão importa. O handoff exige `summary`, o histórico guarda o log, e o modo `--goal` coloca um juiz avaliando cada turno contra o critério de aceite. Ainda assim, revisão humana em tarefas sensíveis não é opcional.

**Dá para rodar o mesmo quadro em duas VPS?**
É possível, com ressalvas: nomes de agente são locais e `default` colide por construção. A documentação recomenda `kanban.dispatch_profiles` por home ou multi-gateway com dispatcher único; para a maioria das empresas, um board por máquina é mais simples.

**O que acontece se a VPS reiniciar no meio de um cartão?**
O cartão fica em `running` com o claim vencendo. O dispatcher reclama o claim morto, o cartão volta para `ready` e uma nova tentativa começa. O progresso da execução anterior se perde; a tarefa e o histórico, não.

---

## Veredito

O Kanban nativo resolve um problema que nenhuma das outras primitivas do Hermes resolvia: **onde o trabalho espera**. Cron resolve o "quando"; `delegate_task` resolve o "quem faz agora"; o Kanban resolve o "quem faz quando puder, com prova de que fez".

Para uma operação pequena, o ganho imediato é parar de perder pedido. Para uma operação que já tem agentes rodando, o ganho maior é outro: transformar automação frágil — aquela que falha em silêncio e ninguém percebe — em fila com estado visível, bloqueio explícito e histórico consultável. Um agente que diz "não sei continuar" vale mais do que dez que respondem "concluído" sem ter feito nada.

A recomendação honesta é começar pequeno, com critério de aceite escrito: um board, três agentes, uma fila que doía de verdade. Se em duas semanas a fila estiver vazia no fim do dia, aí sim vale abrir boards por departamento e ligar revisão humana nas tarefas que mexem com dinheiro ou contrato.

Se você quer ver esse tipo de arquitetura sendo montada na prática — o que delegar, o que revisar, o que custa — é exatamente o que discutimos toda semana na comunidade Inteligência Agêntica, com encontros ao vivo, biblioteca de automações e suporte direto: **[entrar na comunidade](https://inteligenciaagentica.com.br/#oferta)**.

## Referências

- https://hermesagent.com/docs/user-guide/features/kanban
- https://hermesagent.com/docs/user-guide/features/kanban-tutorial
- https://hermesagent.com/docs/user-guide/features/kanban-worker-lanes
- https://hermesagent.com/docs/user-guide/features/kanban-multi-gateway
- https://hermesagent.com/docs/user-guide/features/goals
- https://hermesagent.com/docs/user-guide/features/hooks
- https://hermesagent.com/docs/user-guide/features/cron
- https://hermesagent.com/docs/user-guide/features/delegation
- https://github.com/NousResearch/hermes-agent
