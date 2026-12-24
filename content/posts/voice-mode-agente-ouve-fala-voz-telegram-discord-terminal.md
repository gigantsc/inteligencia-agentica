---
title: "Voice Mode: Como o Agente Ouve Áudio, Fala e Responde por Voz — no Telegram, no Discord e no Terminal"
date: "2026-12-24"
lastmod: "2026-12-24"
summary: "O Hermes já ouve e fala: áudio recebido em Telegram, Discord, WhatsApp, Slack e Signal é transcrito automaticamente, e o Voice Mode permite conversar por voz no terminal, nos mensageiros e em canais de voz do Discord. Este guia mostra as três superfícies de voz, a diferença entre áudio de cliente e comando de operador, o custo real (transcrição local e Edge TTS são gratuitos), onde se ajusta o idioma para português, como funcionam barge-in e a palavra de parada, o wake word \"Hey Hermes\" e os cinco erros de quem liga voz pela primeira vez."
tags: ["Hermes Agent", "Voice Mode", "Áudio", "WhatsApp", "Telegram", "Discord", "Operação"]
keywords: ["hermes voice mode", "agente de ia por voz", "transcrever audio whatsapp", "hermes voz portugues", "stt language pt", "edge tts hermes", "hermes wake word", "hey hermes", "bot discord canal de voz", "agente ouve audio"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/voice-mode-agente-ouve-fala-voz-padrao-20261224.jpg"
featured: false
draft: false
---

> **Em resumo:** o Hermes não é só texto — ele **ouve e fala**. Mensagens de áudio recebidas em Telegram, Discord, WhatsApp, Slack e Signal são transcritas automaticamente e entregues ao agente como texto normal; o Voice Mode acrescenta conversa por voz no terminal (Ctrl+B), respostas em áudio nos mensageiros e entrada em canais de voz do Discord. A transcrição local (faster-whisper) dispensa chave de API e a voz de saída padrão (Edge TTS) é gratuita; o que custa é a voz premium e o modo de conversa em tempo real. O ponto de gestão é separar duas coisas que costumam ser confundidas: **áudio do cliente é transcrição para o agente ler; comando de voz do operador é interface**.

---

## O Que o Voice Mode Resolve — e o Que Ele Não Resolve

A cena é conhecida: o cliente manda um áudio de 40 segundos no WhatsApp e alguém precisa ouvir, entender e responder. Do outro lado, o dono da operação passa o dia com os dois braços ocupados — mesa, carro, depósito — e digitar é pior do que falar. O Voice Mode do Hermes existe para os dois lados dessa moeda, e é importante não misturá-los.[1]

Do lado da entrada, o agente recebe o áudio do cliente **transcrito**. Do lado do operador, existe uma interface de voz de verdade: você fala, ele responde falando. As três superfícies oficiais são a CLI/TUI (tecla de gravação, detecção de silêncio), as respostas em áudio no Telegram e no Discord, e o bot entrando em um canal de voz do Discord para conversar com quem está na sala.[1]

O que o recurso **não** é: telefonia. Ele não atende ligação telefônica nem faz call center. A documentação descreve entrada por microfone local, por mensagem de voz em mensageiros e por canal de voz do Discord — não discagem nem número de telefone. Também não é um "modo conversa" que dispensa o setup: antes de tudo, o agente precisa funcionar por texto (a documentação manda usar `hermes` uma vez e confirmar que ele responde antes de ligar voz).[1]

## As Três Superfícies de Voz

| Superfície | Como se usa | O que precisa estar pronto | Para quem serve |
|---|---|---|---|
| **CLI e TUI** | `/voice on` e tecla de gravação (padrão `ctrl+b`) | PortAudio, `sounddevice` + `numpy`, STT e TTS | Operador no computador, mãos ocupadas |
| **Telegram e Discord (DM ou canal de texto)** | `/voice on` (só responde em áudio quando você manda áudio) ou `/voice tts` (responde em áudio sempre) | Gateway rodando, bot configurado | Resposta rápida pelo celular |
| **Canal de voz do Discord** | `/voice join` com você já dentro da sala | Permissões Connect e Speak, intent de conteúdo, `libopus`, código `discord.py[voice]` | Reunião pequena com o agente na sala |

No terminal, o ciclo é: aperta a tecla, ouve um bipe (880 Hz), fala, o nível de áudio aparece na tela, três segundos de silêncio encerram a gravação (dois bipes, 660 Hz) e o texto vai para o agente. Se o TTS estiver ligado, a resposta é falada — e a gravação **recomeça sozinha**, para você falar de novo sem tocar em nada. O ciclo termina quando você interrompe ou quando três gravações seguidas não detectam fala; se ninguém falar por 15 segundos, a gravação para por conta própria.[1]

Nos mensageiros, o modo fica gravado entre reinícios do gateway. `/voice on` é o modo econômico: só devolve áudio quando você mandou áudio. `/voice tts` devolve áudio para toda mensagem — útil para quem está dirigindo, barulhento para um grupo de trabalho. `/voice status` mostra em que modo está.[1]

No Discord, o bot entra no mesmo canal de voz em que você está. Ele escuta o fluxo de cada participante separadamente, corta a fala após 1,5 segundo de silêncio (depois de pelo menos 0,5 segundo de fala), transcreve, roda o pipeline completo do agente — sessão, ferramentas, memória — e fala a resposta de volta. As transcrições aparecem no canal de texto como `[Voice] @usuario: ...`, junto com a resposta escrita. E o bot **pausa o próprio ouvido** enquanto fala, para não reprocessar a própria voz.[1]

Vale entender o limite de acesso: no Discord, só interagem por voz os usuários listados em `DISCORD_ALLOWED_USERS` (ou nos papéis permitidos). Áudio de qualquer outra pessoa é ignorado.[1]

## O Caminho do Áudio: STT, Turno e TTS

Todo áudio que entra percorre o mesmo caminho de três etapas. Primeiro, **STT** (fala vira texto): o provedor padrão é o local, `faster-whisper`, sem chave de API; se ele faltar, o Hermes instala na própria ambiente e baixa o modelo uma vez. A ordem de preferência é local → Groq → OpenAI, e o modelo local `base` tem cerca de 150 MB.[1][2]

Segundo, o **turno do agente**: o texto cai na conversa igual a uma mensagem digitada, com as mesmas ferramentas, aprovações e memória. Aqui há um detalhe que economiza dinheiro: os turnos falados podem rodar em um modelo mais rápido, configurado no slot `auxiliary.voice_chat` — e o raciocínio vem desligado por padrão nesses turnos, porque resposta falada quer velocidade, não reflexão.[1]

Terceiro, o **TTS** (texto vira fala). Com TTS ligado, a resposta é falada frase por frase enquanto o modelo gera, não depois: o pipeline separa deltas de texto em frases completas, tira markdown, emoji e blocos de raciocínio, e toca cada frase — o primeiro som sai antes de o modelo terminar de escrever.[1]

Como a resposta vai ser ouvida, o Hermes anexa àquela mensagem uma orientação para o modelo falar como quem fala: uma a três frases curtas, sem markdown, sem tabela, sem ler URL em voz alta ("os detalhes estão no chat"). Essa nota viaja na mensagem do usuário, nunca no prompt de sistema — o cache de prompt não é afetado. Quem preferir que a dicção se comporte como texto digitado desliga em `voice.concise_responses: false`.[1]

## Áudio de Cliente Não É Comando de Voz

Essa é a distinção que mais economiza erro de configuração. O áudio que o cliente manda no WhatsApp não pede nenhum Voice Mode: ele é **transcrito por padrão** em Telegram, Discord, WhatsApp, Slack e Signal, e entra na conversa como texto. O agente vê o transcrito como se fosse mensagem escrita.[2]

| | Áudio recebido (mensageiro) | Comando de voz (Voice Mode) |
|---|---|---|
| Origem | Cliente ou equipe manda no chat | Operador fala no microfone ou no canal de voz |
| O que acontece | Transcrição automática → turno normal | Gravação → transcrição → turno → resposta falada |
| Precisa requisição do agente | Não, é o fluxo de entrada | Sim (`/voice on`, `/voice tts`, `/voice join`) |
| Quem configura | Quem opera o gateway (`stt`) | Quem usa o agente (`/voice`) |

Dois ajustes práticos de transcrição. O primeiro: se você desligar `stt.enabled: false`, o Hermes **ainda guarda o arquivo de áudio** e passa o caminho para o agente na mensagem (`[User sent audio: <path>]`) — útil para quem quer classificar, arquivar ou fazer diarização antes.[1] O segundo: áudios longos. OpenAI e Groq aceitam até 25 MB por requisição; Mistral e xAI, 500 MB; Gemini, 70 MB; ElevenLabs, perto de 5 GB. Acima do limite, o Hermes reconverte para AAC 16 kHz mono e, se ainda não couber, corta nas pausas e junta o texto na ordem. Transcrição local não tem limite de upload.[1]

## Quanto Custa Colocar Voz na Operação

A tabela de custos é boa notícia para quem já paga uma assinatura de LLM: **dá para operar voz com zero de API adicional**. O par gratuito é transcrição local (faster-whisper) com Edge TTS (voz de saída, 322 vozes em 74 idiomas, sem chave).[1]

| Função | Opção | Custo | Chave |
|---|---|---|---|
| Transcrição (STT) | Local (faster-whisper) | Grátis | Nenhuma |
| Transcrição (STT) | Groq Whisper | Camada gratuita | `GROQ_API_KEY` |
| Transcrição (STT) | OpenAI Whisper | Pago | `VOICE_TOOLS_OPENAI_KEY` |
| Fala (TTS) | Edge TTS (padrão) | Grátis | Nenhuma |
| Fala (TTS) | NeuTTS / KittenTTS / Piper | Grátis (local) | Nenhuma |
| Fala (TTS) | ElevenLabs | Pago | `ELEVENLABS_API_KEY` |

Quem paga assinatura do Nous Portal ganha OpenAI TTS pelo Tool Gateway, sem chave separada de OpenAI — e em instalação nova `hermes setup --portal` já liga os dois.[1][8]

O que **pesa no bolso** é o modo de conversa em tempo real do Desktop, em que um modelo de fala dedicado (GPT-Live, Grok Voice, Gemini Live, ElevenLabs Realtime) assume a conversa e delega o trabalho para o Hermes. Ali a cobrança é por minuto: por exemplo, US$ 0,05/minuto em chave OpenAI e US$ 0,08/minuto no ElevenLabs Realtime, além de tokens; a chamada do ElevenLabs tem teto de 10 minutos. A documentação é explícita sobre um cuidado de migração: quem já tinha configuração antiga fica fixado no modo encadeado (`chained`) na atualização, para que nada comece a faturar modelo de voz sem pedir.[1]

Regra de bolso para empresa: **voz interna grátis (local + Edge); voz para o cliente (premium) só onde ela vende** — e o modo ao vivo só para quem está com fone, no computador.

## Português: Onde Se Ajusta o Idioma do Áudio

A transcrição não adivinha o idioma sem ajuda. O ajuste global é uma linha no `config.yaml`: `stt.language: "pt"`, um palpite no formato ISO-639-1. Os provedores herdam esse valor; a precedência é `stt.local.language` → `stt.language` → `HERMES_LOCAL_STT_LANGUAGE` → detecção automática. Atenção à pegadinha: **em branco não significa "detectar"** — significa herdar o `stt.language`, que vem com `"en"` por padrão. Para transcrição automática, você precisa apagar o palpite explicitamente.[1][2][10]

| Ajuste | Onde | Efeito |
|---|---|---|
| `stt.language: "pt"` | `config.yaml` | Dica global de idioma para transcrição |
| `stt.provider: local` | `config.yaml` | Fixa transcrição local, sem chave (prioridade local → groq → openai) |
| `tts.edge.voice` | `config.yaml` | Escolhe a voz de saída em português (lista em `hermes tools`) |
| `voice.instructions` | `config.yaml` | Diz ao modelo como falar: idioma, tamanho, pronúncia de nomes |
| `voice.stop_phrases` | `config.yaml` | Palavras que encerram a conversa falada, em qualquer idioma |

O `voice.instructions` é o lugar mais direto para "responda sempre em português" — ele acompanha cada turno falado e é acrescentado à persona dos motores ao vivo. Mensagens digitadas nunca o veem; é uma instrução de voz, não de chat.[1]

Um cuidado específico de língua: o wake word ("Hey Hermes") é reconhecido por som, e a documentação avisa que uma frase que o modelo de palavras-chave não consegue soletrar — como nomes acentuados — é simplesmente ignorada, com aviso no log.[4]

## Barge-in, "Stop" e Respostas Faláveis

Conversa por voz tem uma regra diferente do chat: quem fala por cima, manda. O **barge-in** mantém o microfone vivo do fim da sua fala até o fim da resposta do agente. Se você falar enquanto ele pensa, aquele turno é interrompido e sua fala vira a próxima mensagem; se falar enquanto ele responde, a reprodução corta no instante em que você começa. E o agente **sabe** que foi interrompido — a próxima mensagem carrega uma nota curta dizendo que a resposta foi cortada, para ele retomar ou reagir em vez de agir como se nada tivesse acontecido.[1]

O limiar do barge-in se calibra pelo silêncio da sala, nunca pelo próprio áudio tocando: `voice.barge_in_threshold_multiplier` (3,0) e `voice.barge_in_grace_seconds` (0,5) ajustam a sensibilidade — fone ruim pode pedir 1,5.[1]

Para encerrar a conversa falada sem tocar em nada, a palavra de parada é falada — e a regra é rígida: só vale quando a fala inteira é a palavra configurada (padrão "stop"), de modo que "stop doing that and try X" segue para o agente normalmente. A lista aceita outros idiomas: `["pare", "tchau"]` funciona com `stt.language: pt`. Digits também: digitar a palavra isolada encerra a conversa por voz ativa, e fora de uma conversa por voz "pare" é mensagem comum.[1]

## Wake Word "Hey Hermes": Mãos Livres no PC

Se a ideia é chamar o agente do outro lado da mesa, o wake word faz isso: com `wake_word.enabled: true` (ou `/wake on`), um detector leve escuta o microfone e, ao ouvir a frase, abre uma sessão nova, grava uma fala e responde. O detector roda **no dispositivo**: nenhum áudio sai da máquina antes de você de fato pedir algo. Vem desligado por padrão.[4]

Os motores gratuitos são o openWakeWord (que já embarca o modelo "hey hermes") e o sherpa, de vocabulário aberto — nesse você digita a frase que quiser, "hey coder", "computador", o que for. Há ainda o Porcupine (Picovoice), com camada grátis e chave, cujo keyword padrão é "jarvis", não "hey hermes". A escolha automática segue a plataforma: Windows x64, Apple Silicon e Linux suportados usam openWakeWord; Windows ARM64 nativo e macOS Intel caem para o sherpa.[4]

Três limites merecem estar na parede. Primeiro: **não funciona no gateway** — wake word é de superfícies locais (CLI, TUI, Desktop); Telegram e Discord não têm microfone. Segundo: **um microfone por vez** — o detector libera o microfone enquanto grava um comando. Terceiro: exige STT e TTS prontos, senão a chave se recusa a armar.[4]

Ajustes contra disparo falso: `sensitivity` (padrão 0,6; mais alto = mais rígido) e, no openWakeWord, `confirmation_frames` (padrão 3 — três quadros seguidos acima do limiar, o que derruba o estalo de conversa ambiente). No Desktop, cada agente pode responder à sua própria frase (`hey <perfil>`) e o aplicativo troca de agente ao ouvir. Numa máquina remota sem microfone, o Desktop captura o áudio pelo cliente e manda quadros pelo WebSocket autenticado — a detecção continua no backend.[4]

## Configuração Mínima Que Funciona

O caminho mais curto para ter voz decente em português, sem gastar chave de nuvem:

```yaml
# ~/.hermes/config.yaml
stt:
  provider: local        # transcrição local, sem chave de API
  language: "pt"         # dica global de idioma (ISO-639-1)
  local:
    model: base          # ~150 MB; small é melhor, large-v3 é o topo
tts:
  provider: edge         # voz padrão gratuita (322 vozes, 74 idiomas)
  edge:
    voice: "pt-BR-FranciscaNeural"   # exemplo; confirme a lista em hermes tools
voice:
  instructions: "Fale em português do Brasil, respostas curtas."
  stop_phrases: ["pare", "tchau"]
```

Depois, reiniciar o gateway e, no chat, `/voice on`. Para o Discord, além de convidar o bot com as permissões de Connect e Speak, são necessários opus instalado na máquina do gateway (`libopus0` no Ubuntu) e a intent de conteúdo de mensagem habilitada no portal do desenvolvedor. Se estiver rodando Hermes em Docker num desktop Linux, o container também precisa de acesso ao socket de áudio do host.[1][7][9]

## Os Cinco Erros de Quem Liga Voz pela Primeira Vez

| Sintoma | Causa provável | Correção |
|---|---|---|
| "No audio device found" no terminal | PortAudio ausente | `sudo apt install portaudio19-dev` ou `brew install portaudio` |
| Bot entra no canal de voz e não escuta | Usuário fora de `DISCORD_ALLOWED_USERS`, mutado, ou sem o evento de fala nos primeiros segundos | Incluir o ID na lista; falar logo após entrar |
| Bot ouve e não responde | Transcrição indisponível ou modelo sem acesso | Instalar `faster-whisper` ou definir `GROQ_API_KEY`; ver `~/.hermes/logs/gateway.log` |
| Responde em texto, mas não fala no canal | TTS falhando (chave, cota) | Conferir a chave; Edge TTS é o fallback gratuito |
| Transcrição sai como frase fantasma | Ruído ambiente ou silêncio longo; o Whisper "inventa" texto | O filtro pega 26 frases conhecidas em vários idiomas; baixe o ambiente e revise `silence_threshold` |

Há mais um, que não é falha: no macOS o detector pode mostrar "escutando" e nunca acordar. O microfone é concedido por processo, e o ouvinte roda no backend Python — sem permissão própria, o sistema entrega um fluxo que só traz silêncio. A correção é habilitar o backend em Privacidade e Segurança → Microfone e alternar o wake word.[4]

## FAQ

**O agente entende áudio no WhatsApp?** Sim. Mensagens de voz em Telegram, Discord, WhatsApp, Slack e Signal são transcritas automaticamente e entram na conversa como texto comum. Não precisa usar comando nenhum.[2]

**Preciso pagar alguma coisa para ouvrir voz?** Não. Transcrição local e Edge TTS são gratuitos e sem chave. Pagam-se ElevenLabs, OpenAI e outros provedores premium; assinatura Nous Portal já cobre OpenAI TTS pelo Tool Gateway.[1][8]

**Como faço o agente responder em áudio no Telegram?** Use `/voice on` (responde em áudio só quando você manda áudio) ou `/voice tts` (responde em áudio em toda mensagem). A preferência persiste entre reinícios do gateway.[1]

**Como faço ele falar em português?** Três lugares: `stt.language: \"pt\"` para a transcrição entender o idioma, `tts.edge.voice` para escolher a voz, e `voice.instructions` para pedir resposta curta em português do Brasil. O botão de idioma da interface não muda a fala do agente.[1]

**O bot pode ficar sentado num canal de voz do Discord a noite toda?** Pode, desde que esteja no canal com as permissões Connect e Speak, e o microfone de cada pessoa só vale para quem está autorizado. Com duas ou mais pessoas na sala, o modo Grok Voice exige um nome de ativação para começar um trabalho.[1]

**O wake word funciona no Telegram?** Não. Ele roda apenas nas superfícies locais (CLI, TUI e Desktop) e exige microfone na máquina onde o backend roda.[4]

**Posso dizer "pare" em português para encerrar?** Sim. `voice.stop_phrases` aceita qualquer idioma; só vale quando a fala inteira é a palavra.[1]

**Consegue atender ligação telefônica?** Não. A documentação descreve microfone local, mensagens de voz e canal do Discord. Para consumo de telefonia, o desenho é outra coisa.[1]

## Veredito

Voice Mode é uma daquelas features que a maioria desliga depois de três dias — por escolha de configuração, não por defeito. O ganho está menos em "conversar com o robô" e mais em dois casos concretos: **o áudio do cliente deixa de ficar na fila** porque a transcrição o entrega na conversa como qualquer texto, e **o operador com as mãos ocupadas** continua despachando por voz em vez de parar para digitar.

O desenho de custos também está do lado certo para uma empresa pequena: transcrição local e Edge TTS saem de graça, e a cobrança por minuto só aparece se você instalar um motor de fala em tempo real no Desktop. Comece pela configuração mínima com `stt.language` em português, teste com `/voice on` no chat antes de mexer no Discord, e trate o wake word como o que ele é: um recurso de escritório, não de gateway.

Se o tema é colocar prática de IA no seu negócio, com desenho antes do hype, veja [a formação Inteligência Agêntica](https://inteligenciaagentica.com.br/#oferta).

## Referências

- Hermes Agent — Voice Mode: https://hermesagent.com/docs/user-guide/features/voice-mode
- Hermes Agent — Voice & TTS (transcrição em Telegram, Discord, WhatsApp, Slack e Signal): https://hermesagent.com/docs/user-guide/features/tts
- Hermes Agent — Guia: Use Voice Mode with Hermes: https://hermesagent.com/docs/guides/use-voice-mode-with-hermes
- Hermes Agent — Wake Word ("Hey Hermes"): https://hermesagent.com/docs/user-guide/features/wake-word
- Hermes Agent — Configuration: https://hermesagent.com/docs/user-guide/configuration
- Hermes Agent — Telegram Setup: https://hermesagent.com/docs/user-guide/messaging/telegram
- Hermes Agent — Discord Setup: https://hermesagent.com/docs/user-guide/messaging/discord
- Hermes Agent — Nous Tool Gateway: https://hermesagent.com/docs/user-guide/features/tool-gateway
- Hermes Agent — Docker (ponte de áudio no desktop Linux): https://hermesagent.com/docs/user-guide/docker
- Hermes Agent — Environment variables: https://hermesagent.com/docs/reference/environment-variables
