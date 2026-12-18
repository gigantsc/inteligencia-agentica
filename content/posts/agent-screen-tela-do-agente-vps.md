---
title: "Agent Screen: A Tela do Agente na VPS (e a Hora de Assumir o Controle)"
date: "2026-12-18"
lastmod: "2026-12-18"
summary: "O Agent Screen dá a cada agente um desktop Xfce próprio na VPS Linux, transmitido ao vivo para o Hermes Desktop. Você assiste ao que ele faz, assume o teclado e o mouse quando aparece login, 2FA, CAPTCHA ou pagamento, e devolve o controle para ele continuar na mesma sessão. Este guia mostra o que a tela é (e o que não é), como instalar, as cinco configurações que importam, o custo real em RAM e o limite de segurança que a documentação deixa explícito: tela é superfície de trabalho, não fronteira de isolamento."
tags: ["Hermes Agent", "Agent Screen", "Computer Use", "VPS", "Governança", "Operação"]
keywords: ["agent screen hermes", "tela do agente", "hermes computer use screen", "human in the loop agente", "takeover 2fa agente", "agente com desktop na vps", "xfce hermes", "bot_desktop", "computer_use human_has_control", "supervisao de agente ia"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/agent-screen-tela-do-agente-padrao-20261218.jpg"
featured: false
draft: false
---

> **Em resumo:** o Agent Screen dá a cada agente do Hermes um desktop Xfce próprio na máquina Linux onde ele roda e transmite essa tela ao vivo para o Hermes Desktop. Você assiste ao trabalho, clica em **Take over** quando o agente para num login, 2FA, CAPTCHA ou pagamento, resolve a etapa com teclado e mouse e clica em **Hand back**; o agente retoma na mesma sessão de navegador que você acabou de autenticar. A tela fica no servidor, não no seu notebook. O custo é memória (cerca de 1,1 a 1,5 GB por tela aberta com navegador) e o preço é governança: a documentação é explícita ao dizer que a tela é superfície de trabalho, não fronteira de segurança — todos os agentes compartilham o mesmo usuário do sistema operacional, e a porta de DevTools do Chromium é alcançável por qualquer usuário local do host.

---

## A Cena que Todo Dono Reconhece

O agente está no meio de uma tarefa real: emitir uma nota no portal do fornecedor, baixar um extrato no internet banking, protocolar algo no site do governo. Ele navega, preenche, chega até a confirmação — e para. O portal pede o código de seis dígitos que chega no celular do dono, ou um CAPTCHA, ou a confirmação de pagamento. Sem isso, a operação inteira fica parada esperando alguém.

Na maioria das empresas, esse momento é resolvido de forma improvisada: alguém abre um VNC ou AnyDesk e faz o login "por fora". O agente não vê o que foi feito, a sessão dele não é a mesma, e o trabalho recomeça do zero. O Agent Screen fecha essa lacuna: a tela em que o agente trabalha é a mesma que você assume.

## O Que É o Agent Screen (e o Que Ele Não É)

O Agent Screen é o desktop do agente. Em uma máquina Linux sem monitor — o caso normal de uma VPS —, o Hermes sobe um servidor gráfico Xfce por agente e faz o `computer_use` e o navegador com janela (`browser.headed: true`) atuarem nessa tela. O Hermes Desktop se conecta ao gateway e transmite a tela ao vivo, com teclado e mouse disponíveis mediante um clique.

Não é acesso remoto ao seu computador: a tela vive no host do gateway, e se você fechar o notebook o agente continua trabalhando nela. Também não é um segundo agente — é a mesma sessão, o mesmo perfil de navegador e as mesmas credenciais que ele já usa no Telegram ou no terminal. Cada agente tem sua própria tela, perfil e cookies, o que permite saber qual agente estava em qual portal quando algo deu errado.

## Como a Tela Funciona por Dentro

Três peças explicam o funcionamento, e entendê-las evita a maior parte dos problemas de operação.

A primeira é o **Xvnc**, do TigerVNC: servidor X e servidor RFB no mesmo processo, um por agente, escutando apenas em um socket Unix com permissão `0600`. Não há porta TCP nem senha de VNC — só processos do mesmo usuário do gateway alcançam aquele socket. O Xfce sobe componente por componente, sem `xfce4-session`, para nada tentar bloquear a tela ou conversar com o `logind`.

A segunda é o **túnel autenticado**. O Hermes Desktop embute o noVNC e pede ao gateway um ticket de uso único, válido por 30 segundos, pela conexão autenticada que já existe. Com o ticket, abre um WebSocket irmão em `/api/display/ws`, e o gateway faz a ponte do fluxo RFB. Nada de novo é exposto à internet: funciona igual em conexão local, SSH, URL com token e Hermes Cloud.

A terceira é o **lease de controle**, um arquivo em `<HERMES_HOME>/bot-desktop/`. Sem arquivo, o agente controla a tela. Se o arquivo existe mas não pode ser lido, o sistema falha fechado: o agente fica bloqueado até o próximo hand-off bem-sucedido. O gateway descarta teclado, ponteiro e clipboard de qualquer viewer que não detenha o lease no nível do byte RFB — o modo somente-leitura do noVNC é apenas a dica visual.

Quando o terminal do gateway roda em sandbox (`terminal.backend: docker`, `ssh` ou Singularity), a tela vive **dentro do sandbox**, junto com o shell: o `computer_use` e o navegador do agente não atuam fora do limite que você desenhou.

## Ver, Assumir e Devolver

O uso cotidiano cabe em três verbos.

**Ver.** A tela é transmitida ao vivo, com prévia atualizada a cada poucos segundos enquanto o painel está visível. A opção **Auto-open Screen**, por agente e desligada por padrão, traz a aba para a frente na primeira chamada de `computer_use` ou de navegador com janela da execução — sem roubar o foco do teclado, no máximo uma vez a cada 30 segundos.

**Assumir.** O botão **Take over** transfere o controle para você: a borda fica vermelha e seu teclado e mouse passam a dirigir a tela do agente. Enquanto você está no controle, as ferramentas `computer_use` e de navegador do agente são recusadas com `human_has_control`, capturas incluídas. Se dois viewers tentarem assumir, o **Take over** mais recente vence e o anterior volta a assistir.

**Devolver.** **Hand back** devolve o controle ao agente, que recaptura a tela antes de continuar; fechar o painel também devolve. Conexão caída é diferente: se a Wi-Fi cair ou você fechar o notebook segurando o controle, o controle continua seu até você reconectar e devolver — o agente fica trancado fora de uma tela em que você talvez esteja no meio de um login. Depois de um reload, aparece o **Hand back (force)** para destravar. No terminal, `hermes computer-use screen stop --force` libera o lease e encerra a tela; sem `--force`, o comando se recusa a puxar o tapete de um takeover ao vivo.

### Onde a Tela Aparece no Hermes Desktop

| Onde | O que mostra | Para que serve |
|---|---|---|
| **Agents → agente → Scheduled Jobs** | Prévia ao vivo no topo do painel, acima das rotinas, com quem detém o controle | Acompanhar o agente que roda sozinho e perceber cedo quando ele travou |
| **Agents → botão direito → Open Screen** | A tela cheia daquele agente; o mesmo menu tem **Auto-open Screen** | Intervir durante uma execução específica |
| **Sessions sidebar**, agrupada por máquina/agente | A mesma caixa **Screen** sob o cabeçalho de cada agente | Assumir a partir da conversa, sem caçar o agente no menu |

A tela é **desligada por padrão** e nada a inicia por você. O primeiro clique é em **Start screen**; a alternativa é `hermes computer-use screen start` no host, ou `bot_desktop.auto_start: true` para um host headless que deve subir a tela sozinho na primeira chamada de `computer_use` ou de navegador com janela.

## Requisitos e Instalação na VPS

A tela exige um host Linux. macOS e Windows já têm display real, e o painel não é oferecido nessas plataformas. Também é preciso ter o Computer Use habilitado para o agente, com o `cua-driver` instalado.

O instalador não coloca nada silenciosamente: `hermes update` e instalações novas deixam a máquina como está. Quando faltam os pacotes, o painel mostra **Install on host** e executa o gerenciador de pacotes na máquina, pedindo a senha de sudo daquele host em um cartão mascarado que vai só para o host e não é armazenado. Quando o Hermes roda como root, o instalador roda direto; se o host não tem sudo, o painel imprime a linha exata para você executar.

| Distribuição | Pacotes |
|---|---|
| Debian / Ubuntu | `tigervnc-standalone-server xfce4-panel xfwm4 xfdesktop4 xfce4-settings xfce4-terminal dbus-x11 x11-xserver-utils x11-utils xauth fonts-dejavu-core` |
| Fedora | `tigervnc-x11-server xfce4-panel xfwm4 xfdesktop xfce4-settings xfce4-terminal dbus-daemon xsetroot xset xdpyinfo xprop xorg-x11-xauth setxkbmap dejavu-sans-fonts` |
| Arch | `tigervnc xfce4-panel xfwm4 xfdesktop xfce4-settings xfce4-terminal xorg-xsetroot xorg-xset xorg-xdpyinfo xorg-xprop xorg-xauth xorg-setxkbmap ttf-dejavu` |

No Fedora, o binário `Xvnc` está em `tigervnc-x11-server`. E não é o metapacote `xfce4`: ele arrasta protetor de tela, gerenciador de energia e agente polkit — exatamente o que trava ou pede senha em um desktop headless.

Na imagem Docker oficial (`nousresearch/hermes-agent`, que também roda o Hermes Cloud), o gateway roda sem privilégio e a imagem não tem `sudo`. O painel mostra a linha `apt-get` para um operador rodar uma vez como root no container, com `docker exec -u 0`. Para ter o ícone **Browser** no dock, inclua `chromium` nessa linha.

```bash
hermes computer-use screen status    # diz o que falta e imprime a linha exata
hermes computer-use screen install   # instala os pacotes no host
hermes computer-use screen start     # sobe a tela do agente
```

## As Configurações que Importam

São cinco chaves, todas em `bot_desktop`:

| Chave | Padrão | O que faz |
|---|---|---|
| `geometry` | `1440x900` | Tamanho da tela; o viewer escala para caber no painel |
| `auto_start` | `false` | Sobe a tela na primeira chamada de `computer_use` ou navegador com janela |
| `min_free_memory_mb` | `1536` | Recusa iniciar abaixo disso; `0` desliga a checagem |
| `idle_stop_minutes` | `30` | Para a tela sem uso nesse intervalo e fecha o driver ocioso; `0` mantém |
| `placement` | `auto` | `auto`, `terminal` ou `gateway`: onde a tela vive |

O custo real, medido na imagem oficial, é este:

| Componente | Memória aproximada |
|---|---|
| Gateway ocioso | ~300 MB |
| Xvnc + Xfce | ~220 MB |
| Chromium com janela aberta por humano | 0,5–1 GB (uma página: ~550 MB) |
| **Total por tela aberta com navegador** | **~1,1–1,5 GB** |
| Piso prático | 4 GB roda o desktop; 8 GB deixa o takeover com navegador confortável |

CPU não é o gargalo: desktop ocioso fica em torno de 0,01 núcleo e streaming ao vivo, em 0,03. O que pesa é memória, e de verdade é o navegador, não o desktop. Os pacotes ocupam cerca de 930 MB de disco no Debian 13.

Antes de subir uma tela, o Hermes verifica se o host — ou o cgroup do container — tem `min_free_memory_mb` livre; abaixo disso, o painel explica o motivo e o comando se recusa. Tela sem uso para depois de 30 minutos e volta no uso seguinte, então você paga por um desktop apenas enquanto algo está nele. Uma tela assumida por um humano é mantida enquanto o viewer a usar; depois de quatro janelas sem uso, e no mínimo 10 minutos, ela também para e o controle volta ao agente.

## O Caso Real: Login, 2FA, CAPTCHA e Pagamento

O agente diz na resposta e **encerra o turno** quando chega a uma etapa que não deve fazer sozinho — login, 2FA, CAPTCHA, pagamento. O pedido chega no chat em que você estiver, seja Telegram, WhatsApp ou Desktop. Nada fica bloqueado do lado do agente: assumir é sempre uma ação sua, e ele nunca segura uma chamada de ferramenta aberta esperando você.

Você abre a tela, clica em **Take over**, faz a etapa e clica em **Hand back**. O agente recaptura a tela e continua de onde parou, na mesma sessão autenticada — em vez de alguém resolver por fora e o trabalho recomeçar do zero.

Duas ressalvas práticas. A primeira é o teclado: a tela roda com layout US; em teclado ABNT, Y/Z e símbolos chegam trocados durante o takeover. Digite a senha sabendo disso, ou mude o layout com `setxkbmap` naquele `DISPLAY`. A segunda é escolher o instrumento: para login recorrente, o cofre de credenciais é melhor que o takeover, porque a senha nunca passa pelo modelo nem pela tela. O takeover é para o que é irredutivelmente humano — o código que chega no celular, o CAPTCHA, a aprovação do pagamento.

## A Sessão de Navegador que Sobrevive ao Handoff

Enquanto a tela roda, o navegador do agente e o ícone **Browser** do dock são o mesmo Chromium, com um diretório de dados por agente em `<HERMES_HOME>/bot-desktop/browser-profile` (ou o caminho que você fixar em `browser.user_data_dir`). Na prática: o que você autentica durante o takeover é o que o agente usa depois, nas mesmas janelas e no mesmo cookie jar.

Isso é o que torna o recurso útil — e o que exige política. Sessão que sobrevive ao handoff também sobrevive ao expediente: defina se o agente deve sair dos portais sensíveis ao fim do dia, quais perfis podem guardar cookie de banco e o que acontece quando alguém troca a senha. Em container, o perfil sobrevive a reinícios de um container persistente, some com um container efêmero e some quando você aprova a troca de imagem, porque a camada gravável é o que a troca substitui.

## O Limite de Segurança que Quase Ninguém Lê

A frase mais importante da documentação do Agent Screen é curta: **telas são superfícies de trabalho, não fronteiras de segurança**. Os agentes compartilham a conta de usuário do host, os arquivos e a rede — o mesmo modelo de outros produtos de agente hospedado.

Na prática: o socket RFB, o display X, o perfil do navegador e o arquivo de lease pertencem ao usuário do gateway, e qualquer processo rodando como esse usuário — inclusive o tool `terminal` do próprio agente — alcança tudo isso sem passar pelo painel nem pelo lease. O lease é uma cerca no nível da ferramenta, não do sistema operacional. A porta de DevTools do Chromium fica em loopback e é alcançável por **qualquer** usuário local do host; rodar cada agente como um usuário de SO próprio está fora do escopo. O ticket de exibição é de uso único e vale 30 segundos, mas viaja como parâmetro de URL — o noVNC não negocia subprotocolos de WebSocket —, então um proxy reverso pode registrar no log um ticket já gasto. O clipboard nunca é empurrado da tela para os viewers, mas colar na tela funciona.

A conclusão operacional é simples: se o host tem usuários locais não confiáveis, ou se o isolamento entre agentes é requisito de compliance, coloque os agentes em hosts separados. E não digite na tela um segredo que você não confiaria ao agente — ele roda como o mesmo usuário.

## Checklist e Quando Não Usar

Para produzir:

1. Confirme que o host é Linux e que o Computer Use está habilitado com `cua-driver`.
2. Dimensione a memória: 4 GB para o desktop, 8 GB para takeover com navegador.
3. Rode `hermes computer-use screen status` e instale pelo painel, não por receita copiada de blog.
4. Deixe `auto_start: false`, abra a tela sob demanda e ligue `idle_stop_minutes`.
5. Ative **Auto-open Screen** só nos agentes em que ver o trabalho agrega.
6. Defina a política de sessão: quais portais podem persistir login, quem faz logout e quando.
7. Trate o host como compartimento de confiança: um usuário de SO por host e hosts separados quando houver usuários não confiáveis.

Não use o Agent Screen quando o que você quer é isolamento forte entre agentes, quando o host tem outras pessoas com login local, ou quando a tarefa pode ser resolvida pelo cofre de credenciais sem ninguém digitar nada. Também não espere o painel em macOS ou Windows: ali já existe display real, e o recurso não é oferecido.

## FAQ

**O Agent Screen substitui o acesso remoto tradicional?**
Para o trabalho do agente, sim: você vê e assume a tela em que ele opera. Para administrar o servidor, não — continue usando SSH.

**O agente continua trabalhando se eu fechar o Hermes Desktop?**
Sim. A tela vive no host do gateway, não no seu notebook. Fechar o painel devolve o controle ao agente, e ele segue na mesma sessão.

**O que acontece se eu perder a conexão no meio de um takeover?**
O controle continua seu até você reconectar e devolver, e o agente fica bloqueado fora da tela nesse intervalo. Se o painel não atualizar, use **Hand back (force)** ou `hermes computer-use screen stop --force`.

**A senha que eu digito fica visível para o modelo?**
A tela não é fronteira de segurança: o agente roda como o mesmo usuário do SO e tem acesso ao display. Não digite segredos que você não confiaria a ele; para login recorrente, use o cofre de credenciais.

**Funciona em WSL2?**
Sim. Há uma peculiaridade do WSLg: `/tmp/.X11-unix` é montado somente leitura e o `Xvnc` não consegue criar o socket; desmonte e recrie o diretório com permissão de escrita antes de iniciar.

## Veredito

O Agent Screen resolve o que nenhuma automação consegue eliminar por completo: **a etapa que exige um humano**. Antes, essa etapa quebrava o fluxo — o agente parava, alguém entrava por fora e o trabalho recomeçava. Agora ela é um botão: assistir, assumir, devolver, continuar.

Para uma operação pequena, o ganho é de tempo e de rastro: você vê o que o agente faz e intervém no ponto exato, sem abrir mão da sessão. Para uma operação maior, o ganho é de governança: a tela é onde o humano entra sem virar dono da senha, e o lease impede o agente de atropelar quem está no controle.

O que não se deve pedir a ela é isolamento. A documentação é honesta: a tela é superfície de trabalho, não fronteira de segurança, e todos os agentes compartilham o usuário do host. Quem a trata como container seguro descobre o contrário no pior momento; quem a trata como janela de supervisão com controle reversível ganha o que faltava para operar sistemas que só um humano consegue autenticar.

Se você quer ver esse tipo de arquitetura sendo montada na prática — o que delegar, o que revisar, o que custa — é o que discutimos toda semana na comunidade Inteligência Agêntica, com encontros ao vivo, biblioteca de automações e suporte direto: **[entrar na comunidade](https://inteligenciaagentica.com.br/#oferta)**.

## Referências

- https://hermesagent.com/docs/user-guide/features/bot-screen
- https://hermesagent.com/docs/user-guide/features/computer-use
- https://hermesagent.com/docs/user-guide/features/credential-vault
- https://hermesagent.com/docs/user-guide/security
- https://hermesagent.com/docs/user-guide/docker
- https://hermesagent.com/docs/user-guide/features/browser
- https://hermesagent.com/docs/user-guide/desktop
- https://github.com/NousResearch/hermes-agent
- https://github.com/NousResearch/hermes-agent/releases/tag/v1.0.7
