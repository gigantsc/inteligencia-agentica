---
title: "x_search no Hermes Agent: como o agente escuta o X (Twitter) e transforma conversa em oportunidade"
date: "2026-12-30"
lastmod: "2026-12-30"
summary: "O x_search liga o Hermes ao índice do X (Twitter) pela API de Responses da xAI: o Grok faz a busca no servidor e devolve uma resposta sintetizada com citações dos posts originais. Este guia mostra quando usar x_search em vez de busca web, a diferença para o xurl (que escreve), as duas portas de credencial (assinatura SuperGrok/Premium+ ou chave XAI_API_KEY), o campo degraded que separa resultado com prova de resposta inventada, os seis filtros de pesquisa, a configuração no config.yaml e três rotinas de escuta que fazem sentido numa pequena empresa."
tags: ["Hermes Agent", "X Search", "X (Twitter)", "Inteligência Competitiva", "Operação"]
keywords: ["hermes x_search", "monitorar twitter com agente de ia", "xai grok oauth", "x premium plus agente", "escuta social com ia", "monitorar concorrentes no x", "xurl hermes", "citação de post x", "agente de ia twitter", "x_search degraded"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/x-search-hermes-monitorar-x-twitter-padrao-20261230.jpg"
featured: false
draft: false
---

> **Em resumo:** o `x_search` é a ferramenta que dá ao seu agente o índice do X (Twitter): ele busca posts, perfis e threads e devolve uma resposta sintetizada pelo Grok com **citações para os posts originais**. Serve para ver o que está sendo dito **agora** sobre sua marca, seu concorrente ou o problema que você resolve — coisa que a busca web normal não entrega. Ele é somente leitura: não posta, não responde, não manda DM (isso é o `xurl`, com outra credencial e outras regras). E tem uma armadilha que todo gestor precisa conhecer: quando os filtros não acham nada, a resposta pode vir marcada como `degraded: true` — texto bem escrito, sem fonte nenhuma. Este guia mostra como configurar, como ler o resultado e como não confundir as duas coisas.

---

## O Que Muda Quando a Empresa Escuta o X

Existe uma diferença prática entre "o que está escrito sobre a minha empresa" e "o que está sendo conversado sobre a minha empresa". A busca web tradicional varre páginas — artigos, blogs, sites institucionais, matérias. O X é conversa ao vivo: reclamação que ainda não virou matéria, gente pedindo indicação de fornecedor, concorrente fazendo anúncio, cliente elogiando (ou detonando) um atendimento nas últimas duas horas.[1]

A documentação oficial do Hermes é explícita sobre isso: use `x_search` quando você quer especificamente **discussão atual, reações ou afirmações no X**, e continue usando `web_search` e `web_extract` para páginas em geral.[1] São ferramentas complementares, não concorrentes.

Para quem opera uma pequena ou média empresa, isso se traduz em três perguntas que antes dependiam de alguém com o celular na mão: quem está reclamando publicamente do meu setor? quem está pedindo exatamente o que eu vendo? e o que o concorrente está prometendo esta semana? O `x_search` não responde essas perguntas por mágica — ele devolve material com link para você conferir. A diferença é que passa a ser possível perguntar isso **de forma recorrente e auditável**, em vez de depender de sorte no feed.

## O Que É o `x_search` (e o Que Ele Não É)

Tecnicamente, o `x_search` não é um raspador de posts. Ele é uma chamada à API de Responses da xAI (`https://api.x.ai/v1/responses`), onde o **próprio Grok executa a busca do lado do servidor** e devolve uma resposta sintetizada acompanhada de citações que apontam para os posts de origem.[1] Ou seja: quem fala com o índice do X é a xAI, não o seu servidor.

A ferramenta se registra automaticamente quando existe alguma credencial xAI configurada, e pode ser desligada em `hermes tools` → Search → `x_search`. Se você não quiser essa capacidade disponível, é ali que se desliga — não é preciso editar arquivo nenhum.[1]

O que ela **não** faz, e isso vale sublinhar porque é onde nascem os acidentes: ela não posta, não responde, não dá like, não envia DM, não sobe mídia e não apaga nada. A documentação é categórica — qualquer ação que mude estado no X precisa ser confirmada por outra superfície, o `xurl`. E, textualmente: uma resposta do `x_search` **nunca** é evidência de que uma escrita aconteceu.[1]

Existe ainda um detalhe de engenharia que explica comportamentos estranhos: a ferramenta só aparece para o modelo se a credencial xAI estiver resolvível naquele momento. O `check_fn` roda a cada reconstrução da lista de ferramentas; token revogado que falha no refresh simplesmente **esconde** a ferramenta do schema, e o modelo passa a se comportar como se ela não existisse.[1] Se o agente "esqueceu" que sabe buscar no X, o primeiro lugar a olhar é a credencial.

## `x_search` x `xurl`: Descobrir no X e Agir no X

Essa é a distinção que mais confunde quem está começando, e ela é estrutural — não é questão de gosto. O Hermes expõe duas superfícies diferentes para o X, cada uma com um propósito.[1]

| Superfície | Serve para | Não use para | Credencial |
|---|---|---|---|
| **`x_search`** | Descoberta pública somente leitura: discussão atual, reações, afirmações, perfis, threads e respostas sintetizadas com citações | Postar, responder, curtir, DM, upload de mídia, apagar, provar que uma conta autenticada mudou algo | OAuth SuperGrok/Premium+ ou `XAI_API_KEY` |
| **`xurl`** (skill) | Trabalho exato e autenticado na API do X: `post`, `reply`, `read`, `like`, `dm`, timelines, menções, upload, endpoints v2 crus | Pesquisa ampla de opinião pública quando o `x_search` está disponível e não há contexto de conta | Credenciais do app X (`~/.xurl`), configuradas fora da sessão do agente |
| **Fluxo misto** | `x_search` para descobrir o post candidato; depois `xurl read` para ler o post exato antes de agir | Trocar as duas de lugar: agir a partir de um resumo sintetizado | As duas, em sequência |

O fluxo misto é o que a documentação recomenda: você descobre com o `x_search`, mas **confirma o alvo** com o `xurl` antes de qualquer ação. E há uma regra de segurança que não é opcional: o arquivo `~/.xurl` com os segredos nunca deve ser lido, impresso, resumido ou enviado ao contexto do modelo; o usuário preenche esse arquivo manualmente, fora da sessão; e a única verificação permitida é `xurl auth status`. Flags que aceitam segredo inline — `--bearer-token`, `--consumer-secret`, `--access-token` e companhia — são proibidas dentro de comandos executados pelo agente.[3]

Traduzindo para a rotina de uma empresa: o agente pode varrer o X, resumir o que encontrou e te entregar os links. Publicar em nome da empresa é outro processo, com outra credencial e outra responsabilidade.

## As Duas Portas de Credencial

O `x_search` aceita dois caminhos de autenticação, e a escolha entre eles tem consequência direta sobre a **qualidade do resultado**.[1]

| Item | Assinatura (OAuth) | Chave de API |
|---|---|---|
| Como se configura | `hermes auth add xai-oauth`, login no navegador em `accounts.x.ai` | `XAI_API_KEY` no `~/.hermes/.env` |
| Produto | SuperGrok ou X Premium+ (conta X vinculada) | Chave paga da API xAI |
| Cobrança | Cota da assinatura | Medida por uso |
| Citações | Pode responder em **modo explicativo sem citações** | Retorna os posts reais |
| Preferência quando as duas existem | — | **A chave vence** |

O ponto crítico está na última linha: quando as duas credenciais estão configuradas, a `XAI_API_KEY` prevalece. O motivo é técnico e a documentação explica — o token OAuth da assinatura autoriza o endpoint de Responses, mas responde o `x_search` em um **modo explicativo degradado do Grok, sem citações**, enquanto a chave de API devolve posts de verdade.[1] Para uma empresa, isso significa que "ter assinatura" e "ter prova" não são a mesma coisa.

Há ainda uma economia que vale conhecer: o mesmo token OAuth da xAI é reaproveitado por outras superfícies do Hermes — TTS, geração de imagem, geração de vídeo e transcrição.[2] Um único login cobre as quatro. E a documentação avisa sobre uma restrição real: a xAI aplica sua própria allowlist na superfície OAuth e já rejeitou assinantes SuperGrok padrão com `HTTP 403`; se o login funciona no navegador mas a inferência devolve 403, o caminho é definir `XAI_API_KEY` e trocar para o provider `xai`.[2]

## O Detalhe Que Decide a Confiança: Citação x Resposta Degradada

Toda resposta do `x_search` é um JSON com uma resposta em texto e dois canais de citação: `citations`, devolvidas no nível superior pela API de Responses, e `inline_citations`, extraídas do corpo da mensagem como anotações `url_citation`, cada uma com `url`, `title`, `start_index` e `end_index`.[1]

É isso que separa uma ferramenta de pesquisa de um gerador de opinião. Numa reunião comercial, "o mercado está reclamando do prazo de entrega do setor" é conversa. "Aqui estão três posts das últimas 24 horas, com link, dizendo isso" é argumento. O `x_search` entrega o segundo formato — desde que você leia um campo específico antes de acreditar no primeiro.

Esse campo é o `degraded`. Ele vem `true` quando **algum filtro de estreitamento** foi usado (`allowed_x_handles`, `excluded_x_handles`, `from_date` ou `to_date`) e **os dois canais de citação voltaram vazios**. Nessa situação, o texto foi sintetizado a partir do conhecimento do próprio modelo, não do índice do X, e deve ser tratado como **sem fonte**. E existe uma sutileza importante: quando nenhum filtro foi aplicado, `degraded` vem `false` mesmo que a resposta seja ampla e sem link — porque, na lógica da ferramenta, uma resposta ampla sem fonte é só uma resposta, não uma falha de filtro.[1]

A consequência operacional é uma regra simples: **se você precisa de prova, use filtro e confira o `degraded`**. Pesquisa sem filtro, sem link e sem vergonha é conversa de modelo, não inteligência de mercado.

## Os Seis Filtros Que Transformam Busca em Pesquisa

A ferramenta recebe poucos parâmetros, mas eles bastam para tirar o resultado do genérico.[1]

| Parâmetro | Tipo | Para que serve na prática |
|---|---|---|
| `query` | texto (obrigatório) | O que procurar no X |
| `allowed_x_handles` | lista (máx. 10) | Restringir **exclusivamente** a esses perfis — o `@` é removido |
| `excluded_x_handles` | lista (máx. 10) | Excluir perfis — **mutuamente exclusivo** com o anterior |
| `from_date` | `AAAA-MM-DD` | Início da janela |
| `to_date` | `AAAA-MM-DD` | Fim da janela |
| `enable_image_understanding` | booleano | Pedir análise das imagens anexadas aos posts encontrados |
| `enable_video_understanding` | booleano | Pedir análise dos vídeos anexados |

As datas são validadas **antes** da chamada HTTP, no cliente: as duas precisam estar em `AAAA-MM-DD`, `from_date` não pode ser posterior a `to_date`, e `from_date` não pode estar no futuro em relação a hoje (UTC) — não existem posts em uma janela que ainda não começou. Já `to_date` pode estar no futuro, o que faz sentido para capturar posts que ainda vão aparecer.[1] Quando a validação falha, você recebe um erro estruturado e **nenhuma chamada é feita à xAI** — ou seja, erro de data não custa requisição.

## O Que Volta na Resposta

| Campo | O que contém |
|---|---|
| `answer` | Texto sintetizado pelo Grok |
| `citations` | Citações devolvidas pela API de Responses |
| `inline_citations` | Anotações extraídas do corpo da resposta (`url`, `title`, posições) |
| `degraded` | `true` quando houve filtro e nenhuma citação voltou — resposta sem fonte |
| `degraded_reason` | Nomeia quais filtros estavam ativos (ou `null`) |
| `credential_source` | `xai-oauth` ou `xai` — qual credencial respondeu |
| `model`, `query`, `provider`, `tool`, `success` | Metadados da chamada |

O `credential_source` é mais útil do que parece. Numa empresa com mais de uma pessoa mexendo na configuração, ele responde na hora a pergunta "por que este resultado veio sem link?": se aparecer `xai-oauth`, você está no caminho da assinatura, que a documentação descreve como propenso ao modo explicativo sem citações.[1]

## Como Configurar no `config.yaml`

A configuração vive em `~/.hermes/config.yaml`, na chave `x_search`.[1] O modelo recomendado como padrão é o `grok-4.5`, e qualquer modelo Grok com acesso à ferramenta `x_search` funciona. O `reasoning_effort` aceita `low`, `medium`, `high` ou `xhigh` — este último só em modelos que o documentam, como o `grok-4.20-multi-agent`; valores inválidos falham antes de qualquer requisição.[1]

Dois parâmetros merecem atenção de quem opera: `timeout_seconds` tem padrão 180 e mínimo 30, porque consultas complexas podem levar de **60 a 120 segundos**; e `retries` (padrão 2) reexecuta em erro 5xx, `ReadTimeout` ou `ConnectionError`, com espera de 1,5x por tentativa, limitada a 5 segundos.[1]

A implicação prática é de desenho de fluxo, não de código: o `x_search` **não é** ferramenta para resposta em tempo real dentro de um chatbot de atendimento. Ele é ferramenta de pesquisa. Colocá-lo no caminho crítico de uma conversa com cliente significa fazer o cliente esperar até dois minutos.

## Três Rotinas de Escuta Que Fazem Sentido numa PME

O uso que justifica a ferramenta não é "monitorar o Twitter". É responder perguntas específicas, em horário fixo, com link para conferir. Três que funcionam bem:

| Rotina | Pergunta que responde | Filtros que importam | Entrega |
|---|---|---|---|
| **Radar de menções** | O que estão dizendo da minha marca nas últimas 24h? | `from_date` = ontem | Resumo no Telegram às 7h |
| **Vigia de concorrente** | O que o concorrente prometeu esta semana? | `allowed_x_handles` com os perfis dele | Comparativo semanal |
| **Garimpo de intenção** | Quem pediu indicação do que eu vendo? | `query` com frases de compra + janela de 48h | Lista de posts para abordagem humana |

Nenhuma delas precisa de alguém olhando a tela: são tarefas agendadas no Hermes, que rodam sozinhas e entregam o resultado no mensageiro.[5] O que muda em relação ao "monitoramento de redes" tradicional é o custo de atenção — o agente varre, filtra e resume; você lê cinco linhas e decide. E, como toda entrega automática, o resumo precisa carregar os links; sem eles, você está lendo opinião de modelo com cara de relatório.

## Onde os Erros Aparecem

| Sintoma | O que significa | O que fazer |
|---|---|---|
| `No xAI credentials available` | Nenhum dos dois caminhos de credencial resolveu | Definir `XAI_API_KEY` ou rodar `hermes auth add xai-oauth` e reiniciar a sessão |
| `x_search is not enabled for this model` | O modelo configurado não tem acesso à ferramenta no lado da xAI | Trocar para `grok-4.5` ou outro Grok compatível |
| Ferramenta não aparece no schema | Toolset desligado ou sem credencial | `hermes tools` e `hermes auth status` |
| `degraded: true` | Filtro ativo e nenhuma citação retornada | Conferir grafia do `@`, alargar datas, tentar de novo em minutos |
| Handle válido não aparece | Lacuna intermitente do índice da xAI | Repetir depois, ou usar `xurl` para ler a timeline exata |

O último caso é o mais traiçoeiro porque não parece erro: a conta existe, posta todo dia, e simplesmente não surge. A documentação reconhece que algumas contas ativas falham intermitentemente no `x_search` e recomenda retry ou leitura direta pela API do X quando você precisa da timeline exata de um perfil.[1]

## FAQ

**Preciso de assinatura paga para usar o `x_search`?**
Precisa de alguma credencial xAI: ou um login OAuth com SuperGrok / X Premium+, ou uma `XAI_API_KEY` paga. Sem uma das duas, a ferramenta se esconde do modelo.[1]

**Assinatura resolve, então não pago por uso?**
Resolve o acesso, mas a documentação avisa que, no caminho OAuth, o `x_search` pode responder em modo explicativo **sem citações**. Se você precisa de posts reais com link, o caminho é a chave de API — e aí a cobrança é por uso da API da xAI.[1] A documentação do Hermes não publica tabela de preços para o `x_search`; ela indica que as chamadas de Live Search são debitadas na mesma chave xAI usada para o chat.[1]

**Ele consegue postar ou responder alguém no X?**
Não. O `x_search` é somente leitura. Escrita é o `xurl`, com credenciais do app X configuradas fora da sessão do agente, e qualquer ação de estado precisa ser confirmada pela saída do `xurl` ou pela resposta da API do X.[1][3]

**Quanto tempo demora uma consulta?**
Consultas complexas levam de 60 a 120 segundos. O padrão de timeout é 180 segundos, com mínimo de 30 e duas retentativas automáticas.[1]

**Posso rodar isso todo dia sozinho, sem abrir o computador?**
Sim — é o caso de uso natural: tarefa agendada no Hermes entregando o resumo no Telegram ou no WhatsApp.[5]

**Por que a resposta veio sem nenhum link?**
Provavelmente `degraded: true`: houve filtro (perfis ou datas) e o índice não devolveu posts, então o texto foi sintetizado pelo modelo. Confira `degraded_reason` e o `credential_source` antes de usar o conteúdo.[1]

## Veredito

O `x_search` é uma das ferramentas mais subestimadas do Hermes para uso empresarial, justamente porque não tem brilho de demo: não gera imagem, não fala, não anima. Ele faz algo mais chato e mais valioso — transforma conversa pública em material citável, com link para conferir.

O que decide se ele vai te servir ou te enganar são duas escolhas. A primeira é a credencial: assinatura é conveniente, chave de API é o que entrega citação. A segunda é o hábito de ler `degraded` antes de acreditar no texto. Quem configura as duas coisas direito ganha um vigia de mercado que roda às 7h da manhã, custa menos que um estagiário de social listening e nunca entrega um post sem link. Quem pula essas duas etapas ganha um gerador de parágrafos convincentes sobre o que "o mercado está dizendo" — que é exatamente o problema que a inteligência de mercado deveria resolver.

Se a sua operação ainda descobre reclamação pública pelo print que um cliente manda no WhatsApp, essa é uma das automações com melhor retorno por hora investida. E ela conversa com o que você já tem: [na comunidade da Inteligência Agêntica](https://inteligenciaagentica.com.br/#oferta) mostramos como encaixar esse tipo de rotina na mesma VPS que já atende, cobra e reporta.

## Referências

1. Hermes Agent — X (Twitter) Search: https://hermesagent.com/docs/user-guide/features/x-search
2. Hermes Agent — xAI Grok OAuth (SuperGrok / X Premium+): https://hermesagent.com/docs/guides/xai-grok-oauth
3. Hermes Agent — Skill `xurl` (X API CLI): https://hermesagent.com/docs/user-guide/skills/bundled/social-media/social-media-xurl
4. Hermes Agent — Web Search & Extract: https://hermesagent.com/docs/user-guide/features/web-search
5. Hermes Agent — Scheduled Tasks (Cron): https://hermesagent.com/docs/user-guide/features/cron
6. Hermes Agent — Nous Portal: https://hermesagent.com/docs/integrations/nous-portal
7. Hermes Agent — Releases (GitHub): https://github.com/NousResearch/hermes-agent/releases
8. xAI — Documentação oficial: https://docs.x.ai/
