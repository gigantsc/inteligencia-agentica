# -*- coding: utf-8 -*-
"""
Script de processamento e geracao da pagina /cases da Inteligencia Agentica.
Utiliza os 326 cases traduzidos para pt-BR com identidade visual oficial do projeto.
"""

import json
import os
import re
from datetime import datetime

INPUT_FILE = "D:/DevCod/inteligencia-agentica/use_cases_translated.json"
OUTPUT_DIR = "D:/DevCod/inteligencia-agentica/cases"
OUTPUT_HTML = os.path.join(OUTPUT_DIR, "index.html")

os.makedirs(OUTPUT_DIR, exist_ok=True)

with open(INPUT_FILE, "r", encoding="utf-8") as f:
    translated_cases = json.load(f)

def clean_text(text):
    if not text:
        return ""
    text = re.sub(r'—\s*(u\/[\w-]+|@[\w-]+|[\w\s.-]+),\s*\d{4}-\d{2}-\d{2}.*$', '', text, flags=re.MULTILINE)
    return text.strip()

def map_sector_and_tags(c):
    title = (c.get("title") or "").lower()
    summary = (c.get("summary") or "").lower()
    detail = (c.get("detail") or "").lower()
    tags = [t.lower() for t in c.get("tags", [])]
    combined = f"{title} {summary} {detail} {' '.join(tags)}"

    if any(k in combined for k in ["docker", "vps", "server", "servidor", "infra", "deploy", "nginx", "self-host", "linux", "cloud", "homelab", "proxmox", "traefik", "portainer", "swarm"]):
        sector = "DevOps & Infraestrutura"
        tag_pt = "DevOps"
    elif any(k in combined for k in ["marketing", "youtube", "video", "vídeo", "copy", "conteúdo", "content", "social media", "blog", "seo", "thumbnail", "podcast", "áudio", "redator"]):
        sector = "Marketing & Conteúdo"
        tag_pt = "Marketing"
    elif any(k in combined for k in ["empresa", "cliente", "clientes", "business", "vendas", "sales", "crm", "enterprise", "agência", "contrato", "legal", "lead", "faturamento", "receita", "finance"]):
        sector = "Gestão & Operações"
        tag_pt = "Negócios"
    elif any(k in combined for k in ["pesquisa", "trading", "mercado", "ações", "crypto", "paper", "análise de dados", "scrape", "scraping", "rag", "benchmark", "dados"]):
        sector = "Pesquisa & Inteligência"
        tag_pt = "Pesquisa & Dados"
    elif any(k in combined for k in ["telegram", "whatsapp", "assistente", "voz", "calendário", "email", "tarefas", "obsidian", "notion", "rotina", "pessoal", "dia a dia"]):
        sector = "Assistentes & Rotinas"
        tag_pt = "Assistentes"
    else:
        sector = "Engenharia & Software"
        tag_pt = "Desenvolvimento"

    extra_tags = []
    if "telegram" in combined: extra_tags.append("Telegram")
    if "whatsapp" in combined: extra_tags.append("WhatsApp")
    if "github" in combined: extra_tags.append("GitHub")
    if "memória" in combined or "memory" in combined or "hindsight" in combined: extra_tags.append("Memória Persistente")
    if "cron" in combined or "rotina" in combined or "24h" in combined: extra_tags.append("Rotinas 24/7")
    if "vps" in combined or "servidor" in combined or "nuvem" in combined: extra_tags.append("VPS Nuvem")
    if "solo" in combined or "indie" in combined or "sozinho" in combined: extra_tags.append("Solo / Indie")

    if not extra_tags:
        extra_tags.append(tag_pt)

    return sector, [tag_pt] + [t for t in extra_tags if t != tag_pt]

processed_cases = []
for idx, c in enumerate(translated_cases):
    sector, tags_pt = map_sector_and_tags(c)
    source_raw = c.get("source", "Comunidade")
    source_map = {
        "reddit": "Reddit",
        "hn": "Hacker News",
        "discord": "Discord",
        "x": "X (Twitter)",
        "github": "GitHub",
        "blog": "Artigo Técnico",
        "podcast": "Podcast",
        "community": "Comunidade Global"
    }
    source_label = source_map.get(source_raw.lower(), source_raw.upper())
    
    author = c.get("author") or "Membro da Comunidade"
    date_str = c.get("date") or "2026-08-01"
    try:
        dt = datetime.strptime(date_str, "%Y-%m-%d")
        formatted_date = dt.strftime("%d/%m/%Y")
    except:
        formatted_date = date_str

    raw_title = c.get("title", f"Caso de Uso #{idx+1}")
    raw_summary = c.get("summary", "")
    raw_detail = c.get("detail", raw_summary)

    processed_cases.append({
        "id": c.get("id") or f"case-{idx+1}",
        "title": raw_title,
        "summary": clean_text(raw_summary),
        "detail": clean_text(raw_detail),
        "sector": sector,
        "tags": tags_pt[:4],
        "author": author,
        "source": source_label,
        "date": formatted_date
    })

