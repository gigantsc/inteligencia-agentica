---
title: "Hermes Agent no Windows Nativo: Instalação, Gateway no Login e as Armadilhas que Ninguém Documenta"
date: "2026-12-12"
lastmod: "2026-12-12"
summary: "O Hermes Agent roda nativo no Windows 10 e 11, sem WSL, sem Cygwin e sem Docker — instalação sem privilégio de administrador em %LOCALAPPDATA%\\hermes. Este guia mostra o que o instalador realmente faz, o que funciona e o que fica exclusivo do WSL2, como o gateway sobe no login via Task Scheduler e as armadilhas reais de UTF-8, Git Bash, BOM e os.kill que fazem o agente morrer sozinho."
tags: ["Hermes Agent", "Windows", "Instalação", "Gateway", "Infraestrutura", "Agentes 24/7"]
keywords: ["hermes agent windows", "hermes windows nativo", "instalar hermes windows", "hermes gateway task scheduler", "hermes agent sem wsl", "hermes git bash windows", "hermes agent windows 11"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/hermes-windows-native-padrao-20261212.jpg"
featured: false
draft: false
---

> **Em resumo:** O Hermes Agent roda direto no Windows 10 e 11, sem WSL, sem Cygwin e sem Docker. O instalador oficial (`install.ps1`) não pede privilégio de administrador, instala em `%LOCALAPPDATA%\hermes` e coloca o comando `hermes` no PATH do usuário. CLI, TUI, gateway de mensageria, cron, ferramenta de navegador, MCP e dashboard rodam nativos; ficam de fora apenas alguns SDKs opcionais e o painel de terminal embutido do dashboard, que depende de PTY POSIX. Este guia cobre o que o instalador faz por baixo, como o gateway sobe no login usando o Task Scheduler, e as armadilhas concretas — console UTF-8, Git Bash, BOM no PowerShell e o `os.kill(pid, 0)` que no Windows não checa processo: mata.

---

## A Primeira Decisão: Windows Nativo, WSL2 ou VPS?

Quem já automatiza sabe que a pergunta "onde isso vai rodar?" custa mais caro que a instalação em si. No caso do Hermes, há três respostas legítimas, e elas não competem entre si — resolvem problemas diferentes.

**Windows nativo** é o caminho quando o agente precisa das coisas que só existem no seu computador: o Chrome com o seu perfil logado, o ERP desktop, a pasta de rede da empresa, o arquivo que o contador mandou no WhatsApp Web. É o ambiente onde o trabalho de escritório de fato acontece.

**WSL2** é o caminho quando você quer semântica POSIX de verdade — `fork`, sockets UNIX, sinal, PTY real, `rg` e `ffmpeg` se comportando como no Linux. Custa um segundo sistema operacional para administrar: os dados nativos moram em `%LOCALAPPDATA%\hermes`, os do WSL em `~/.hermes`, e toda conversa entre os dois atravessa uma fronteira.

**VPS** é o caminho quando o agente tem que estar de pé às 3 da manhã de domingo sem ninguém logado na máquina. É a escolha para operação 24/7 de verdade, como já vimos no guia de instalação em Ubuntu e Docker.

O detalhe que muda a decisão: os dois ambientes do Windows coexistem limpos. Você pode ter o Hermes nativo para o trabalho de mesa e um WSL2 ou uma VPS para as rotinas que não podem parar.

---

## O Que o Instalador Realmente Faz

O comando é uma linha no PowerShell (ou no Windows Terminal):

```
iex (irm https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.ps1)
```

A forma `irm | iex` importa: ela descarta o BOM do arquivo automaticamente. A variante com `[scriptblock]::Create((irm ...))` não descarta, e é uma das causas mais comuns do erro `The assignment expression is not valid` na primeira instalação.

Sem privilégio de administrador, o instalador executa oito etapas: localiza o Git (ou instala o pin verificado do Git for Windows quando não há nenhum), clona o branch selecionado e aplica um commit opcional, sobe o `uv`, cria o ambiente Python inicial, chama o gerenciador de pacotes para provisionar Python 3.14, os tools exigidos e o extra `all` do Python, gera os lançadores de CLI na pasta `bin` do diretório de dados e a adiciona ao PATH do usuário, prepara a configuração e entra no setup interativo, e — só se você pedir — compila o app desktop com atalhos no Menu Iniciar.

Depois disso, abra uma **janela nova** de PowerShell. Terminais já abertos não releem o PATH; é por isso que o erro `hermes: command not found` aparece logo após uma instalação que deu certo. Confirme com:

```
Get-Command hermes
hermes --version
```

O caminho esperado é `C:\Users\<você>\AppData\Local\hermes\bin\hermes.exe`.

### Pacote MSIX e Microsoft Store: requisito diferente

Existe um segundo caminho, o app desktop empacotado — Microsoft Store ou o `.appinstaller` (MSIX assinado, x64 e ARM64). Ele tem um requisito mais duro: **Windows 11 22H2 ou superior** (`10.0.22621.0`). Em Windows 10, ou Windows 11 anterior ao 22H2, o pacote não instala; use o `install.ps1` ou o WSL2. O pacote MSIX não clona repositório nem compila runtime na primeira execução, porque já traz Python, Node, dependências e interfaces pré-compiladas.

| Cenário | Caminho indicado |
|---|---|
| Windows 11 22H2+ e você quer o app com ícone e atalhos | Microsoft Store ou `.appinstaller` (MSIX) |
| Windows 10 ou Windows 11 < 22H2 | `install.ps1` (fonte) |
| Precisa de POSIX real, `fork`, PTY de terminal | WSL2 |
| Agente tem que rodar sem ninguém logado | VPS Linux |

---

## Matriz de Recursos: o Que Roda Nativo e o Que Não

A documentação oficial é explícita: o suporte a Windows é por recurso e por arquitetura. As interfaces base rodam nativas; alguns SDKs opcionais ficam de fora de alvos específicos.

| Recurso | Windows nativo | WSL2 |
|---|---|---|
| CLI (`hermes chat`, `hermes setup`, `hermes gateway`) | ✓ | ✓ |
| TUI interativa (`hermes --tui`) | ✓ | ✓ |
| Gateway de mensageria (Telegram, Discord, Slack, WhatsApp, 15+ plataformas) | ✓ | ✓ |
| Agendador de cron | ✓ | ✓ |
| Ferramenta de navegador (Chromium via Node) | ✓ | ✓ |
| Servidores MCP (stdio e HTTP) | ✓ | ✓ |
| Ollama / LM Studio / llama-server local | ✓ | ✓ (via rede do WSL) |
| Dashboard web (sessões, jobs, métricas, config) | ✓ | ✓ |
| Painel de terminal embutido do dashboard (`/chat`) | ConPTY via `pywinpty` | PTY POSIX |
| Início automático no login | ✓ (`schtasks`) | ✓ (`systemd`) |

As limitações que importam na prática:

- O adaptador nativo criptografado do Matrix é Linux-only; no Windows, use uma rota por proxy suportada ou um backend Linux.
- No Windows ARM64 nativo ficam de fora o extra do SDK `google-chat` e o motor de wake word openWakeWord — nesse alvo, o Sherpa é o padrão automático de wake word.
- O STT local com Faster-Whisper não existe no Windows ARM64 nativo; use provedor de nuvem ou STT por comando. O Porcupine continua como alternativa de wake engine.

Vale ler isso com calma antes de prometer voz ao cliente: uma feature de voz "que existe no Hermes" não sobrepõe os marcadores de plataforma do `pyproject.toml`.

---

## Git Bash: o Jeito que o Hermes Executa Comandos no Windows

A ferramenta de terminal não chama `cmd.exe` nem PowerShell: ela executa comandos através do **Git Bash**, a mesma estratégia que o Claude Code usa no Windows. Isso evita reescrever cada ferramenta para o dialeto do Windows.

Consequências que aparecem no dia a dia:

- Sintaxe POSIX funciona (`ls`, `grep`, `&&`, aspas simples). Builtins de PowerShell (`Get-ChildItem`, `$env:FOO`) não funcionam dentro dessa shell.
- Caminhos MSYS como `/c/Users/...` funcionam para builtins de shell, mas não são traduzidos para programas nativos — `git -C /c/Users/x` falha, `git -C C:/Users/x` funciona.
- MinGit não substitui o Git for Windows com Bash. O instalador atual também não define `HERMES_GIT_BASH_PATH`.

Se você escreve plugin ou patch, um detalhe de arquitetura vale ouro: ferramentas empacotadas não são instalações de host de uso geral, e um processo Python externo pode falhar ao iniciar um executável de payload WindowsApps com `WinError 5`. Não desligue controle de segurança do Windows para contornar isso — use o lançador do próprio pacote.

---

## UTF-8, Editor e Ctrl+Enter: o Conforto que Evita Bug Fantasma

O console do Windows usa a página de código ativa (normalmente cp1252 ou cp437). Banner, lista de slash commands, painéis Rich e descrições de skill têm Unicode — sem intervenção, qualquer um deles quebra com `UnicodeEncodeError: 'charmap' codec can't encode character`.

A correção é interna e automática: `configure_windows_stdio()` roda cedo em todo entrypoint, muda a página de código para CP_UTF8 (65001), reconfigura `stdout`/`stderr`/`stdin` para UTF-8 com `errors='replace'`, e propaga `PYTHONIOENCODING=utf-8` e `PYTHONUTF8=1` para subprocessos Python. É idempotente e não faz nada fora do Windows.

A saída de emergência existe e é para diagnóstico, não para produção: `HERMES_DISABLE_WINDOWS_UTF8=1` volta ao caminho cp1252 antigo — útil para isolar um bug de encoding.

O mesmo shim resolve o editor. Antes, `Ctrl-X Ctrl-E` e `/edit` simplesmente não faziam nada no Windows, porque o prompt_toolkit tem uma lista fixa de caminhos POSIX (`/usr/bin/nano`, `/usr/bin/vi`...) que nunca resolve ali. Hoje o Hermes define `EDITOR=notepad` como padrão — o Notepad bloqueia até a janela fechar, que é o comportamento necessário. Se você usa VS Code, o `--wait` não é opcional:

```powershell
$env:EDITOR = "code --wait"
```

Sem `--wait`, o editor devolve na hora e o Hermes recebe um buffer vazio. Para valer em toda sessão, coloque a linha no seu `$PROFILE` ou defina como variável de usuário nas Configurações do Sistema.

E o `Ctrl+Enter` insere quebra de linha no CLI dentro do Windows Terminal, VS Code e consoles modernos que respeitem sequências VT. Em `cmd.exe` legado ele colapsa para `Enter` puro — ali, use `Esc` e depois `Enter`.

---

## Gateway no Login: Task Scheduler, Não Serviço do Windows

Esta é a parte que mais confunde quem vem do Linux. No Windows, `hermes gateway install` usa **Tarefas Agendadas** com fallback para a pasta Startup, e não pede administrador.

O que acontece por baixo:

1. **`schtasks /Create /TN Hermes_Gateway /XML <arquivo>`** registra uma tarefa disparada no logon, com principal `InteractiveToken` e `LeastPrivilege` — roda no seu login, com permissões padrão. Registrar pede UAC uma vez; a tarefa em si nunca roda elevada.
2. **Se o `schtasks` for bloqueado por política de grupo**, o fallback escreve um pequeno `Hermes_Gateway.vbs` na pasta Startup, executado oculto por `wscript.exe`. É VBScript, não atalho de `cmd.exe`, porque um console alocado no logon pode receber evento de fechamento e matar o gateway antes de ele terminar de subir.
3. **O gateway é iniciado desacoplado via `pythonw.exe`**, não `python.exe`. Sem console anexado, ele fica imune ao broadcast de `CTRL_C_EVENT` dos processos irmãos — o problema real que matava o gateway quando você dava Ctrl+C em qualquer coisa do mesmo grupo.

Apenas um dos dois mecanismos é mantido: instalar a tarefa remove a entrada da pasta Startup, o fallback é ignorado enquanto a tarefa existe, e `hermes update` ou `hermes doctor --fix` limpam instalações antigas que ficaram com os dois.

A gestão é por linha de comando, sem console sempre aberto:

```
hermes gateway status     # visão única: schtasks + Startup + PID vivo
hermes gateway start      # sobe em segundo plano
hermes gateway stop       # marcador de parada, drenagem e só então kill
hermes gateway restart    # mesma parada com drenagem, depois start
hermes gateway uninstall  # remove tarefa, atalho e arquivo de PID
```

`hermes gateway stop` não mata na hora: escreve um marcador, espera o gateway drenar (limitado por `agent.restart_drain_timeout`, teto de 30 s) e só então força. E `status` é idempotente — pode rodar mil vezes que não derruba nada.

Um comportamento que vale saber: **o início automático no login só é instalado mediante resposta explícita** — `hermes gateway install`, um `Y` em terminal real, ou `HERMES_GATEWAY_INSTALL_START_ON_LOGIN=1`. Um `hermes gateway start` sem TTY não mexe em tarefa nem em Startup. Para pular a pergunta num terminal, `HERMES_GATEWAY_INSTALL_START_ON_LOGIN=0`.

### Por que não um Serviço do Windows?

Porque serviço exige administrador para instalar e amarra o ciclo de vida ao boot da máquina, não ao login do usuário. O usuário típico do Hermes quer o contrário: loga, o gateway está lá; desloga, o gateway vai embora. Se você realmente quer serviço, use `nssm` ou `sc create` manualmente — mas nomeie `Hermes*` ou aponte o binário para dentro da instalação, porque o `hermes update` só reinicia serviços que consegue identificar positivamente como seus.

---

## Onde Ficam os Seus Dados

No Windows nativo, instalação e dados compartilham a mesma raiz. Isso é conveniente e perigoso na hora de reinstalar.

| Caminho | Conteúdo |
|---|---|
| `%LOCALAPPDATA%\hermes\hermes-agent\` | Checkout do código (ausente em instalação só MSIX) |
| `%LOCALAPPDATA%\hermes\tools\` | Store gravável de ferramentas gerenciadas |
| `%LOCALAPPDATA%\hermes\installs\` | Seleção de runtime, journals e gerações de Python |
| `%LOCALAPPDATA%\hermes\bin\` | Lançadores de CLI da instalação por fonte |
| `%LOCALAPPDATA%\hermes\` | Configuração, credenciais, sessões, plugins, skills e logs |

A regra prática: **nunca apague `%LOCALAPPDATA%\hermes` recursivamente** para "consertar" o app. Isso leva junto configuração, autenticação, skills, sessões e logs — e afeta outras instalações que compartilhem a raiz. Reinstalar só substitui a pasta `hermes-agent\`. Para remover de verdade, use `hermes uninstall` (com `--dry-run` antes), ou a remoção de app do Windows no caso do MSIX.

Chaves de API continuam no `.env` dentro de `%LOCALAPPDATA%\hermes`, igual ao Linux. Não coloque segredo em variável de ambiente de usuário: isso o expõe a todo processo do Windows.

---

## As Armadilhas Reais, com Sintoma e Correção

| Sintoma | Causa | Correção |
|---|---|---|
| `hermes: command not found` após instalar | Terminal antigo não releu o PATH | Abrir janela nova; provisoriamente, chamar o `.exe` pelo caminho completo |
| `WinError 193: %1 is not a valid Win32 application` | Script com shebang invocado sem o shim `.cmd` | Usar a variante `.cmd` (`npx.cmd`, não `npx`) |
| `The assignment expression is not valid` no `install.ps1` | BOM UTF-8 no download do script | Usar `irm \| iex` puro ou salvar sem BOM |
| Gateway não fica de pé após reiniciar | Política de grupo bloqueando gatilho `ONLOGON` | `schtasks /Query /TN Hermes_Gateway /V /FO LIST` |
| `/edit` não faz nada mesmo com `$env:EDITOR` | Variável definida só no processo atual | Fechar e reabrir a shell, ou definir no escopo de usuário |
| Navegador sobe mas ferramentas dão timeout | Primeiro start do Chromium é lento | `hermes doctor`, `hermes pm doctor`, ajustar `browser.command_timeout` |
| Acentos e caracteres CJK viram `?` | Shim UTF-8 desativado ou console muito antigo | Conferir `HERMES_DISABLE_WINDOWS_UTF8`; usar Windows Terminal |
| Config quebra depois de `git pull` | BOM em escalar YAML dobrado (`description: >`) | Salvar como UTF-8 sem BOM |

E a armadilha de código, que é a mais instrutiva de todas. No POSIX, `os.kill(pid, 0)` é uma checagem de existência. No Windows, `sig=0` colide com o inteiro do `CTRL_C_EVENT` e o Python encaminha via `GenerateConsoleCtrlEvent(0, pid)` — que transmite Ctrl+C para **todo o grupo de console** daquele PID. É o bug [bpo-14484](https://bugs.python.org/issue14484), aberto desde 2012 e que não será corrigido. Ou seja: qualquer trecho que "checava se o processo estava vivo" estava matando o alvo.

O Hermes migrou todos esses pontos para `psutil.pid_exists()`, e o CI tem um check (`scripts/check-windows-footguns.py`) que reprova qualquer `os.kill(pid, 0)` novo sem marcador de exceção. Se você escreve plugin, a regra é a mesma: nunca `os.kill(pid, 0)` no Windows.

---

## Onde o Windows Nativo Perde (e Isso Importa)

A seção honesta deste guia: o Windows nativo não é a melhor escolha para toda operação, e o motivo é técnico, não ideológico.

**Primeiro, disponibilidade amarrada ao login.** Tarefa agendada dispara no logon do usuário, não no boot da máquina. Se a máquina reinicia e ninguém loga, o gateway não sobe. Se o Windows instala atualização e reinicia de madrugada, a rotina das 6h não roda. Uma VPS com `systemd` sobe o serviço no boot, sem sessão de usuário, sem tela bloqueada, sem economia de energia.

**Segundo, o painel de terminal do dashboard.** A aba `/chat` embutida depende de PTY POSIX e é WSL2-only. No nativo ela existe via ConPTY/`pywinpty`, mas se essa dependência nativa estiver quebrada, o terminal fica indisponível — e WSL é alternativa, não requisito do desenho atual.

**Terceiro, sono e suspensão.** Um desktop doméstico que hiberna é um servidor que para. Para watchdog de verdade, cron de madrugada e fila de trabalho atendida 24h, VPS continua sendo a resposta certa — o custo mensal de uma VPS pequena é uma faixa que costuma ser menor que uma hora de trabalho perdido, e o custo de token não muda: agente consome mais token por tarefa que chatbot, independentemente da máquina onde ele roda.

O que o Windows nativo ganha em troca é o acesso ao contexto local: navegador logado, ERP desktop, unidade de rede, arquivos que nunca vão para a nuvem. Para essas tarefas, ele não é um substituto pior da VPS — é a única opção que funciona.

---

## FAQ

**Preciso de administrador para instalar o Hermes no Windows?**
Não. O `install.ps1` instala em `%LOCALAPPDATA%\hermes` e adiciona ao PATH do usuário sem elevação. A única elevação possível é um UAC ao registrar a tarefa do gateway, e mesmo essa tarefa roda com token padrão.

**O app da Microsoft Store é a mesma coisa que o instalador de script?**
Não. O bundle MSIX é autocontido (Python, Node, dependências e interfaces pré-compiladas), exige Windows 11 22H2 ou superior e expõe aliases `hermes`, `hermes-agent` e `hermes-acp`. O `install.ps1` clona o repositório e compila o runtime, e funciona também no Windows 10.

**Dá para ter o Hermes nativo e o WSL2 na mesma máquina?**
Sim, e eles convivem limpos porque os dados ficam separados: `%LOCALAPPDATA%\hermes` no nativo, `~/.hermes` no WSL. O que não dá é esperar que compartilhem sessões, memória ou skills sem configuração explícita.

**O gateway instalado no login sobrevive a reinício do Windows?**
Sobrevive ao logon seguinte, não ao boot. A tarefa é disparada no login do usuário. Se a máquina reinicia e ninguém entra, o gateway não sobe — é a limitação estrutural que separa Windows desktop de servidor.

**Por que meu comando com PowerShell não funciona dentro do agente?**
Porque a ferramenta de terminal executa via Git Bash. Builtins como `Get-ChildItem` e sintaxe `$env:FOO` não existem nessa shell; use equivalentes POSIX (`ls`, `$FOO`) e passe caminhos nativos em formato `C:/...` para programas nativos.

**Vale migrar o dashboard que eu subo no login para o gateway?**
Se você criou uma tarefa ou atalho para `hermes dashboard`, está rodando uma segunda cópia do Hermes com processo próprio. O comando `hermes gateway migrate --backends --apply` imprime os passos exatos para o Webapp do gateway assumir o endereço — mas, no Windows, a migração automática não existe: ele sai com código 6 e só lista o que fazer.

---

## Veredito

O Windows nativo deixou de ser um remendo. Hoje ele roda a pilha real: CLI, TUI, gateway com 15+ plataformas, cron, navegador, MCP e dashboard. O que ele exige em troca é consciência das diferenças — Git Bash no lugar do PowerShell, tarefa agendada no lugar de serviço, UTF-8 forçado no lugar de locale, e a proibição de `os.kill(pid, 0)`.

Para quem está começando, a recomendação é simples: instale nativo no computador onde o trabalho acontece, valide com uma automação pequena — um resumo diário, uma triagem de e-mail — e só depois discuta servidor. Para quem já tem rotina que não pode falhar, a arquitetura madura é híbrida: o nativo cuida do que depende da sua máquina, e uma VPS Linux cuida do que depende de estar acordado às 3 da manhã.

O erro que mais custa caro não é escolher o ambiente errado. É achar que o ambiente é o problema quando o problema é a rotina não ter dono, nem prova de execução, nem caminho de volta quando falha.

Se você quer montar essa estrutura com acompanhamento — o que instalar onde, o que deixar no desktop e o que mover para servidor — é o que discutimos toda semana na comunidade Inteligência Agêntica, com encontros ao vivo, biblioteca de automações e suporte direto: **[entrar na comunidade](https://inteligenciaagentica.com.br/#oferta)**.

## Referências

- https://hermes-agent.nousresearch.com/docs/user-guide/windows-native
- https://hermes-agent.nousresearch.com/docs/getting-started/installation
- https://hermes-agent.nousresearch.com/docs/getting-started/platform-support
- https://hermes-agent.nousresearch.com/docs/user-guide/windows-wsl-quickstart
- https://hermes-agent.nousresearch.com/docs/reference/cli-commands
- https://hermes-agent.nousresearch.com/docs/reference/package-management
- https://github.com/NousResearch/hermes-agent
