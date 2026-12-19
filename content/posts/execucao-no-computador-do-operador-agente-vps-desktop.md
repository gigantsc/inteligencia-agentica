---
title: "Execução no Seu Computador: o Agente da VPS com as Mãos no Seu PC"
date: "2026-12-19"
lastmod: "2026-12-19"
summary: "O recurso Execution on This Computer deixa um agente que roda na VPS executar comandos, ler e gravar arquivos e até usar o mouse no computador de quem conversa com ele pelo Hermes Desktop. Este guia explica como a permissão funciona por agente, o que o agente passa a ver da sua máquina, por que conversa de WhatsApp ou Telegram nunca recebe esse acesso, o que acontece com comandos em segundo plano quando você desliga o botão e como montar o arranjo híbrido com responsabilidade."
tags: ["Hermes Agent", "Execution on This Computer", "Hermes Desktop", "Governança", "Segurança", "Operação"]
keywords: ["execution on this computer hermes", "agente na vps acessando meu computador", "hermes desktop dispositivo", "device=user hermes", "agente remoto executar comandos locais", "hermes arquitetura hibrida vps notebook", "permissao por agente", "cua-driver device user", "agente ia no meu pc com aprovacao"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/execucao-no-computador-do-operador-padrao-20261219.jpg"
featured: false
draft: false
---

> **Em resumo:** com o **Execution on This Computer** ligado, um agente do Hermes que roda na VPS passa a poder executar comandos, ler e gravar arquivos, buscar no disco e até controlar mouse e teclado **no computador de quem está conversando com ele**, através do Hermes Desktop. O acesso não é aberto: cada agente tem um botão próprio, o pedido chega como um cartão **“Let <agente> usar este computador?”**, a permissão fica gravada na máquina local (nunca na VPS), os comandos continuam passando pelas aprovações normais e **conversa de WhatsApp, Telegram, Slack ou qualquer canal de mensageria nunca recebe esse acesso**. O recurso resolve o problema clássico do agente 24/7 que mora no servidor mas precisa mexer numa pasta, abrir um arquivo ou clicar em algo que só existe no notebook do dono.

---

## A Cena que Todo Dono Reconhece

O agente está na VPS e roda muito bem sozinho: responde cliente, organiza planilha, dispara relatório, lê documento. Até o dia em que a tarefa exige o computador de alguém. A pasta de notas fiscais está no notebook da pessoa, não no servidor. O arquivo de conciliação que o financeiro baixou do banco está em `Downloads` na máquina dela. O sistema legado que só abre no Windows local não existe no Docker da VPS.

A saída habitual é manual: baixar o arquivo, subir por FTP, mandar por WhatsApp, renomear, devolver. Cada transferência é um ponto onde a operação quebra e onde nasce a dúvida sobre quem mexeu no quê. O Execution on This Computer ataca essa costura — sem transformar a VPS no seu computador, nem seu computador em servidor.

Dois vizinhos ajudam a situar: o **Agent Screen** dá ao agente uma tela própria na VPS — ali você assume o controle da máquina **dele**; o Computer Use local usa o computador onde o agente roda. Este recurso é o complemento dos dois: o agente está longe, mas ganha mãos na máquina **de quem pede**.

## O Que É “Execução no Seu Computador” (e o Que Não É)

A documentação descreve o recurso com precisão: quando o Hermes Desktop está conectado a um agente em **outra máquina** — um gateway remoto, uma conexão SSH ou o Hermes Cloud —, as ferramentas desse agente normalmente agem na máquina onde ele roda. Com a opção ligada, o agente também pode agir no computador de onde você conversa: rodar comandos, ler, gravar, editar e buscar arquivos, tudo no mesmo chat.

Três detalhes definem o comportamento real. Primeiro, o agente **mantém a própria máquina como padrão**: ele só age no seu computador quando você pede algo que está lá ou quando a tarefa realmente precisa daquela máquina. Segundo, não é um modo global que inverte tudo — é uma ponte por agente, com permissão própria. Terceiro, não é o mesmo que dar shell na VPS: o que existe é um caminho de execução que passa pelo aplicativo Desktop, que concede e revoga a autorização.

Também não unifica os ambientes: os arquivos continuam em dois discos e a memória é do agente. O que se ganha é alcance pontual, com registro de quem permitiu.

## A Arquitetura em Duas Máquinas

O arranjo tem sempre duas pontas. Na ponta remota, o Hermes roda com o gateway ativo; para uma conexão remota por URL, é preciso que o gateway esteja servindo o Webapp (porta `9120` por padrão), de preferência atrás de Tailscale Serve, Cloudflare Tunnel ou um proxy TLS. Expor essa porta direto na internet sem TLS é o erro clássico — e a documentação é dura nesse ponto: quem entra no Webapp assinado tem acesso de shell naquele host.

Na ponta local, o Hermes Desktop mantém a conexão aberta. O registro de máquinas aceita quatro tipos, e entender essa tabela evita metade dos problemas de configuração:

| Tipo de conexão | O que é | Autenticação |
|---|---|---|
| **Local** | O runtime Hermes gerenciado pelo próprio aplicativo | automática |
| **Remote machine** | Um gateway Hermes acessível por HTTP(S): LAN, Tailscale ou internet | token de sessão ou login |
| **SSH** | Instalação Hermes acessada por SSH; o app abre o túnel e se conecta ao gateway do host | chave SSH + tickets por requisição |
| **Hermes Cloud** | Instância hospedada descoberta pela conta do Portal | login no portal |

Cada máquina registrada precisa de um nome de dispositivo único, e o Desktop mantém todas conectadas ao mesmo tempo. Um detalhe de segurança que costuma passar batido: a lista de conexões e o token de sessão ficam em `gateway-connections.json`, ao lado de `gateway-connection-tokens.json`, com permissão `0600` — e os segredos estão **em texto puro dentro desses arquivos**. A proteção é o sistema de permissões do sistema operacional, não um cofre de chaves.

## O Primeiro Acesso: o Cartão de Permissão por Agente

A parte boa é que você não precisa configurar nada antes. Todo agente em outra máquina é **oferecido** o seu computador, e a primeira tentativa real de uso dispara um cartão no chat: **“Let <agente> use this computer?”**, com a descrição do que ele quer fazer. A partir daí existem dois caminhos.

**Allow** liga a opção para aquele agente e a ação segue; o Hermes não pergunta de novo para o mesmo agente. **Don't allow** mantém desligado, a ação é recusada, o agente recebe a informação de que você disse não, e novos chats com ele deixam de oferecer o seu computador. Enquanto você não responde, **nada roda** na sua máquina. Se o agente parar ou o chat for interrompido com o cartão aberto, o cartão desaparece e nada é salvo — você será perguntado de novo na próxima.

Depois, o controle fica no Desktop, em dois lugares equivalentes: a linha **This computer**, dentro de **What it can use** na página do agente, e o mesmo botão em **Ask before acting → More settings → This computer**. Antes da primeira resposta, o botão aparece desligado com a legenda “Not asked yet”; ligá-lo por ali pula a pergunta.

Três regras de higiene importam. A permissão é **por agente** — manter o agente de revisão de código na nuvem desligado não afeta os seus outros agentes. A permissão é **gravada pelo aplicativo na sua máquina**, nunca na máquina do agente, e o agente não consegue alterá-la. E existe um detalhe de atualização: builds antigas que traziam agentes ligados por padrão são reajustadas para “ainda não perguntado”, de modo que cada agente pergunte uma vez; o que você já havia desligado continua desligado.

## O Parâmetro device e o Que o Agente Vê

Por baixo do botão, o que muda é o contrato das ferramentas. `terminal`, `read_file`, `write_file`, `patch` e `search_files` ganham um parâmetro opcional `device`:

| Valor de `device` | Onde a ação acontece | Quando é usado |
|---|---|---|
| `agent` (padrão) | Na máquina onde o agente roda (VPS, SSH, Cloud) | Trabalho normal, arquivos do servidor, automações 24/7 |
| `user` | No seu computador, através do Hermes Desktop | Quando você pede algo que está na sua máquina ou a tarefa exige |
| ausente | Igual a `agent` | Chats de mensageria e qualquer sessão sem permissão concedida |

Junto com a permissão vem contexto. O system prompt do agente ganha uma seção curta **“User’s computer”** nomeando sistema operacional e versão, arquitetura, hostname, nome de usuário, pasta home, o shell usado e a pasta inicial. É por isso que um usuário de Windows conversando com um agente Linux na nuvem recebe comandos escritos para Windows, e não `apt-get`. O agente sabe onde está pisando.

O shell é sempre POSIX, para que as ferramentas de arquivo funcionem igual em qualquer lugar. No Windows, isso significa **Git Bash**, do Git for Windows, com caminhos no formato `/c/Users/voce`; PowerShell continua acessível via `powershell.exe -NoProfile -Command ...`. Sem Git for Windows instalado, **nada roda**: a opção mostra aviso e o agente é informado disso. Não é um detalhe cosmético — é pré-requisito.

## Comandos em Segundo Plano, Arquivos e Conectores

O trabalho real raramente é um comando único. `terminal(background=true, device="user")` inicia o processo na sua máquina, e o `process_manage` passa a consultar, ler e encerrar esse processo lá. Outputs são limitados (a parte final é preservada) e o timeout é aplicado pelo aplicativo, que mata a árvore de processos quando estoura ou quando o turno do agente é interrompido.

Aqui está a pegadinha mais importante do recurso, e ela não é óbvia: **desligar o agente não é um botão de emergência**. Desligar interrompe o acesso novo e os comandos em primeiro plano que ainda estão rodando, mas um comando em segundo plano já aprovado continua rodando na sua máquina — como um servidor iniciado com `nohup` — e o agente deixa de poder consultá-lo ou pará-lo. Se algo precisa morrer, encerre você mesmo (ou peça ao agente **antes** de desligar).

Para arquivos, o caminho é o conector. Pedir “salve o anexo em `./invoices` no meu computador” faz o agente usar `device="user"` nas ferramentas compatíveis. Caminho relativo começa no diretório do chat na sua máquina, e o CLI local precisa suportar `hermes connector-transfer`. Em downloads, `pull_to` nomeia uma pasta; um diretório inteiro exige pasta inexistente ou vazia, e não há registro de sincronização. Se você recusar, desconectar ou o CLI for incompatível, a transferência para — o Hermes **não tenta de novo** na máquina do agente.

## Computer Use no Seu Computador

Quando o Desktop encontra o `cua-driver` na sua máquina, o `computer_use` ganha o mesmo parâmetro. `computer_use(action="capture", device="user")` tira screenshot da **sua** tela, e cliques, digitação e rolagem acontecem ali, enquanto o botão do agente estiver ligado.

O daemon roda como você: o Hermes sobe um `cua-driver serve` privado na primeira chamada, com socket na pasta temporária, e o encerra quando a sessão do chat termina. Ele opera sempre no modo padrão de permissões, **mesmo com as aprovações do agente desativadas** (`/yolo`), e o modo `bounded` é recusado nesse caminho. Screenshots são gravados em arquivo na sua máquina e lidos de volta pelo aplicativo; nada é capturado sem pedido. Se a máquina do agente não tem driver (caso de nuvem), o `computer_use` ainda é oferecido, mas só para `device="user"`.

O teste documentado é Linux com X11; vale em macOS e Windows onde o driver suporta. É o que permite ao agente da VPS preencher o sistema interno que só existe no Windows do escritório, com aprovação e dono.

## As Travas de Segurança que Importam

O modelo de segurança tem cinco camadas, cada uma contra um ataque diferente.

**O aplicativo é a autoridade.** Toda ação carrega uma concessão emitida pelo próprio Desktop para aquele chat e aquele agente; o aplicativo recusa qualquer outra coisa, e desligar o agente revoga as concessões na hora. A concessão dura o dia de trabalho. Você confia no agente que conectou — a concessão protege o botão Off, as outras conexões e os outros chats; **quais comandos rodam** continua sendo decisão das aprovações.

**Só a janela que ligou o botão recebe pedidos.** Outro visualizador do mesmo chat — o Webapp, uma segunda janela — nunca recebe as requisições e não pode respondê-las; pior, no Webapp o botão nem aparece.

**Mensageria é terra de ninguém.** Apenas chats do **seu** Desktop, CLI e TUI alcançam o seu computador. Abrir no Desktop uma conversa do agente no Slack, num grupo de Telegram ou num DM alheio só mostra a conversa: as mensagens vêm das pessoas daquela plataforma, então nem os turnos delas nem os subagentes que elas iniciam recebem o parâmetro `device`, e nada do que pedirem roda na sua máquina. A mesma regra vale depois de um `/handoff` de um chat do Desktop para uma plataforma de mensageria — dali em diante, ele não alcança mais o seu computador.

**Desconexão falha fechada.** Se o Desktop estiver fechado ou desconectado, chamadas com `device="user"` falham com erro claro de “não conectado”; **nada cai de volta** para a máquina do agente. E as aprovações de comando perigoso continuam sendo julgadas pelo texto do comando antes do envio, exatamente como na máquina do agente.

**O alcance é limitado por desenho.** O recurso existe só no Desktop, nunca no web dashboard, e só para agentes em outra máquina — um agente que já roda no seu computador age ali naturalmente. É uma ponte, não uma promoção de privilégio.

## Local, VPS ou Híbrido: Quando Faz Sentido

A decisão de arquitetura é a mesma de qualquer operação: onde o trabalho deve morar. A tabela abaixo resume o critério que tenho usado com clientes.

| Necessidade | Melhor arranjo | Por quê |
|---|---|---|
| Atendimento, relatórios e rotinas 24/7 | Agente só na VPS | Sem depender de notebook ligado; cron e gateway rodam no servidor |
| Arquivos que só existem no PC do dono | Agente na VPS + execução no computador | Alcance pontual, sem transformar o PC em servidor |
| Sistema legado que só abre no Windows local | Agente na VPS + `computer_use device="user"` | A ação acontece onde o software existe, com aprovação |
| Dados sensíveis que não devem sair da máquina | Agente local (ou local models) | Nada trafega para fora; o agente já roda no equipamento |
| Equipe inteira usando o mesmo agente | Perfis separados + conexões por máquina | Cada pessoa com seu perfil; a concessão é por agente e por desktop |
| Agente de nuvem para trabalho compartilhado | Manter `This computer` desligado | Um agente usado por vários não deve alcançar o seu PC |

O híbrido é o caso mais comum: cérebro no servidor, mãos onde o dado está. Mas se o agente precisa do seu computador em toda tarefa, a tarefa deveria rodar local — ou os arquivos deveriam estar num diretório compartilhado com controle de acesso.

## Checklist de Implantação e Erros Comuns

Antes de ligar o botão, vale conferir a lista:

1. **Gateway remoto atualizado e servindo o Webapp** (`hermes webapp --status`), com TLS de verdade — Tailscale Serve, Cloudflare Tunnel ou proxy com certificado. Nunca `9120` aberto na internet.
2. **Nome de dispositivo único** no registro de máquinas; nomes repetidos são recusados na gravação.
3. **Git Bash instalado** se a máquina local for Windows; sem ele, comandos simplesmente não rodam.
4. **Aprovações revisadas** no agente (`Ask before acting`), porque `/yolo` também vale para a sua máquina.
5. **Agente compartilhado desligado** — qualquer agente usado por mais de uma pessoa deve ficar com `This computer` em Off.
6. **Processos em segundo plano combinados**: quem inicia, quem encerra e o que fazer se o botão for desligado no meio.

Os erros que mais aparecem: achar que desligar o agente mata um servidor em background; esperar que um comando pedido no WhatsApp rode no notebook (não roda, e isso é proteção); procurar o botão no Webapp da VPS (não existe); e conectar o Desktop a um gateway cujo WebSocket está bloqueado por proxy.

## FAQ

**O agente vê todos os meus arquivos?** Ele lê o que pedir, com as mesmas ferramentas de arquivo, e o system prompt informa home e pasta inicial. Não há varredura automática: sem pedido, ele não abre nada.

**Preciso deixar o Desktop aberto?** Sim. A ponte só existe enquanto o aplicativo está conectado; sem ele, chamadas para o seu computador falham com erro explícito e não caem para a VPS.

**Isso funciona no celular?** Não para este recurso. O botão só aparece no Desktop, para agentes em outra máquina; o Hermes Mobile acessa o gateway, mas não concede o seu PC como dispositivo de execução.

**Um subagente pode usar meu computador?** Só quando a conversa é sua. Turnos vindos de canais de mensageria — e os subagentes que eles iniciam — não recebem o parâmetro de dispositivo. Se você fizer `/handoff` de um chat do Desktop para uma plataforma, o acesso também termina ali.

**Desligar o botão é suficiente em emergência?** Não para processos em background já aprovados. Desligar corta acesso novo e comandos em primeiro plano; o que já está rodando continua até você encerrar.

**Existe auditoria do que foi executado?** A execução passa pelas mesmas aprovações e pelo mesmo histórico de ferramentas; o que muda é o dispositivo de destino. Para trilha formal, combine com os Event Hooks e o egress proxy já cobertos no blog.

## Veredito

O Execution on This Computer resolve um problema real de quem opera agente 24/7: a distância entre o cérebro no servidor e o dado que mora no computador de alguém. E faz isso com desenho conservador — permissão por agente, concedida na máquina local, cartão explícito na primeira vez, concessão diária, aprovações mantidas e mensageria barrada por padrão. É a peça que faltava para o híbrido funcionar sem improviso de pen drive e WhatsApp.

O que exige disciplina é o entorno: Git Bash no Windows, gateway remoto atrás de TLS, agente compartilhado sempre desligado e consciência de que processos em background sobrevivem ao botão. Quem trata a ponte como atalho permanente vai criar a próxima dor de cabeça; quem a usa como exceção governada ganha alcance sem abrir mão do controle.

Se você quer montar esse arranjo na sua operação — VPS estável, desktop com acesso concedido caso a caso e rotinas que não dependem de ninguém logado —, o caminho está na comunidade: [inteligenciaagentica.com.br/#oferta](https://inteligenciaagentica.com.br/#oferta).

## Referências

- Execution on This Computer — documentação oficial: https://hermesagent.com/docs/user-guide/features/execution-on-this-computer
- Connecting Desktop to Many Hermes Instances: https://hermesagent.com/docs/user-guide/multi-connection-desktop
- Computer Use (cua-driver): https://hermesagent.com/docs/user-guide/features/computer-use
- Hermes Desktop: https://hermesagent.com/docs/user-guide/desktop
- Security (aprovações e superfície de risco): https://hermesagent.com/docs/user-guide/security
- Secure Hermes on a Work Machine: https://hermesagent.com/docs/guides/secure-hermes-on-a-work-machine
- Hermes no Windows Nativo: https://hermesagent.com/docs/user-guide/windows-native
- Repositório oficial: https://github.com/NousResearch/hermes-agent
- Release v1.0.7 (18/12/2026): https://github.com/NousResearch/hermes-agent/releases/tag/v1.0.7
