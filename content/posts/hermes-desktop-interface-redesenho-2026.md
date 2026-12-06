---
title: "Hermes Desktop Redesenho Completo: A Nova Interface que Mudou Tudo em Dezembro de 2026"
date: "2026-12-05"
lastmod: "2026-12-05"
summary: "Nous Research lançou um redesenho completo do Hermes Desktop em 2 de dezembro de 2026: home screen nova, trilho de ícones, hubs por agente, workspaces isolados e temas claro/escuro — o guia prático completo para empresas aproveitarem a nova interface."
tags: ["Hermes Desktop", "Interface", "GUI", "Nous Research", "Automação", "Empresas"]
keywords: ["Hermes Desktop nova interface", "Hermes Agent GUI 2026", "Nous Research desktop redesign", "Hermes Desktop tutorial"]
author: "Jean Pierre Schramm"
image: "https://inteligenciaagentica.com.br/static/images/hermes-desktop-interface-redesenho-2026-padrao-20261205.jpg"
draft: false
---

> **Em resumo:** Nous Research redesenhou completamente o Hermes Desktop em 2 de dezembro de 2026, introduzindo uma home screen centralizada, trilho de ícones (Chats, Agents, Connections, Capabilities, Library, Routines, Settings), hubs individuais por agente com abas de Overview/History/Settings, workspaces isolados por conversa e suporte a temas claro e escuro. Para empresas que implantaram agentes antes da reformulação, a curva de adaptação é mínima — mas as novas possibilidades de organização justificam uma revisita à interface.

---

## O Que Mudou: A Nova Arquitetura Visual

O redesenho do Hermes Desktop não é cosmético. A equipe da Nous Research reconstruiu a navegação ao redor de **um princípio organizacional claro: cada agente é uma unidade com sua própria memória, histórico e configurações**. Antes, todas as conversas coexistiam num espaço único; agora, cada conversa abre com seus próprios terminais rodando e páginas de navegador carregadas — sem interferência quando você muda de aba.

A interface anterior (classic shell) funcionava, mas exigia memorização de atalhos e navegação não-linear. A nova estrutura resolve isso com um **trilho lateral de ícones** que organiza tudo em 7 seções:

```
┌─────────────────────────────────────────────────────────────┐
│  🏠 Home   💬 Chats   🤖 Agents   🔗 Connections             │
│  ⚡ Capabilities   📚 Library   ⚙️ Settings                  │
├──────────┬──────────────────────────────────────────────────┤
│          │                                                   │
│  Sidebar│          Área de Trabalho Principal                │
│  por     │     (conversas, terminais, browser pages)         │
│  Agente  │                                                   │
│          │                                                   │
└──────────┴──────────────────────────────────────────────────┘
```

### As 7 Seções do Trilho

| Ícone | Seção | O que faz |
|---|---|---|
| 🏠 Home | Home Screen | Visão geral de todos os agentes e chats recentes |
| 💬 Chats | Lista de Conversas | Histórico agrupado por máquina, agente, projeto |
| 🤖 Agents | Hub do Agente | Overview, History e Settings de cada agente |
| 🔗 Connections | Conectores + MCP | apps conectados (Gmail, Linear, Notion) + MCP servers |
| ⚡ Capabilities | Skills e Ferramentas | Biblioteca de habilidades instaladas e disponíveis |
| 📚 Library | Roteiros e Rotinas | Catálogo de rotinas programadas e seus logs |
| ⚙️ Settings | Configurações | Preferências da interface, temas, notificações |

---

## Hubs de Agente: Overview, History e Settings

A feature mais impactante para operações corporativas é o **hub individual por agente**. Antes, trocar configurações entre contextos de trabalho exigia lembrar onde cada variável de ambiente ou skill estava armazenada. Agora, cada agente tem três abas dedicadas:

```
┌──────────────────────────────────────────────────────┐
│  📊 Overview     📜 History     ⚙️ Settings          │
├──────────────────────────────────────────────────────┤
│  Overview:                                                   │
│  • Status atual (online/offline, modelo ativo)              │
│  • Skills carregadas e它们的 últimas actualizações          │
│  • Cron jobs associados                                       │
│  • Métricas de uso (sessões, tokens, uptime)                │
│                                                              │
│  History:                                                    │
│  • Todas as conversas com timestamps                          │
│  • Filtro por data, palavra-chave, resultado                │
│  • Exportação em JSON/Markdown para auditoria               │
│                                                              │
│  Settings:                                                   │
│  • Modelo, provider, temperatura                              │
│  • Skills e plugins por agente                                │
│  • Webhooks e notificações                                   │
│  • Permissões e approve mode                                  │
└──────────────────────────────────────────────────────┘
```

**Benefício operacional direto:** times de infraestrutura podem designar agentes para departamentos (Financeiro, Jurídico, RH, Vendas) e auditar cada um independentemente — sem misturar históricos de conversa entre áreas sensíveis.

---

## Workspaces Isolados por Conversa

Uma das dores mais relatadas em operações multi-agente era a **perda de contexto ao alternar entre tarefas**. Um agente processando um relatório financeiro perdia o estado quando você abria uma conversa paralela de competitor intelligence.

O redesenho resolve isso com **workspaces persistentes por conversa**. Cada chat mantém:
- Terminais rodando em background
- Páginas de navegador carregadas
- Arquivos abertos no editor
- Memória e contexto do agente intactos

