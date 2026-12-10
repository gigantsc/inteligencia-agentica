"""Gera capas 1200x912 no padrão Cyber-Classicism aprovado para o blog.

Padrão: base gerada pelo OmniRoute (/v1/images/generations, modelo
antigravity/gemini-3.1-flash-image) + overlay editorial de título em Pillow.

Uso:
  OMI_API_KEY=<chave> uv run --with pillow python generate_cover_omniroute.py <slug> [<slug> ...]

Slugs disponíveis: hermes-codex | 7-tendencias | hype-cycle
"""

import base64
import io
import json
import os
import subprocess
import sys
import urllib.request

from PIL import Image, ImageDraw, ImageFont

API_URL = "https://omi.jepierre.com.br/v1/images/generations"
MODEL = os.environ.get("OMI_IMAGE_MODEL", "antigravity/gemini-3.1-flash-image")
STATIC_DIR = r"D:\DevCod\inteligencia-agentica\static\images"
SHARED_DIR = r"C:\Users\Jean\OpenBot\Shared"

ESTILO_BASE = (
    "High-end editorial dark cyber-classicism artwork for a technology blog cover, "
    "no text, no letters, no words. Deep obsidian black background (#07070A), "
    "electric neon cyan (#00E5FF) and luminous amber-gold (#DFBA6B) rim lighting, "
    "majestic classical Greco-Roman white marble sculpture, fine sculpted marble texture, "
    "dramatic chiaroscuro studio lighting, subtle holographic depth, "
    "minimalist luxury tech editorial aesthetic, photorealistic 8k render. "
)

