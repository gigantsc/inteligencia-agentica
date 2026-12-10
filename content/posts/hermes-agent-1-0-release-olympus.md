---
title: "Hermes Agent 1.0 — O Release Olympus: o que muda de verdade para quem opera agentes 24/7"
date: "2026-12-10"
lastmod: "2026-12-10"
summary: "O Hermes Agent chegou à versão 1.0 em 8 de dezembro de 2026 com o Release Olympus: Desktop e Webapp redesenhados, agente que sobe no login, canais que entram sem reinício, subagentes que sobrevivem a queda, cache de prompt que se administra sozinho e MCP em uma tela. Este artigo separa o que muda na operação real do que é apenas número de changelog — incluindo as quebras de compatibilidade que podem derrubar sua automação."
tags: ["Hermes Agent", "Release Olympus", "Atualização", "Agentes de IA", "Automação Empresarial", "Infraestrutura", "MCP"]
keywords: ["hermes agent 1.0", "release olympus hermes", "hermes agent atualizar", "prompt caching hermes agent", "subagentes hermes agent", "hermes agent desktop novidades", "hermes mcp /mcp"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/hermes-agent-1-0-release-olympus-padrao-20261210.jpg"
featured: false
draft: false
---

> **Em resumo:** Em 8 de dezembro de 2026 o Hermes Agent saiu da série 0.23 e chegou à versão 1.0, o Release Olympus. Na prática, o que muda não é a lista de recursos novos: é o comportamento padrão. O agente passa a iniciar com o sistema, aceitar um canal novo sem reiniciar, esperar o trabalho terminar antes de subir atualização, retomar subagentes interrompidos por queda e manter o cache de prompt quente só enquanto isso economiza dinheiro. Em troca, quatro mudanças quebram compatibilidade e podem parar automações silenciosamente — assinatura de webhook, comandos de barra, plataformas de mensagem que saíram do núcleo e limite de passos dos subagentes. Este artigo mostra o que atualizar, o que testar e o que ainda não vale a pena mexer.

---

## O que o número 1.0 significa (e o que não significa)

Versão 1.0 em software não quer dizer "pronto e imutável". Quer dizer que o projeto assume um compromisso: o que está documentado passa a ser contrato. No caso do Hermes, o Release Olympus fecha um ciclo de três versões — 0.22 levou o agente para dentro da máquina, 0.23 criou o ambiente compartilhado entre agentes e pessoas, e a 1.0 é a versão que você **deixa rodando**.

Os números do ciclo, segundo as notas oficiais: cerca de 5.345 pull requests integrados desde a v0.23.0, aproximadamente 3.340 issues fechadas, cerca de 2.300 contribuidores e um catálogo de plugins que saltou de 1.051 para 2.918 entradas, com o nível "Verified" (plugins mantidos pelo próprio fornecedor) indo de 9 para 20.

É um volume grande, e é justamente por isso que a leitura útil não é a lista de destaques. É responder a três perguntas de operação:

1. O que muda no comportamento padrão, sem eu configurar nada?
2. O que quebra na atualização e precisa de teste antes?
3. O que muda na conta de API no fim do mês?

As seções abaixo seguem essa ordem.

## Atualizar: canal estável, `hermes update` e o que ele não faz

O comando continua sendo `hermes update`. A diferença é que agora existe um conceito explícito de canal. Uma instalação por código-fonte acompanha o canal **stable** — a última release `vX.Y.Z` publicada, nunca uma tag canary ou pré-release — e o update anda de release em release, não commit a commit.

| Como você instalou | Como atualizar |
|---|---|
| Código-fonte gerenciado | `hermes update` (ou o botão do Desktop) |
| MSIX no Windows (sideload) | Controle de Update do app + Windows App Installer |
| Microsoft Store | Atualização pela própria Store |
| App empacotado no macOS | Botão de Update do app (`electron-updater`) |
| AppImage no Linux | Botão de Update do app (`AppImageUpdater`) |
| Docker | Puxar a imagem escolhida e recriar o container com o mesmo volume de dados |
| Nix | Atualizar o flake/profile e reconstruir |

Para quem quer acompanhar `main` — desenvolvedor, não operação — existe `hermes update --set-channel main`, e `hermes update --channel main` para uma execução única sem gravar a escolha. Voltar para `stable` fixa o checkout exatamente no commit da release, mesmo que ele seja mais antigo que o que você tem: isso é um rollback de fato, e vale saber antes de digitar.

Detalhe que evita susto: o `hermes update` **não** reescreve arquivos que pertencem ao gerenciador de pacotes, e `hermes pm update` não é um atualizador de aplicação — é comando de manutenção para atualizar pins de dependência.

> **Atenção operacional:** se sua instalação roda vinda de um fork ou de um espelho, ela continua seguindo `main`. Nesse caso o 1.0 não chega sozinho pelo canal estável; é preciso decidir conscientemente qual caminho adotar.

## O agente que fica ligado: login, canal novo e reinício educado

Três mudanças pequenas no texto e enormes no dia a dia.

**Início no login.** Instalações novas passam a subir o Hermes em segundo plano ao entrar no sistema, para que bots de mensagem, rotinas e conexão com o celular continuem funcionando depois de um reboot. Quem não quer isso desliga no setup ou em Configurações → Sistema → Início. Instalações em CI, Docker, Nix e não interativas não mudam.

**Canal entra sem reinício.** Adicionar um token de bot, salvar um canal no Desktop ou no dashboard, ou instalar um plugin de plataforma agora sobe **apenas aquele canal** em segundos. Alterar a configuração reinicia só o adaptador; desativar deixa o turno corrente terminar antes.

**Reinício que espera.** Antes, um pedido de reinício recusava mensagens por até 30 minutos e depois matava o que estivesse rodando. Agora o gateway continua atendendo e reinicia quando fica ocioso. Para quem quer parada imediata existe `hermes update --force`.

Some a isso o `/mute`, que silencia um chat específico sem desligar o agente (e sobrevive a reinícios), e a entrega de respostas longas: no Telegram e no Discord, uma resposta com mais de oito mensagens chega como um único arquivo `.md`, em vez de ser cortada no meio.

## Cache de prompt que se administra sozinho

Esta é a mudança com maior efeito direto na fatura, e a menos barulhenta no changelog.

Provedores cobram bem menos pela parte da conversa que já está em cache — no caso da Anthropic, a documentação fala em redução de cerca de 75% no custo de tokens de entrada em conversas multi-turno. O problema é que esse cache expira. O que o 1.0 faz é tratar o cache como um recurso com prazo e preço:

- `prompt_caching.cache_ttl` passa a `auto` por padrão: 1 hora para conversas em que uma pessoa digita, 5 minutos para subagentes, cron e execuções one-shot.
- O agente mantém o cache quente com keep-alives baratos **enquanto isso custar menos do que reenviar o prompt** — inclusive durante a geração de uma resposta longa.
- Quando o keep-alive deixa de valer a pena, a conversa ociosa é compactada antes de o cache vencer.
- O status bar e o `/usage` mostram uma contagem regressiva; o `/context` informa até quando o cache está garantido.

Para operação, o impacto prático é este: uma sessão de trabalho retomada depois do almoço não paga o prompt inteiro de novo, e uma sessão esquecida aberta não fica queimando keep-alive a tarde toda. Em rotinas de cron, o TTL curto evita pagar cache de algo que só vai rodar de novo amanhã.

Há dois efeitos colaterais bons: subagentes irmãos agora compartilham cache (no caso de modelos Claude, quase o prompt inteiro), e resultados antigos de ferramentas que a compactação descarta são arquivados em disco byte a byte, com um ponteiro que o agente consegue reler com `read_file` — inclusive preservando o exit code de um comando que falhou.

## Subagentes que sobrevivem à queda

A delegação mudou em três pontos que importam para quem usa o agente como força de trabalho paralela.

**Retomada.** Um subagente em segundo plano interrompido por reinício de gateway, queda ou limite de uso pode ser continuado na própria conversa e no próprio worktree com `delegate_task(action="continue")`. Com `delegation.auto_resume: true`, o gateway retoma sozinho e o agente principal só é avisado quando existe resposta de verdade.

**Sem teto de passos.** Subagentes não param mais em 250 passos. Como o agente principal, eles não têm limite a menos que você defina `delegation.max_iterations`. Isso é mais poder e mais risco: uma tarefa mal descrita pode agora consumir muito mais tokens antes de desistir. Se o seu custo por tarefa é sensível, defina o teto.

**Visibilidade de branches.** Uma conversa que roda vários ajudantes em worktrees separadas mostra uma lista "N branches" com quem é dono de cada branch e o estado do PR.

| Antes | No 1.0 |
|---|---|
| Subagente interrompido recomeçava do zero | Continua na mesma conversa com `action="continue"` |
| Teto fixo de 250 passos | Sem teto por padrão; controlado por `delegation.max_iterations` |
| Cache não compartilhado entre irmãos | Subagentes irmãos leem o cache uns dos outros |
| Worktrees invisíveis no chat | Lista de branches com dono e estado do PR |

## MCP em uma tela, e a assinatura de webhook que quebra

O MCP ganhou o comando que faltava: `/mcp` (ou `hermes mcp`) mostra todos os servidores, liga e desliga ferramentas individualmente ao vivo, reconecta, faz login e logout e desativa um servidor inteiro — inclusive os que vêm embutidos dentro de plugins. A página Connections do Desktop faz o mesmo.

Na confiabilidade, servidores reiniciados se reconectam sozinhos, servidores quebrados entram em backoff em vez de reiniciar em loop, e o login passa a funcionar com servidores Google, Microsoft Entra e monday.com. Servidores Streamable HTTP podem declarar `supports_parallel_tool_calls: true` e rodar chamadas em paralelo; mTLS com CA customizada mais certificado de cliente também passou a conectar.

Agora a parte que estraga fim de semana: **webhooks**. O cabeçalho antigo `X-Webhook-Signature` (assinatura só do corpo) passa a ser rejeitado com **401, inclusive vindo de loopback**. Qualquer emissor genérico precisa migrar para `X-Webhook-Signature-V2` mais `X-Webhook-Timestamp`. Os cabeçalhos do GitHub e do Linear continuam funcionando como antes.

Se você tem uma integração própria — Stripe, formulário, ERP interno, script de monitoramento — que dispara um agente por webhook, esse é o item número um da sua lista de testes de atualização. A falha é silenciosa do lado do emissor e aparece como "nada aconteceu".

## Segurança: turno sem vigilância não publica código

O Release Olympus endureceu a fronteira entre "agente que trabalha" e "agente que decide sozinho em produção".

**Turnos autônomos não publicam.** Um turno que o Hermes inicia por conta própria — cron, despertar de Kanban, webhook — recusa merges, releases, escritas via API do GitHub e pushes para `main`/`master`, **independentemente de como o comando está escrito**. Só um administrador liga o `/yolo`, e apenas no próprio chat privado. Vem ativo por padrão.

**Piso de aprovação mais alto.** O bloqueio duro agora pega apagamento de disco no Windows, exclusão de raiz de unidade e desligamento mesmo com aprovações desligadas, enxerga comandos que vêm depois de heredoc e sinaliza padrões de "baixar e executar" e "pipe para interpretador".

**Login assistido no navegador.** O navegador embutido preenche credenciais salvas do cofre do Hermes, do Bitwarden ou do 1Password direto da barra de endereço. Quando um site manda código de uso único no Slack ou no Discord no meio da tarefa, você digita em um formulário privado que só você abre — o modelo nunca vê o código. É a diferença entre "o agente não pode acessar portais" e "o agente acessa portais sem nunca ver sua senha".

**Máscara de segredo mais ampla.** Segredos aparecem mascarados em mais lugares (campos de raciocínio, exportações, logs) e com menos falsos positivos.

## Desktop, Webapp e a Caixa de Entrada das rotinas

O Desktop e o Webapp foram redesenhados e viraram padrão: uma única trilha de navegação (Chats, Agents, Connections, Capabilities, Library, Routines, Settings), barra lateral agrupada por máquina, agente e projeto, página de visão geral por agente e visões divididas em qualquer tela. O layout clássico continua a um interruptor de distância, em Configurações → Aparência, com chats e ajustes preservados.

Para quem assina Nous, as máquinas Hermes Cloud aparecem sozinhas na página Machines, sem colar URL nem token — e máquinas dormindo continuam dormindo até você abrir uma. Configurações → Backup & Transfer salva o agente inteiro em um arquivo ou move para uma máquina na nuvem em dois cliques, com Desfazer; em servidor sem tela, `hermes cloud transfer` faz o mesmo por SSH.

E a mudança que mais afeta rotina: **jobs agendados criados a partir de um chat do Desktop ou do Webapp entregam resultado em uma nova Caixa de Entrada**, com marcador de não lido, onde você responde para continuar a conversa. Antes, o resultado caía como nota dentro do chat original e se perdia no meio do histórico.

Do lado de custo de máquina, duas notas operacionais: o Chromium deixou de vir embutido no Desktop (cerca de 200 MB baixados na primeira tarefa de navegador) e uma chamada com nome de ferramenta digitado errado agora é recusada em vez de executar outra ferramenta.

## O que quebra na atualização

Esta tabela é a parte prática do artigo. Se você só ler uma seção antes de atualizar, leia esta.

| Mudança | Sintoma se você não tratar | Correção |
|---|---|---|
| Assinatura de webhook v1 removida | Emissor recebe 401, inclusive de loopback; nada dispara | Migrar para `X-Webhook-Signature-V2` + `X-Webhook-Timestamp` |
| Feishu/Lark, Weixin, QQ Bot, DingTalk, WeCom e Yuanbao saíram do núcleo | Canal não sobe em instalação limpa | `hermes plugins install feishu` (ou o equivalente); quem já usava é migrado automaticamente |
| ByteRover e RetainDB viraram plugins | Memória externa some da configuração | Migração automática com aviso único; em instalação nova, `hermes plugins install byterover` |
| Comandos consolidados | `/reload-mcp`, `/reload-skills`, `/heartbeat` não funcionam mais | Usar `/reload mcp`, `/reload skills`, `/loop`; os nomes antigos respondem com a grafia nova |
| Subagentes sem teto de passos | Custo por tarefa pode crescer sem limite | Definir `delegation.max_iterations` |
| Chats do dashboard e do `hermes serve` rodam no gateway do perfil | Sessão antiga não aparece onde você espera | `dashboard.sessions: legacy` restaura o comportamento anterior |
| Jobs criados no Desktop/Web entregam na Caixa de Entrada | Resultado não aparece no chat original | Esperado; a Inbox é o novo destino |
| Autores de plugin: `SessionDB` e `hermes_state` removidos | Plugin importa módulo que não existe | Migrar para a interface de storage; o substituto temporário será removido na 0.27.0 |

Duas notas de migração que não estão na tabela por serem de nicho: Google Meet e o pipeline de reuniões do Teams passaram a ser plugins oficiais opcionais, e o cron ganhou opções novas (`cron_fresh_thread_per_run`, `--no-wrap-response`) além de poder postar em um tópico nomeado de DM no Telegram.

## O que muda na conta

Custo de agente é sempre faixa, e continua sendo: depende de modelo, volume de ferramentas e tempo de sessão. Ainda assim, o 1.0 mexe em três alavancas concretas.

**Menos tokens por requisição.** Cerca de 2.600 tokens de prompt a menos em toda chamada, por poda de schemas e por carregar TTS e `manage_connections` sob demanda via Tool Search. Em milhares de chamadas por dia, isso aparece.

**Cache com prazo administrado.** O `cache_ttl: auto` evita dois desperdícios opostos: pagar reenvio de prompt por cache vencido e pagar keep-alive em conversa que ninguém vai continuar.

**Compactação mais confiável.** Mensagens que você envia sobrevivem à compactação exatamente uma vez, resumos chegam a Claude, Bedrock e Codex e ficam no seu idioma, e raciocínio oculto é contado — ou seja, conversa pesada realmente compacta, em vez de estourar o contexto silenciosamente.

Lembre sempre da regra de bolso: um agente consome mais token por tarefa do que um chatbot, porque ele lê ferramentas, executa, relê resultado e só então responde. A economia do 1.0 reduz a gordura, não muda a natureza do consumo.

## Onde o 1.0 não ajuda (e onde vale esperar)

Honestidade antes do veredito.

**Não resolve qualidade de modelo.** Se a sua automação falha porque o modelo escolhido não segue instrução, nenhuma dessas mudanças conserta isso. Trocar de modelo e enxugar o contexto continua sendo o caminho.

**Não substitui observabilidade.** O 1.0 mostra contagem de cache, status de terminal e lista de branches, mas quem precisa provar resultado para diretoria ainda vai querer trilha de decisão própria — logs, hooks, banco de sessões.

**Não é atualização para fazer às sextas.** Duas quebras (webhook e comandos) derrubam integração de forma silenciosa. Em ambiente com rotina crítica, o caminho é atualizar em uma VPS de homologação, rodar as rotinas por 24 horas, comparar saída e só então subir produção.

**E há um caso legítimo de ficar para trás por algumas semanas:** quem depende de plataformas que saíram do núcleo em versão ainda não publicada como plugin estável, ou quem tem plugin próprio que importa `SessionDB`. Nesses dois casos, planeje a migração antes de atualizar, não depois.

## Perguntas frequentes

**O 1.0 é gratuito?**
O software é aberto e a atualização não tem custo. O que custa é o modelo por trás: você paga pelo provedor que escolher, e o 1.0 apenas reduz desperdício de token.

**Preciso reinstalar para pegar o Release Olympus?**
Não. Instalação por código-fonte usa `hermes update`. Pacotes (MSIX, Store, app macOS, AppImage, Docker, Nix) seguem o método próprio de cada um, listado na tabela de atualização.

**Meu bot do Telegram para de funcionar com a atualização?**
Não. Telegram, Discord, Slack, WhatsApp e os demais canais centrais continuam no núcleo. Saíram apenas Feishu/Lark, Weixin, QQ Bot, DingTalk, WeCom e Yuanbao.

**O que acontece com meus subagentes em andamento durante o update?**
Com `delegation.auto_resume: true`, o gateway retoma o subagente na própria conversa e worktree. Sem essa opção, ele pode ser continuado manualmente com `delegate_task(action="continue")`.

**A Caixa de Entrada substitui o chat para resultados de cron?**
Apenas para jobs criados a partir de um chat do Desktop ou do Webapp. Rotinas que entregam em Telegram, WhatsApp ou Slack seguem iguais.

**Vale a pena ligar `/yolo`?**
Não em produção. O 1.0 explicitamente impede que turnos autônomos publiquem em `main`; liberar isso devolve ao agente o poder de alterar produção sem ninguém olhando.

## Veredito

O Release Olympus não é um pacote de recursos chamativos — é a versão em que o Hermes para de se comportar como aplicativo e passa a se comportar como serviço. Subir no login, aceitar canal sem reinício, esperar o trabalho terminar antes de reiniciar, retomar subagente caído e administrar o cache pelo preço: tudo isso é o que separa "eu testo um agente" de "eu opero um agente".

Para quem já roda rotinas em VPS, a recomendação é atualizar — mas em dois tempos. Primeiro homologar, com atenção cirúrgica a webhooks, comandos de barra e às seis plataformas que saíram do núcleo. Depois subir produção, com `delegation.max_iterations` definido e o teto de custo por tarefa revisado, porque subagente sem limite de passos é autonomia de verdade e conta de verdade.

Para quem está começando agora, o 1.0 é o melhor momento até hoje: o `hermes setup` virou uma pergunta só, com modelo gratuito e sem conta, e o padrão já vem na configuração que sobrevive a reboot.

Se você quer ver esse tipo de decisão sendo tomada na prática — o que atualizar, o que esperar, o que custa — é exatamente o que discutimos toda semana na comunidade Inteligência Agêntica, com encontros ao vivo, biblioteca de automações e suporte direto: **[entrar na comunidade](https://inteligenciaagentica.com.br/#oferta)**.

## Referências

- https://github.com/NousResearch/hermes-agent/releases/tag/v1.0.0
- https://hermesagent.com/docs/getting-started/updating
- https://hermesagent.com/docs/user-guide/features/delegation
- https://hermesagent.com/docs/developer-guide/context-compression-and-caching
- https://hermesagent.com/docs/user-guide/features/cron
- https://hermesagent.com/docs/user-guide/messaging/webhooks
- https://hermesagent.com/docs/user-guide/desktop
- https://hermesagent.com/docs/user-guide/features/mcp
