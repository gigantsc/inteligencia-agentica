---
title: "Não é o Hermes, não é o OpenClaw: o problema é que você não sabe falar com a IA"
date: "2026-12-21"
lastmod: "2026-12-21"
summary: "Trocar de harness a cada frustração virou esporte. O agente não falha porque o encanamento é ruim, ele falha porque o modelo é pequeno para a tarefa, o contexto virou depósito de regras contraditórias e ninguém ajustou as instruções ao temperamento do LLM. Aqui está a anatomia real de um agente, os três erros que se repetem em toda migração e um checklist de três blocos para você decidir com técnica, não com ansiedade."
tags: ["agentes de IA", "harness", "Hermes Agent", "OpenClaw", "contexto", "MCP", "engenharia de prompt", "opinião"]
keywords: ["harness de agentes de IA", "trocar de harness", "agente de IA não funciona", "SOUL.md", "memory.md", "janela de contexto", "modelo pequeno agente de IA", "MCP agentes", "Hermes Agent", "OpenClaw"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/agente-nao-e-o-harness-padrao-20261221.jpg"
featured: false
draft: false
---

> **Em resumo:** Um harness é encanamento. Ele entrega contexto, ferramentas e memória para um modelo de IA que é quem pensa. Trocar de harness não conserta um modelo pequeno demais para a tarefa, um `SOUL.md` cheio de regras contraditórias, uma memória que virou depósito ou instruções escritas sem conhecer o temperamento da família de modelo que você usa. Na maioria dos casos, migrar só reinicia o ciclo com os mesmos vícios, agora com uma interface mais bonita. Antes de baixar outro agente, faça o diagnóstico em três blocos: cérebro, higiene de contexto e arquitetura. Trocar de ferramenta é decisão de engenharia, não de ansiedade.

---

## As três opções de título (e a escolhida)

Antes de qualquer coisa, o combinado: três títulos fortes, cada um com um ângulo diferente, e uma decisão explícita.

1. **"Não é o Hermes, não é o OpenClaw: o problema é que você não sabe falar com a IA"**
   Ângulo: frontal e didático. Nomeia os harnesses, tira a culpa do encanamento e aponta o dedo para a habilidade que falta. Melhor para busca, porque junta o nome das ferramentas com a dor real do leitor.
2. **"Você não trocou de agente, você trocou de desculpa"**
   Ângulo: curto, cirúrgico, ótimo para rede social. Provoca de imediato, mas sozinho não entrega a ideia central para quem chega de fora.
3. **"Toda sexta você migra de harness e na segunda o agente continua burro"**
   Ângulo: narrativo, descreve o ciclo em uma frase. Excelente para abrir conversa, menos eficiente para busca.

**Título escolhido: o primeiro.** Ele carrega o artigo inteiro na primeira linha e já entrega o diagnóstico, sem depender de contexto.

## Segunda, quarta, sexta

Segunda-feira você instala. O repositório é bonito, o README promete autonomia, a comunidade é animada, você configura em quarenta minutos e se sente o dono do futuro. Terça o agente acerta umas coisas e você já imagina a operação rodando sozinha.

Quarta ele erra feio. Repete uma instrução que você já tinha corrigido, ignora um arquivo importante, inventa um passo, esquece o padrão que você explicou três vezes. Você abre a conversa, olha aquilo e solta a frase: "esse agente é burro".

Quinta você pesquisa alternativas. Sexta migra. No domingo, no grupo, escreve que "essa ferramenta ainda não amadureceu". Na segunda seguinte, instala a próxima. Quatro dias, um ciclo completo, e zero minuto investido na pergunta que importa: o que eu deixei de ensinar?

Isso não é busca por ferramenta melhor. É fuga com disfarce técnico.

Pense em quem troca de carro todo mês. O carro anterior não prestava porque o banco ficava desconfortável, o novo tem banco elétrico, mas ninguém ajustou a posição. Depois o problema passou a ser o retrovisor, e o próximo carro virá com câmera. No fim do ano a pessoa passou por sete concessionárias, gastou uma fortuna e continua dirigindo mal, porque nunca aprendeu a ler o painel, regular o assento e olhar o espelho. Harness é carro. Instrução, contexto e critério de avaliação são a sua direção.

## O que é, de fato, um agente

Enquanto essa anatomia não estiver clara, toda discussão sobre harness é palpite. Um agente funcional tem cinco camadas. Só uma delas pensa.

| Camada | Onde ela mora | O que ela faz | Sintoma quando está ruim |
|---|---|---|---|
| **Cérebro** | Modelo de IA (LLM) escolhido na configuração | Interpreta, raciocina, decide a próxima ação | Não sustenta tarefa longa, erra passo intermediário, "esquece" regra |
| **Identidade** | System prompt, `SOUL.md`, arquivos de persona | Define quem o agente é, como fala, o que nunca faz | Tom genérico, desobediência, respostas que não parecem suas |
| **Memória e contexto do usuário** | `user.md`, `memory.md`, histórico, arquivos de projeto | Guarda quem você é, o que já foi decidido, o padrão da casa | Repete pergunta respondida, contradiz decisão anterior, começa do zero |
| **Braços e pernas** | Plugins, CLIs, servidores MCP, ferramentas | Executam de verdade: ler arquivo, chamar API, rodar comando, mover dado | Agente "planeja" mas não executa, ou executa no lugar errado |
| **Encanamento** | O harness (Hermes Agent, OpenClaw, Muse, OpenBot e afins) | Orquestra: monta o contexto, roteia ferramentas, controla o loop, injeta memória | Ferramenta não é chamada, contexto vem errado, loop trava, token queima à toa |

A **janela de contexto** é a mesa de trabalho do modelo. Ela tem tamanho fixo, e tudo o que o agente "sabe" naquele turno precisa caber ali: identidade, memória, histórico, descrição das ferramentas, o seu pedido e o resultado das ferramentas que já rodaram. Quem escolhe o que é colocado na mesa é o harness, mas quem lê a mesa é o modelo. Mesa entupida de coisa irrelevante significa menos espaço para o que importa, e aí o começo da conversa cai no chão. É por isso que "quanto mais contexto, melhor" é uma intuição errada e cara.

Repare no ponto central: o harness não pensa. Ele não decide que seu cliente é qualificado, não escolhe o tom da cobrança, não entende que aquele e-mail é urgente. Ele entrega ao modelo o contexto, as ferramentas e o formato de loop. A decisão sai do modelo, dentro do que você instruiu. Quando o resultado é ruim, a pergunta técnica correta não é "qual harness é melhor", é "o que chegou na frente do modelo e o que ele tinha capacidade de processar".

Uma analogia que resolve a discussão em cinco segundos: **trocar de panela não salva o cozinheiro.** Panela ruim atrapalha, panela boa ajuda, panela antiaderente é um alívio. Mas se o tempero está errado, o fogo está alto e o cozinheiro não sabe a ordem dos ingredientes, nenhuma panela no mundo transforma aquilo em jantar. Cozinha é o modelo, ingrediente é o contexto, tempero é a instrução, fogão é o harness. Quem cozinha é você.

### Do sintoma à camada certa

A tabela abaixo encurta a discussão de grupo. Localize o sintoma e olhe a camada indicada.

| O que você vê | Camada a investigar primeiro | Ação prática |
|---|---|---|
| Erra no meio de uma tarefa longa e "esquece" regra | Cérebro (modelo) | Rodar o mesmo prompt em um modelo de capacidade superior e comparar |
| Tom genérico, respostas que não parecem suas | Identidade (`SOUL.md`) | Reescrever a persona em regras curtas, sem contradição |
| Repete pergunta já respondida, começa do zero | Memória (`user.md`, `memory.md`) | Limpar decisão vencida e gravar o padrão da casa por escrito |
| Planeja mas não executa, ou executa no lugar errado | Ferramentas e MCP | Reduzir ferramentas conectadas e testar uma por vez |
| Contexto chega errado, loop trava, token queima | Harness (arquitetura) | Medir o que é injetado por turno antes de trocar de ferramenta |

## Os três erros que se repetem em toda migração

Se você reconhecer os três abaixo na sua operação, migrar de harness vai mudar apenas o cenário do erro.

### Erro 1: modelo pequeno carregando tarefa grande

Rodar modelo local é uma decisão legítima e tem seu valor. O problema começa quando a pessoa coloca um modelo compacto para executar uma tarefa que exige raciocínio em várias etapas, com cinquenta regras no prompt, quinze MCPs conectados e um objetivo que muda no meio do caminho.

Um modelo pequeno não vira grande porque você escreveu "pense com cuidado antes de responder". Ele vai falhar em algum ponto: escolher a ferramenta errada, perder a regra número trinta e sete, encerrar cedo, inventar um passo intermediário. Aí a pessoa atribui a falha ao harness, quando o gargalo está no cérebro que ela escolheu para economizar.

Regra prática: tarefa de uma etapa com saída previsível tolera modelo compacto. Tarefa com planejamento, ferramentas encadeadas e julgamento de prioridade pede modelo de capacidade superior. Simples assim, e sem promessa de mágica.

### Erro 2: contexto como depósito de contradições

Este é o mais comum e o mais invisível. O `SOUL.md` começa enxuto, com cinco regras boas. Depois você adiciona a regra do cliente novo. Depois a exceção de sexta-feira. Depois a correção de tom. Depois a instrução que você copiou de um vídeo. Depois o `memory.md` recebe uma decisão que contradiz o que está no prompt.

Em três meses o arquivo tem noventa linhas, três delas se anulam, e ninguém sabe qual vence. O agente não fica mais inteligente com mais texto: ele fica mais confuso. Instrução antiga compete com instrução nova, e a atenção do modelo se dilui ao longo de um contexto cada vez maior. Sintoma clássico: nas primeiras mensagens ele obedece, no meio da tarefa começa a escorregar.

Higiene de contexto é manutenção, não configuração de uma vez. Quem não revisa o que injeta está gerenciando um arquivo morto que fala com o cliente.

### Erro 3: ignorar o temperamento do modelo

Famílias de LLM não se comportam igual. Umas seguem instrução literal e precisam de objetivo explícito. Outras são mais expansivas e pedem limite de escopo. Umas respondem bem a exemplos de entrada e saída. Outras funcionam melhor com critério de aceite. Umas precisam de instrução de parada clara, senão continuam trabalhando depois do resultado pronto.

Quem migra de harness raramente migra de prompt. O mesmo bloco de instrução, escrito para o modelo anterior, é colado no novo, e o resultado piora. A conclusão vira "essa ferramenta é pior". Não é. É um motor diferente com a mesma injeção mal calibrada.

Ajustar temperamento é trabalho chato e barato: um exemplo bom de saída, um critério de quando parar, uma frase dizendo o formato esperado. Três linhas que resolvem o que vinte tentativas de migração não resolveram.

## Quando trocar de harness é decisão técnica de verdade

Aqui eu não vou fingir que harness é tudo igual. Existem gargalos reais em que migrar é engenharia, e quem faz isso está certo. Três exemplos legítimos:

- **Isolamento de memória por cliente ou por agente.** Se você atende vinte clientes e a memória de um vaza para o contexto de outro, isso é falha de arquitetura, não de prompt. Risco de confidencialidade não se resolve escrevendo "não misture os clientes" em maiúsculas.
- **Suporte insuficiente a MCP e roteamento de subagentes.** Se o seu fluxo precisa de ferramentas externas padronizadas ou de dividir trabalho entre agentes especialistas e o harness não oferece isso de forma estável, você bateu em um limite do encanamento.
- **Desperdício de token injetado a cada turno.** Quando cada mensagem carrega contexto irrelevante e o custo sobe sem ganho de qualidade, ou quando não há controle razoável do que entra no contexto, a arquitetura está cobrando imposto do seu bolso.

Fora desses casos, trocar de harness é reiniciar o ciclo com os mesmos vícios, em uma interface nova e com o mesmo `SOUL.md` desorganizado carregado nas costas. A ferramenta mudou. O operador, não.

## O checklist de três blocos

Responda com honestidade, sem se dar desconto. Marque o que for verdade hoje.

### A. Diagnóstico do Cérebro (Modelo de IA)

- [ ] O modelo que eu uso é compacto ou local e a minha tarefa exige planejamento em várias etapas com ferramentas encadeadas.
- [ ] Eu nunca comparei o mesmo prompt em dois modelos diferentes para saber onde está o limite.
- [ ] Meu prompt tem mais de trinta regras e eu espero que um modelo pequeno dê conta de todas.
- [ ] Eu não sei dizer, em uma frase, qual capacidade o meu modelo tem e qual ele não tem.
- [ ] Eu troquei de harness antes de trocar de modelo para testar a hipótese.

### B. Diagnóstico da Higiene de Contexto (.md, prompts e MCPs)

- [ ] Meu `SOUL.md`, `user.md` ou `memory.md` cresceu por acúmulo e nunca passou por uma revisão de contradições.
- [ ] Existem regras antigas no prompt que ninguém sabe se ainda valem.
- [ ] Tenho MCPs ou plugins conectados que não uso, só porque estavam no tutorial.
- [ ] O padrão do meu negócio (tom, formato, o que nunca fazer) está na minha cabeça e não escrito em lugar nenhum que o agente leia.
- [ ] Eu nunca testei o agente com um caso difícil de propósito, com critério claro de acerto.
- [ ] Quando ele erra, eu corrijo na conversa e não no arquivo, então o erro volta amanhã.

### C. Diagnóstico Real do Harness (Arquitetura)

- [ ] Preciso de isolamento de memória por cliente e o harness atual não entrega isso com segurança.
- [ ] Meu fluxo depende de MCP ou de roteamento entre subagentes e o suporte atual é instável ou inexistente.
- [ ] O contexto injetado a cada turno queima token sem ganho perceptível de qualidade.
- [ ] A ferramenta não tem mecanismo confiável de execução, permissão e registro do que foi feito.
- [ ] Eu consigo apontar, com nome e sintoma, a limitação arquitetural que me impede de avançar.

**Regra de decisão:** se você marcou X no bloco A ou B (qualquer item, um só já basta), feche a aba de download de outro agente e vá arrumar sua casa. Só o bloco C, com item nomeado e sintoma descrito, justifica migração.

## Pare de colecionar ícones

Você não tem um problema de ferramenta. Tem um problema de instrução, de contexto e de critério de avaliação. Ferramenta é a parte fácil, é a única que vem pronta no instalador. O resto é o que separa quem faz agente trabalhar de quem faz coleção de ícone na barra de tarefas.

Três ações para hoje, sem instalar nada:

1. Abra o seu arquivo de identidade e apague toda regra que você não consegue justificar em uma frase. Se não sabe justificar, não deve estar lá.
2. Escreva o padrão da sua casa em um lugar que o agente leia: tom, formato de saída, o que nunca fazer, quando parar.
3. Pegue a tarefa que mais falha e rode o mesmo pedido em dois modelos. Anote onde cada um quebra. Você acabou de trocar palpite por diagnóstico.

Quem faz isso para de migrar toda sexta e começa a entregar resultado. Quem não faz vai continuar culpando o encanamento, com uma pasta de downloads cheia de harness que nunca foram ensinados a trabalhar.

Se quiser encurtar esse caminho com método em vez de tentativa e erro, os conteúdos e cursos em [inteligenciaagentica.com.br](https://inteligenciaagentica.com.br/#oferta) existem exatamente para isso: ensinar a conversar com a IA, montar contexto limpo e avaliar resultado antes de trocar de ferramenta. Para aprofundar o que acontece quando o contexto cresce demais, leia também [por que o seu agente fica mais burro com compressão de contexto](/blog/por-que-agente-ia-fica-mais-burro-compressao-contexto-prompt-caching-hermes/) e, se a dúvida for o caminho de instalação, [agente de IA open source ou plataforma pronta](/blog/agente-de-ia-open-source-ou-plataforma-pronta/).

## FAQ

**Então harness não importa?** Importa, como encanamento importa. O que não se sustenta é a ordem que a maioria tenta: trocar o encanamento antes de verificar se o cérebro dá conta, se o contexto está limpo e se a instrução foi calibrada.

**Como sei se o gargalo é o modelo e não a ferramenta?** Rode a mesma tarefa, com o mesmo prompt, em dois modelos de capacidade diferente, no mesmo harness. Se o modelo maior resolve, o gargalo é o cérebro. Se os dois falham igual, o problema está na instrução ou no contexto.

**Trocar de harness nunca melhora nada?** Melhora quando existe limitação arquitetural nomeável: isolamento de memória entre clientes, suporte instável a MCP e subagentes, ou contexto que queima token sem ganho. Fora disso, você troca de cenário e mantém os vícios.

**Preciso de modelo caro para tudo?** Não. O caminho sensato é rotear: modelo compacto para tarefa de uma etapa com saída previsível, modelo de capacidade superior para planejamento e ferramentas encadeadas.

**Meu `SOUL.md` tem noventa linhas. Apago tudo?** Não é sobre tamanho, é sobre contradição. Revise regra por regra e mantenha só o que você justifica em uma frase.

**Quanto tempo leva o diagnóstico dos três blocos?** Uma tarde. Comparar dois modelos na tarefa que mais falha leva menos de uma hora, e revisar identidade e memória leva outra.

## Veredito

O vício de trocar de harness é caro porque parece trabalho técnico. Você instala, configura, testa, escreve no grupo, e sente que avançou. No fim do mês a operação está igual, com uma interface nova e o mesmo arquivo de identidade desorganizado.

A ordem certa é inversa da que a maioria segue: primeiro o cérebro, depois a higiene de contexto, por último a arquitetura. Modelo adequado à tarefa, contexto enxuto e sem contradição, instrução calibrada para o temperamento da família de modelo. Só quando essas três camadas estão em ordem é que uma limitação de harness aparece com nome e sintoma, e é aí que migrar deixa de ser fuga e passa a ser engenharia.

A regra final é simples: se você marcou qualquer item dos blocos A ou B do checklist, o download de outro agente não é a sua próxima ação. A sua próxima ação está dentro da sua própria pasta de configuração. Para percorrer esse caminho com método, [conheça a formação Inteligência Agêntica](https://inteligenciaagentica.com.br/#oferta).

## Referências

- Anthropic, Effective context engineering for AI agents: https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
- Anthropic, Building effective agents: https://www.anthropic.com/engineering/building-effective-agents
- Cognition, Don't Build Multi-Agents: https://cognition.ai/blog/dont-build-multi-agents
- Chroma Research, Context Rot: https://research.trychroma.com/context-rot
- Liu et al., Lost in the Middle: How Language Models Use Long Contexts (TACL): https://arxiv.org/abs/2307.03172
- Model Context Protocol, especificação: https://modelcontextprotocol.io/
- OpenAI, A practical guide to building agents: https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf
- Hermes Agent, Memory: https://hermesagent.com/docs/user-guide/features/memory
- Hermes Agent, Security: https://hermesagent.com/docs/user-guide/security
