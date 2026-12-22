---
title: "Agente Parou de Responder? O Erro do state.db-wal e Como Recuperar as Conversas"
date: "2026-12-22"
lastmod: "2026-12-22"
summary: "Quando o Hermes avisa que outro processo ainda segura uma cópia antiga do write-ahead log do state.db, ele parou de escrever de propósito para não perder nada. Este guia mostra por que isso acontece, o conserto em três passos com o hermes doctor, as quatro coisas que nunca se deve fazer, como interpretar os arquivos que aparecem ao lado do banco, o que fazer quando o arquivo em si está danificado (hermes sessions recover e repair) e como o índice de busca se comporta quando quebra."
tags: ["Hermes Agent", "Banco de Dados", "Operação 24/7", "Recuperação", "Infraestrutura", "SQLite"]
keywords: ["state.db-wal", "agente parou de responder hermes", "hermes sessions recover", "hermes doctor", "state.db corrompido", "recuperar conversas agente de ia", "hermes sessions optimize", "hermes sessions prune", "state-snapshots", "fts_stale", "write-ahead log sqlite", "outro processo hermes segura o log"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/agente-parou-de-responder-state-db-wal-padrao-20261222.jpg"
featured: false
draft: false
---

> **Em resumo:** quando o Hermes responde que "outro processo ainda segura uma cópia antiga do write-ahead log do state.db", ele **parou de escrever de propósito para não perder nada**. O conserto é parar todos os processos daquele agente, perguntar ao `hermes doctor` quem ainda segura o log e subir o Hermes de novo: a conversa retoma de onde parou. Este guia mostra por que isso acontece, o passo a passo, as quatro coisas que você nunca deve fazer (a mais comum — apagar o `state.db-wal` — é a única que transforma recusa em perda real), como interpretar os arquivos que aparecem ao lado do banco e o que fazer quando o problema é corrupção no próprio arquivo.

---

## O Aviso que Aparece no Meio do Expediente

Você manda a mensagem no Telegram, o agente não responde, e quando abre o terminal ou o Desktop encontra a mesma frase em cada turno: *"another Hermes process still holds an old copy of the session database's write-ahead log, so Hermes stopped writing to keep the file safe…"*. A página oficial que o aviso cita abre com uma frase tranquilizadora: **nada foi perdido**; a recusa existe precisamente para que nada se perca.[1]

A leitura correta é a oposta do que o susto sugere. O agente não caiu, não "esqueceu" e não perdeu histórico. Ele decidiu parar de gravar porque dois escritores estavam prestes a mexer no mesmo caderno ao mesmo tempo. É como um escritório com quatro pessoas anotando no mesmo livro-caixa: quando alguém anuncia "vou reescrever o livro", quem ainda está lendo a página antiga para de escrever e avisa, em vez de anotar em cima do texto novo.

O gatilho quase sempre é uma operação de manutenção feita no momento errado: um `hermes sessions optimize` com o gateway no ar, uma atualização, uma restauração de snapshot ou uma cópia feita com o Desktop aberto. Um aviso como esse, sozinho, **não é sinal de arquivo danificado** — a documentação é explícita ao dizer que um handle antigo de log não é evidência de corrupção, e recomenda tentar os três passos antes de qualquer outra coisa.[1] A pergunta prática é uma só — **quem está segurando o log antigo?** — e o caminho até a resposta é curto, desde que na ordem certa.

## Por Que o Agente Para de Escrever: um Arquivo, Vários Donos

O Hermes guarda cada conversa em **um arquivo SQLite por agente, o `state.db`**, com dois arquivos auxiliares que o próprio SQLite administra: o `state.db-wal` (o *write-ahead log*, onde os commits pousam antes de ir para o arquivo principal) e o `state.db-shm`, o índice de memória compartilhada. Vários processos do Hermes usam o mesmo arquivo ao mesmo tempo — gateway, aplicativo Desktop, painel/dashboard, cron e os comandos de linha de comando — e fazem isso com segurança porque o SQLite cuida do bloqueio por conta própria.[1]

O que não é seguro é uma coisa só: **reescrever o banco enquanto outro processo ainda está escrevendo nele**. Quando isso acontece, os processos que ainda mantêm uma cópia *velha* do log param de escrever de propósito, e é aí que a mensagem aparece. Um `-wal` grande é normal enquanto o gateway ou o Desktop está rodando; ele encolhe sozinho no próximo checkpoint.[1] O problema não é o tamanho do log, e sim um handle antigo apontando para uma versão aposentada dele.

O desenho é a mesma proteção que existe em qualquer operação séria de caixa: é melhor o caixa fechar a gaveta e chamar o gerente do que continuar lançando em cima de um balanço que está sendo refeito. Para quem opera agente 24 horas, o recado é direto: **manutenção no banco não é trabalho para ser feito no meio do expediente do agente**.

## O Conserto em Três Passos

A documentação oficial resume o conserto em três passos, e a ordem importa. Reiniciar só o gateway não resolve — **um único processo que continue segurando o log antigo mantém todos os novos recusando**.[1]

| # | Passo | Comando ou ação | Como saber que terminou |
|---|---|---|---|
| 1 | Parar todo processo Hermes daquele agente | `hermes gateway stop` (ou `-p <perfil>`), fechar o Desktop pelo menu, `hermes dashboard --stop`, pausar cron e serviços próprios | Nenhum processo daquele agente em execução |
| 2 | Perguntar ao doctor quem ainda segura o log | `hermes doctor` (ou `hermes doctor -p <perfil>`) | A linha `PID N (command)` não aparece mais |
| 3 | Subir o Hermes de novo e reenviar a mensagem | abrir primeiro um processo — o gateway ou o Desktop | A conversa retoma de onde parou |

O passo 1 exige disciplina: não basta "reiniciar o gateway". Fechar o Desktop pelo menu, derrubar o dashboard e pausar o cron são parte do mesmo passo, porque qualquer um deles segurando o log antigo é o suficiente para o novo gateway continuar se recusando. Em instalação com perfil nomeado, o mesmo comando pede `-p <perfil>`.

O passo 3 também tem uma regra prática: **suba um processo só primeiro** e mande a mensagem uma vez. Se ele aceitar, os demais podem voltar. Se ainda recusar, pare tudo de novo e volte ao passo 2 — a linha do doctor dirá exatamente qual processo escapou.

## Quem Ainda Está Segurando o Log: o que o Doctor Mostra

Enquanto qualquer processo segura o log aposentado, o `hermes doctor` imprime cada detentor no formato `PID N (command)`, com a mesma orientação de conserto, e **pula suas sondas de saúde e qualquer trabalho de `--fix`** para não virar mais um escritor.[1] Você para os processos listados e roda o doctor de novo até a linha sumir.

Na prática, os detentores são quase sempre os mesmos: um dashboard esquecido aberto em outra janela de terminal (`hermes dashboard --stop` resolve), um `hermes serve --profile <nome>` rodando em segundo plano, o Desktop aberto em outra sessão de usuário, um cron job no meio da execução ou um serviço customizado que você mesmo criou. Vale olhar também para a aba do gerenciador de tarefas: processos `hermes` antigos que sobreviveram a uma atualização aparecem ali com o PID exato que o doctor reporta.

Um detalhe importante está na própria página: **não rode `hermes doctor --fix` com os processos rodando**. O doctor se recusa a fazer o checkpoint enquanto enxerga um detentor do log, mas em um host onde ele não consegue inspecionar processos o caminho do conserto é exatamente o segundo escritor que causou o problema.[1]

E tem uma armadilha de raciocínio: **não peça ao próprio agente para consertar**. A sessão do agente mora no mesmo banco; ele vai esbarrar na mesma recusa. O conserto é sempre feito de fora, por um terminal, com o gateway parado.

## As Quatro Coisas que Você Não Deve Fazer

Quatro atalhos parecem razoáveis e são justamente os que transformam uma recusa inofensiva em perda real de histórico.[1]

| Não faça | Por que faz mal | O que fazer em vez disso |
|---|---|---|
| `hermes doctor --fix` com processos no ar | Em host onde o doctor não vê processos, o `--fix` vira o segundo escritor | Parar tudo primeiro; só então rodar o conserto |
| Apagar `state.db-wal` ou `state.db-shm` | O log guarda conversas já confirmadas que ainda não foram para o `state.db`; deletá-lo é a única ação que vira perda de dados | Deixar os dois em paz: encolhem sozinhos no próximo checkpoint |
| Copiar só o `state.db` (`cp`) | Os três arquivos formam uma imagem única; copiar um só captura um estado pela metade | Usar `hermes backup` ou `hermes sessions recover`; para restaurar, snapshot de `state-snapshots/` |
| Pedir ao agente que conserte | A sessão dele está no mesmo banco e vai bater na mesma recusa | Terminal separado, com o gateway parado |

Existe ainda uma quinta armadilha, menos óbvia: **restaurar um `.bak` de corrupção por cima do banco**. Cópias com nomes como `state.db.corrupt.<timestamp>.bak` ou `*.malformed-backup` são o registro de um arquivo que o Hermes encontrou danificado — elas contêm o mesmo dano. A orientação da documentação é não restaurá-las sobre o `state.db`, guardar para relato e descartar quando tudo voltar ao normal.[1]

## Manutenção que se Recusa a Rodar (e Por que Isso é Bom)

As manutenções do banco — `hermes sessions optimize`, `hermes sessions optimize-storage` e `hermes sessions prune` — reescrevem o armazenamento inteiro (VACUUM, reconstrução do índice de busca, remoção em massa). Rodar uma delas com um gateway vivo é justamente como uma frota de agentes acaba na recusa descrita acima; por isso agora elas **checam antes e se recusam enquanto outro processo segura o banco**, mostrando o PID de cada um e a orientação de parar tudo antes de repetir.[1]

O comportamento fino vale conhecer:

| Situação | O que acontece |
|---|---|
| Prévia com `--dry-run` | Nunca é bloqueada |
| `--force` | Roda mesmo assim; use só quando souber que os processos listados estão ociosos |
| `optimize-storage` sob `--force` | Continua vigiando durante a execução e pausa entre blocos quando outro processo segura o banco — fica bem mais lento |
| `prune` com o gateway rodando | Exceção: o gateway é dono do `state.db`, então o prune mostra a prévia em visão somente leitura e é o próprio gateway quem apaga as sessões selecionadas, pulando as que têm turno em andamento |

Para quem administra a operação, a consequência é de agenda: **`optimize`, `optimize-storage` e `prune` são tarefas de janela de manutenção**. Pare os processos, rode, suba de novo. Esse hábito — que já vale para atualizações — elimina de uma vez a maior parte dos incidentes de log aposentado.

Uma janela de manutenção bem feita cabe em um roteiro de quatro linhas: confirmar com `hermes gateway status` que o gateway está de pé e que ele é o único serviço que você vai precisar parar; rodar `hermes gateway stop`, fechar o Desktop e derrubar o dashboard; executar a manutenção e conferir com `hermes doctor` que não sobrou detentor; subir o gateway de novo e disparar uma mensagem de teste no canal para confirmar que o turno grava normalmente. O que não se faz é agendar esse roteiro para o horário de pico do atendimento: é justamente ali que uma parada de manutenção mal planejada vira uma fila de clientes sem resposta.

## Os Arquivos que Aparecem ao Lado do state.db

Depois de um susto desses, é comum encontrar arquivos novos na pasta do agente e não saber o que é lixo e o que é evidência. A documentação classifica cada um.[1]

| Arquivo ou pasta | O que é | O que fazer |
|---|---|---|
| `state.db-wal`, `state.db-shm` | Log de escrita e índice de memória compartilhada em uso. Um `-wal` grande é normal com gateway ou Desktop rodando | Não tocar; encolhem sozinhos no próximo checkpoint |
| `state.db.retired-wal-<timestamp>-<pid>/` | Captura que o Hermes fez da cópia do log que um processo ainda segurava quando se recusou a escrever, com um `manifest.json` que a descreve | Guardar. É evidência forense, não backup para restaurar às cegas: se faltarem conversas de pouco antes do incidente, anexe a pasta a um relato de bug |
| `state.db.pre-update-emergency-<timestamp>.bak` | Snapshot que o atualizador do Desktop tira antes de tocar no banco | Guardar até usar o app atualizado por um tempo; restaurar só com tudo parado e após `--inspect-only` |
| `state.db.corrupt.<timestamp>.bak`, `*.malformed-backup` | Cópias de um arquivo que o Hermes achou danificado antes de reparar ou quarentenar | Não restaurar sobre o `state.db` — é o mesmo dano. Guardar para relato e apagar quando normalizar |
| `state-snapshots/` | Snapshots rápidos que o `hermes update` e o `hermes backup` tiram | Restaurar com todos os processos parados |

## Quando os Três Passos Não Bastam: `hermes sessions recover`

Se todos os processos estão parados, o doctor não lista mais nenhum detentor e o gateway continua se recusando a escrever, o suspeito passa a ser **o próprio arquivo**. A instrução é parar tudo de novo e inspecionar sem escrever:[1]

```bash
hermes sessions recover --source ~/.hermes/state.db --inspect-only
```

O `--inspect-only` nunca modifica o arquivo. Se o relatório disser que o banco é recuperável, siga o comando que ele imprime ou restaure o snapshot mais novo de `state-snapshots/`. Para extrair as linhas legíveis de um banco danificado, o trabalho é feito offline, sobre uma cópia preservada, com o banco original e os sidecars mantidos juntos:[1]

```bash
hermes sessions recover --source saved/state.db --inspect-only
hermes sessions recover --source saved/state.db --output recovered.db
```

Se a recuperação normal falhar, `--allow-partial` tenta salvar as faixas legíveis, sempre com um **caminho de saída novo** — e o relatório `partial.db.recovery.json` lista as faixas puladas. Vale ler: um resultado "verificado" ainda pode estar sem dados. A recuperação nunca substitui o banco ativo, e `--allow-partial` não se combina com `--inspect-only`.[1] O último recurso — quando os próprios esquemas das tabelas estão ilegíveis — é a escavação por páginas pelo shell `sqlite3` 3.55.0 ou mais novo com `sqlite_dbpage`, que precisa estar no `PATH`; a recuperação comum roda pela biblioteca SQLite do Python e dispensa o shell.[1]

Existe também o caminho de reparo assistido, sempre com tudo parado: `hermes sessions repair --check-only` para checar e `hermes sessions repair` para executar. O `repair` cria um backup SQLite por padrão e faz o trabalho estrutural pelo caminho de snapshot e promoção guardado do repositório. Depois, a verificação recomendada confere a sonda de saúde, o marcador de índice obsoleto, o conjunto de gatilhos e as contagens canônicas de linhas — e a regra final é rígida: **nunca apagar linhas canônicas para fazer um erro de índice derivado desaparecer**.[2]

## O Índice de Busca Também Pode Quebrar: `fts_stale`, Fallback LIKE e Quarentena

O `state.db` guarda duas classes de dado bem diferentes: as tabelas `sessions` e `messages` são o **transcrito canônico**; as tabelas `messages_fts*` e seus gatilhos são um **índice de busca derivado**.[2] Essa distinção é o que permite ao Hermes continuar operando quando o índice quebra.

Se uma escrita ou busca no índice de busca relata corrupção, o armazenamento grava um marcador durável `fts_stale`, remove os gatilhos de sincronização na mesma transação, repete as escritas canônicas sem os destinos derivados e passa a atender buscas pelas linhas canônicas com um fallback `LIKE`. A operação ao vivo **nunca** dispara um `FTS5('rebuild')`; se a reconstrução guardada não puder rodar depois, o índice fica desligado, as escritas continuam disponíveis e o `hermes doctor` informa o comando de reparo explícito.[2]

Já quando a escrita relata `SQLITE_CORRUPT` ou `SQLITE_NOTADB` puros — "database disk image is malformed", "file is not a database" —, o dano está numa B-tree canônica, no esquema ou na lista livre, e o Hermes **quarentena** o handle: a escrita que falhou propaga o erro, escritas seguintes falham de imediato sem tocar no arquivo e o handle não reabre depois de fechado. O gateway e o caminho de flush do agente tratam a quarentena como arquivo substituído: os transcritos pendentes vão para `sessions/<id>.jsonl` e para o spool `pending_messages/` em vez da fila de retentativa.[2]

A página do guia de desenvolvedor conta um caso real que justifica a cautela: um handle que continuou escrevendo por cerca de 50 minutos depois do primeiro erro estrutural fez checkpoint de 15 páginas nos números errados no desligamento e transformou um arquivo danificado-mas-legível em um arquivo que não abria mais.[2] **Parar as escritas é a proteção.** Em Python 3.12+ a quarentena também desliga o checkpoint de última conexão do SQLite, para o `-wal` sobreviver ao fechamento como evidência; em Python 3.11 esse interruptor não existe, então copie `state.db`, `state.db-wal` e `state.db-shm` juntos antes de reiniciar qualquer coisa.[2]

## Guia de Plantão: Sintoma, Causa e o Primeiro Comando

Para o momento do incidente, a tabela abaixo resume o diagnóstico mais provável de cada mensagem. A regra geral: **diante de qualquer sintoma deste guia, o primeiro gesto é parar os processos, não reiniciar no escuro.**

| Sintoma | Causa provável | Primeiro comando |
|---|---|---|
| Todo turno responde com o aviso do "old copy of the write-ahead log" | Outro processo ainda segura o log antigo | `hermes gateway stop`, fechar Desktop, `hermes dashboard --stop`, depois `hermes doctor` |
| `hermes sessions optimize` (ou `optimize-storage`) recusa com PIDs | Há processo usando o `state.db` | Parar os PIDs listados e repetir; `--dry-run` para prévia |
| Busca não acha conversas antigas, mas o agente responde normalmente | Índice de busca desligado (`fts_stale`) | `hermes doctor`; depois, com tudo parado, `hermes sessions repair --check-only` |
| Agente para de gravar após erro de disco ou "malformed" | Handle em quarentena por corrupção | `hermes gateway stop` e `hermes sessions recover --source ... --inspect-only` |
| Conversas sumiram depois de atualizar o Desktop | Banco trocado no meio de um update | Conferir `state.db.pre-update-emergency-*.bak` e `state-snapshots/`; restaurar com tudo parado |
| Conversa "voltou no tempo" depois de um reinício | Linhas de roteamento perdidas no gateway | `hermes sessions repair-routing` (prévia; `--apply` com o gateway parado) |

## FAQ

**Perdi as conversas quando apareceu o aviso do write-ahead log?** Não. A própria documentação afirma que nada é perdido e que a recusa existe para evitar perda. Você só precisa destravar o log antigo seguindo os três passos.

**Preciso desligar o agente para sempre?** Não. O conserto é uma parada curta: parar os processos daquele agente, rodar o doctor, subir de novo. Conversas, memória, skills e cron continuam intactos.

**Posso simplesmente apagar o `state.db-wal` para destravar?** Nunca. É o único gesto que transforma a recusa em perda real de dados, porque o log carrega conversas confirmadas que ainda não foram gravadas no `state.db`.

**Qual a diferença entre `hermes doctor` e `hermes doctor --fix`?** O doctor só diagnostica e mostra os PIDs que seguram o log; o `--fix` executa reparos e por isso só deve rodar com todos os processos parados — senão vira o segundo escritor.

**`hermes sessions recover` substitui o banco ativo?** Não. Ele é offline e não destrutivo: escreve em um banco separado que você indica em `--output`. O banco ativo fica como está até você decidir o que fazer com o recuperado.

**Onde ficam os backups para restaurar se o arquivo corromper?** Em `state-snapshots/` (snapshots rápidos do update e do backup) e no arquivo `.bak` de emergência que o atualizador do Desktop cria antes de mexer no banco. Restaure sempre com todos os processos parados.

## Veredito

O aviso do `state.db-wal` é o tipo de erro que assusta mais do que machuca. Ele aparece no pior momento — o agente para de atender — mas é uma **falha fechada**: o Hermes prefere parar de escrever a arriscar gravar em cima de um log que outra instância ainda está usando. Entender isso já resolve metade do problema: o reflexo de "reiniciar o gateway" não funciona, e o de "apagar o log" é o único que realmente destrói dados.

Para uma operação que depende do agente 24 horas, o aprendizado é de rotina, não de pânico. Manutenção de banco — `optimize`, `optimize-storage`, `prune`, atualização, restauração — é trabalho de janela com os processos parados. O `hermes doctor` é o primeiro comando a rodar em qualquer incidente, e o `hermes sessions recover --inspect-only` é o passo seguinte quando o arquivo é o suspeito. Com essa disciplina, o pior cenário deixa de ser um dia perdido e passa a ser uma parada de minutos com o histórico inteiro preservado.

É exatamente essa camada de operação que a formação Inteligência Agêntica percorre: agente no ar não é só instalação, é continuidade. Para ver o caminho completo, [conheça a formação](https://inteligenciaagentica.com.br/#oferta).

## Referências

- Hermes Agent — Session storage recovery: https://hermesagent.com/docs/user-guide/session-storage-recovery
- Hermes Agent — State database and FTS recovery: https://hermesagent.com/docs/developer-guide/state-db-recovery
- Hermes Agent — Session storage (developer guide): https://hermesagent.com/docs/developer-guide/session-storage
- Hermes Agent — CLI commands (`hermes sessions`, `hermes doctor`, `hermes backup`): https://hermesagent.com/docs/reference/cli-commands
- Hermes Agent — Snapshots and rollback: https://hermesagent.com/docs/user-guide/checkpoints-and-rollback
- Hermes Agent — Sessions: https://hermesagent.com/docs/user-guide/sessions
- Hermes Agent — FAQ (backup vs export): https://hermesagent.com/docs/reference/faq
