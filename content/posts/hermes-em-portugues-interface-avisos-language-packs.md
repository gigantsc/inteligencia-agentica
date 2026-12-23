---
title: "Hermes em Português: Como Traduzir a Interface, os Avisos e o Vocabulário do Seu Agente"
date: "2026-12-23"
lastmod: "2026-12-23"
summary: "O Hermes já fala português na interface, mas não fala português do Brasil: o idioma vem como pt, e o ajuste fino é seu. Este guia mostra o que o display.language traduz e o que nunca traduz, o comando para trocar o idioma, as quatro camadas de texto que o Hermes consulta, como criar um overlay com o vocabulário da sua empresa sem escrever código, como empacotar um language pack em plugin, as regras de placeholders que o validador cobra e o que fazer quando um texto insiste em aparecer em inglês."
tags: ["Hermes Agent", "Interface", "Português", "Configuração", "Language Packs", "Operação"]
keywords: ["hermes em português", "display.language", "hermes language pack", "traduzir interface hermes", "hermes pt-br", "hermes plugins validate", "hermes config set display.language", "idioma do agente de ia", "hermes locales", "personalizar mensagens do agente"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/hermes-em-portugues-interface-language-packs-padrao-20261223.jpg"
featured: false
draft: false
---

> **Em resumo:** o Hermes já vem com **17 idiomas de interface**, e o português está entre eles com o código `pt` — não existe `pt-br` de fábrica, mas você pode criar um. O ajuste `display.language` traduz apenas um conjunto pequeno de mensagens estáticas (o cartão de aprovação no terminal, alguns avisos do gateway, dicas e verbos das ferramentas); **respostas do agente, saída de ferramentas, logs e nomes de comandos continuam em inglês**, e para o agente responder em português você fala isso no prompt ou no `SOUL.md`. Para além do idioma, o recurso de *language packs* permite sobrepor palavras — trocar "Approve once" por "Aprovar uma vez" ou reescrever um aviso no tom da sua empresa — por um arquivo YAML, sem programar: a camada é um plugin ou um arquivo em `~/.hermes/locales/`, validado com `hermes plugins validate`.

---

## O que a Interface Traduz — e o que Continua em Inglês

A confusão mais comum começa na primeira aprovação. Você instala o Hermes, pede uma tarefa e o terminal pergunta, em inglês, se você quer aprovar aquela chamada de ferramenta. A pergunta parece parte do "cérebro" do agente, mas não é: é **texto estático da interface**, e é exatamente essa fatia que o ajuste `display.language` traduz.[2]

A documentação oficial é explícita sobre o limite. O `display.language` cobre o prompt de aprovação da CLI e um punhado de respostas de comandos com barra no gateway — os avisos de *restart-drain* (quando o gateway anuncia que vai drenar N agentes ativos), o "approval expired" e o "goal cleared", por exemplo. Ficam **de fora**: respostas do agente, linhas de log, saída de ferramentas, tracebacks de erro e as descrições dos comandos com barra. Tudo isso permanece em inglês.[2]

E o agente, responde em português? Responde se você mandar. A orientação é direta: para o agente responder em outro idioma, diga isso no seu prompt ou na mensagem de sistema.[2] Na prática, para uma operação que atende clientes, isso mora no `SOUL.md` — o arquivo que define a voz do agente e que você já configurou na aula 4.4 do curso. É a diferença entre **traduzir o aplicativo** e **ensinar o funcionário**: o language pack cuida do letreiro, o `SOUL.md` cuida do atendimento.[3]

| O que é traduzido pelo idioma | O que nunca é traduzido |
|---|---|
| Cartão de aprovação da CLI (`Approve once`, `Always approve`, `Cancel`) | Respostas do agente ao usuário |
| Avisos do gateway (drenagem, aprovação expirada, meta concluída) | Saída das ferramentas e do terminal |
| Verbos de atividade das ferramentas e dicas da interface | Linhas de log e tracebacks de erro |
| Strings da TUI e do Desktop, quando o pacote traz os arquivos deles | Descrições e nomes dos comandos com barra |

## Português Já Existe: `pt` Sim, `pt-br` Não

A lista de fábrica tem 17 idiomas, e o português está lá — com o código **`pt`**. A pegadinha é que não há um `pt-br` separado: o pacote embarcado cobre uma coluna só para a língua portuguesa, sem as variações de vocabulário que separam o Brasil de Portugal. Para uma empresa brasileira há dois caminhos: usar `pt` e conviver com as escolhas do catálogo, ou criar um overlay `pt-br` que só reescreve o que incomoda.[2][1]

| Código | Idioma | Código | Idioma |
|---|---|---|---|
| `en` | Inglês (padrão) | `af` | Africâner |
| `zh` | Chinês simplificado | `ko` | Coreano |
| `zh-hant` | Chinês tradicional | `it` | Italiano |
| `ja` | Japonês | `ga` | Irlandês |
| `de` | Alemão | `pt` | Português |
| `es` | Espanhol | `ru` | Russo |
| `fr` | Francês | `hu` | Húngaro |
| `tr` | Turco | `ar` | Árabe |
| `uk` | Ucraniano | | |

Um detalhe prático: o identificador do overlay é livre, no padrão BCP-47 em minúsculas. A própria documentação cita `pt-br` como exemplo válido de `id` de pacote — o que significa que você pode registrar um pacote ou overlay chamado `pt-br` e escolhê-lo no lugar do `pt`.[1]

## Quatro Camadas: Como o Hermes Escolhe a Palavra Certa

Quando o Hermes precisa de um texto da interface, ele percorre quatro camadas em ordem, de cima para baixo, e usa a primeira que responder. Isso vale para cada chave, individualmente.[1]

| Ordem | Camada | Onde fica | Para que serve |
|---|---|---|---|
| 1 | Pacotes de idioma em plugin | `~/.hermes/plugins/<pacote>/locales/` | Traduzir de vez; o último pacote carregado vence em caso de conflito |
| 2 | Seu overlay | `<HERMES_HOME>/locales/<idioma>.yaml` | Reescrever só o que você quiser, por agente |
| 3 | Embarcado | `locales/<idioma>.yaml` que vem com o Hermes | A base de fábrica |
| 4 | Inglês | As mesmas três camadas, em inglês | Fallback antes de devolver a chave crua |

Duas propriedades desse desenho importam. Primeiro: **toda camada pode ser parcial** — um overlay pode conter apenas a chave `approval.denied` e nada mais; o resto continuará vindo do catálogo embarcado.[1] Segundo: a camada de overlay é **por agente** (cada casa do Hermes tem a sua pasta `locales/`), o que permite que o agente do financeiro fale "Aprovar pagamento" enquanto o do suporte fala "Aprovar resposta".[1][6]

## Trocar o Idioma: um Comando e um Efeito Imediato

O caminho curto é uma linha, e o próprio Hermes valida o identificador:

```bash
hermes config set display.language pt
```

Se você digitar um código que nenhuma camada fornece, o comando **recusa e lista os idiomas disponíveis**, sugerindo instalar um pacote ou soltar um arquivo de overlay. Se o valor ficar irresolúvel em tempo de execução — por exemplo, você desinstalou o pacote que o fornecia —, o Hermes cai para o inglês em vez de quebrar.[1][2]

O valor gravado é `display.language` no `config.yaml`:

```yaml
display:
  language: pt
```

Existe ainda o atalho por sessão: a variável `HERMES_LANGUAGE` no `.env` **sobrepõe** o valor da configuração.[2][8] É útil para testar um idioma em uma execução específica, sem mexer no que está valendo para o agente.

## Onde Cada Texto Aparece: CLI, Gateway, TUI e Desktop

Um pacote pode cobrir três superfícies diferentes. O arquivo `<idioma>.yaml` é o núcleo (as strings do lado Python: aprovação, respostas do gateway, verbos de ferramenta, dicas). O `<idioma>.tui.yaml` cobre a interface `hermes --tui`. O `<idioma>.desktop.yaml` cobre o aplicativo Desktop.[1]

| Superfície | O que cobre | Arquivo do pacote |
|---|---|---|
| Núcleo (Python): CLI e gateway | Cartões de aprovação, respostas de comandos com barra, dicas, verbos | `<idioma>.yaml` |
| TUI (`hermes --tui`) | Textos do terminal interativo | `<idioma>.tui.yaml` |
| Desktop | Strings do app, incluindo áreas do *redesign* | `<idioma>.desktop.yaml` |

No Desktop, o seletor de idioma fica nas configurações do aplicativo e lista, na versão redesenhada, inglês, chinês simplificado e tradicional, japonês, árabe (com layout invertido da direita para a esquerda) e russo.[9] Os seletores da TUI e do Desktop listam as línguas embarcadas, as que você criou em overlay e as de qualquer pacote instalado, pelo nome nativo (endônimo).[1] Depois de instalar ou alterar um pacote, **reinicie gateways e TUIs em execução** para que o novo texto entre em vigor.[1]

## Overlay Pessoal: o Vocabulário da Sua Empresa Sem Código

O caminho mais barato para mudar um texto é um arquivo YAML parcial dentro da pasta do agente. Nada de plugin, nada de Python. A referência oficial mostra o arquivo `~/.hermes/locales/en.yaml` com apenas a chave que se quer mudar — e é assim que se troca o tom de um aviso:[1]

```yaml
# ~/.hermes/locales/en.yaml — só as chaves que você quer mudar
approval:
  denied: "      ✗ Nope."
```

O mesmo vale para o português: crie `~/.hermes/locales/pt.yaml` (ou `pt-br.yaml`) com as chaves do catálogo que deseja sobrescrever. As chaves são **aninhadas e achatadas em pontos** — `approval.denied`, `gateway.goal_cleared` — e a orientação é copiar o `en.yaml` embarcado, traduzir os valores e apagar tudo o que você não quer sobrescrever.[1]

E há um bônus de negócio: um arquivo de overlay para um idioma que o Hermes **não** embarca também torna aquele idioma selecionável.[1] Ou seja, `pt-br` deixa de ser "não suportado" no instante em que existe `~/.hermes/locales/pt-br.yaml` no lugar. Em instalação com perfis nomeados, o caminho passa pela pasta do perfil (`~/.hermes/profiles/<nome>/locales/`), o que mantém a personalização isolada de cada agente.[1][6]

Para um time, a lista do que costuma valer a pena reescrever é curta: os três botões do cartão de aprovação (para quem nunca usou terminal, "Always approve" assusta mais que "Sempre aprovar"), o aviso de aprovação expirada (que rende uma instrução clara, "pedido expirou: envie de novo") e o aviso de meta concluída.[2] Fora isso, o texto é funcional. O ganho está menos na tradução e mais na **padronização** — todo mundo lendo a mesma frase, no mesmo lugar.

## Pacote Completo: o Language Pack em Plugin

Quando a personalização precisa ser distribuída — vários agentes, várias máquinas, vários perfis — o formato certo é um *language pack* em plugin. Ele **não exige código Python**: é um `plugin.yaml` e uma pasta `locales/`. A estrutura mínima:[1]

```
hermes-lang-pt-br/
  plugin.yaml
  locales/
    pt-br.yaml           # núcleo: strings do lado Python
    pt-br.tui.yaml       # opcional: textos da TUI
    pt-br.desktop.yaml   # opcional: textos do Desktop
```

O `plugin.yaml` declara os idiomas que o pacote fornece:

```yaml
name: hermes-lang-pt-br
version: 1.0.0
description: Portuguese (Brazil) language pack for Hermes
provides_locales:
  - id: pt-br          # identificador em minúsculas, estilo BCP-47
    endonym: Português (Brasil)
    rtl: false          # true para escritas da direita para a esquerda
```

Cada entrada de `provides_locales` pode ser apenas o identificador (`- pl`); nesse caso, o endônimo assume o próprio id. Ao declarar `provides_locales`, o carregador registra automaticamente todo `locales/<idioma>[.tui|.desktop].yaml` que encontrar.[1]

A instalação é a de qualquer plugin — por URL direta ou por nome de catálogo — e o validador aceita qualquer pacote de idioma com a mesma sintaxe das demais extensões:[1][4][5]

```bash
hermes plugins install https://github.com/teknium1/hermes-lang-pl
hermes config set display.language pl
```

Onde os catálogos mais completos ficam: o arquivo de chaves da TUI e o do Desktop são exportados no repositório do Hermes como `locales/_keys.tui.json` e `locales/_keys.desktop.json` — é contra eles que o validador confere as chaves das duas superfícies.[1] Para plugins que já têm código Python, existe ainda o registro programático, com `ctx.register_locale(...)` e `ctx.register_locale_dir(...)`, e a garantia de que o registro é desfeito quando o plugin é descarregado — sem nunca mudar o `display.language` escolhido.[1]

## Regras de Escrita que o Validador Cobra

O texto do pacote é YAML estrito e o validador (`hermes plugins validate`) transforma erros de digitação em erros de validação. As regras que mais derrubam gente:[1]

| Regra | Certo | Errado |
|---|---|---|
| Valores são sempre texto | `goal_cleared: "Meta concluída"` | `goal_cleared: 1` ou `true` ou lista |
| Placeholders nomeados preservados | `"⏳ Drenando {count} agente(s)..."` | `"⏳ Drenando agente(s)..."` |
| Placeholders posicionais, na TUI/Desktop | `"{0} de {1} sessões"` | `"{count} de {total}"` |
| Palavras reservadas de YAML fora das chaves | `on_off: "texto"` | chave `on`, `off`, `yes`, `no` |

A regra dos placeholders é a mais traiçoeira. No núcleo, o Hermes usa **placeholders nomeados** exatamente como o inglês os usa: se faltar um `{name}` ou se ele estiver grafado errado, aquele texto específico **cai de volta para o inglês** — sem aviso na tela, só o comportamento silenciosamente errado.[1] Já nas entradas de TUI e Desktop cujo valor em inglês é uma função (recebe argumentos), o YAML traz strings com placeholders **posicionais**: `"{0} of {1} sessions"`.[1]

Na parte do Desktop que chama de *redesign*, algumas strings vivem fora do catálogo principal e são traduzidas sob `redesign.<área>.*` — por exemplo, `redesign.settingsHome.sections.account.title` ou `redesign.connections.page.title`. Itens de lista usam a posição como último segmento da chave (`redesign.pinnedEmpty.0`). E toda chave desconhecida é inofensiva, mas não faz efeito: o validador apenas avisa que ela não existe no catálogo inglês daquela superfície.[1]

## Validar, Instalar e Recarregar: o Roteiro de Três Linhas

Antes de subir qualquer pacote, rode o validador na pasta dele:

```bash
hermes plugins validate ./hermes-lang-pt-br
```

O validador confere que cada id declarado tem o arquivo `locales/<id>.yaml`, que cada arquivo faz *parse* e que é **somente texto** (um valor que não é texto é erro, não aviso) — e lista, como aviso, as chaves que não existem no catálogo inglês daquela superfície. As checagens de `.tui.yaml` e `.desktop.yaml` só rodam quando a exportação `_keys.*.json` correspondente está disponível.[1]

Depois: instalar o pacote (ou copiar a pasta para `~/.hermes/plugins/`), trocar o idioma com `hermes config set display.language <id>` e **reiniciar gateways e TUIs**.[1] Se o pacote estiver instalado mas o comando recusar o código, cheque `hermes plugins list` para ver se está habilitado.[1]

## Sintoma, Causa e o que Fazer

A documentação lista três sintomas clássicos de quem mexe com idioma pela primeira vez — e a causa de todos é a mesma: o texto não está chegando pela camada certa.[1]

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| `Unknown language ... for display.language` | Pacote não instalado ou não habilitado, ou o id não bate com o nome do arquivo | `hermes plugins list`; conferir que `id` casa com `locales/<id>.yaml` |
| Um texto traduzido continua em inglês | Chave não existe no catálogo inglês daquela superfície, ou os placeholders diferem do original | `hermes plugins validate`: as chaves desconhecidas aparecem listadas |
| Idioma aparece na lista, mas TUI/Desktop segue em inglês | O pacote não tem `<id>.tui.yaml` / `<id>.desktop.yaml` | Criar os arquivos da superfície; ela mostra inglês mais o que o pacote fornecer |
| O texto muda, os avisos do gateway insistem | Gateways/TUIs rodando com o pacote antigo em memória | Reiniciar gateways e TUIs |

Há uma quarta situação que não é falha, e sim expectativa: trocar o idioma e esperar que **o agente** responda em português. Não acontece — e não é bug. O texto da interface é uma coisa; a língua em que o modelo escreve é outra, e essa se ajusta no prompt, na mensagem de sistema ou no `SOUL.md`.[2][3]

## FAQ

**O Hermes fala português?** Sim. O português está na lista de 17 idiomas de interface com o código `pt`; o que não existe de fábrica é um pacote `pt-br` separado. Você pode criar o seu em overlay ou pacote.[2][1]

**Preciso instalar algo para usar português?** Não. Basta `hermes config set display.language pt`. Instalar pacote só faz sentido se você quiser sobrescrever textos ou cobrir a TUI e o Desktop com sua própria tradução.[1]

**Muda o idioma das respostas do agente?** Não. Respostas, saída de ferramentas, logs e tracebacks continuam como estão. Para o agente responder em português, escreva isso no prompt ou no `SOUL.md`.[2][3]

**Onde fica meu arquivo de personalização?** Em `<HERMES_HOME>/locales/<idioma>.yaml` — no agente padrão, `~/.hermes/locales/`; em perfil nomeado, `~/.hermes/profiles/<nome>/locales/`. Ele pode conter apenas as chaves que você quer mudar.[1][6]

**Preciso programar para fazer um pacote?** Não. Um language pack é um `plugin.yaml` com `provides_locales` e arquivos `locales/<id>.yaml`; a documentação diz explicitamente que não precisa de código Python.[1]

**Como testo se meu pacote está correto?** `hermes plugins validate ./caminho-do-pacote`. Ele acusa ids sem arquivo, YAML inválido, valores que não são texto (erro) e chaves desconhecidas (aviso).[1]

**Posso usar um código diferente de `pt`?** Sim. Os identificadores são livres no estilo BCP-47 em minúsculas — a documentação cita `pt-br` e `zh-hant` como exemplos. Um overlay com id novo também torna aquele idioma selecionável.[1]

## Veredito

O ajuste de idioma do Hermes é pequeno no tamanho e grande no mal-entendido: ele **traduz o aplicativo, não o funcionário**. Entender essa fronteira poupa horas de procura por um botão que não existe — o idioma das respostas mora no prompt e no `SOUL.md`, não no `display.language`.

Com essa fronteira clara, o restante é arrumação. Em uma linha (`hermes config set display.language pt`) você tira o inglês do cartão de aprovação e dos avisos do gateway. Se quiser ir além, um YAML parcial em `~/.hermes/locales/` renomeia os textos que o seu time lê todo dia; se precisar distribuir para vários agentes e máquinas, um language pack em plugin resolve sem uma linha de Python — e o `hermes plugins validate` é o porteiro que impede o erro de digitação de virar texto em inglês no meio da operação.

Para uma empresa que está colocando agentes nas mãos de gente que não é de tecnologia, esse tipo de acabamento é o que separa "ferramenta de programador" de "ferramenta de time". É exatamente esse tipo de ajuste que a formação Inteligência Agêntica percorre, do primeiro ao último detalhe de operação: [conheça a formação](https://inteligenciaagentica.com.br/#oferta).

## Referências

- Hermes Agent — Language Packs: https://hermesagent.com/docs/user-guide/features/language-packs
- Hermes Agent — Configuration (`display.language`): https://hermesagent.com/docs/user-guide/configuration
- Hermes Agent — Personality & SOUL.md: https://hermesagent.com/docs/user-guide/features/personality
- Hermes Agent — Plugins: https://hermesagent.com/docs/user-guide/features/plugins
- Hermes Agent — Plugin Catalog: https://hermesagent.com/docs/user-guide/features/plugin-catalog
- Hermes Agent — Profiles: https://hermesagent.com/docs/user-guide/profiles
- Hermes Agent — CLI commands: https://hermesagent.com/docs/reference/cli-commands
- Hermes Agent — Environment variables (`HERMES_LANGUAGE`): https://hermesagent.com/docs/reference/environment-variables
- Hermes Agent — Desktop: https://hermesagent.com/docs/user-guide/desktop
- Hermes Agent — Plugin SDK guide (Ship a language pack): https://hermesagent.com/docs/developer-guide/plugins/sdk-guide
- Language pack de exemplo (polonês): https://github.com/teknium1/hermes-lang-pl
