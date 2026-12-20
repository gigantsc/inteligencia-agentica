---
title: "Hermes Webapp: o Painel do Agente no Navegador — e Quem Pode Entrar Nele"
date: "2026-12-20"
lastmod: "2026-12-20"
summary: "O painel web antigo do Hermes (`hermes dashboard`, porta 9119) foi marcado como descontinuado na documentação oficial: quem assume o lugar é o Webapp do gateway (`hermes webapp`, porta 9120), a área de trabalho do Hermes Desktop aberta no navegador. Este guia explica o que muda na prática, quando o portão de login liga sozinho, os quatro provedores de entrada aceitos, o comportamento fail-closed quando falta credencial, a migração em dois comandos com rollback e a regra mais importante para uma empresa: todo mundo que entra no painel age como você."
tags: ["Hermes Agent", "Hermes Webapp", "Segurança", "Governança", "Acesso Remoto", "Operação"]
keywords: ["hermes webapp", "hermes dashboard descontinuado", "painel hermes no navegador", "hermes webapp porta 9120", "autenticacao webapp hermes", "hermes gateway migrate backends", "um dono por hermes", "acesso remoto agente de ia seguro", "tailscale serve hermes", "cloudflare tunnel hermes webapp"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/hermes-webapp-painel-navegador-quem-entra-padrao-20261220.jpg"
featured: false
draft: false
---

> **Em resumo:** o painel web clássico do Hermes (`hermes dashboard`, na porta `9119`) está **marcado como descontinuado e em processo de remoção** na documentação oficial. O que ocupa o lugar dele é o **Webapp do gateway** (`hermes webapp`, porta `9120`): a área de trabalho do Hermes Desktop aberta dentro do navegador. A troca parece cosmética, mas muda três coisas de verdade na operação. Primeiro, o portão de login **liga sozinho** no instante em que o painel deixa de ser local — e não existe modo inseguro para desligá-lo. Segundo, se faltar um provedor de autenticação, o Webapp **não sobe** (falha fechada), em vez de abrir sem senha. Terceiro, e mais importante para quem tem equipe: **todo mundo que entra no painel age como você** — mesmas conversas, mesma memória, mesmas ferramentas, mesmo terminal. Neste guia você vê o que muda, como migrar do dashboard antigo em dois comandos com direito a rollback, e como decidir entre dar um perfil ou uma instância separada para cada pessoa.

---

## O Painel que Ficou Velho: o `hermes dashboard` Está de Saída

Durante meses, o painel web do Hermes foi a forma mais confortável de operar o agente sem decorar comandos: abrir `hermes dashboard`, cair em `http://127.0.0.1:9119` e gerenciar tudo por ali. A documentação oficial agora abre a página desse recurso com um aviso sem meias palavras: o dashboard autônomo está **descontinuado e sendo removido**, e a orientação é usar o **Webapp do gateway** (`hermes webapp`) ou o **Hermes Desktop**. O `hermes serve` também deixou de ser o caminho recomendado para hospedar conversas — o gateway passou a ser o backend suportado do Desktop, do Webapp e dos apps móveis.

Isso não é detalhe de entusiasta. Quem montou a operação em cima do `9119` precisa saber que o endereço não desaparece sozinho, mas muda de dono: o Webapp pode assumir a mesma porta servindo outra interface. E quem nunca usou painel nenhum precisa entender por que vale a pena usar agora — o Webapp não é uma tela de configuração a mais, é o ambiente completo do agente dentro do navegador.

A leitura correta é a de sempre em infraestrutura: quando o fornecedor aposenta uma peça, você planeja a troca com calma, com rollback na mão e com a pergunta que deveria ter feito desde o começo — quem entra nesse painel, e o que essa pessoa vê?

## O Que É o Webapp (e o Que Ele Não É)

O Webapp é o **espaço de trabalho do Hermes Desktop servido pelo gateway** em um listener HTTP/WebSocket próprio. Rodar `hermes webapp` liga esse listener; na configuração manual, os campos ficam sob `webapp:` no `config.yaml`, com `enabled`, `host`, `port` e `public_url`. O padrão é conservador de propósito: `host: 127.0.0.1` e `port: 9120`. Enquanto escuta só no loopback, o painel é alcançável apenas daquela máquina, não exige provedor de login e `hermes webapp` abre o navegador com um **link privado de uso único**.

Não confunda com o dashboard antigo. Depois de uma migração, o endereço antigo passa a servir o Webapp, e as páginas do Web Dashboard **não estão mais lá** — Chat, Sessões, Arquivos, Analytics, Modelos, Logs, Cron, Skills, Plugins, MCP, Canais, Webhooks, Perfis, Config, Chaves e Sistema. O Webapp é outra interface. Também não é a mesma coisa que abrir o Desktop: os clientes nativos (CLI, TUI e o aplicativo Desktop) continuam conversando com o gateway pelo socket local e **não passam pelo login do navegador**.

Há limites técnicos que evitam surpresa. Endereços que não sejam um IP real da máquina são recusados — nome de host, loopback fora do padrão (`127.0.0.2`), faixas de broadcast, multicast ou reservadas. Se a porta já estiver ocupada, o gateway atende apenas os clientes nativos e informa o conflito em `hermes webapp --status`. Em Docker, o `host` precisa ser `0.0.0.0`: o loopback do container não é alcançável pela porta publicada nem por um proxy em outro container.

## A Regra que Muda Tudo: Um Dono por Hermes

A frase mais importante da documentação de autenticação do Webapp não fala de OAuth, de túnel nem de senha. Ela diz: **o login só decide se um navegador ou aplicativo remoto pode abrir o Webapp; ele nunca cria uma segunda identidade**. Todos que entram **agem como você**: veem e retomam as mesmas conversas, compartilham a mesma memória, dirigem o mesmo agente com as mesmas ferramentas e recebem o mesmo terminal daquela máquina. Não existem listas de conversas, memórias ou permissões por usuário dentro de um perfil — e nenhuma está planejada.

Para uma empresa, isso deveria acender uma luz amarela. Se o seu agente tem acesso ao e-mail do financeiro, ao ERP, às planilhas de custo e ao terminal da VPS, entregar o painel a um colaborador é entregar **o seu agente** a ele — com o seu histórico, as suas instruções e os seus acessos. Não é um problema de confiança pessoal; é um problema de desenho. O Hermes é um agente pessoal com um dono, e a pergunta certa nunca é "como dou permissão parcial?", e sim "quem precisa de um agente próprio?".

## Quando o Portão de Login Liga — e Quando Ele Não Liga

O comportamento é determinístico e vale memorizar, porque é ele que separa um painel doméstico de um painel exposto.

| Configuração do Webapp | Portão de login | Como se entra |
|---|---|---|
| `host` em loopback (`127.0.0.1`, `::1`, `localhost`) e sem `public_url` | **Desligado** | `hermes webapp` abre um link privado de uso único |
| `host` em `0.0.0.0`, `::` ou um IP da máquina (LAN ou Tailscale) | **Ligado** | Abrir a URL e entrar por um provedor configurado |
| `public_url` apontando para origem fora do loopback (mesmo com `host` em `127.0.0.1`) | **Ligado** | Abrir a URL pública, atrás do túnel ou proxy, e entrar |

Não existe atalho. A documentação fecha a porta: **não há modo `--insecure` nem bind público sem autenticação**. A antiga flag `--insecure` virou no-op. Se você quer acesso sem login a partir de outra máquina, a única forma aceita é manter o `host` em `127.0.0.1` sem `public_url` e chegar por um túnel SSH.

Esse desenho agrada quem opera: o portão liga pelo simples fato de você publicar o painel. O esquecimento humano deixa de ser o vetor de falha.

## Os Quatro Provedores de Entrada

Com o portão ligado, o Hermes precisa de pelo menos um provedor. Quatro vêm embutidos.

| Provedor | Como funciona | Quando faz sentido | O que exigir de você |
|---|---|---|---|
| **Nous Research (OAuth)** — recomendado | Login verificado contra a sua conta Nous Portal; registro criado por `hermes webapp register` e guardado em `webapp/sign-in-registration.json` | Acesso remoto em geral: Tailscale Serve, Cloudflare Tunnel, proxy TLS, Hermes Desktop e Hermes Mobile | Estar logado no Portal (`hermes auth add nous`); tokens de acesso de 15 minutos |
| **OIDC próprio** | Qualquer provedor OpenID Connect conforme: Keycloak, Authentik, Zitadel, Authelia, Auth0, Okta, Google | Empresa que já tem diretório de identidade e quer o painel sob a política dela | `issuer` e `client_id`, cliente público com PKCE (`S256`) e HTTPS fora do loopback |
| **Token de sessão de deploy** | `HERMES_DASHBOARD_SESSION_TOKEN` vira credencial de primeira classe; sem tela de login | Provisionamento declarativo (Nix/agenix, containers, Desktop remoto por token) | Tratar o token como senha: quem tem o token tem acesso total |
| **Usuário e senha** — desencorajado | `hermes webapp password` grava usuário, hash `scrypt` e um segredo de assinatura; sessão de 12h por padrão | Último recurso em rede isolada ou offline, sem IdP alcançável | Nunca em host exposto à internet; segredo fixo, senão cada reinício desloga todos |

O provedor básico tem detalhes que denunciam se alguém o configurou com cuidado. O hash usa `scrypt` e a chave de assinatura é vinculada ao usuário e à senha — trocar qualquer um dos dois encerra todas as sessões. O login é limitado por IP (10 tentativas por minuto, depois HTTP `429`) e devolve `401` genérico para usuário inexistente e senha errada, evitando enumeração de contas. Se o `secret` ficar vazio, cada reinício desloga todo mundo; por isso `hermes webapp password` salva um segredo persistente, e em Docker ou systemd você deve provisionar `HERMES_DASHBOARD_BASIC_AUTH_SECRET` com valor aleatório de verdade.

Já o OIDC tem uma pegadinha de governança que vale ouro: **toda conta que o seu provedor admitir no aplicativo age como dono da máquina**. O Hermes avisa no boot e no `hermes doctor` porque não consegue inspecionar as regras de atribuição do seu IdP. A correção é no IdP: restrinja o aplicativo à sua conta.

## Fail-Closed: o Que Acontece Quando Falta Provedor

O comportamento padrão quando o portão deveria ligar e não há provedor é o que você quer em infraestrutura séria: **o Hermes não serve um Webapp remoto sem autenticação**. O gateway continua de pé, atendendo CLI, TUI e Desktop local no loopback, mas o listener do Webapp fica desligado. `hermes webapp --status` imprime o motivo e, depois de corrigir, basta `hermes gateway restart`.

Os códigos de saída contam a história para quem automatiza. Quando a própria configuração decidiu a recusa, o processo sai com **`78` (`EX_CONFIG`)** — e as units geradas já vêm com `RestartPreventExitStatus=78`, então o serviço para de tentar reiniciar até você consertar. Quando um plugin que poderia registrar um provedor ainda não terminou de carregar, a saída é **`1`**, e as units tentam de novo. É a diferença entre "está mal configurado, me acorde" e "espera um segundo, estou subindo".

Um detalhe que já custou horas de suporte: o gateway lê as credenciais **do próprio ambiente**, do `~/.hermes/.env`, do `config.yaml` e do `webapp/sign-in-registration.json`. Credencial passada só para outro processo não chega. Se o login não aparece, o primeiro suspeito é onde a variável foi exportada.

## Colocando o Painel no Mundo: Tailscale Serve, Cloudflare Tunnel ou LAN

Com o portão ligado, falta escolher por onde o painel chega até você. A regra dura aparece em caixa de aviso: **nunca faça port-forward da porta `9120` para a internet sem TLS na frente**. O Webapp escuta HTTP puro no loopback; expor isso cru vaza tokens de sessão e o controle total do agente.

| Caminho | O que faz | Cuidados que a doc exige |
|---|---|---|
| **Tailscale Serve** | HTTPS só dentro da sua tailnet em `https://<máquina>.<tailnet>.ts.net`, encaminhando para `127.0.0.1:9120` | Usar `tailscale serve`, **nunca `tailscale funnel`** (o funnel publica na internet); habilitar certificados HTTPS registra o hostname em logs públicos de Certificate Transparency |
| **Cloudflare Tunnel** | Túnel de saída com URL própria, sem abrir porta no roteador, servindo Mobile, Desktop e navegador no mesmo endereço | Usar túnel **nomeado**, nunca quick tunnel (`trycloudflare.com`), cuja URL muda a cada reinício e quebra o callback OAuth; não colocar Cloudflare Access na frente se você usa os apps Desktop/Mobile |
| **LAN direta (`0.0.0.0`)** | Painel na rede local, atrás do mesmo portão | Em `http://` fora do loopback, o navegador desliga APIs de contexto seguro: Agent Screen, microfone, área de transferência e notificações param de funcionar |
| **Proxy TLS próprio** | Caddy, nginx ou Traefik terminando HTTPS | Se o proxy roda em outro host ou container, listar o IP ou CIDR dele em `dashboard.trusted_proxies`; o Hermes rejeita `*` e `0.0.0.0/0` |

O encadeamento do Tailscale Serve vale decorar: `tailscale serve status` para não sobrescrever a rota da 443, `tailscale serve --bg 9120`, `hermes auth add nous`, `hermes webapp register --public-url https://<máquina>.<tailnet>.ts.net`, `hermes webapp --host 127.0.0.1 --port 9120 --no-open` e `hermes gateway restart --detach`. O `host` continua no loopback: quem publica é o túnel.

Duas armadilhas merecem destaque. O Webapp lê **`webapp.public_url`**, e nunca `dashboard.public_url` ou `HERMES_DASHBOARD_PUBLIC_URL` — nomes legados do dashboard descontinuado. E, quando o proxy roda em outro host, apenas pares confiáveis podem informar `X-Forwarded-Proto` e `X-Forwarded-For`; sem isso, o `Secure` dos cookies e o limite de tentativas de login usam o IP do proxy, e a auditoria registra o proxy em vez do visitante.

## Migrando do Dashboard Antigo para o Webapp

A migração é a parte que assusta e a que a engenharia do Hermes resolveu melhor. `hermes gateway migrate --backends` **só mostra o plano** e verifica bloqueios; nada muda. Depois de revisar, `--apply` executa. Há ainda `--status` para ver a última execução, `--restore` para desfazer uma migração concluída, `--dry-run` para impedir mudanças mesmo com `--apply` e `-y` para pular a confirmação.

O comportamento central: o Webapp **assume o endereço existente** do `hermes dashboard` ou do `hermes serve`. Se o dashboard roda em `:9119`, o Webapp se muda para `:9119`; instalações novas ficam em `:9120`. O login Nous OAuth é preservado: se o cliente do dashboard já funciona em `:9119`, o Hermes deixa de lado o registro obsoleto do `:9120`.

A segurança em volta disso é o que dá tranquilidade. Antes de alterar qualquer coisa, o comando grava o estado atual em `backend_migration.json`, com backups de `config.yaml` e `.env` em modo `600`. Execução interrompida é revertida pela próxima — nunca continua de onde parou. Qualquer falha devolve exatamente o que aquela execução mudou. E há recusas explícitas (saída `3`) em cenários de dor de cabeça, como `config.yaml` sendo link simbólico ou outro backend antigo ainda rodando para o mesmo home.

Depois da migração, o endereço antigo serve o Webapp e as páginas do dashboard somem dali. Em endereço com login, cada navegador entra mais uma vez; em loopback sem login, digitar o endereço mostra um aviso e o caminho passa a ser rodar `hermes webapp` naquela máquina. E `hermes dashboard` não sobe mais na porta do gateway: identifica o gateway, sai com código `78` e oferece `--port <outra>` — que seria, na prática, uma segunda cópia do Hermes com conversas próprias.

Duas exceções honestas: agente rodado pelo Hermes Cloud **nunca é movido** (sai com `6`), e o `hermes update` apenas **avisa** que existe backend antigo — não migra, não para e não reinicia nada.

## Dar Acesso a Outra Pessoa: Agente, Perfil ou Instância

Se o painel inteiro é "você", como resolver a vida real de uma empresa pequena com sócio, secretária e estagiário de operações? A resposta depende de uma pergunta: essas pessoas podem ver os dados umas das outras?

| Necessidade | Resposta correta | O que fica separado | O que **não** fica |
|---|---|---|---|
| Colega de confiança na mesma máquina | Um **agente** por pessoa: `hermes profile create <nome>` | Configuração, conversas, memória e skills daquele agente | O Webapp e o login: agentes multiplexados no gateway padrão compartilham a mesma interface, e qualquer pessoa logada pode trocar de agente |
| Agente com painel e porta próprios | Marcar `gateway.standalone: true` no agente | Gateway, porta e configuração de login próprios | A fronteira de segurança: agentes sob o mesmo usuário do sistema leem os arquivos uns dos outros pelo terminal |
| Pessoas que não podem cruzar dados | Uma **instância** separada: outro usuário do SO, container, VM ou máquina | Tudo, inclusive login e armazenamento | Nada compartilhado — é a fronteira que a política de segurança do projeto nomeia para separar dados de pessoas |

O erro clássico é criar dois logins no mesmo painel esperando isolamento. Não existe. E `--isolated` no dashboard antigo também não resolvia: a documentação diz, com todas as letras, que aquilo é conveniência de roteamento, não isolamento entre inquilinos.

## Auditoria, Saída e Higiene de Sessão

Painel com login precisa de rastro, e o Webapp tem. Cada início de login, sucesso, falha, falha de verificação de sessão e ação de controle de par é escrito como **uma linha JSON** em `$HERMES_HOME/logs/dashboard-auth.log`. Campos sensíveis — `access_token`, `refresh_token`, `code`, `code_verifier`, `state` e o cabeçalho `Authorization` — são redigidos antes de gravar.

A saída também é controlada. `hermes webapp --sign-out` encerra todos os navegadores de uma vez: fecha os sockets ativos (inclusive telas do Agent Screen), revoga links de uso único e força nova autenticação em quem passou pelo portão. Aplicativos nativos que fizeram login por conta própria continuam logados.

Os tempos de vida ajudam a calibrar o risco. O token do provedor Nous dura 15 minutos; o básico usa 12 horas por padrão. Os cookies de sessão são `HttpOnly`, com `SameSite=Lax` e `Secure` sempre que a conexão é HTTPS — inclusive quando o HTTPS vem de `X-Forwarded-Proto` de um proxy confiável.

E a verificação final é um comando: `curl -s http://<host>:9120/api/status | jq '.auth_required, .auth_providers'` deve responder `true` e listar o provedor esperado (`nous`, `basic`, `self-hosted` ou `session-token`). Se vier `false`, você acha que publicou e não publicou.

## FAQ

**O Webapp substitui o Hermes Desktop?** Não. Ele serve a mesma área de trabalho no navegador; o Desktop nativo continua existindo e conecta pelo socket local do gateway, sem passar pelo login do navegador.

**Preciso de login para usar o painel no meu próprio notebook?** Não. Com `host` em loopback e sem `public_url`, o portão fica desligado e `hermes webapp` abre um link privado de uso único. O login aparece no momento em que você publica o painel.

**Existe alguma forma de abrir o painel sem senha na rede da empresa?** Não existe modo inseguro. A saída aceita é manter o Webapp em loopback e chegar por túnel SSH, ou publicar com TLS e provedor de autenticação.

**Posso dar login para meu sócio sem ele ver minhas conversas?** Não no mesmo painel: qualquer pessoa autenticada age como o dono da máquina. Para separar, crie um agente por pessoa (`hermes profile create`) e, se os dados não podem se cruzar, uma instância separada.

**O que acontece se eu migrar e me arrepender?** `hermes gateway migrate --backends --restore` devolve `config.yaml` e `.env` a partir dos backups e recoloca o backend antigo no endereço dele. O comando recusa a reversão se esses arquivos mudaram depois da migração, para não apagar suas edições.

**Meu agente na nuvem da Nous também migra?** Não. Agentes rodados pelo Hermes Cloud são explicitamente excluídos da migração; o comando informa isso e não altera nada.

## Veredito

A troca do dashboard pelo Webapp não é vaidade de interface: é a passagem de um painel doméstico para uma superfície de acesso remoto com regras claras. O ganho é grande — área de trabalho completa no navegador, portão que liga sozinho ao publicar, falha fechada quando falta credencial, auditoria em JSON, migração com backup e rollback, e quatro caminhos de autenticação conforme a maturidade da empresa.

O risco também é claro, e é humano, não técnico: **um login no painel é o seu agente inteiro**. Se a sua operação tem mais de uma pessoa, a decisão que importa não é qual provedor de login usar — é quantos agentes e quantas instâncias a sua empresa precisa antes de abrir a primeira porta. Para estruturar isso com método, o passo natural é montar o agente na VPS com acesso remoto e só depois distribuir acessos: é a sequência que trabalhamos no curso, com infraestrutura e governança — [conheça a formação Inteligência Agêntica](https://inteligenciaagentica.com.br/#oferta).

## Referências

- Hermes Agent — Webapp Authentication: https://hermesagent.com/docs/user-guide/features/webapp-auth
- Hermes Agent — Web Dashboard (aviso de descontinuação e migração): https://hermesagent.com/docs/user-guide/features/web-dashboard
- Hermes Agent — Desktop (área de trabalho no navegador): https://hermesagent.com/docs/user-guide/desktop
- Hermes Agent — Profiles: https://hermesagent.com/docs/user-guide/profiles
- Hermes Agent — Security: https://hermesagent.com/docs/user-guide/security
- Hermes Agent — Docker (Webapp em container e atrás de proxy): https://hermesagent.com/docs/user-guide/docker
- Hermes Agent — CLI Commands (`hermes webapp`, `hermes gateway migrate`): https://hermesagent.com/docs/reference/cli-commands
- Hermes Agent — Mobile: https://hermesagent.com/docs/user-guide/mobile
- Nous Portal (assinatura e Tool Gateway): https://hermesagent.com/docs/integrations/nous-portal