TARGETS = {
    "hermes-1-0-olympus": {
        "file": "hermes-agent-1-0-release-olympus-padrao-20261210.jpg",
        "prompt": (
            "High-end editorial dark cyber-classicism cover art, no text, no letters, no words. "
            "Obsidian (#07070A) background, neon cyan (#00E5FF) and gold (#DFBA6B) split rim lighting, "
            "white marble Hermes bust with winged helmet on an obsidian summit above clouds, "
            "glowing cyan stairway rising to it, gold laurel halo, faint holographic dashboard panels, "
            "dramatic chiaroscuro, photorealistic 8k render."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  RELEASE 1.0",
        "title1": "Hermes Agent 1.0:",
        "title2": "O Release Olympus na Operação",
        "subtitle": "O que muda em agentes 24/7 e o que quebra na atualização",
    },
    "hermes-codex": {
        "file": "hermes-agent-vs-codex-orquestracao-codigo.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble bust of Hermes with winged helmet on the left, linked by glowing "
            "fiber-optic neural conduits to a sleek obsidian-and-gold crystalline code monolith on the right."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  HERMES + CODEX",
        "title1": "Hermes Agent vs. Codex:",
        "title2": "Orquestre Sem Perder Controle",
        "subtitle": "Memória persistente, 20+ chats e zero telemetria acima da Codex CLI",
    },
    "7-tendencias": {
        "file": "7-tendencias-ia-agentica-2026-producao-empresas.jpg",
        "prompt": ESTILO_BASE + (
            "One central marble bust of Hermes illuminated in cyan, surrounded by seven smaller "
            "floating marble busts in an orbital ring, all linked by golden geometric protocol "
            "conduits to a luminous holographic network grid."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  TENDÊNCIAS 2026",
        "title1": "7 Tendências de IA Agêntica",
        "title2": "Que Vão Definir 2026",
        "subtitle": "Multi-agente, MCP/A2A, FinOps e governança em produção",
    },
    "hype-cycle": {
        "file": "hype-cycle-gartner-2026-ia-agentica-empresas.jpg",
        "prompt": ESTILO_BASE + (
            "A marble bust of Hermes ascending a sweeping arc of glowing light toward a brilliant "
            "cyan-and-gold apex, flanked by layered classical columns and a translucent golden "
            "scale of balance."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  GARTNER 2026",
        "title1": "Hype Cycle de IA Agêntica",
        "title2": "Separando Hype de Adoção Real",
        "subtitle": "17% em produção, +60% planejando adotar em 2 anos",
    },
    "faq-30": {
        "file": "guia-completo-faq-hermes-agent-funcionarios-digitais.jpg",
        "prompt": ESTILO_BASE + (
            "A majestic classical marble bust of Hermes with winged helmet at the center, "
            "surrounded by four floating luminous holographic stone tablets representing "
            "knowledge and architecture, connected by fine cyan and gold neural filaments "
            "in a grand obsidian sanctuary."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  GUIA DEFINITIVO",
        "title1": "Guia do Hermes Agent:",
        "title2": "30 Respostas Essenciais",
        "subtitle": "Arquitetura, memória, modelos econômicos e operação 24/7",
    },
    "personalizando-tui-widgets-20261209": {
        "file": "hermes-mobile-beta-ios-android-padrao-20261207.jpg",
        "prompt": ESTILO_BASE + (
            "Dark cyber-classicism cover art: obsidian (#07070A) background, neon cyan (#00E5FF) and gold (#DFBA6B) lighting. White marble Hermes bust with winged helmet, terminal windows and cyan code streams, dramatic chiaroscuro 8k photorealistic."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  WIDGETS TUI",
        "title1": "Personalizando o TUI:",
        "title2": "Widgets para Monitoramento e Automação",
        "subtitle": "Crie widgets interativos no terminal e integre com agentes para tarefas automatizadas"
    },
    "loops-heartbeat": {
        "file": "autonomia-proativa-loops-recorrentes-heartbeats-hermes.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble bust of Hermes in profile, illuminated in cyan on the left "
            "and gold on the right, surrounded by concentric luminous orbital rings and a "
            "glowing golden pulse wave representing continuous autonomous heartbeat and self-paced loops."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  AUTONOMIA 24/7",
        "title1": "Autonomia Proativa:",
        "title2": "/loop e /heartbeat no Hermes",
        "subtitle": "Vigilância contínua sem intervenção humana e com cache preservado",
    },
    "script-cron": {
        "file": "script-only-cron-jobs-hermes-send-custo-zero.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble bust of Hermes wearing a winged helmet, standing sentinel "
            "before a glowing golden astronomical clockwork astrolabe and cyan fiber-optic "
            "telemetry conduits, symbolizing zero-cost deterministic watchdogs."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  CUSTO ZERO",
        "title1": "Script-Only Cron Jobs:",
        "title2": "Watchdogs com hermes send",
        "subtitle": "Alertas de infraestrutura 24/7 no Telegram e WhatsApp sem gastar tokens",
    },
    "code-execution": {
        "file": "code-execution-chamada-programatica-hermes.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble bust of Hermes channeling a concentrated beam of cyan and "
            "golden light into a translucent crystalline Python execution core, compressing "
            "dozens of glowing holographic data threads into a single luminous stream."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  PERFORMANCE",
        "title1": "Code Execution no Hermes:",
        "title2": "50 Passos em 1 Único Turno",
        "subtitle": "Chamada programática via RPC com até 95% menos tokens",
    },
    "git-worktrees": {
        "file": "git-worktrees-paralelismo-multi-agente-hermes.jpg",
        "prompt": ESTILO_BASE + (
            "A central classical marble bust of Hermes connected by branching golden and cyan "
            "fiber-optic roots to three parallel glowing crystalline obelisks, representing "
            "isolated Git worktree branches operating without collision."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  MULTI-AGENTE",
        "title1": "Git Worktrees no Hermes:",
        "title2": "Paralelismo Sem Conflitos",
        "subtitle": "Árvores isoladas para subagentes e limpeza automática na VPS",
    },
    "managed-scope": {
        "file": "managed-scope-remote-config-governanca-hermes-v2.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble bust of Hermes wearing a winged helmet at the apex of a dark "
            "obsidian command hall, flanked by three glowing translucent golden and cyan "
            "architectural seals and classical marble pillars linked by centralized holographic "
            "governance conduits, symbolizing fleet-wide policy locks and standardized agent deployment."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  GOVERNANÇA",
        "title1": "Managed Scope & Remote Config:",
        "title2": "Padronize Agentes na Empresa",
        "subtitle": "Trave políticas, distribua perfis via Git e controle frotas 24/7",
    },
    "moa": {
        "file": "mixture-of-agents-moa-conselho-modelos-hermes-v2.jpg",
        "prompt": ESTILO_BASE + (
            "A council of three classical Greco-Roman white marble busts arranged in a dark obsidian "
            "sanctuary: two luminous advisor busts on the left and right bathed in electric cyan (#00E5FF) "
            "rim light projecting neural light filaments into a central golden (#DFBA6B) Hermes bust "
            "with a winged helmet and a glowing crystalline decision prism above, symbolizing Mixture of Agents."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  MIXTURE OF AGENTS",
        "title1": "Mixture of Agents (MoA):",
        "title2": "Conselho de IAs no Hermes",
        "subtitle": "Múltiplas perspectivas, +6 pontos no HermesBench e cache intacto",
    },
    "subscription-proxy": {
        "file": "subscription-proxy-tool-gateway-uma-assinatura-hermes-agent.jpg",
        "prompt": ESTILO_BASE + (
            "A classical Greco-Roman white marble bust of Hermes with winged helmet at the center of a "
            "dark obsidian temple, holding a luminous cyan-and-gold crystalline portal ring that unifies "
            "five glowing holographic fiber-optic conduits (web search, acoustic voice wave, image prism, "
            "cloud browser window, and local API gateway), symbolizing one unified subscription."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  CONSOLIDAÇÃO DE CUSTOS",
        "title1": "Subscription Proxy & Gateway:",
        "title2": "1 Assinatura, Todas as Ferramentas",
        "subtitle": "Unifique LLMs, busca web, voz, imagens e navegador sem espalhar chaves",
    },
    "tool-search": {
        "file": "tool-search-tiered-disclosure-mcp-hermes-agent.jpg",
        "prompt": ESTILO_BASE + (
            "A classical Greco-Roman white marble bust of Hermes with winged helmet at the center of a "
            "dark obsidian archive, holding a glowing golden magnifying prism that illuminates three "
            "floating crystalline MCP tool tablets out of hundreds of dim holographic tool cards arranged "
            "in tiered orbital rings, connected by electric cyan (#00E5FF) search filaments."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  ESCALA & EFICIÊNCIA",
        "title1": "Tool Search & Tiered Disclosure:",
        "title2": "3.000 Ferramentas Sem Estourar Tokens",
        "subtitle": "Carregamento sob demanda, BM25 e Connectors sem poluir o contexto",
    },
    "import-agents": {
        "file": "import-from-other-agents-migracao-claude-code-cursor-codex-openclaw-hermes.jpg",
        "prompt": ESTILO_BASE + (
            "A majestic classical Greco-Roman white marble bust of Hermes with winged helmet at the center "
            "of a dark obsidian sanctuary, receiving six glowing electric cyan (#00E5FF) and luminous gold (#DFBA6B) "
            "fiber-optic data bridges converging from six floating crystalline stone tablets into a unified "
            "holographic memory and protocol core, symbolizing seamless multi-agent migration."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  MIGRAÇÃO SEM ATRITO",
        "title1": "Import from Other Agents:",
        "title2": "Migre Tudo em 1 Comando",
        "subtitle": "Claude Code, Cursor, Codex, OpenClaw, Grok Bot e OpenBot no Hermes",
    },
    "automation-blueprints": {
        "file": "automation-blueprints-fluxos-prontos-hermes-agent.jpg",
        "prompt": ESTILO_BASE + (
            "A majestic classical Greco-Roman white marble bust of Hermes with winged helmet at the center "
            "of a dark obsidian architectural studio, surrounded by floating luminous electric cyan (#00E5FF) "
            "holographic architectural blueprints and golden (#DFBA6B) precision clockwork gears and webhook "
            "conduits projecting into clean operational channels, symbolizing ready-to-run automation templates."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  AUTOMAÇÃO PRONTA",
        "title1": "Automation Blueprints:",
        "title2": "Fluxos Prontos Sem Código",
        "subtitle": "Agende rotinas, webhooks Stripe e watchdogs com /blueprint",
    },
    "api-server": {
        "file": "api-server-hermes-agent-backend-openai-ferramentas-reais.jpg",
        "prompt": ESTILO_BASE + (
            "A majestic classical Greco-Roman white marble bust of Hermes with winged helmet at the center "
            "of a dark obsidian command sanctuary, acting as a radiant central API gateway hub projecting "
            "glowing electric cyan (#00E5FF) and luminous amber-gold (#DFBA6B) fiber-optic HTTP conduits "
            "into three floating translucent holographic interface portals (web chat UI, enterprise dashboard, "
            "and terminal server node), symbolizing an OpenAI-compatible agent backend with real tools."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  API SERVER",
        "title1": "API Server do Hermes Agent:",
        "title2": "Open WebUI com Ferramentas Reais",
        "subtitle": "Endpoint OpenAI na porta 8642, /v1/runs, Idempotency-Key e perfis",
    },
    "agent-quality": {
        "file": "por-que-agente-ia-fica-mais-burro-compressao-contexto-prompt-caching-hermes.jpg",
        "prompt": ESTILO_BASE + (
            "A classical Greco-Roman white marble bust of Hermes with winged helmet at the center "
            "of a dark obsidian sanctuary, surrounded by glowing electric cyan (#00E5FF) concentric "
            "crystalline context rings and fragmented holographic data streams being compressed into "
            "a sharp, luminous amber-gold (#DFBA6B) neural core prism, symbolizing context compression, "
            "prompt caching, and sharp diagnostic clarity."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  DIAGNÓSTICO & CONTEXTO",
        "title1": "Por Que Seu Agente Fica Mais Burro?",
        "title2": "Contexto, Compressão e Cache no Hermes",
        "subtitle": "Diagnóstico real com /usage, /context, /compress e Prompt Caching",
    },
    "searxng-web-search": {
        "file": "web-search-searxng-inteligencia-competitiva-custo-zero-hermes.jpg",
        "prompt": ESTILO_BASE + (
            "A majestic classical white marble statue of Hermes holding a luminous golden "
            "holographic armillary sphere astrolabe, scanning an expansive dark obsidian horizon "
            "filled with glowing cyan fiber-optic data streams and geometric web search nodes."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  WEB SEARCH & SEARXNG",
        "title1": "Inteligência Web de Custo Zero:",
        "title2": "SearXNG e Extração no Hermes",
        "subtitle": "11 provedores, anel keyless, cache compartilhado e privacidade na VPS",
    },
    "equipe-agentes": {
        "file": "equipe-de-agentes-autonomos-para-empresas.jpg",
        "prompt": ESTILO_BASE + (
            "A council of four classical Greco-Roman white marble busts in a dark obsidian "
            "colonnade: a central winged-helmet Hermes bust in luminous amber-gold, flanked by "
            "three specialist busts linked by electric cyan neural filaments, symbolizing a digital "
            "workforce of DevOps, CMO, SEO and business intelligence agents."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  FORÇA DE TRABALHO DIGITAL",
        "title1": "Equipe de Agentes de IA:",
        "title2": "Sua Força de Trabalho Digital",
        "subtitle": "DevOps, CMO, SEO e BI colaborando sem supervisão contínua",
    },
    "desktop-redesign": {
        "file": "hermes-desktop-interface-redesenho-2026-padrao-20261205.jpg",
        "prompt": ESTILO_BASE + (
            "A classical Greco-Roman white marble bust of Hermes wearing a winged helmet, seated "
            "at the center of a modern glowing desktop application interface frame with luminous "
            "electric cyan (#00E5FF) sidebar icon rail, golden (#DFBA6B) holographic hub panels "
            "with Overview History Settings tabs, floating translucent workspace windows, and a "
            "dark obsidian terminal session panel — symbolizing the complete Hermes Desktop GUI "
            "redesign with agent hubs, isolated workspaces and unified Connections panel."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  INTERFACE & GUI",
        "title1": "Hermes Desktop Redesenho:",
        "title2": "A Interface que Mudou Tudo",
        "subtitle": "Home screen, hubs por agente, workspaces isolados e temas claro/escuro",
    },
    "instalar-hermes-vps": {
        "file": "como-instalar-hermes-agent-vps-ubuntu-docker.jpg",
        "prompt": ESTILO_BASE + (
            "A classical Greco-Roman white marble Hermes deity in winged sandals and caduceus, "
            "standing atop a luminous cloud-shaped VPS server rack floating in a dark cosmos, "
            "cyan circuit constellations radiating outward, symbolizing 24/7 autonomous agent hosting."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  VPS & DEPLOY",
        "title1": "Como Instalar o Hermes",
        "title2": "Agent 24/7 na VPS Ubuntu",
        "subtitle": "Docker, Docker Compose e deploy em minutos na sua nuvem",
    },
    "geo-guia": {
        "file": "o-que-e-geo-generative-engine-optimization.jpg",
        "prompt": ESTILO_BASE + (
            "A classical white marble bust of a wise sage holding an open glowing scroll, "
            "standing before a vast dark sky with luminous generative AI constellations and search "
            "engine nodes, cyan starlight forming geometric GEO optimization diagrams."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  GEO",
        "title1": "GEO: Otimização para",
        "title2": "Motores Generativos de IA",
        "subtitle": "Técnicas práticas para aparecer nas respostas do ChatGPT e Perplexity",
    },
    "ia-nuvem-vps": {
        "file": "ia-na-nuvem-vps-vs-chatbot-hermes-final.jpg",
        "prompt": ESTILO_BASE + (
            "Two classical marble scenes side by side: left, a small glowing browser window with "
            "chat bubbles crumbling; right, a grand luminous obsidian server colonnade with a radiant "
            "Hermes deity holding a caduceus, radiating autonomous AI power 24/7 in eternal golden light."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  INFRAESTRUTURA",
        "title1": "IA na Nuvem 24/7 vs.",
        "title2": "Chat no Navegador",
        "subtitle": "Qual a diferença real entre agentes autônomos e chatbots no navegador",
    },
    "mcp-protocol": {
        "file": "mcp-model-context-protocol-hermes.jpg",
        "prompt": ESTILO_BASE + (
            "A majestic classical marble Hermes holding a glowing golden caduceus staff, "
            "connecting to multiple luminous database pillars via electric cyan data pipelines, "
            "symbolizing the Model Context Protocol linking agents to data sources in a dark cosmos."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  MCP",
        "title1": "Model Context Protocol:",
        "title2": "MCP na Prática",
        "subtitle": "Conectando agentes de IA a bancos de dados e ferramentas externas",
    },
    "economizar-tokens": {
        "file": "como-economizar-tokens-hermes-agent.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble Hermes deity carefully weighing golden glowing tokens on a luminous "
            "scale, a dark obsidian vault behind him filled with cascading amber-gold coin stacks, "
            "cyan spark trails marking efficient token paths in a cosmic void."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  EFICIÊNCIA",
        "title1": "Onde Seus Tokens",
        "title2": "Estão Indo de Verdade",
        "subtitle": "Diagnóstico real com /usage, /context, /compress e Prompt Caching",
    },
    "9-tipos-memoria": {
        "file": "como-o-hermes-agent-lembra-de-tudo-os-9-tipos.jpg",
        "prompt": ESTILO_BASE + (
            "A majestic classical marble Hermes holding a glowing amber memory orb, surrounded by "
            "eight floating luminous cyan orbs of different shapes representing the 9 types of memory, "
            "all orbiting in a dark obsidian mindscape with golden neural filaments."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  MEMÓRIA",
        "title1": "Os 9 Tipos de Memória",
        "title2": "no Hermes Agent",
        "subtitle": "Descubra como os agentes de IA realmente gravam e recuperam informações",
    },
    "cron-jobs": {
        "file": "cron-jobs-inteligentes-hermes-agent.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble Hermes deity manipulating a giant luminous golden clockwork mechanism, "
            "cyan gears and automation filaments cascading down, with small autonomous robotic figures "
            "working at terminals below, all in an elegant dark cosmic atelier."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  AUTOMAÇÃO",
        "title1": "Cron Jobs Inteligentes:",
        "title2": "Automações com Memória",
        "subtitle": "Rotinas autônomas que sobrevivem reinicializações e carregam contexto",
    },
    "cron-inbox": {
        "file": "cron-jobs-inteligentes-inbox-de-cron.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble bust of Hermes in contemplative pose, with a luminous holographic inbox floating beside it, open showing glowing golden scrolls of scheduled tasks, connected by cyan and gold neural filaments to classical marble columns."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  INBOX",
        "title1": "Inbox de Cron:",
        "title2": "Continue Onde Parou",
        "subtitle": "Continuidade e memória em automação",
    },
    "backup-dr": {
        "file": "backup-disaster-recovery-agentes-ia-hermes.jpg",
        "prompt": ESTILO_BASE + (
            "A classical Greco-Roman white marble bust of Hermes with winged helmet on the left, lit in "
            "electric cyan (#00E5FF), placing a luminous memory crystal into an ornate golden (#DFBA6B) "
            "reliquary vault chest on the right; from the bust a stream of glowing scrolls, skill tablets "
            "and tiny clockwork gears flows into the vault, and a faint translucent twin of the bust is being "
            "reconstructed from cyan particles above a second marble pedestal, symbolizing full agent backup, "
            "disaster recovery and restoration on a new server, dark obsidian temple with broken column fragments."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  CONTINUIDADE",
        "title1": "Backup do Seu Agente de IA:",
        "title2": "Memória e Skills a Salvo",
        "subtitle": "hermes backup, hermes import e transferência com botão de desfazer",
    },
    "faq-hermes": {
        "file": "guia-completo-faq-hermes-agent.jpg",
        "prompt": ESTILO_BASE + (
            "A grand classical marble library hall with a majestic Hermes deity holding an open glowing "
            "scroll, surrounded by floating luminous question marks and cyan light rays, dark obsidian "
            "walls lined with golden AI knowledge books in a cosmic scholarly chamber."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  FAQ",
        "title1": "Guia Definitivo Hermes:",
        "title2": "30 Respostas Essenciais",
        "subtitle": "Tudo que você precisava saber sobre agentes autônomos de IA",
    },
    "hermes-vision": {
        "file": "hermes-vision-watchdog-cameras-seguranca-ia.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble Hermes deity with multiple luminous cyan all-seeing eyes, "
            "standing watch over a network of glowing security camera lenses arranged in a circular "
            "constellation, dark obsidian fortress walls illuminated by electric alert signals."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  VISÃO COMPUTACIONAL",
        "title1": "Hermes Vision Watchdog:",
        "title2": "Câmeras com IA",
        "subtitle": "Transforme webcams comuns em agentes de monitoramento 24/7",
    },
    "jev-typesafe": {
        "file": "jev-typesafe-ia-de-decisao-rapida.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble Hermes deity holding a glowing type-safe golden code scroll, "
            "surrounded by cascading luminous decision trees and electric cyan logic gates, "
            "symbolizing fast TypeScript-based AI decision-making in a dark obsidian code cosmos."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  TYPE SAFETY",
        "title1": "O que é Jev (TypeSafe)?",
        "title2": "IA de Decisão Rápida",
        "subtitle": "Como modelos type-safe economizam tokens e aceleram decisões corporativas",
    },
    "jarvis-telegram": {
        "file": "jarvis-corporativo-telegram-agentes-ia.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble Hermes deity speaking into a glowing obsidian Telegram-style "
            "messaging interface, electric cyan voice waves radiating outward, a golden corporate "
            "command center backdrop with luminous business data panels and dark cosmic sky."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  TELEGRAM & VOZ",
        "title1": "Jarvis Corporativo",
        "title2": "no Telegram com Voz",
        "subtitle": "Controle sua empresa por voz via Telegram com agentes autônomos",
    },
    "bunker-seguranca": {
        "file": "bunker-de-seguranca-governanca-agentes-ia.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble Hermes deity standing inside a fortified dark obsidian bunker vault, "
            "golden glowing shield barriers protecting cascading cyan data streams and masked PII symbols, "
            "symbolizing enterprise AI governance and data privacy in a cosmic fortress."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  SEGURANÇA",
        "title1": "Bunker de Segurança:",
        "title2": "Governança e Agentes de IA",
        "subtitle": "Mascaramento de PII, vault de credenciais e blindagem corporativa",
    },
    "fabrica-swarms": {
        "file": "fabrica-de-swarms-orquestracao-multi-agentes.jpg",
        "prompt": ESTILO_BASE + (
            "A grand classical marble factory colonnade with multiple luminous Hermes deity figures "
            "collaborating on a giant glowing golden production floor, cyan neural swarm filaments "
            "connecting dozens of marble agent busts in perfect orchestration, dark cosmic backdrop."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  SWARMS",
        "title1": "Fábrica de Swarms:",
        "title2": "Orquestração Multi-Agentes",
        "subtitle": "Como dezenas de agentes especializados superam agentes únicos",
    },
    "skills-autoaperfeicoamento": {
        "file": "skills-sistema-auto-aperfeicoamento-agentes-ia.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble Hermes deity writing on a glowing golden skills upgrade scroll, "
            "ascending a luminous staircase of cyan knowledge levels, with floating marble books and "
            "tool icons transforming into pure golden light, dark cosmic learning cosmos."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  SKILLS",
        "title1": "Skills: Agentes que",
        "title2": "Aprendem Sozinhos",
        "subtitle": "Como o sistema de Skills do Hermes Agent transforma agentes em especialistas",
    },
    "webhooks-eventos": {
        "file": "webhooks-agentes-ia-arquitetura-orientada-a-eventos.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble Hermes deity orchestrating a luminous cascade of glowing event "
            "streams flowing through golden webhook channels, cyan trigger pulses lighting up "
            "multiple marble agent stations in an elegant dark obsidian control room."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  WEBHOOKS",
        "title1": "Webhooks: Agentes",
        "title2": "Proativos Orientados a Eventos",
        "subtitle": "Arquitetura EDA com agentes que reagem automaticamente a mudanças",
    },
    "vs-chatgpt": {
        "file": "hermes-agent-vs-chatgpt-chatbot-ou-agente-autonomo.jpg",
        "prompt": ESTILO_BASE + (
            "A classical Greco-Roman white marble bust of Hermes with winged helmet on the left, "
            "radiating electric cyan (#00E5FF) neural filaments across a dark obsidian void toward "
            "a floating translucent glass chat pane on the right, whose luminous bubbles fade and "
            "dissolve into emptiness, symbolizing a stateless chatbot opposed to a persistent agent."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  COMPARATIVO",
        "title1": "Hermes Agent vs. ChatGPT:",
        "title2": "Chatbot ou Agente 24/7?",
        "subtitle": "Memória, ferramentas reais e o custo de cada caminho",
    },
    "bi-conversacional": {
        "file": "bi-conversacional-analise-financeira-agentes-ia.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble Hermes deity holding a glowing golden business intelligence crystal "
            "ball showing financial charts and data, surrounded by luminous dashboard panels and "
            "electric cyan analytics streams in a dark obsidian executive boardroom cosmos."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  BI CONVERSACIONAL",
        "title1": "BI Conversacional:",
        "title2": "Análise Financeira com IA",
        "subtitle": "Dashboards inteligentes que respondem perguntas em linguagem natural",
    },
    "compliance-auditoria-automatizada-hermes-agent-soc2-gdpr-iso": {
        "file": "compliance-auditoria-automatizada-hermes-agent-soc2-gdpr-iso-padrao-20261208.jpg",
        "prompt": ESTILO_BASE + (
            "A classical marble bust of Hermes with winged helmet, illuminated in cyan on the left and gold on the right, surrounded by floating luminous data nodes and golden protocol conduits leading to a glowing audit log tablet, all under dramatic chiaroscuro lighting with obsidian sanctuary background."
        ),
        "kicker": "INTELIGÊNCIA AGÊNTICA  •  COMPLIANCE AUTOMATIZADA",
        "title1": "Compliance e Auditoria Automatizada",
        "title2": "SOC 2, GDPR, ISO 27001 e EU AI Act",
        "subtitle": "Cron Jobs, Skills e Evidências de Controle com Carimbo de Data"
    },
}


def get_font(size, bold=True):
    paths = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for path in paths:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return ImageFont.load_default()


def generate_base(prompt, api_key):
    payload = json.dumps(
        {"model": MODEL, "prompt": prompt, "n": 1, "size": "1024x1024"}
    ).encode("utf-8")
    cmd = [
        "curl", "-sS", "-w", "\nHTTP:%{http_code}", "-X", "POST", API_URL,
        "-H", f"Authorization: Bearer {api_key}",
        "-H", "Content-Type: application/json",
        "-H", "User-Agent: Mozilla/5.0",
        "--data-binary", "@-",
    ]
    res = subprocess.run(cmd, input=payload, capture_output=True, timeout=180)
    out = res.stdout.decode("utf-8", errors="replace")
    if "\nHTTP:" not in out:
        raise RuntimeError(f"Sem resposta HTTP: {out[:300]}")
    body, code = out.rsplit("\nHTTP:", 1)
    if code.strip() != "200":
        raise RuntimeError(f"HTTP {code.strip()}: {body[:300]}")
    data = json.loads(body)
    item = data["data"][0]
    if item.get("b64_json"):
        return base64.b64decode(item["b64_json"])
    if item.get("url"):
        req = urllib.request.Request(item["url"], headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.read()
    raise RuntimeError("Resposta sem imagem")


def build_cover(img_bytes, cfg, out_path):
    im = Image.open(io.BytesIO(img_bytes)).convert("RGBA")
    w, h = 1200, 912
    sw, sh = im.size
    scale = max(w / sw, h / sh)
    im = im.resize((int(sw * scale), int(sh * scale)), Image.Resampling.LANCZOS)
    nw, nh = im.size
    im = im.crop(((nw - w) // 2, (nh - h) // 2, (nw - w) // 2 + w, (nh - h) // 2 + h))

    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    for y in range(int(h * 0.48), h):
        t = (y - int(h * 0.48)) / (h - int(h * 0.48))
        d.line([(0, y), (w, y)], fill=(7, 7, 10, int(230 * (t ** 1.25))))

    bar_x, y1, y2 = 64, 615, 845
    for y in range(y1, y2):
        t = (y - y1) / (y2 - y1)
        d.line([(bar_x, y), (bar_x + 7, y)],
               fill=(int(223 * t), int(229 - 43 * t), int(255 - 148 * t), 255))

    d.text((92, 615), cfg["kicker"], fill=(0, 229, 255, 255), font=get_font(22))
    d.text((92, 655), cfg["title1"], fill=(255, 255, 255, 255), font=get_font(56))
    d.text((92, 722), cfg["title2"], fill=(223, 186, 107, 255), font=get_font(56))
    d.text((92, 804), cfg["subtitle"], fill=(215, 225, 235, 235), font=get_font(26, bold=False))

    final = Image.alpha_composite(im, layer).convert("RGB")
    final.save(out_path, format="JPEG", quality=94)
    return final


def main():
    api_key = os.environ.get("OMI_API_KEY", "")
    if not api_key:
        raise SystemExit("Defina OMI_API_KEY no ambiente")

    os.makedirs(STATIC_DIR, exist_ok=True)
    os.makedirs(SHARED_DIR, exist_ok=True)
    names = sys.argv[1:] or ["7-tendencias", "hype-cycle"]

    for name in names:
        cfg = TARGETS[name]
        print(f"Gerando base: {name} ({MODEL})", flush=True)
        img_bytes = generate_base(cfg["prompt"], api_key)
        path = os.path.join(STATIC_DIR, cfg["file"])
        build_cover(img_bytes, cfg, path)
        shared = os.path.join(SHARED_DIR, cfg["file"])
        Image.open(path).convert("RGB").save(shared, format="JPEG", quality=94)
        print(f"OK: {path}", flush=True)


if __name__ == "__main__":
    main()
