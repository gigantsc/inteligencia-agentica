---
title: "Hermes Desktop Multi-Conexão: Uma Janela para Todas as Máquinas da Operação"
date: "2026-12-21"
lastmod: "2026-12-21"
summary: "O Hermes Desktop passou a manter um registro de máquinas: PC local, VPS, servidores na LAN, hosts por SSH e instâncias do Hermes Cloud na mesma janela, todos conectados ao mesmo tempo. Este guia mostra os quatro tipos de conexão, o passo a passo para colocar a primeira VPS na lista com TLS e login, o que muda no trilho de agentes e nos terminais, o escopo que a troca de máquina respeita, a atualização de frota inteira em um clique e onde os tokens ficam guardados — incluindo o que a multi-conexão deliberadamente não faz."
tags: ["Hermes Agent", "Hermes Desktop", "Infraestrutura", "Operação", "Acesso Remoto", "Multi-Agente"]
keywords: ["hermes desktop multi conexao", "hermes settings machines", "registro de maquinas hermes", "gateway-connections.json", "conectar hermes desktop na vps", "ssh hermes desktop", "hermes cloud desktop", "update all instances hermes", "fleet rail agentes", "terminal remoto hermes desktop", "tailscale serve hermes 9120", "uma janela varias maquinas agente ia"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/hermes-desktop-multi-conexao-padrao-20261221.jpg"
featured: false
draft: false
---

> **Em resumo:** o Hermes Desktop deixou de ser "a janela da máquina onde ele está instalado" e passou a manter um **registro de máquinas**: PC local, VPS, servidores na LAN, hosts por SSH e instâncias do Hermes Cloud na mesma janela, **todos conectados o tempo todo**. Trocar de máquina é instantâneo, e cada agente continua morando na máquina dona dele, com as próprias conversas, memória, cron e canais. Este guia mostra os quatro tipos de conexão, como colocar a primeira VPS na lista com TLS e login, o que muda nos terminais, o escopo que a troca respeita, a atualização de frota em um clique e onde os tokens ficam. E também o que a multi-conexão **não** faz.

---

## Uma Janela para Todas as Máquinas: o Que Mudou

Até pouco tempo o Hermes Desktop tinha um modo de conexão por vez: ou falava com o backend local, ou apontava para um servidor remoto. Quem operava mais de uma máquina vivia o transe do administrador — uma janela para a VPS, outra para o servidor da loja — e o contexto era o que estivesse na tela naquele instante.

O desenho novo inverte a lógica: tudo o que é conexão mora em **um único lugar, `Settings → Machines`** (builds antigos tinham páginas separadas de *Gateway* e *Connections*, hoje unificadas). O registro mantém uma lista nomeada de máquinas rodando Hermes, e **cada uma é discada na inicialização e permanece conectada** enquanto a janela existir. Se a conexão cai, o app redisca em segundo plano; se a máquina some — desligada, VPN fora —, tenta em ritmo mais lento, no máximo a cada cinco minutos, e volta sozinha. Agentes em segundo plano continuam transmitindo enquanto você olha outra máquina.

Três portas levam à página: **Ctrl/Cmd + vírgula** → **Machines**, o botão de tomada no fim do trilho de agentes (*"Connect another Hermes gateway…"*) e a paleta de comandos (**Ctrl/Cmd + K**, digite *Machines*). O botão aparece mesmo antes de você ter um segundo agente — descobrir que dá para conectar uma VPS não deveria depender de já ter uma.

## Por Que Isso Importa para Quem Opera, Não Só para Quem Programa

A pergunta que ouço é outra: "eu preciso disso?". Depende de quantas máquinas a operação já tem. Se o agente roda no notebook e resolve, a multi-conexão é conveniência. Mas a operação real de uma empresa pequena quase nunca cabe numa máquina: o PC com as planilhas, a VPS que atende WhatsApp 24 horas, o servidor da loja com o estoque.

Antes, cada uma era um mundo separado, com painel e memória próprios. Você era o elo entre elas — e o elo humano é sempre o gargalo. Com o registro, o painel é único e o trabalho continua onde foi feito: o relatório das 7h fica na VPS, com o cron e a memória da VPS; o agente do servidor da loja não se confunde com o analista do escritório, mesmo que os dois se chamem `default`. A hierarquia na tela é literal: **máquina → agente → sessões**.

O ganho menos óbvio é **diagnóstico**: cada linha mostra a versão do Hermes daquela máquina e um indicador que fica verde aberto, laranja discando e cinza caído. Máquina que não responde aparece marcada, em vez de derrubar o painel.

## Os Quatro Tipos de Conexão e o Registro de Máquinas

O registro aceita quatro naturezas de conexão. Escolher errado aqui é a causa mais comum de frustração.

| Tipo | O que é, segundo a documentação | Autenticação | Quando faz sentido |
|---|---|---|---|
| **Local** | "O runtime do Hermes gerenciado por este aplicativo." | automática | O notebook ou PC principal: sempre existe, sempre um só |
| **Máquina remota** | Máquina rodando Hermes alcançável por HTTP(S) — LAN, Tailscale ou internet | token de sessão (padrão) ou login | A VPS de produção, o servidor da loja |
| **SSH** | Instalação alcançada por SSH; o app abre o túnel e se anexa ao gateway do host, iniciando-o se preciso | chave SSH + tickets por requisição | Servidor que você já administra por terminal e não quer publicar porta |
| **Hermes Cloud** | Instância hospedada descoberta pela sua conta | login no portal | Quem não quer administrar gateway, túnel nem proxy |

Três regras evitam bagunça. Primeira: **nome de dispositivo único** ("Homelab", "VPS produção"), até 64 caracteres, sem diferenciar maiúsculas. O nome aparece no trilho, nos identificadores de agente e nos resultados de atualização. Segunda: a **entrada local é gerenciada pelo app** (selo *App-managed*) e não pode ser removida; remover outra conexão derruba backends e túneis dela, mas **não toca na instância**. Terceira: **uma conexão é sempre a Primary**, o padrão para chamadas que não nomeiam máquina.

O registro recusa duplicidade ao salvar: remotas e Cloud são deduplicadas pela URL normalizada — **entre os dois tipos** —, e SSH por `usuário@host:porta` mais o agente remoto. Na primeira execução de um build com o registro, as configurações antigas viram entradas nomeadas, o arquivo legado fica intacto e nomes que colidem ganham sufixo (`Homelab 2`).

## Colocando a Primeira Máquina Remota na Lista

São duas metades: preparar o servidor e cadastrar o servidor. A ordem importa, porque o app **não sobe gateway remoto** — ele se anexa a um que já roda.

No servidor precisa existir o **gateway com o listener do Webapp habilitado**: `hermes webapp --no-open`, porta padrão `9120`, em loopback. Como o painel deixa de ser local, o portão de login liga, e entra o provedor: `hermes auth add nous` para entrar na conta, `hermes webapp register --public-url https://<seu-host>` para registrar o endereço, `hermes webapp --status` para conferir. Se o Webapp já estava no ar, `hermes gateway restart --detach` recarrega URL e cliente OAuth.

Falta o transporte, e a regra é dura: **nunca faça port-forward da `9120` para a internet sem TLS na frente**, porque um backend remoto autenticado lê e escreve o seu `.env` e executa comandos do agente. As rotas seguras são **Tailscale Serve** (`tailscale serve --bg 9120`, conferindo antes `tailscale serve status` para não atropelar a 443) e **Cloudflare Tunnel** apontando para `http://127.0.0.1:9120`; proxy com TLS (Caddy, nginx, Traefik) funciona igual. Usuário e senha existem, mas são último recurso: senha compartilhada, sem MFA, nunca em host exposto.

No Desktop, o cadastro cabe em seis passos: **Settings → Machines → Saved connections**, **Add connection**, **Remote machine**, nome e **Machine URL** (`https://homelab.tailnet.ts.net` ou `http://homelab.lan:9120`, com prefixo de proxy aceito), autenticação, salvar e **Test**.

Na autenticação há uma sutileza que economiza uma tarde. O padrão é **Session token**: você cola o token da máquina remota, e ao editar o campo vazio significa "mantenha o salvo". A outra opção é **Sign in**, o caminho OAuth, em que o app sonda a URL e normalmente renomeia o botão para *"Sign in with \<provedor\>"*. O formulário **nunca** tem campos de usuário e senha — não existe senha de VPS guardada no Desktop. E o **Test** sonda HTTP **e** WebSocket: *"Reachable"* significa que o chat vai funcionar.

## O Trilho de Agentes Vira Trilho de Frota

Com mais de uma máquina, o trilho colorido deixa de ser "os agentes desta máquina" e vira **trilho de frota**: os agentes de todas as máquinas na mesma tira, cada grupo encabeçado pelo glifo do tipo.

Isso resolve o problema do nome repetido. Quase toda instalação tem um `default`; duas instalações, dois. Quando o mesmo nome existe em várias máquinas, aparece como **`@nome-dispositivo`** — o `research` do Homelab vira `@research-homelab` —, e um agente exclusivo mantém o nome puro.

Clicar no quadrado de outra máquina escolhe um agente **naquela** máquina, caindo naquele par gateway/perfil com um rascunho novo ali. Backend fechado gira o quadrado enquanto disca; alvo morto falha com mensagem e **não mexe no que você tinha na frente**. Os grupos mantêm a ordem do registro, e acima de treze quadrados a tira condensa num menu seccionado.

## Terminal no Lugar Certo: Cada Aba Tem Dono

Terminal é onde a multi-conexão deixa de ser interface e vira risco. A regra é explícita: **terminais rodam na máquina que você escolheu**. Um terminal novo abre na máquina da frente; a setinha ao lado do **+**, ou o clique direito nele, abre um na *This device* ou em qualquer máquina salva.

Cada aba carrega o nome da máquina quando não é a local, e uma aba **mantém a máquina para sempre** — não existe aba que migra. É o que impede o acidente clássico de rodar um comando destrutivo na produção achando que estava no notebook. Em SSH o shell é de login sobre a conexão; em máquina por URL ou Cloud é o terminal do **host** daquele gateway, rodando como o usuário do gateway remoto segundo o `terminal` dele, aberto com ticket de uso único que o login da conexão emite. Máquina com Hermes antigo demais para ter terminal de host avisa na aba, em vez de abrir shell local fingindo ser remoto.

## Escopo: o Que Pertence à Máquina e o Que Pertence ao Agente

Abrir um agente disca **a máquina dele**: conversas, sessões e memória vivem na máquina dona do agente, como se você usasse aquela instância direto. Cada par conexão/perfil ganha socket próprio, e o Desktop guarda o descritor do gateway discado para que a próxima abertura entre na mesma conexão.

| Item | Escopo | Consequência prática |
|---|---|---|
| Sessões, memória, cron, canais, arquivos | `(gateway, perfil)` da máquina do agente | Trocar de máquina não leva conversa junto nem deixa canal da anterior no menu |
| Terminal | a máquina escolhida, fixa por aba | Cada aba nomeia sua máquina; remover a máquina fecha as abas |
| Capabilities (Skills / Tools / MCP) | o agente escolhido no seletor **Configuring** | Edita skills, toolsets e MCP **daquela** máquina sem trocar o workspace |
| Aprovações de ferramenta | o backend dono da sessão | O botão de aprovar volta para quem pediu, não para o agente selecionado |
| Menções diretas e delegação | local à máquina, por padrão | Cruzar máquina muda filesystem, credenciais, ferramentas e confiança |

A última linha é decisão de projeto, não limitação: **cruzar fronteira de backend deve ser ponte explícita, não efeito colateral de compartilhar uma janela**. Um agente que delega para outra máquina move arquivos e credenciais entre contextos de confiança diferentes. A multi-conexão é painel único, não pool de execução distribuída.

Sobre persistência: para agente **local**, a primeira abertura roda `hermes gateway ensure` — anexa ao gateway daquele agente ou instala um gateway persistente, que **continua rodando depois que você fecha o app**. Gateways **remotos** o Desktop nunca cria nem mata: cada um é dono do próprio ciclo de vida.

## Atualizar a Frota Inteira em Um Clique

Quem administra várias máquinas conhece a dor de descobrir que uma delas está três versões atrás — geralmente a que ninguém abriu na semana. O registro ataca isso com inventário e fan-out.

Cada linha de **Settings → Machines** mostra a versão da máquina, lida dela mesma. Máquina atrasada ganha selo **Update available (v1.0.2 → v1.0.3)** e botão próprio; Cloud mostra **Updated by Hermes Cloud** e **sem** botão. Máquina inalcançável lê **Version unknown**, em vez de mentir que está em dia — honestidade pequena que decide se dá para confiar no painel. Essas checagens nunca acordam ninguém: o Hermes só pergunta para máquinas com conexão já aberta, para não abrir túnel SSH apenas para ler versão.

Com mais de uma conexão, **Update all instances** pergunta a versão de todas, lista o que vai acontecer com cada uma e atualiza **só as atrasadas**. A distribuição segue o tipo:

| Tipo de conexão | Quem executa | Observação |
|---|---|---|
| Local | o pipeline do próprio app | Mesmo fluxo de Settings → Updates |
| Remota e SSH | a própria máquina, via backend dela | O update roda **lá**, não aqui |
| SSH anexada ao gateway do host | ninguém: pulada com aviso | O Desktop não reinicia aquele gateway; rode `hermes update` no host |
| Hermes Cloud | a plataforma | Pulada com a nota *"Managed by Hermes Cloud"* |
| Docker e Nix | recusa educada, por linha | Backends que gerenciam update por fora |

Cada instância relata de forma independente, então uma máquina inalcançável não trava o lote. Na prática o botão raramente é necessário: existindo mais de um alvo, os caminhos normais do app — **Update now**, **⌘K → Update Hermes**, o toast de atualização — disparam o mesmo fan-out, do backend ativo para as demais máquinas e deixando o Desktop por último.

## Segurança: Onde os Tokens Moram e o Que a Conexão Não Cruza

A multi-conexão concentra credenciais de várias máquinas numa lista, e a documentação é transparente sobre o preço. A lista fica em **`gateway-connections.json`** na home do Hermes — rótulos, URLs, hosts SSH, token de sessão e cabeçalhos extras —, e as credenciais de login OAuth em **`gateway-connection-tokens.json`**. Os dois são **owner-only (`0600`)**, escritos pelo processo principal do Electron e pelo servidor do Webapp; o renderer e os plugins nunca veem os bytes dos tokens.

O ponto desconfortável: **os segredos estão em texto puro nesses arquivos**, e a proteção é a permissão de arquivo, não o cofre do sistema. O motivo é técnico — o servidor do Webapp precisa ler a credencial, então ela não passa pelo keychain.

Três consequências práticas. Primeira: **o backup da home agora inclui credenciais de todas as máquinas** — trate o arquivo como cofre. Segunda: o SDK de plugins expõe `host.connections()` com rótulos, tipos e o id do Primary, **nunca** material de token. Terceira: remover uma conexão também limpa credenciais e sessão de cookie dela — remover é revogar. E um limite que merece repetição: **um backend remoto autenticado pode ler e escrever o seu `.env` e executar comandos**.

## Quando a Multi-Conexão Não Resolve

Ferramenta boa se conhece pelos limites que admite. Quatro casos merecem atenção antes de redesenhar a operação em cima disso.

**Não é pool de execução.** Delegação e menções seguem locais por padrão, porque cruzar backend muda filesystem, credenciais, ferramentas e confiança. Trabalho distribuído continua exigindo desenho próprio (Kanban, worktrees, A2A, API server) — a janela única é ergonomia, não orquestração.

**Não conserta proxy mal configurado.** Se o Test passa no HTTP e o agente aparece mas não abre, o suspeito é o WebSocket: proxy, firewall ou guarda de origem bloqueando `/api/ws` — o sintoma mais comum atrás de Cloudflare Tunnel.

| Sintoma | Causa provável | Correção |
|---|---|---|
| "Connection test failed" | gateway Webapp não alcançável naquela URL | conferir `hermes webapp --status`, túnel/proxy e validade do token |
| Agente aparece e não abre | perna WebSocket falhando (HTTP ok) | liberar `/api/ws` e revisar a guarda de origem do gateway |
| Máquina sumiu do roster | backend fora do ar | o roster lista com erro e segue rediscando em segundo plano |
| "Update Hermes Desktop to chat…" | app anterior à pilha de multi-conexão | atualizar o próprio aplicativo |
| "Could not save the connection" | nome faltando/repetido, URL ou host SSH malformado | a mensagem nomeia a violação exata |

**Não é atalho para dar acesso a pessoas.** A conexão é do app, no seu computador, com os seus tokens. Quem precisa de agente próprio precisa de **perfil** próprio — e, se os dados não podem se cruzar, de instância separada.

## FAQ

**Preciso de VPS para usar multi-conexão?** Não. O registro aceita LAN, Tailscale e Hermes Cloud. A VPS é o caso mais comum porque é onde o agente fica ligado 24 horas.

**E se a VPS cair enquanto eu trabalho?** O painel segue utilizável nas outras. A máquina caída mantém os quadrados com ponto âmbar, e o app redisca no máximo a cada cinco minutos. Falha de inicialização permanente fica estacionada até retentativa explícita.

**Fechar o Desktop para os agentes da VPS?** Não. Gateways remotos têm ciclo de vida próprio e o Desktop nunca os cria nem mata — cron, canais e sessões continuam de pé. Agentes locais também sobrevivem, porque o gateway por agente é serviço persistente.

**As conversas ficam misturadas?** Aparecem todas, mas organizadas: o agrupamento **Machine & agent** dá a cada máquina uma seção recolhível com subseções por agente.

**Posso conectar a mesma máquina duas vezes?** Não por acidente: remotas e Cloud são deduplicadas pela URL normalizada, inclusive entre os tipos; SSH por `usuário@host:porta` mais agente.

**Preciso de login para acessar a VPS pelo Desktop?** Sim, pelo mesmo motivo do Webapp: painel publicado liga o portão. Entre por **Sign in** (OAuth/OIDC) ou **Session token**.

**O Windows serve como máquina remota?** Serve, com uma ressalva: hosts Linux e macOS com `hermes gateway tickets` se anexam ao gateway do host, e as conversas seguem quando você fecha o Desktop; hosts Windows mantêm o caminho privado `serve --isolated`, e `--no-ssh-gateway-attach` força esse modo em todos.

## Veredito

A multi-conexão é a mudança mais subestimada do Hermes Desktop, e é subestimada porque parece arrumação de interface. Não é: ela resolve o problema estrutural de quem tem operação de verdade — várias máquinas, um dono, e a necessidade de saber em segundos o que está onde, em que versão e se está no ar.

Os ganhos são concretos: troca instantânea porque tudo já está conectado, identificadores `@nome-dispositivo` que eliminam a ambiguidade de dois `default`, terminais presos à máquina da aba, Capabilities que edita skills e MCP da máquina certa sem trocar o workspace e atualização de frota com relato independente por instância.

Os limites também são claros: não é pool de execução, não substitui gateway e TLS, não conserta proxy mal configurado e não é caminho para dar acesso a pessoas. Aceitá-los é o que separa uma operação de uma aventura. Se a sua empresa já tem mais de uma máquina rodando agente — e quase todas têm, mesmo que ninguém tenha contado —, este é o momento de organizar o inventário antes de crescer. É a sequência que percorremos na formação: infraestrutura primeiro, painel depois, governança sempre. Para ver o caminho completo, [conheça a formação Inteligência Agêntica](https://inteligenciaagentica.com.br/#oferta).

## Referências

- Hermes Agent — Connecting Desktop to Many Hermes Instances: https://hermesagent.com/docs/user-guide/multi-connection-desktop
- Hermes Agent — Hermes Desktop (backend remoto): https://hermesagent.com/docs/user-guide/desktop
- Hermes Agent — Webapp Authentication: https://hermesagent.com/docs/user-guide/features/webapp-auth
- Hermes Agent — Profiles: https://hermesagent.com/docs/user-guide/profiles
- Hermes Agent — Running Many Gateways at Once: https://hermesagent.com/docs/user-guide/multi-profile-gateways
- Hermes Agent — Bot Mode (roster de agentes): https://hermesagent.com/docs/user-guide/bot-mode
- Hermes Agent — Desktop Native Sign-In: https://hermesagent.com/docs/guides/desktop-native-signin
- Hermes Agent — Security: https://hermesagent.com/docs/user-guide/security
- Hermes Agent — Execution on This Computer: https://hermesagent.com/docs/user-guide/features/execution-on-this-computer