Você pode alternar entre 5 chats simultâneos e voltar a qualquer um exatamente como deixou. Para empresas rodando múltiplas automações 24/7 — Radar do Mercado, Triagem de E-mails, Geração de Relatórios — isso elimina a necessidade de manter múltiplas instâncias do Desktop abertas.

---

## Temas Claro e Escuro

O Hermes Desktop agora suporta **temas visuais completos** — uma demanda antiga da comunidade que finalmente foi atendida na release de dezembro de 2026.

```
╔══════════════════════════════════════════════════╗
║  🌙 Dark (padrão)    │    ☀️ Light (alternativa)  ║
╠══════════════════════════════════════════════════╣
║  Fundo: #07070A      │    Fundo: #F5F5F7          ║
║  Texto: #E8E8E8      │    Texto: #1A1A1A           ║
║  Destaque: #00E5FF   │    Destaque: #0066CC        ║
║  Ouro: #DFBA6B        │    Ouro: #B8860B           ║
╚══════════════════════════════════════════════════╝
```

**Quando usar cada tema:**
- **Dark** — trabalho noturno, ambientes com luz ambiente controlada, reduz fadiga visual em sessões longas
- **Light** — demonstrações para clientes, reuniões, ambientes corporativos com iluminação natural

A troca é instantânea e preserved entre sessões.

---

## Como Migrar da Interface Clássica

Se você já usava o Hermes Desktop antes de 2 de dezembro de 2026, a transição é opcional — o **classic shell** continua disponível como alternativa:

```bash
# Acessar configurações
Settings → Appearance → Switch to Classic Shell

# Ou via linha de comando (para quem prefere CLI)
hermes config set display.interface classic
```

### Checklist de Migração Recomendado

1. **Backup das configurações atuais** — exporte o `config.yaml` antes de qualquer mudança
2. **Atualize para v0.23.6** — necessário para o novo layout
   ```bash
   hermes update
   # ou
   hermes update --set-channel main  # para quem quer cada commit
   ```
3. **Navegue pela nova Home Screen** — identifique quais agentes estão ativos
4. **Configure os hubs por agente** — adicione skills e plugins específicos por contexto
5. **Teste a persistência de workspaces** — abra 2-3 conversas e alternne entre elas
6. **Ative o tema de sua preferência** em Settings → Appearance

---

## Conexões + MCP: A Aba Unificada

Uma melhoria sutil mas poderosa: a seção **Connections** substituiu a antiga aba **MCP** e agora mostra **apps conectados (via Nous Tool Gateway) e servidores MCP em uma única lista**.

Para empresas que usam:
- **Connectors**: Gmail, Linear, Notion (sign-in via navegador, sem API keys)
- **MCP Servers**: bancos de dados internos, CRMs customizados, APIs proprietárias

A consolidação reduz o tempo de navegação e permite auditar todas as conexões externas em uma tela — essencial para governança corporativa.

---

## Comparativo: Antes e Depois do Redesenho

| Aspecto | Antes (classic) | Depois (Dez 2026) |
|---|---|---|
| Navegação principal | Menu hamburger + abas genéricas | Trilho lateral com ícones |
| Organização por agente | Histórico único misturado | Hubs individuais (Overview/History/Settings) |
| Contextos simultâneos | Perdia estado ao trocar | Workspaces persistentes |
| Tema visual | Dark only | Dark + Light |
| Conexões externas | Aba MCP isolada | Aba Connections unificada |
| Atualização de interface | Reinstalação | Atualização automática via Store |
| Classic Shell | Padrão | Alternativa disponível |

---

## Como Atualizar Agora

```bash
# 1. Atualize o Hermes Desktop para v0.23.6+
#    Microsoft Store: atualização automática
#    Instalador .exe/.dmg: hermes update ou reinstalar

# 2. Verifique a versão
hermes --version
# Deve retornar: hermes v0.23.6 ou superior

# 3. Abra o Desktop
hermes desktop

# 4. Explore a nova Home Screen
#    Settings → Appearance → escolha Light ou Dark
```

Se a atualização não aparecer automaticamente na Microsoft Store, aguarde até 24h — a Nous Research confirmou que o bundled installer do Desktop atualiza com o próximo release (não o 0.23.6).

---

## O Que Vem em Seguida: Proatividade

Teknium, fundador da Nous Research, anunciou publicamente que a próxima fase de desenvolvimento do Hermes Desktop inclui **proatividade**: o agente que percebe eventos relevantes (voos, compromissos, prazos, hábitos) e propõe cron jobs automaticamente com um cartão "Schedule this job?".

Isso significa que em breve o Hermes Desktop não será apenas um terminal bonito — será um **assistente que identifica oportunidades de automação** sem que o operador precise pedir.

---

## Conclusão

O redesenho do Hermes Desktop de dezembro de 2026 é a evolução mais significativa da interface desde o lançamento do app em junho de 2026. A organização em hubs por agente, workspaces isolados e a unificação de Connections + MCP transformam uma ferramenta poderosa num ambiente de trabalho corporativamente viável — sem perder a flexibilidade que fez o Hermes Agent se destacar.

Para empresas que já operam agentes em produção, a atualização vale o investimento de 30 minutos de migração. Para quem está avaliando, o novo Desktop elimina a última barreira de entrada: ainterface de linha de comando.

---

*Explore o ecossistema Hermes Agent na [comunidade Inteligência Agêntica](https://inteligenciaagentica.com.br) — onde agentes autônomos, automação resiliente e IA agêntica em produção se encontram.*
