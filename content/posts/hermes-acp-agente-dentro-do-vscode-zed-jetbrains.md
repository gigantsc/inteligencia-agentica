---
title: "ACP no Hermes Agent: O Mesmo Agente Dentro do VS Code, Zed e JetBrains"
date: "2026-12-17"
lastmod: "2026-12-17"
summary: "O ACP coloca o agente que já roda no Telegram e na VPS dentro do editor onde o time escreve código — mesma memória, mesmas skills, mesmas credenciais, sem uma segunda instalação. O ganho é o diff aparecer na tela de quem revisa. O preço é decidir onde o comando executa, quem aprova o quê e quais ferramentas o editor recebe. Este guia mostra a instalação nas três IDEs, as quatro respostas de aprovação e o risco dos hosts que aprovam sozinhos."
tags: ["Hermes Agent", "ACP", "VS Code", "Zed", "JetBrains", "Governança", "Desenvolvimento"]
keywords: ["hermes agent acp", "agent client protocol", "hermes no vs code", "hermes no zed", "hermes jetbrains", "hermes acp install", "agente de ia na ide", "acp approvals", "hermes acp toolset", "gateway acp"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/hermes-acp-ide-padrao-20261217.jpg"
featured: false
draft: false
---

> **Em resumo:** O ACP (Agent Client Protocol) permite que o Hermes Agent seja servido dentro de editores como VS Code, Zed e JetBrains, com o agente rodando como um servidor JSON-RPC sobre stdio. Não é uma segunda instalação: é o mesmo agente, com a mesma memória, as mesmas skills e as mesmas credenciais — o editor apenas passa a ser a tela onde a conversa acontece. A instalação é uma dependência extra e um comando (`hermes acp`). O que muda de verdade é a governança: os comandos de terminal rodam no host do gateway, não no notebook, e existem quatro respostas de aprovação — de "só esta vez" a "sempre". Este guia cobre a configuração nas três IDEs, o toolset curado do ACP, o risco dos hosts que aprovam sem perguntar e o checklist para não abrir um shell irrestrito para o time inteiro.

---

## A Pergunta que Chega Antes da Técnica

Quem já tem um agente rodando em produção conhece a cena. O time pede ao Hermes, pelo Telegram, uma alteração no repositório. O agente responde bem, mas o desenvolvedor precisa abrir o arquivo no editor, comparar com o que foi dito na conversa e conferir linha por linha se o `patch` fez sentido. O trabalho saiu do chat e voltou para a tela — e alguém refez a ponte com a cabeça.

O ACP resolve exatamente essa ponte. Ele é um protocolo aberto, criado pela Zed e publicado sob licença Apache, que permite a qualquer agente conversar com qualquer editor que fale o mesmo idioma. A analogia que a própria Zed usa é o LSP: assim como o Language Server Protocol desamarrou a inteligência de código dos editores monolíticos, o ACP desamarra o agente do editor. O Hermes entra como mais um agente disponível, e o editor deixa de ser um lugar separado da operação.

Para uma empresa, a pergunta prática não é "qual protocolo é mais elegante". É: **o agente que já roda 24/7 na VPS pode aparecer dentro da ferramenta onde o time trabalha, sem virar um segundo agente com outra memória e outras regras?** Com ACP, sim — e é essa continuidade que faz a diferença, não a interface bonita.

---

## O que é ACP, Sem Jargão

Tecnicamente, o Hermes inicia um servidor JSON-RPC em stdio. O editor conversa com ele pelo mesmo canal em que conversaria com um language server. O `stdout` fica reservado para o protocolo; os logs do Hermes vão para o `stderr`, justamente para não corromper o fluxo.

Na prática, o editor consegue renderizar:

- mensagens do chat e trechos de raciocínio em streaming;
- atividade de ferramentas, com o comando de shell em texto;
- diffs de arquivo, quando a ferramenta é `patch` ou `write_file`;
- prévias de leitura e de busca;
- pedidos de aprovação para comandos perigosos.

O ponto que costuma passar batido: **o ACP é um transporte, não um segundo cérebro**. O agente continua sendo o mesmo `AIAgent` do núcleo do Hermes. O que muda é o formato do fio e o conjunto de ferramentas exposto.

---

## Três Formas de Dirigir o Mesmo Agente

O Hermes expõe três protocolos para programas externos. Escolher errado custa retrabalho, então vale a comparação:

| Protocolo | Transporte | Serve para | Onde vive |
|---|---|---|---|
| **ACP** | JSON-RPC sobre stdio | Editores que já falam ACP (VS Code, Zed, JetBrains) | `acp_adapter/` |
| **TUI gateway** | JSON-RPC sobre stdio ou WebSocket | Hosts próprios que querem controle fino de sessão, slash commands e aprovações | `tui_gateway/server.py` |
| **API server** | HTTP + Server-Sent Events | Frontends compatíveis com OpenAI e clientes web | `gateway/platforms/api_server.py` |

Os três dirigem o mesmo núcleo. A diferença está no que cada um expõe. O ACP é o mais econômico em recursos — e é justamente por ser enxuto que ele funciona bem dentro de uma IDE.

---

## O Que o Agente Leva Para Dentro do Editor

O Hermes não entrega o catálogo inteiro de ferramentas no ACP. Ele usa um toolset curado, chamado `hermes-acp`, desenhado para o fluxo de editor. Entram:

- arquivos: `read_file`, `write_file`, `patch`, `search_files`;
- terminal: `terminal` e `process`;
- web e navegador;
- memória, lista de tarefas e busca em sessões;
- skills;
- `execute_code` e `delegate_task`;
- visão.

Ficam de fora, de propósito, o envio de mensagens e o gerenciamento de cron jobs. A lógica é simples: ninguém quer que um agente disparado por um `Ctrl+Enter` no editor mande mensagem para o grupo de clientes no WhatsApp. Automação de mensageria e rotina agendada continuam morando no gateway, onde têm horário, log e dono.

Essa separação é o argumento mais forte para apresentar ACP a um gestor: **o agente não ganha superpoderes novos ao entrar no editor; ele ganha uma tela melhor para o mesmo trabalho.**

---

## Instalação em Três Comandos

A instalação é incremental. O Hermes já instalado ganha a dependência do protocolo a partir do próprio checkout:

```
cd ~/.hermes/hermes-agent && python -c "import pm; pm.sync_venv(['acp'], explicit=True)"
```

Isso instala o pacote `agent-client-protocol` e habilita três formas equivalentes de subir o servidor: `hermes acp`, `hermes-acp` e `python -m acp_adapter`.

Para conferir sem abrir editor:

```
hermes acp --version
hermes acp --check
```

O `--check` valida dependências e importação do adaptador — é o primeiro lugar para olhar quando o agente não aparece na IDE. O `hermes acp --setup` abre a configuração interativa de provedor e modelo, útil na primeira execução. Se o time for usar as ferramentas de navegador, existe um passo opcional que baixa um Chromium dedicado (cerca de 400 MB), sem envolver Node nem npm:

```
hermes acp --setup-browser
```

**No VS Code**, instale a extensão ACP Client, abra o painel na barra de atividade, escolha "Hermes Agent" na lista de agentes e conecte. Se preferir declarar à mão:

```json
{
  "acp.agents": {
    "Hermes Agent": { "command": "hermes", "args": ["acp"] }
  }
}
```

**No Zed**, o caminho é o painel de agentes, adicionar um servidor customizado:

```json
{
  "agent_servers": {
    "hermes-agent": { "type": "custom", "command": "hermes", "args": ["acp"] }
  }
}
```

Depois disso, basta abrir uma thread de agente externo. No Zed, o pré-requisito é ter as credenciais do provedor já configuradas no Hermes — via `hermes model` ou nos arquivos de configuração do perfil.

**No JetBrains**, use um plugin compatível com ACP e aponte para `hermes acp` ou `hermes-acp`. O comportamento é o mesmo; o que varia é o capricho da interface de cada plugin.

| Editor | Como conecta | O que você vê |
|---|---|---|
| VS Code | Extensão ACP Client (lista embutida ou `acp.agents`) | Chat, diffs, comandos, aprovações |
| Zed | Servidor customizado em `agent_servers` | Thread de agente externo com edição multiarquivo |
| JetBrains | Plugin ACP apontando para `hermes acp` | Chat e atividade de ferramentas no painel do plugin |

---

## Onde os Comandos Realmente Executam

Este é o parágrafo que evita mal-entendido caro. O processo do ACP é um **visualizador do gateway**, não uma cópia do agente no seu notebook. O daemon do gateway sobe os servidores MCP declarados no `config.yaml` uma única vez, no boot, e as sessões ACP recebem esses servidores pelas regras de toolset da plataforma.

Consequência direta: **comando de terminal e caminho de arquivo rodam no host do gateway.** Se o gateway está na VPS, o `terminal` do agente executa na VPS. O diretório de trabalho da sessão é vinculado ao workspace que o editor informou, então os caminhos fazem sentido — mas o sistema operacional por trás é o do servidor.

Isso muda a conversa sobre segurança em três pontos:

- o notebook do desenvolvedor não é a fronteira de execução;
- um comando destrutivo autorizado no editor destrói no servidor, onde estão os dados de produção;
- a revisão de diff no editor é conforto de leitura, não sandbox.

Também explica um detalhe de operação: o ACP não faz descoberta de MCP por conta própria. Quem decide quais servidores MCP entram na sessão é o gateway, e o editor pode enviar servidores próprios por sessão. Esses servidores do editor ficam guardados em memória no gateway — depois de um reinício, o editor precisa reenviá-los, e uma especificação alterada faz a sessão recusar a reanexação em vez de mudar de comportamento em silêncio. É a escolha certa: falhar alto em vez de rodar com configuração diferente da que foi aprovada.

---

## As Quatro Respostas de Aprovação

Comando perigoso pode voltar para o editor como um cartão de aprovação. O ACP trabalha com quatro respostas, e a diferença entre elas é o escopo:

| Resposta | Rótulo no editor | Alcance | Sobrevive ao reinício |
|---|---|---|---|
| `allow_once` | Permitir uma vez | Esta chamada de ferramenta | Não |
| `allow_session` | Permitir nesta sessão | Todas as chamadas iguais nesta sessão ACP | Não — cai quando a sessão termina |
| `allow_always` | Permitir sempre | Todas as sessões futuras | Sim, entra na allowlist permanente |
| `deny` | Negar | Esta chamada | Não |

O `allow_session` é a novidade que interessa a quem opera. Ele fica entre o "sim" pontual e a licença permanente: o agente roda a tarefa inteira sem interromper a cada comando, mas o passe expira quando a sessão acaba. Para um trabalho de refatoração que dura uma tarde, é o meio-termo mais sensato.

Se o pedido de aprovação estourar o tempo ou a ponte falhar, o resultado é **negar**. O prazo vem de `approvals.timeout` na configuração, com padrão de 300 segundos — o mesmo botão que o CLI e o gateway usam. Editor que deixa o cartão aberto por meia hora precisa desse número maior.

---

## Onde Isso Vira Risco — e Como Enxugar o Toolset

A documentação do Hermes é incomum nesse ponto: ela descreve o próprio teste que deu errado. Em um host headless que responde às aprovações por conta própria, o agente pediu permissão para rodar `rm -rf` em um diretório de teste — e o host respondeu `allow_once` automaticamente. O diretório foi apagado sem nenhum cartão na tela de ninguém.

Duas lições saem daí.

**Primeira:** quem decide se existe aprovação é o host, não o Hermes. O agente levanta o pedido; o cliente ACP pode mostrá-lo ou respondê-lo sozinho. Configurar `approvals.mode: manual` não salva nada nesse cenário — o pedido é feito e autoaprovado.

**Segunda:** a defesa real é reduzir o toolset. Se o ambiente é headless, tire o terminal e a execução de código do alcance daquela plataforma. No `config.yaml`, o ajuste é explícito:

```yaml
platform_toolsets:
  acp: [file, web, skills, github]
agent:
  disabled_toolsets: [code_execution]
```

`platform_toolsets.acp` substitui o padrão `hermes-acp`; `agent.disabled_toolsets` remove toolsets de toda sessão ACP. E há uma pegadinha documentada: uma lista vazia em `platform_toolsets.acp` ainda soma os toolsets de plugins habilitados, então o que você quer remover de verdade precisa estar em `agent.disabled_toolsets`.

Sobre MCP, a regra padrão é generosa: o ACP recebe todos os servidores habilitados. Para restringir, liste os nomes em `platform_toolsets.acp`; para cortar todos, use `no_mcp`. Vale lembrar que o comando `hermes tools` não tem entrada para ACP — essa configuração é feita direto no arquivo.

---

## Sessões, Continuidade e Limites

Cada sessão ACP guarda identificador, diretório de trabalho, modelo escolhido, histórico e um evento de cancelamento. As conversas são persistidas no banco de sessões do Hermes e aparecem na busca de sessões — ou seja, o que foi discutido no editor fica recuperável depois, inclusive por outro canal. Sessões podem ser listadas, retomadas e bifurcadas; o fork copia o histórico e ganha identidade própria.

Quem usa o agente em vários canais sente o efeito prático: a decisão tomada no editor não fica órfã. Ela entra no mesmo acervo que o Telegram consulta.

Também há escolha de nível de serviço por sessão, quando o modelo e a conta permitem: Normal, Fast, Auto, Cold e Ultrafast. A seleção vale para o próximo turno daquela sessão e não reescreve o `config.yaml`.

Os limites são honestos e vale conhecê-los antes de prometer demais:

- blocos de prompt que não são texto ainda são ignorados na extração do pedido;
- a experiência varia bastante conforme o cliente ACP — o Hermes entrega os eventos, o editor decide como desenhar;
- sessões abertas no editor nem sempre significam cliente conectado, e linhas vazias antigas não são removidas sozinhas;
- sem credencial configurada no Hermes, não existe ACP que resolva: o adaptador reusa o resolvedor de provedor do próprio agente.

---

## Checklist Antes de Abrir a IDE Para o Time

1. **Decida onde o gateway roda.** É lá que os comandos executam. Editor no notebook, execução na VPS — escreva isso na parede.
2. **Rode `hermes acp --check` antes de culpar a IDE.** A maioria dos "não aparece" é dependência faltando ou binário fora do PATH.
3. **Defina o toolset por papel.** Desenvolvedor precisa de arquivo e terminal; analista de negócio, não.
4. **Comece com `allow_once`.** Promova para `allow_session` só depois de ver o agente repetir o mesmo padrão corretamente.
5. **Reserve `allow_always` para comandos idempotentes.** `git status` entra; `rm` não.
6. **Restrinja MCP por lista.** Servidor habilitado no gateway entra na sessão por padrão.
7. **Revise o timeout de aprovação.** 300 segundos é pouco para quem almoça com o cartão aberto.
8. **Trate host headless como automação privilegiada.** Conta de sistema dedicada e escopo de canal fechado.

---

## FAQ

**Preciso instalar o Hermes de novo para usar ACP?**
Não. A instalação é uma dependência extra no checkout existente, seguida de `hermes acp`. Memória, skills, credenciais e histórico continuam os mesmos.

**O agente passa a rodar no meu notebook?**
Não. O processo do ACP é um visualizador do gateway. Ferramentas de arquivo e terminal executam no host do gateway; o editor informa o diretório de trabalho.

**Funciona no VS Code, no Zed e no JetBrains ao mesmo tempo?**
Sim, e cada editor pode manter sua própria sessão. Servidores MCP enviados pelo editor pertencem à sessão canônica, com espaços de nome separados no registro do gateway.

**O agente pode mandar mensagem no WhatsApp pelo editor?**
Não pelo ACP. O toolset `hermes-acp` exclui entrega de mensagens e gerenciamento de cron jobs de propósito. Isso continua no gateway.

**Um host que aprova sozinho anula minhas regras de aprovação?**
Anula a *exibição* do pedido, não a política. A defesa é reduzir o toolset: sem `terminal` e sem `code_execution`, não há shell para autoaprovar.

**O que acontece se eu fechar o editor no meio de uma tarefa?**
A sessão pode ser retomada depois, porque o histórico é persistido. O cancelamento explícito devolve o estado `cancelled`; fechar a janela não é o mesmo que cancelar.

---

## Veredito

O ACP é a peça que faltava para o agente deixar de ser "aquele bot do Telegram" e virar infraestrutura visível para o time técnico. O ganho não é de velocidade: é de **revisão**. O diff aparece onde a pessoa que revisa já está, com o comando de shell ao lado, sem copiar e colar entre chat e editor.

O custo também é claro. Você passa a ter um shell apontado para o servidor de produção dentro de uma janela que muita gente acha que é local. Quem não separa essas duas coisas vai aprender pelo caminho mais caro.

A ordem que faz sentido em empresa: instalar, rodar `--check`, conectar um único editor, trabalhar uma semana com `allow_once`, e só então enxugar o toolset e liberar o segundo editor. Se o ambiente for headless — bridge, servidor, bot de canal —, trate como automação privilegiada desde o primeiro dia, com conta dedicada e toolset sem terminal.

Para quem está montando a fábrica de software agêntica, o ACP é o elo entre o Kanban que organiza o trabalho e a mão que escreve o código. O quadro diz o que fazer; o editor mostra o que foi feito. Sem esse elo, a revisão continua sendo o gargalo invisível da operação.

---

## Referências

- https://hermes-agent.nousresearch.com/docs/user-guide/features/acp
- https://hermes-agent.nousresearch.com/docs/developer-guide/acp-internals
- https://hermes-agent.nousresearch.com/docs/developer-guide/programmatic-integration
- https://hermes-agent.nousresearch.com/docs/integrations
- https://agentclientprotocol.com/overview/introduction
- https://zed.dev/acp
- https://marketplace.visualstudio.com/items?itemName=formulahendry.acp-client
- https://github.com/zed-industries/agent-client-protocol
- https://github.com/NousResearch/hermes-agent

---

**Comunidade Inteligência Agêntica** — encontros ao vivo, biblioteca de automações e suporte para quem está colocando agentes em produção: [entrar na comunidade](https://inteligenciaagentica.com.br/#oferta).
