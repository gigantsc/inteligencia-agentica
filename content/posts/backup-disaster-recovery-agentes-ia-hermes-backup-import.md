---
title: "Backup e Disaster Recovery de Agentes de IA: Como Não Perder Meses de Memória, Skills e Rotinas"
date: "2026-12-04"
lastmod: "2026-12-04"
summary: "Um agente de IA maduro acumula memória, skills, conversas e cron jobs que valem meses de trabalho. Com hermes backup e hermes import você salva o agente inteiro em um único zip, restaura em outra máquina ou VPS e até transfere para o Hermes Cloud com ponto de desfazer automático."
tags: ["Agentes de IA", "Backup", "Disaster Recovery", "VPS", "Hermes OS", "Negócios"]
keywords: ["backup agente de ia", "hermes backup", "hermes import", "disaster recovery ia", "migrar agente de servidor", "hermes cloud transfer", "continuidade de negócios ia"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/backup-disaster-recovery-agentes-ia-hermes.jpg"
draft: false
---

> **Em resumo:** O ativo mais valioso de um agente de IA não é o modelo — é o que ele aprendeu: memória, persona (SOUL.md), skills, conversas, rotinas agendadas e as chaves que conectam tudo. No Hermes Agent, `hermes backup` empacota tudo isso em um único arquivo `.zip`, com cópia segura do banco de dados mesmo com o agente rodando, e `hermes import` restaura em qualquer máquina. Para quem vai migrar para a nuvem, o fluxo **Backup & Transfer** substitui um agente do Hermes Cloud pelo seu, com ponto de desfazer automático e bots de mensagem chegando desligados para não haver conflito.

---

## O problema que ninguém planeja: o dia em que a VPS some

Todo empresário que já operou servidor conhece a cena: disco corrompido, provedor que encerra o plano, atualização que dá errado, um `rm` infeliz. Com um site, você restaura o backup do banco e segue. Com um **agente de IA que trabalha há seis meses na sua operação**, a perda é de outra natureza.

Pense no que um agente acumula com o tempo:

- **Memória** sobre clientes, preferências, fornecedores e decisões passadas.
- **Skills** — procedimentos que ele aprendeu e refinou (como fechar o caixa, como montar o relatório semanal, como triar e-mails).
- **Rotinas agendadas** (cron jobs) que rodam sozinhas toda manhã.
- **Persona** (SOUL.md) ajustada ao tom da empresa.
- **Conversas** com histórico pesquisável.
- **Chaves e logins** que ligam o agente a Telegram, WhatsApp, Google, provedores de modelo.

Perder isso é como perder um funcionário experiente e ter que contratar e treinar outro do zero. A boa notícia: o Hermes Agent trata esse conjunto como **uma unidade só**, que cabe em um arquivo.

---

## O que o `hermes backup` salva (e o que ele deixa de fora de propósito)

Segundo a referência oficial de comandos, `hermes backup` cria um arquivo zip com configuração, skills, sessões e dados do Hermes — sem incluir o código do próprio hermes-agent, porque é um backup de dados do usuário, não um snapshot do repositório.[2] A página de Backup & Transfer detalha que o zip contém a pasta Hermes inteira: todos os perfis, memória, persona, skills, conversas, tarefas agendadas, configurações e também suas chaves e logins (`.env`, `auth.json`) — por isso a própria documentação avisa: **guarde-o em local privado**.[1]

| Entra no backup | Fica de fora (de propósito) | Por quê |
|---|---|---|
| Todos os perfis (Financeiro, Vendas, RH…) | Código do hermes-agent | É reinstalável; backup é de dados do usuário[2] |
| Memória e persona (SOUL.md) | Sidecars do SQLite (`*.db-wal`, `*.db-shm`) | O `.db` já recebe cópia consistente; os sidecars poderiam restaurar estado pela metade[2] |
| Skills e conversas | `checkpoints/` | Caches por sessão que não se transportam para outra instalação[2] |
| Cron jobs e configurações | `models/`, `runtimes/`, `node/` na raiz | Downloads regeneráveis, muitas vezes dezenas de GB[2] |
| `.env` e `auth.json` (chaves e logins) | Perfis de navegador (cookies, Login Data) | Credenciais de navegador nunca devem entrar em arquivo; são regeneradas[2] |
| Mídias entregues (`cache/images`, `cache/documents`…) e o livro-razão de citações | Caches regeneráveis (catálogos, stamps) | Mantém o que é durável, descarta o que é recriável[2] |

### Funciona com o agente rodando

Um detalhe técnico que faz toda diferença na operação 24/7: o backup usa a API `backup()` do SQLite para copiar com segurança, então funciona corretamente **mesmo com o Hermes em execução** (seguro em modo WAL).[2] Você não precisa parar o agente que atende clientes no WhatsApp para fazer a cópia.

---

## Os comandos essenciais

```bash
# Backup completo (gera ~/hermes-backup-<timestamp>.zip)
hermes backup

# Backup completo em local específico
hermes backup -o ~/backups/hermes.zip

# Snapshot rápido: só o estado crítico
hermes backup --quick

# Snapshot rápido com rótulo (antes de mexer em algo)
hermes backup --quick --label "pre-upgrade"
```

Esses quatro exemplos estão na documentação oficial.[2] As opções principais:

| Opção | O que faz |
|---|---|
| `-o, --output <caminho>` | Define onde salvar o zip (padrão: `~/hermes-backup-<timestamp>.zip`)[2] |
| `-q, --quick` | Snapshot rápido só com arquivos críticos: `config.yaml`, `state.db`, `.env`, auth e cron jobs — bem mais veloz que o completo[2] |
| `-l, --label <nome>` | Rótulo do snapshot (só com `--quick`)[2] |
| `-k, --keep <N>` | Após backup completo, apaga zips `hermes-backup-*.zip` antigos além dos N mais recentes (padrão 3; `0` mantém tudo). Zips com nome personalizado nunca são tocados[2] |

### Códigos de saída pensados para automação

Aqui está o detalhe que separa um backup "de enfeite" de um backup confiável: o comando só retorna `0` quando **todos** os arquivos selecionados entraram no arquivo.[2] Se algum arquivo falhar, o zip é mantido (para restaurar o resto), mas o comando sai com `1` — assim um cron ou timer do systemd não reporta um arquivo parcial como sucesso, e a limpeza do `--keep` é pulada para preservar os backups completos anteriores.[2] O código `2` significa que outro backup já estava rodando.[2]

```
EXIT CODE   SIGNIFICADO                         AÇÃO RECOMENDADA
─────────   ─────────────────────────────────   ─────────────────────────
    0       Backup completo, todos os arquivos   Seguir normalmente
    1       Backup incompleto (zip mantido)      Alertar no Telegram
    2       Outro backup já em andamento         Ignorar / tentar depois
```

---

## Restaurando: `hermes import`

Restaurar é um comando:

```bash
hermes import ~/hermes-backup-20260423.zip           # pergunta antes de sobrescrever
hermes import ~/hermes-backup-20260423.zip --force   # sobrescreve sem perguntar
```

Os dois exemplos vêm da referência oficial.[2] Pontos de atenção que a documentação deixa claros:

- **Todos os arquivos do zip sobrescrevem** os existentes; `--force` apenas pula a confirmação quando já há uma instalação.[2]
- **Pare o gateway antes de importar**, para evitar conflito com processos em execução.[2]
- **Integridade verificada antes de escrever:** cada item do arquivo é descompactado e tem o CRC checado; se algum falhar, o comando aborta com a pasta Hermes intocada.[2]
- **Bancos SQLite são restaurados "por dentro":** em vez de trocar o arquivo, as páginas importadas são escritas no banco existente, para que qualquer processo com conexão aberta enxergue os dados novos.[2]
- **Aviso contra backup velho:** se o `state.db` importado tiver menos mensagens que o atual, o resumo avisa que o que foi registrado depois do backup não está nele.[2]

---

## Arquitetura de continuidade: o fluxo completo

```
  ┌─────────────────────────┐        hermes backup -o agente.zip
  │  MÁQUINA / VPS ATUAL    │  ───────────────────────────────────┐
  │  memória · skills ·     │                                     │
  │  cron · SOUL · perfis · │                                     ▼
  │  .env · auth.json       │                         ┌──────────────────────┐
  └─────────────────────────┘                         │  agente.zip (PRIVADO)│
                                                      │  cópia off-site      │
                                                      └──────────┬───────────┘
              ┌──────────────────────────────┬──────────────────┴───────────┐
              ▼                              ▼                              ▼
   ┌────────────────────┐       ┌──────────────────────┐       ┌────────────────────────┐
   │ DESASTRE NA VPS    │       │ MIGRAÇÃO DE SERVIDOR │       │ IR PARA O HERMES CLOUD │
   │ nova VPS +         │       │ hermes import        │       │ hermes import          │
   │ hermes import      │       │ agente.zip           │       │ --keep-host            │
   │ agente.zip         │       │ (pare o gateway)     │       │ --messaging-off        │
   └────────────────────┘       └──────────────────────┘       │ → imprime UNDO POINT   │
                                                               └────────────────────────┘
```

---

## Transferência para o Hermes Cloud com botão de desfazer

Para quem quer sair da VPS própria e ir para a nuvem gerenciada, o Hermes Desktop (e o Webapp) tem a seção **Settings ▸ Backup & Transfer**, que faz duas coisas: salvar o agente inteiro em um arquivo e **substituir um dos seus agentes do Hermes Cloud por este** — com possibilidade de desfazer.[1]

O passo a passo oficial é curto: entrar no Nous Portal se solicitado, escolher o agente de nuvem a substituir, ler o que será trocado, marcar a confirmação e clicar em substituir.[1] Por trás, o Hermes faz backup do agente local, copia para o agente de nuvem alguns megabytes por vez, e o agente de nuvem restaura com `hermes import --keep-host --messaging-off`.[1] Antes de mudar qualquer coisa, o próprio agente de nuvem faz um backup de si mesmo — esse é o **ponto de desfazer**.[1]

### O que vem e o que fica

| Vem do seu agente | O agente de nuvem mantém |
|---|---|
| Memória, persona (SOUL.md), skills, conversas | Login do Nous Portal |
| Tarefas agendadas e todos os perfis | Modelo e provedor configurados |
| Configurações, chaves de API e logins (exceto Nous Portal) | Ferramentas do Hermes Cloud (web, imagens, voz) |
| Bots de mensagem — **chegam desligados** | Login do dashboard e configurações do agendador |

Tudo isso conforme a documentação de Backup & Transfer.[1] O ponto sobre os bots é importante: um token de bot só pode ser usado por um Hermes rodando por vez, então os bots chegam com tokens e allowlists, mas desligados na nuvem — e a máquina atual continua respondendo até você virar a chave na página **Messaging**.[1] É uma migração sem "apagão" no atendimento.

Se algo der errado, o botão **Undo** restaura o agente de nuvem a partir do ponto de desfazer; se a transferência falhar no meio, a tela de erro oferece **Undo** e **Retry**.[1]

### Pela linha de comando

```bash
hermes backup -o my-agent.zip                     # nesta máquina
# copie my-agent.zip para o agente de nuvem e, nele:
hermes import my-agent.zip --keep-host            # imprime o undo point
hermes import <undo point> --force --keep-host    # desfazer
```

Sequência exatamente como publicada na documentação.[1] Segundo a referência de CLI, o `--keep-host` faz um backup completo do agente antes (o ponto de desfazer, salvo em `backups/pre-transfer-<hora>.zip`) e mantém os três últimos.[2] O resultado é uma **substituição, não uma mesclagem**: arquivo que o backup não tem é removido, mas um perfil que só existe no agente de destino é deixado intacto.[2]

---

## Backup automático antes de cada atualização

Atualização é um dos momentos de maior risco. O `hermes update` aceita `--backup` para forçar um backup completo pré-atualização (snapshot rápido de estado + zip completo da pasta Hermes); o modo padrão é `quick`, só um snapshot leve de estado.[2] O comportamento permanente é configurável via `updates.pre_update_backup`, e `--no-backup` pula tudo naquela execução.[2]

```bash
hermes update --check     # vê se há atualização, sem instalar
hermes update --backup    # atualiza com backup completo antes
```

---

## Receita prática para empresas: política 3-2-1 para o seu agente

A regra clássica de TI (3 cópias, 2 mídias, 1 fora do local) se aplica muito bem aqui. Uma rotina sugerida:

| Frequência | Comando | Destino |
|---|---|---|
| Diária (madrugada) | `hermes backup --keep 7 -o /backups/` | Disco local da VPS |
| Diária (após o backup) | Sincronizar `/backups/` | Storage externo (outro provedor) |
| Antes de toda mudança | `hermes backup --quick --label "antes-X"` | Local |
| Antes de atualizar | `hermes update --backup` | Local |
| Trimestral | Teste de restauração em VPS descartável | — |

Combine com um **script-only cron job** que verifica o código de saída e avisa no Telegram via `hermes send` quando o backup sair diferente de `0` — o `hermes send` entrega mensagens em plataformas configuradas sem loop de agente e sem LLM.[2]

```bash
#!/bin/bash
hermes backup --keep 7 -o /backups/
RC=$?
if [ $RC -eq 1 ]; then
  hermes send --to telegram "⚠️ Backup do agente INCOMPLETO. Verificar /backups/"
fi
```

### Cuidados de segurança

- **O zip contém suas chaves.** Criptografe antes de enviar para storage externo e restrinja o acesso.[1]
- **Credenciais de navegador nunca entram** no arquivo — isso é proposital e você precisará refazer logins de navegador na nova máquina.[2]
- **Teste a restauração.** Backup que nunca foi restaurado é hipótese, não garantia.

---

## Comparativo: sem estratégia vs. com `hermes backup`

| Cenário | Sem backup do agente | Com `hermes backup` + `import` |
|---|---|---|
| VPS corrompida | Reconfigurar tudo, perder memória e skills | Nova VPS + um `hermes import` |
| Trocar de provedor | Semanas de reconfiguração | Copiar o zip e importar |
| Atualização quebrou algo | Investigar sem rede de proteção | Restaurar snapshot `--quick` rotulado |
| Ir para a nuvem gerenciada | Recomeçar o agente do zero | Transfer com Undo e bots chegando desligados |
| Auditoria / compliance | Sem histórico portátil | Arquivo datado e restaurável |

---

## Conclusão: trate seu agente como patrimônio

Um agente de IA bem treinado é patrimônio operacional da empresa. Ele carrega procedimentos, contexto e relacionamentos que levaram meses para se formar. O Hermes Agent oferece o que qualquer gestor maduro exigiria de um sistema crítico: **cópia consistente com o sistema rodando, verificação de integridade, códigos de saída honestos para automação e migração com botão de desfazer.**

O passo mais importante custa um minuto: rode `hermes backup` hoje, guarde o arquivo em local seguro e agende a rotina. O dia em que você precisar dele, vai agradecer.

Quer aprender a montar uma operação de agentes resiliente, com backup, monitoramento e continuidade de negócio desde o primeiro dia? Conheça a comunidade **Inteligência Agêntica** em [inteligenciaagentica.com.br](https://inteligenciaagentica.com.br).

## Sources

[1] https://hermes-agent.nousresearch.com/docs/user-guide/backup-and-transfer — Backup & Transfer | Hermes Agent Docs
[2] https://hermes-agent.nousresearch.com/docs/reference/cli-commands — CLI Commands Reference | Hermes Agent Docs