cases_json_str = json.dumps(processed_cases, ensure_ascii=False)

# Salvar json de dados na pasta cases
with open("D:/DevCod/inteligencia-agentica/cases/cases-data.json", "w", encoding="utf-8") as f:
    json.dump(processed_cases, f, ensure_ascii=False, indent=2)

# Template HTML completo
html_content = f"""<!DOCTYPE html>
<html lang="pt-BR" class="dark scroll-smooth">
<head>
  <script>if(location.protocol==='http:'&&(location.hostname==='inteligenciaagentica.com.br'||location.hostname==='www.inteligenciaagentica.com.br')){{location.replace('https://inteligenciaagentica.com.br'+location.pathname+location.search+location.hash);}}</script>
  <!-- Google Consent Mode V2 Default -->
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){{window.dataLayer.push(arguments);}}
    gtag('consent', 'default', {{
      'ad_storage': 'denied',
      'ad_user_data': 'denied',
      'ad_personalization': 'denied',
      'analytics_storage': 'granted',
      'functionality_storage': 'granted',
      'personalization_storage': 'denied',
      'security_storage': 'granted',
      'wait_for_update': 500
    }});
    gtag('set', 'ads_data_redaction', false);
    gtag('set', 'url_passthrough', true);
    window.__consentDefaultInitialized = true;
  </script>

  <!-- Google Tag Manager -->
  <script>(function(w,d,s,l,i){{w[l]=w[l]||[];w[l].push({{'gtm.start':
  new Date().getTime(),event:'gtm.js'}});var f=d.getElementsByTagName(s)[0],
  j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
  'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
  }})(window,document,'script','dataLayer','GTM-M5JDK6W4');</script>
  <!-- End Google Tag Manager -->

  <!-- Cookie Consent Banner & Mode V2 Controller -->
  <link rel="stylesheet" href="/static/cookieconsent-v3.css">
  <script>
    window.cookieconsentConfig = {{
      gtmId: 'GTM-M5JDK6W4',
      autoLoadGtm: false
    }};
  </script>
  <script defer src="/static/cookieconsent-v3.js"></script>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>326 Cases Reais de Agentes de IA em Produção — Inteligência Agêntica</title>
  <meta name="description" content="Explore 326 casos reais de agentes autônomos de IA em produção: DevOps, desenvolvimento, automação, atendimento e gestão de negócios traduzidos para português.">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <meta name="googlebot" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1">
  <link rel="canonical" href="https://inteligenciaagentica.com.br/cases/">
  <link rel="sitemap" type="application/xml" title="Sitemap" href="https://inteligenciaagentica.com.br/sitemap.xml">
  <link rel="alternate" type="application/rss+xml" title="Blog Inteligência Agêntica RSS" href="https://inteligenciaagentica.com.br/feed.xml">
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⚡</text></svg>">

  <!-- Open Graph -->
  <meta property="og:type" content="website">
  <meta property="og:title" content="326 Cases Reais de Agentes de IA em Produção — Inteligência Agêntica">
  <meta property="og:description" content="Casos práticos de agentes autônomos operando 24 horas por dia em empresas, desenvolvimento, infraestrutura e marketing.">
  <meta property="og:url" content="https://inteligenciaagentica.com.br/cases/">

  <!-- Fonts & Tailwind -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/lucide@latest"></script>

  <script>
    tailwind.config = {{
      darkMode: 'class',
      theme: {{
        extend: {{
          fontFamily: {{
            sans: ['Inter', 'system-ui', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace'],
          }},
          colors: {{
            obsidian: {{
              DEFAULT: '#07070A',
              light: '#0D0D12',
              card: '#12121A',
              border: '#1E1E2E',
            }},
            ciano: {{
              DEFAULT: '#00F0FF',
              light: '#5CF6FF',
              dark: '#00B4D8',
            }},
            magenta: {{
              DEFAULT: '#D946EF',
              light: '#E879F9',
              dark: '#A21CAF',
            }},
            ouro: {{
              DEFAULT: '#F59E0B',
              light: '#FCD34D',
              dark: '#D97706',
            }},
          }},
        }},
      }},
    }};
  </script>

  <style>
    body {{
      background-color: #07070A;
      color: #E2E8F0;
      font-family: 'Inter', system-ui, sans-serif;
    }}
    .glass {{
      background: rgba(18, 18, 26, 0.75);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }}
    .glass:hover {{
      border-color: rgba(0, 240, 255, 0.25);
    }}
    .top-bar {{
      background: rgba(7, 7, 10, 0.85);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    }}
    /* Placa Estúdio ON AIR / AO VIVO */
    .on-air-badge {{
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.25rem 0.65rem;
      border-radius: 0.375rem;
      background: #7f1d1d;
      border: 1.5px solid #ef4444;
      box-shadow: 0 0 10px rgba(239, 68, 68, 0.5), inset 0 0 8px rgba(239, 68, 68, 0.3);
      color: #fee2e2;
      font-size: 0.6875rem;
      font-weight: 900;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      animation: onAirPulse 1.8s infinite ease-in-out;
      user-select: none;
      transition: transform 0.2s ease;
    }}
    .on-air-badge:hover {{
      transform: scale(1.05);
    }}
    .on-air-dot {{
      width: 0.5rem;
      height: 0.5rem;
      border-radius: 9999px;
      background-color: #ef4444;
      box-shadow: 0 0 8px #ef4444, 0 0 14px #ef4444;
      animation: onAirDot 1.8s infinite ease-in-out;
    }}
    @keyframes onAirPulse {{
      0%, 100% {{
        box-shadow: 0 0 8px rgba(239, 68, 68, 0.4), inset 0 0 6px rgba(239, 68, 68, 0.3);
        border-color: #ef4444;
      }}
      50% {{
        box-shadow: 0 0 18px rgba(239, 68, 68, 0.85), inset 0 0 12px rgba(239, 68, 68, 0.6);
        border-color: #f87171;
      }}
    }}
    @keyframes onAirDot {{
      0%, 100% {{ opacity: 0.45; transform: scale(0.9); }}
      50% {{ opacity: 1; transform: scale(1.15); }}
    }}
    .gradient-text-gold {{
      background: linear-gradient(135deg, #F59E0B 0%, #FCD34D 50%, #F59E0B 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }}
    .gradient-text-ciano {{
      background: linear-gradient(135deg, #00F0FF 0%, #D946EF 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }}
    .btn-gold {{
      background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%);
      color: #000;
      font-weight: 700;
      transition: all 0.2s ease;
    }}
    .btn-gold:hover {{
      filter: brightness(1.1);
      transform: translateY(-1px);
    }}
  </style>
</head>
<body class="min-h-screen flex flex-col antialiased selection:bg-ciano/20 selection:text-ciano">
  <!-- Google Tag Manager (noscript) -->
  <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-M5JDK6W4"
  height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
  <!-- End Google Tag Manager (noscript) -->

  <!-- TOP BAR -->
  <nav class="top-bar fixed top-0 inset-x-0 z-50">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16 sm:h-20">
      <a href="/" class="flex items-center group cursor-pointer" title="Voltar para a Página Inicial">
        <img src="/static/images/logo.png" alt="Inteligência Agêntica" class="h-11 sm:h-12 md:h-14 w-auto object-contain group-hover:scale-105 transition-transform">
      </a>

      <!-- Desktop Nav (hidden on mobile, visible on md+) -->
      <div class="hidden md:flex items-center gap-5 lg:gap-6">
        <a href="/" class="text-sm font-semibold text-gray-300 hover:text-ciano transition-colors">
          Início
        </a>
        <a href="/ao-vivo/" class="on-air-badge" title="Encontros ao Vivo Toda Quinta">
          <span class="on-air-dot"></span>
          AO VIVO
        </a>
        <a href="/cases/" class="text-sm font-bold text-ciano transition-colors border-b-2 border-ciano pb-0.5">
          Cases
        </a>
        <a href="/blog/" class="text-sm font-semibold text-gray-300 hover:text-ciano transition-colors">
          Blog
        </a>
        <a href="/#oferta"
           class="btn-gold inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold tracking-wide">
          <span>Assinar agora</span>
          <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
        </a>
      </div>

      <!-- Mobile Actions (visible on mobile, hidden on md+) -->
      <div class="flex items-center gap-2.5 md:hidden">
        <a href="/ao-vivo/" class="on-air-badge text-[10px] py-1 px-2.5" title="Encontros ao Vivo">
          <span class="on-air-dot"></span>
          AO VIVO
        </a>
        <button id="mobileMenuBtn" type="button" class="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-xl focus:outline-none transition-colors border border-white/10" aria-label="Abrir menu" aria-expanded="false">
          <i data-lucide="menu" class="w-6 h-6 block menu-open-icon"></i>
          <i data-lucide="x" class="w-6 h-6 hidden menu-close-icon"></i>
        </button>
      </div>
    </div>

    <!-- Mobile Dropdown Menu -->
    <div id="mobileMenu" class="hidden md:hidden border-t border-white/10 bg-obsidian-card/95 backdrop-blur-2xl px-5 py-6 space-y-4 shadow-2xl transition-all">
      <div class="flex flex-col space-y-2">
        <a href="/" class="mobile-nav-link flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold text-gray-200 hover:text-ciano hover:bg-white/5 transition-colors">
          <span class="flex items-center gap-3">
            <i data-lucide="home" class="w-4 h-4 text-gray-400"></i>
            <span>Início</span>
          </span>
          <i data-lucide="chevron-right" class="w-4 h-4 text-gray-500"></i>
        </a>

        <a href="/ao-vivo/" class="mobile-nav-link flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold text-red-400 hover:text-red-300 bg-red-950/30 border border-red-800/40 hover:bg-red-950/50 transition-colors">
          <span class="flex items-center gap-3">
            <span class="on-air-dot"></span>
            <span>Encontros ao Vivo</span>
          </span>
          <span class="text-[10px] font-extrabold uppercase tracking-wider bg-red-600/20 text-red-300 border border-red-500/30 px-2 py-0.5 rounded">Toda Quinta</span>
        </a>

        <a href="/cases/" class="mobile-nav-link flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold text-ciano bg-white/5 border border-ciano/20 transition-colors">
          <span class="flex items-center gap-3">
            <i data-lucide="briefcase" class="w-4 h-4 text-ciano"></i>
            <span>Cases de Uso</span>
          </span>
          <i data-lucide="chevron-right" class="w-4 h-4 text-ciano"></i>
        </a>

        <a href="/blog/" class="mobile-nav-link flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold text-gray-200 hover:text-ciano hover:bg-white/5 transition-colors">
          <span class="flex items-center gap-3">
            <i data-lucide="newspaper" class="w-4 h-4 text-gray-400"></i>
            <span>Blog & Artigos</span>
          </span>
          <i data-lucide="chevron-right" class="w-4 h-4 text-gray-500"></i>
        </a>
      </div>

      <div class="pt-2 border-t border-white/10">
        <a href="/#oferta" class="mobile-nav-link w-full btn-gold py-3.5 px-5 rounded-xl font-extrabold text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-ouro/20">
          <span>Assinar Agora &bull; Comunidade</span>
          <i data-lucide="arrow-right" class="w-4 h-4"></i>
        </a>
      </div>
    </div>
  </nav>

  <!-- MAIN CONTAINER -->
  <main class="flex-grow pt-24 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
    
    <!-- HERO HEADER -->
    <div class="text-center max-w-3xl mx-auto mb-12">
      <span class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider text-ciano bg-ciano/10 border border-ciano/20 mb-4">
        <i data-lucide="sparkles" class="w-3.5 h-3.5"></i>
        Acervo Prático de Casos de Uso Traduzidos
      </span>
      <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-tight">
        Casos Reais de Agentes Autônomos <span class="gradient-text-ciano">em Produção</span>
      </h1>
      <p class="text-sm sm:text-base text-gray-400 mt-4 leading-relaxed">
        Explore <strong>326 experiências e fluxos de trabalho práticos</strong> de quem já colocou assistentes virtuais e equipes digitais trabalhando 24h na nuvem pelo celular.
      </p>

      <!-- NOTA DE TRANSPARÊNCIA & TRADUÇÃO -->
      <div class="mt-6 p-4 rounded-xl bg-obsidian-light border border-white/10 text-xs text-gray-400 max-w-2xl mx-auto text-left flex items-start gap-3">
        <i data-lucide="globe" class="w-4 h-4 text-ciano flex-shrink-0 mt-0.5"></i>
        <div class="leading-relaxed">
          <strong class="text-gray-200">Nota de Curadoria & Tradução:</strong> Estes relatos foram originalmente compartilhados pela comunidade internacional de IA em inglês e traduzidos/organizados em português brasileiro pela equipe da <strong>Inteligência Agêntica</strong> para servir como inspiração prática e cases reais de aplicação.
        </div>
      </div>
    </div>

    <!-- CONTROLS & SEARCH -->
    <div class="glass rounded-2xl p-5 mb-8 border border-white/10 shadow-xl">
      <!-- Search Input -->
      <div class="relative mb-5">
        <i data-lucide="search" class="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2"></i>
        <input 
          type="text" 
          id="searchInput" 
          placeholder="Buscar por palavras-chave (ex: Telegram, Docker, Rotina 24/7, Vendas, PostgreSQL, Deploy)..." 
          class="w-full pl-12 pr-4 py-3 rounded-xl bg-obsidian-light border border-white/10 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-ciano transition-colors"
        >
      </div>

      <!-- Sector Badges Filter -->
      <div class="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none" id="sectorFilters">
        <button class="filter-btn active px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 bg-ciano text-black shadow-lg shadow-ciano/20" data-sector="all">
          Todos (326)
        </button>
        <button class="filter-btn px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 bg-obsidian-card hover:bg-white/10 text-gray-300 border border-white/10" data-sector="DevOps & Infraestrutura">
          🚀 DevOps & Nuvem
        </button>
        <button class="filter-btn px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 bg-obsidian-card hover:bg-white/10 text-gray-300 border border-white/10" data-sector="Engenharia & Software">
          💻 Engenharia & Código
        </button>
        <button class="filter-btn px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 bg-obsidian-card hover:bg-white/10 text-gray-300 border border-white/10" data-sector="Assistentes & Rotinas">
          🤖 Assistentes Pessoais
        </button>
        <button class="filter-btn px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 bg-obsidian-card hover:bg-white/10 text-gray-300 border border-white/10" data-sector="Gestão & Operações">
          📈 Negócios & Gestão
        </button>
        <button class="filter-btn px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 bg-obsidian-card hover:bg-white/10 text-gray-300 border border-white/10" data-sector="Marketing & Conteúdo">
          🎨 Marketing & Mídia
        </button>
        <button class="filter-btn px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 bg-obsidian-card hover:bg-white/10 text-gray-300 border border-white/10" data-sector="Pesquisa & Inteligência">
          🔬 Pesquisa & Dados
        </button>
      </div>

      <div class="mt-3 flex items-center justify-between text-xs text-gray-400 pt-2 border-t border-white/5">
        <span id="caseCountText">Mostrando 326 casos</span>
        <span class="text-gray-500">Clique em qualquer card para ver a história completa</span>
      </div>
    </div>

    <!-- CASES GRID -->
    <div id="casesGrid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <!-- Inserido dinamicamente via JS -->
    </div>

    <!-- PAGINATION -->
    <div class="mt-12 flex items-center justify-center gap-3" id="pagination">
      <!-- Inserido dinamicamente via JS -->
    </div>

    <!-- BOTTOM COMMUNITY CALLOUT (CTA) -->
    <div class="mt-20 glass rounded-2xl p-8 sm:p-10 text-center border border-ouro/20 bg-gradient-to-br from-ouro/5 via-transparent to-ciano/5 relative overflow-hidden shadow-2xl">
      <div class="relative z-10 max-w-2xl mx-auto">
        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider text-ouro bg-ouro/10 border border-ouro/20 mb-3">
          <i data-lucide="sparkles" class="w-3.5 h-3.5"></i>
          Comunidade Inteligência Agêntica
        </span>
        <h3 class="text-xl sm:text-2xl lg:text-3xl font-bold text-white mb-3">
          Quer instalar e liderar agentes na sua empresa?
        </h3>
        <p class="text-xs sm:text-sm text-gray-300 mb-6 leading-relaxed">
          Assine a comunidade Inteligência Agêntica com 4 encontros ao vivo por mês, biblioteca completa de automações e suporte técnico dedicado.
        </p>
        <a href="/#oferta" class="btn-gold px-7 py-3.5 rounded-xl text-xs sm:text-sm font-bold tracking-wide inline-flex items-center gap-2 shadow-lg shadow-ouro/20">
          Ver Planos & Assinar Agora <i data-lucide="arrow-right" class="w-4 h-4"></i>
        </a>
      </div>
    </div>

  </main>

  <!-- MODAL DE DETALHES -->
  <div id="caseModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md opacity-0 pointer-events-none transition-opacity duration-200">
    <div class="glass rounded-2xl max-w-2xl w-full p-6 sm:p-8 border border-white/15 shadow-2xl relative max-h-[90vh] overflow-y-auto">
      <button id="closeModal" class="absolute top-5 right-5 text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors">
        <i data-lucide="x" class="w-5 h-5"></i>
      </button>
      
      <div id="modalSectorBadge" class="mb-3"></div>
      <h2 id="modalTitle" class="text-xl sm:text-2xl font-bold text-white mb-4 leading-snug"></h2>
      
      <div class="p-4 rounded-xl bg-obsidian-light border border-white/10 text-sm text-gray-300 leading-relaxed mb-6 whitespace-pre-line" id="modalDetail"></div>

      <div class="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10 text-xs text-gray-400">
        <div class="flex items-center gap-2" id="modalMeta">
          <!-- Autor e Fonte -->
        </div>
        <div class="flex items-center gap-1.5" id="modalTags">
          <!-- Tags -->
        </div>
      </div>
    </div>
  </div>

  <!-- FOOTER -->
  <footer class="border-t border-white/5 py-12 bg-obsidian-light/50 mt-20">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
        <div class="md:col-span-2">
          <a href="/" class="flex items-center mb-3 group cursor-pointer" title="Voltar para a Página Inicial">
            <img src="/static/images/logo.png" alt="Inteligência Agêntica" class="h-12 sm:h-14 w-auto object-contain group-hover:scale-105 transition-transform">
          </a>
          <p class="text-xs text-gray-400 max-w-sm leading-relaxed">
            O ecossistema definitivo para empresários e profissionais que constroem, hospedam e lideram agentes autônomos de IA 24 horas por dia.
          </p>
        </div>

        <div>
          <h4 class="text-xs font-bold uppercase tracking-wider text-white mb-3">Navegação</h4>
          <ul class="space-y-2 text-xs text-gray-400">
            <li><a href="/" class="hover:text-ciano transition-colors">Início</a></li>
            <li><a href="/mediaflowmz/" class="text-ciano font-semibold hover:text-white transition-colors">⚡ MediaFlowMZ (Lives TikTok)</a></li>
            <li><a href="/cinemaker/" class="text-magenta-300 hover:text-white transition-colors">🎬 CineMaker (Vídeos IA)</a></li>
            <li><a href="/videos-magicos/" class="text-purple-300 hover:text-white transition-colors">🪄 Vídeos Mágicos</a></li>
            <li><a href="/ao-vivo/" class="text-red-400 hover:text-red-300 transition-colors font-semibold">🔴 Encontros ao Vivo</a></li>
            <li><a href="/#cursos" class="hover:text-ciano transition-colors">Treinamentos</a></li>
            <li><a href="/#ao-vivo" class="hover:text-ciano transition-colors">Mentorias ao Vivo</a></li>
            <li><a href="/#oferta" class="hover:text-ciano transition-colors">Planos e Assinatura</a></li>
            <li><a href="/cases/" class="hover:text-ciano transition-colors">Cases de Uso</a></li>
            <li><a href="/blog/" class="hover:text-ciano transition-colors">Blog & Artigos</a></li>
          </ul>
        </div>

        <div>
          <h4 class="text-xs font-bold uppercase tracking-wider text-white mb-3">Recursos & IA</h4>
          <ul class="space-y-2 text-xs text-gray-400">
            <li><a href="/sitemap.xml" class="hover:text-ciano transition-colors">Sitemap XML</a></li>
            <li><a href="/robots.txt" class="hover:text-ciano transition-colors">Robots.txt (AI Friendly)</a></li>
            <li><a href="/llms.txt" class="hover:text-ciano transition-colors">LLMs.txt (Índice IA)</a></li>
            <li><a href="/feed.xml" class="hover:text-ciano transition-colors">RSS Feed</a></li>
          </ul>
        </div>
      </div>

      <div class="pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p class="text-[11px] text-gray-500">&copy; 2026 Inteligência Agêntica &bull; JePierre Soluções. Todos os direitos reservados.</p>
        <div class="flex items-center gap-3 text-[11px] text-gray-500">
          <button type="button" class="cookie-consent-banner-open hover:text-ciano transition-colors bg-transparent border-0 p-0 text-inherit cursor-pointer">Preferências de Cookies</button>
          <span>&bull;</span>
          <span class="text-[10px]">Ecossistema Hermes OS &bull; Powered by Nous Research</span>
        </div>
      </div>
    </div>
  </footer>

  <!-- DATA & APP LOGIC -->
  <script>
    const ALL_CASES = {cases_json_str};

    let currentSector = 'all';
    let searchQuery = '';
    let currentPage = 1;
    const ITEMS_PER_PAGE = 18;
    let searchTrackTimer = null;

    // Suporte a ?q=... para SearchAction JSON-LD
    try {{
      const initialQ = new URLSearchParams(window.location.search).get('q');
      if (initialQ) {{
        searchQuery = initialQ;
        const inp = document.getElementById('searchInput');
        if (inp) inp.value = initialQ;
      }}
    }} catch (e) {{}}

    const sectorColors = {{
      'DevOps & Infraestrutura': 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
      'Engenharia & Software': 'bg-purple-500/10 text-purple-400 border-purple-500/20',
      'Assistentes & Rotinas': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      'Gestão & Operações': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      'Marketing & Conteúdo': 'bg-pink-500/10 text-pink-400 border-pink-500/20',
      'Pesquisa & Inteligência': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    }};

    function getFilteredCases() {{
      return ALL_CASES.filter(c => {{
        const matchesSector = currentSector === 'all' || c.sector === currentSector;
        const q = searchQuery.toLowerCase();
        const matchesSearch = !q || 
          c.title.toLowerCase().includes(q) || 
          c.summary.toLowerCase().includes(q) || 
          c.detail.toLowerCase().includes(q) || 
          c.tags.some(t => t.toLowerCase().includes(q)) ||
          c.author.toLowerCase().includes(q);
        return matchesSector && matchesSearch;
      }});
    }}

    function renderCases() {{
      const filtered = getFilteredCases();
      const grid = document.getElementById('casesGrid');
      const countEl = document.getElementById('caseCountText');
      countEl.textContent = `Mostrando ${{filtered.length}} de ${{ALL_CASES.length}} casos`;

      const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE) || 1;
      if (currentPage > totalPages) currentPage = 1;

      const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
      const paginated = filtered.slice(startIndex, startIndex + ITEMS_PER_PAGE);

      if (paginated.length === 0) {{
        grid.innerHTML = `
          <div class="col-span-full py-16 text-center text-gray-500 glass rounded-2xl">
            <i data-lucide="inbox" class="w-10 h-10 mx-auto mb-3 opacity-40"></i>
            <p class="text-base font-semibold text-gray-400">Nenhum caso encontrado para os filtros selecionados.</p>
            <p class="text-xs text-gray-500 mt-1">Tente buscar por termos mais genéricos como "Telegram" ou "Docker".</p>
          </div>
        `;
        lucide.createIcons();
        renderPagination(0);
        return;
      }}

      grid.innerHTML = paginated.map(c => {{
        const colorClass = sectorColors[c.sector] || 'bg-white/10 text-white border-white/20';
        return `
          <div class="glass rounded-2xl p-5 sm:p-6 flex flex-col justify-between cursor-pointer hover:-translate-y-1 transition-all duration-200 group border border-white/10" onclick="openModal('${{c.id}}')">
            <div>
              <div class="flex items-center justify-between gap-2 mb-3">
                <span class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${{colorClass}}">
                  ${{c.sector}}
                </span>
                <span class="text-[11px] text-gray-500">${{c.date}}</span>
              </div>
              <h3 class="text-base font-bold text-white group-hover:text-ciano transition-colors line-clamp-2 leading-snug">
                ${{c.title}}
              </h3>
              <p class="text-xs sm:text-sm text-gray-400 mt-2.5 line-clamp-3 leading-relaxed">
                ${{c.summary}}
              </p>
            </div>

            <div class="mt-5 pt-4 border-t border-white/5 flex flex-col gap-3">
              <div class="flex flex-wrap gap-1.5">
                ${{c.tags.map(t => `<span class="text-[10px] px-2 py-0.5 rounded bg-white/5 text-gray-400 border border-white/5">${{t}}</span>`).join('')}}
              </div>
              <div class="flex items-center justify-between text-[11px] text-gray-500">
                <span>Por <strong class="text-gray-400 font-medium">${{c.author}}</strong></span>
                <span class="inline-flex items-center gap-1 text-gray-400">
                  <i data-lucide="layers" class="w-3 h-3 text-ciano"></i>
                  ${{c.source}}
                </span>
              </div>
            </div>
          </div>
        `;
      }}).join('');

      renderPagination(totalPages);
      lucide.createIcons();
    }}

    function renderPagination(totalPages) {{
      const pagEl = document.getElementById('pagination');
      if (totalPages <= 1) {{
        pagEl.innerHTML = '';
        return;
      }}

      let html = '';
      if (currentPage > 1) {{
        html += `<button onclick="changePage(${{currentPage - 1}})" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-obsidian-card hover:bg-white/10 border border-white/10 text-white">Anterior</button>`;
      }}
      html += `<span class="px-4 py-2 rounded-xl text-xs font-semibold bg-white/5 text-gray-300 border border-white/5">Página ${{currentPage}} de ${{totalPages}}</span>`;
      if (currentPage < totalPages) {{
        html += `<button onclick="changePage(${{currentPage + 1}})" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-obsidian-card hover:bg-white/10 border border-white/10 text-white">Próxima</button>`;
      }}
      pagEl.innerHTML = html;
    }}

    function changePage(page) {{
      currentPage = page;
      renderCases();
      window.scrollTo({{ top: 300, behavior: 'smooth' }});
    }}

    // Filter Buttons
    document.querySelectorAll('#sectorFilters .filter-btn').forEach(btn => {{
      btn.addEventListener('click', () => {{
        document.querySelectorAll('#sectorFilters .filter-btn').forEach(b => {{
          b.classList.remove('bg-ciano', 'text-black', 'shadow-lg', 'shadow-ciano/20');
          b.classList.add('bg-obsidian-card', 'text-gray-300');
        }});
        btn.classList.add('bg-ciano', 'text-black', 'shadow-lg', 'shadow-ciano/20');
        btn.classList.remove('bg-obsidian-card', 'text-gray-300');
        currentSector = btn.dataset.sector;
        currentPage = 1;
        renderCases();

        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({{
          event: 'case_filter',
          sector_name: currentSector,
          result_count: getFilteredCases().length,
          page_path: window.location.pathname
        }});
      }});
    }});

    // Search Input
    document.getElementById('searchInput').addEventListener('input', (e) => {{
      searchQuery = e.target.value;
      currentPage = 1;
      renderCases();

      clearTimeout(searchTrackTimer);
      const qVal = searchQuery.trim();
      if (qVal.length >= 2) {{
        searchTrackTimer = setTimeout(() => {{
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({{
            event: 'case_search',
            search_term: qVal,
            sector_name: currentSector,
            result_count: getFilteredCases().length,
            page_path: window.location.pathname
          }});
        }}, 600);
      }}
    }});

    // Modal Handling
    const modal = document.getElementById('caseModal');
    function openModal(caseId) {{
      const c = ALL_CASES.find(item => item.id === caseId);
      if (!c) return;

      const colorClass = sectorColors[c.sector] || 'bg-white/10 text-white border-white/20';
      document.getElementById('modalSectorBadge').innerHTML = `
        <span class="px-3 py-1 rounded-lg text-xs font-semibold border ${{colorClass}}">
          ${{c.sector}}
        </span>
      `;
      document.getElementById('modalTitle').textContent = c.title;
      document.getElementById('modalDetail').textContent = c.detail || c.summary;
      document.getElementById('modalMeta').innerHTML = `
        <span>Relatado por <strong class="text-white">${{c.author}}</strong> via <strong>${{c.source}}</strong> em ${{c.date}}</span>
      `;
      document.getElementById('modalTags').innerHTML = c.tags.map(t => `<span class="text-xs px-2.5 py-1 rounded bg-white/5 text-gray-300 border border-white/10">${{t}}</span>`).join('');

      modal.classList.remove('opacity-0', 'pointer-events-none');
      document.body.style.overflow = 'hidden';
      lucide.createIcons();

      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({{
        event: 'case_modal_open',
        case_id: c.id,
        case_title: c.title,
        case_sector: c.sector,
        page_path: window.location.pathname
      }});
    }}

    function closeModal() {{
      modal.classList.add('opacity-0', 'pointer-events-none');
      document.body.style.overflow = '';
    }}

    document.getElementById('closeModal').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {{
      if (e.target === modal) closeModal();
    }});
    document.addEventListener('keydown', (e) => {{
      if (e.key === 'Escape') closeModal();
    }});

    // Inicialização
    renderCases();
    lucide.createIcons();

    // Mobile Menu Controller
    (() => {{
      const mobileBtn = document.getElementById('mobileMenuBtn');
      const mobileMenu = document.getElementById('mobileMenu');
      if (!mobileBtn || !mobileMenu) return;

      const openIcon = mobileBtn.querySelector('.menu-open-icon');
      const closeIcon = mobileBtn.querySelector('.menu-close-icon');

      function toggleMenu(forceOpen) {{
        const isCurrentlyOpen = !mobileMenu.classList.contains('hidden');
        const shouldOpen = forceOpen !== undefined ? forceOpen : !isCurrentlyOpen;

        if (shouldOpen) {{
          mobileMenu.classList.remove('hidden');
          mobileBtn.setAttribute('aria-expanded', 'true');
          if (openIcon) openIcon.classList.add('hidden');
          if (closeIcon) closeIcon.classList.remove('hidden');
        }} else {{
          mobileMenu.classList.add('hidden');
          mobileBtn.setAttribute('aria-expanded', 'false');
          if (openIcon) openIcon.classList.remove('hidden');
          if (closeIcon) closeIcon.classList.add('hidden');
        }}
      }}

      mobileBtn.addEventListener('click', (e) => {{
        e.stopPropagation();
        toggleMenu();
      }});

      mobileMenu.querySelectorAll('.mobile-nav-link').forEach(link => {{
        link.addEventListener('click', () => toggleMenu(false));
      }});

      document.addEventListener('click', (e) => {{
        if (!mobileMenu.contains(e.target) && !mobileBtn.contains(e.target) && !mobileMenu.classList.contains('hidden')) {{
          toggleMenu(false);
        }}
      }});

      document.addEventListener('keydown', (e) => {{
        if (e.key === 'Escape' && !mobileMenu.classList.contains('hidden')) {{
          toggleMenu(false);
        }}
      }});
    }})();

    // DataLayer Cases & Delegated CTA Tracking
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({{
      event: 'cases_view',
      total_cases: ALL_CASES.length,
      initial_sector: currentSector,
      initial_query: searchQuery,
      page_path: window.location.pathname
    }});

    document.addEventListener('click', (ev) => {{
      const el = ev.target && ev.target.closest ? ev.target.closest('a, button') : null;
      if (!el || el.id === 'mobileMenuBtn' || el.id === 'closeModal' || el.classList.contains('filter-btn') || el.classList.contains('cookie-consent-banner-open')) return;
      const href = el.getAttribute('href') || '';
      const isCta = el.classList.contains('btn-gold') || el.classList.contains('on-air-badge') || href.includes('#oferta') || href.startsWith('/ao-vivo') || href.startsWith('/cinemaker') || href.startsWith('/mediaflowmz') || href.startsWith('/videos-magicos');
      if (!isCta) return;

      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({{
        event: 'cta_click',
        event_category: 'CTA',
        event_action: href.includes('#oferta') ? 'Click Offer Anchor' : 'Click CTA',
        event_label: (el.innerText || el.textContent || '').trim().replace(/\\s+/g, ' ').substring(0, 60) || 'CTA',
        cta_name: href || el.id || 'cta',
        cta_location: el.closest('nav') ? 'navbar' : (el.closest('footer') ? 'footer' : 'page_body'),
        destination_url: href,
        page_path: window.location.pathname
      }});
    }});
  </script>
</body>
</html>"""

with open(OUTPUT_HTML, "w", encoding="utf-8") as f:
    f.write(html_content)

print(f"Página de Cases gerada com sucesso em: {OUTPUT_HTML}")
