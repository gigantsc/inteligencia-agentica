import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { marked } from 'marked';
import { markedHighlight } from 'marked-highlight';
import Prism from 'prismjs';
import loadLanguages from 'prismjs/components/index.js';
import slugify from 'slugify';
import { Feed } from 'feed';
import { siteConfig } from '../site.config.js';

// Load common languages for Prism
loadLanguages(['bash', 'json', 'yaml', 'typescript', 'javascript', 'python', 'docker', 'nginx', 'markdown', 'html', 'css']);

// Configure marked with syntax highlighting and slug IDs
marked.use(
  markedHighlight({
    highlight(code, lang) {
      const language = Prism.languages[lang] ? lang : 'bash';
      return Prism.highlight(code, Prism.languages[language] || Prism.languages.bash, language);
    }
  }),
  {
    gfm: true,
    breaks: true,
  }
);

const POSTS_DIR = path.resolve(process.cwd(), 'content/posts');
const OUTPUT_DIR = process.cwd();

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeTrailingPath(urlPath) {
  if (!urlPath || urlPath === '/') return '/';
  const clean = urlPath.startsWith('/') ? urlPath : `/${urlPath}`;
  if (clean.includes('#') || clean.includes('?')) return clean;
  return clean.endsWith('/') ? clean : `${clean}/`;
}

function getCanonicalBaseUrl(rawUrl) {
  return String(rawUrl || '')
    .trim()
    .replace(/^http:\/\//i, 'https://')
    .replace(/^(https:\/\/)www\./i, '$1')
    .replace(/\/+$/, '');
}

function formatUtcIsoNoMs(date) {
  return date.toISOString().replace(/\.\d{3}Z$/, '+00:00');
}

function parseStrictDateOnly(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || '').trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt;
}

function normalizePostDateOnly(rawValue, fallbackMtime, now = new Date()) {
  const todayStr = now.toISOString().slice(0, 10);
  if (typeof rawValue === 'string') {
    const strict = parseStrictDateOnly(rawValue);
    if (strict) {
      const s = rawValue.trim();
      return s > todayStr ? todayStr : s;
    }
    const parsed = new Date(rawValue);
    if (!Number.isNaN(parsed.getTime())) {
      const clamped = parsed.getTime() > now.getTime() ? now : parsed;
      return clamped.toISOString().slice(0, 10);
    }
  } else if (rawValue instanceof Date && !Number.isNaN(rawValue.getTime())) {
    const clamped = rawValue.getTime() > now.getTime() ? now : rawValue;
    return clamped.toISOString().slice(0, 10);
  }
  const fb = fallbackMtime instanceof Date && !Number.isNaN(fallbackMtime.getTime()) ? fallbackMtime : now;
  const clampedFb = fb.getTime() > now.getTime() ? now : fb;
  return clampedFb.toISOString().slice(0, 10);
}

function normalizeLastmodValue(rawValue, fallbackMtime, now = new Date()) {
  const todayStr = now.toISOString().slice(0, 10);
  if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    const strict = parseStrictDateOnly(trimmed);
    if (strict) {
      return trimmed > todayStr ? todayStr : trimmed;
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      const clamped = parsed.getTime() > now.getTime() ? now : parsed;
      return formatUtcIsoNoMs(clamped);
    }
  } else if (rawValue instanceof Date && !Number.isNaN(rawValue.getTime())) {
    const clamped = rawValue.getTime() > now.getTime() ? now : rawValue;
    const isUtcMidnight =
      clamped.getUTCHours() === 0 &&
      clamped.getUTCMinutes() === 0 &&
      clamped.getUTCSeconds() === 0 &&
      clamped.getUTCMilliseconds() === 0;
    return isUtcMidnight ? clamped.toISOString().slice(0, 10) : formatUtcIsoNoMs(clamped);
  }
  const fb = fallbackMtime instanceof Date && !Number.isNaN(fallbackMtime.getTime()) ? fallbackMtime : now;
  const clampedFb = fb.getTime() > now.getTime() ? now : fb;
  return formatUtcIsoNoMs(clampedFb);
}

function parseLastmodMillis(lastmodStr) {
  if (!lastmodStr) return 0;
  const s = String(lastmodStr).trim();
  const ts = /^\d{4}-\d{2}-\d{2}$/.test(s) ? Date.parse(`${s}T00:00:00Z`) : Date.parse(s);
  return Number.isNaN(ts) ? 0 : ts;
}

function pickMaxLastmod(lastmods, fallbackDate) {
  let bestStr = null;
  let bestMs = -1;
  for (const item of lastmods) {
    if (!item) continue;
    const ms = parseLastmodMillis(item);
    if (ms > bestMs) {
      bestMs = ms;
      bestStr = item;
    }
  }
  if (bestStr) return bestStr;
  return fallbackDate ? formatUtcIsoNoMs(fallbackDate) : null;
}

function isHtmlFileIndexable(filePath) {
  if (!fs.existsSync(filePath)) return false;
  const headSlice = fs.readFileSync(filePath, 'utf8').slice(0, 16384);
  const robotsMatch =
    headSlice.match(/<meta[^>]+name=["']robots["'][^>]*content=["']([^"']+)["']/i) ||
    headSlice.match(/<meta[^>]+content=["']([^"']+)["'][^>]*name=["']robots["']/i);
  if (robotsMatch && /\bnoindex\b/i.test(robotsMatch[1])) {
    return false;
  }
  return true;
}

function canonicalSitemapLoc(baseUrl, urlPath) {
  const cleanBase = getCanonicalBaseUrl(baseUrl);
  const cleanPath = String(urlPath || '/').split('?')[0].split('#')[0];
  const normalizedPath = normalizeTrailingPath(cleanPath);
  const fullUrl = `${cleanBase}${normalizedPath}`;
  if (fullUrl.length > 2048) {
    throw new Error(`URL do sitemap excede 2.048 caracteres: ${fullUrl}`);
  }
  return fullUrl;
}

// Helper: Calculate reading time
function calculateReadingTime(text) {
  const wordsPerMinute = 200;
  const words = text.trim().split(/\s+/).length;
  const minutes = Math.ceil(words / wordsPerMinute);
  return `${minutes} min de leitura`;
}

// Helper: Extract ToC from markdown
function extractToC(markdown) {
  const toc = [];
  const lines = markdown.split('\n');
  let inCodeBlock = false;
  lines.forEach((rawLine) => {
    const line = rawLine.trim();
    if (line.startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      return;
    }
    if (inCodeBlock) return;
    const match = line.match(/^(#{2,3})\s+(.+)$/);
    if (match) {
      const level = match[1].length;
      const rawText = match[2].trim().replace(/\*\*/g, '').replace(/`/g, '');
      const id = slugify(rawText, { lower: true, strict: true });
      toc.push({ level, text: rawText, id });
    }
  });
  return toc;
}

// Helper: Add IDs to H2/H3 headings in HTML
function addHeadingIds(html) {
  return html.replace(/<h([2-3])>(.*?)<\/h\1>/gi, (match, level, text) => {
    const rawText = text.replace(/<[^>]+>/g, '').trim();
    const id = slugify(rawText, { lower: true, strict: true });
    return `<h${level} id="${id}" class="scroll-mt-24 group flex items-center justify-between">${text} <a href="#${id}" class="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-cyan-400 text-sm ml-2 transition-opacity">#</a></h${level}>`;
  });
}

// 1. Read and parse all markdown posts
function getAllPosts() {
  if (!fs.existsSync(POSTS_DIR)) return [];
  const files = fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith('.md') || f.endsWith('.mdx'));
  
  const posts = files.map((filename) => {
    const filePath = path.join(POSTS_DIR, filename);
    const rawContent = fs.readFileSync(filePath, 'utf-8');
    const { data, content } = matter(rawContent);

    const slug = data.slug || filename.replace(/\.(md|mdx)$/, '');
    const readingTime = calculateReadingTime(content);
    const toc = extractToC(content);
    const htmlContent = addHeadingIds(marked.parse(content));
    const fallbackImage = `${siteConfig.url}/static/images/card-agentica-os.png`;
    let resolvedImage = data.image || fallbackImage;
    if (resolvedImage.startsWith(siteConfig.url + '/static/') || resolvedImage.startsWith('/static/')) {
      const relImgPath = resolvedImage.startsWith(siteConfig.url)
        ? resolvedImage.slice(siteConfig.url.length)
        : resolvedImage;
      const diskImgPath = path.join(OUTPUT_DIR, relImgPath.replace(/^\//, ''));
      if (!fs.existsSync(diskImgPath)) {
        resolvedImage = fallbackImage;
      } else if (resolvedImage.startsWith('/static/')) {
        resolvedImage = `${siteConfig.url}${resolvedImage}`;
      }
    }

    const fileStats = fs.statSync(filePath);
    const buildNow = new Date();
    const normalizedDate = normalizePostDateOnly(data.date, fileStats.mtime, buildNow);
    const normalizedLastmod = normalizeLastmodValue(data.lastmod ?? data.date, fileStats.mtime, buildNow);

    return {
      ...data,
      slug,
      image: resolvedImage,
      content,
      htmlContent,
      readingTime,
      toc,
      date: normalizedDate,
      lastmod: normalizedLastmod,
      fileMtime: fileStats.mtime,
      tags: data.tags || [],
      keywords: data.keywords || [],
      draft: Boolean(data.draft),
      featured: Boolean(data.featured),
    };
      });

      return posts
      .filter((p) => !p.draft)
      .sort((a, b) => {
      if (b.featured && !a.featured) return 1;
      if (a.featured && !b.featured) return -1;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
      });
}

// Global Layout Shell
function renderLayout({
  title,
  description,
  url,
  ogImage,
  structuredData,
  body,
  activeNav = 'blog',
  ogType = 'website',
  extraMeta = '',
  robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
  trackingContext = {},
}) {
  const currentYear = new Date().getFullYear();
  const canonicalUrl = `${siteConfig.url}${normalizeTrailingPath(url || '/')}`;
  const image = ogImage || `${siteConfig.url}/static/images/logo.png`;

  const gtmId = siteConfig.analytics?.googleTagManagerId || 'GTM-M5JDK6W4';
  const gtmSnippet = gtmId ? `
  <!-- Google Tag Manager -->
  <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
  new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
  j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
  'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
  })(window,document,'script','dataLayer','${gtmId}');</script>
  <!-- End Google Tag Manager -->
` : '';

  const ldJsonScripts = structuredData
    ? (Array.isArray(structuredData) ? structuredData : [structuredData])
        .map((item) => `  <script type="application/ld+json">${JSON.stringify(item)}</script>`)
        .join('\n')
    : '';

  const trackingPayloadJson = JSON.stringify(trackingContext).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="pt-BR" class="scroll-smooth">
<head>
  <script>if(location.protocol==='http:'&&(location.hostname==='inteligenciaagentica.com.br'||location.hostname==='www.inteligenciaagentica.com.br')){location.replace('https://inteligenciaagentica.com.br'+location.pathname+location.search+location.hash);}</script>
  <!-- Google Consent Mode V2 Default -->
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){window.dataLayer.push(arguments);}
    gtag('consent', 'default', {
      'ad_storage': 'denied',
      'ad_user_data': 'denied',
      'ad_personalization': 'denied',
      'analytics_storage': 'granted',
      'functionality_storage': 'granted',
      'personalization_storage': 'denied',
      'security_storage': 'granted',
      'wait_for_update': 500
    });
    gtag('set', 'ads_data_redaction', false);
    gtag('set', 'url_passthrough', true);
    window.__consentDefaultInitialized = true;
  </script>${gtmSnippet}

  <!-- Cookie Consent Banner & Mode V2 Controller -->
  <link rel="stylesheet" href="/static/cookieconsent-v3.css">
  <script>
    window.cookieconsentConfig = {
      gtmId: '${gtmId}',
      autoLoadGtm: false
    };
  </script>
  <script defer src="/static/cookieconsent-v3.js"></script>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title ? `${escapeAttr(title)} | Inteligência Agêntica` : escapeAttr(siteConfig.title)}</title>
  <meta name="description" content="${escapeAttr(description || siteConfig.description)}">
  <meta name="robots" content="${robots}">
  <meta name="googlebot" content="${robots}">
  <link rel="canonical" href="${canonicalUrl}">
  <link rel="sitemap" type="application/xml" title="Sitemap" href="${siteConfig.url}/sitemap.xml">
  <link rel="alternate" type="application/rss+xml" title="Blog Inteligência Agêntica RSS" href="${siteConfig.url}/feed.xml">
  
  <!-- Open Graph / Facebook -->
  <meta property="og:type" content="${ogType}">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:title" content="${escapeAttr(title || siteConfig.title)}">
  <meta property="og:description" content="${escapeAttr(description || siteConfig.description)}">
  <meta property="og:image" content="${escapeAttr(image)}">
  <meta property="og:site_name" content="Inteligência Agêntica">
  <meta property="og:locale" content="pt_BR">
${extraMeta ? `  ${extraMeta}\n` : ''}
  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:url" content="${canonicalUrl}">
  <meta name="twitter:title" content="${escapeAttr(title || siteConfig.title)}">
  <meta name="twitter:description" content="${escapeAttr(description || siteConfig.description)}">
  <meta name="twitter:image" content="${escapeAttr(image)}">

  <!-- Fonts & Tailwind -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preconnect" href="https://cdn.tailwindcss.com">
  <link rel="preconnect" href="https://unpkg.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            obsidian: '#07070A',
            'obsidian-light': '#0E0E14',
            'obsidian-card': '#111118',
            magenta: '#C000FF',
            'magenta-dim': '#8B00B8',
            ciano: '#00E5FF',
            'ciano-dim': '#009DB8',
            ouro: '#DFBA6B',
            'ouro-light': '#F0D48A',
            'ouro-dark': '#B8952E',
          },
          fontFamily: {
            sans: ['Inter', 'system-ui', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace'],
          },
        },
      },
    }
  </script>
  <script defer src="https://unpkg.com/lucide@latest/dist/umd/lucide.min.js"></script>
  
  <!-- Prism Syntax Theme -->
  <style>
    * { box-sizing: border-box; }
    body { background-color: #07070A; color: #E0E0E6; font-family: 'Inter', sans-serif; overflow-x: hidden; }
    ::selection { background: rgba(192, 0, 255, 0.35); color: #fff; }
    .glass { background: rgba(17, 17, 24, 0.65); border: 1px solid rgba(255, 255, 255, 0.08); backdrop-filter: blur(16px); }
    .glass-card { background: rgba(14, 14, 20, 0.7); border: 1px solid rgba(255, 255, 255, 0.06); backdrop-filter: blur(12px); transition: all 0.3s cubic-bezier(0.22, 1, 0.36, 1); }
    .glass-card:hover { border-color: rgba(0, 229, 255, 0.3); transform: translateY(-3px); box-shadow: 0 10px 30px rgba(0, 229, 255, 0.08); }
    .gradient-text { background: linear-gradient(135deg, #C000FF 0%, #00E5FF 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .gradient-text-gold { background: linear-gradient(135deg, #DFBA6B 0%, #F0D48A 40%, #DFBA6B 70%, #B8952E 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .btn-gold { background: linear-gradient(135deg, #B8952E 0%, #DFBA6B 35%, #F0D48A 50%, #DFBA6B 65%, #B8952E 100%); color: #07070A; font-weight: 700; transition: all 0.2s ease; }
    .btn-gold:hover { transform: translateY(-2px); box-shadow: 0 4px 20px rgba(223, 186, 107, 0.35); }
    .hero-glow { position: absolute; border-radius: 50%; filter: blur(140px); opacity: 0.16; pointer-events: none; }
    .top-bar { background: rgba(7, 7, 10, 0.85); backdrop-filter: blur(14px); border-bottom: 1px solid rgba(255,255,255,0.06); }

    /* Placa Estúdio ON AIR / AO VIVO */
    .on-air-badge {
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
    }
    .on-air-badge:hover {
      transform: scale(1.05);
    }
    .on-air-dot {
      width: 0.5rem;
      height: 0.5rem;
      border-radius: 9999px;
      background-color: #ef4444;
      box-shadow: 0 0 8px #ef4444, 0 0 14px #ef4444;
      animation: onAirDot 1.8s infinite ease-in-out;
    }
    @keyframes onAirPulse {
      0%, 100% {
        box-shadow: 0 0 8px rgba(239, 68, 68, 0.4), inset 0 0 6px rgba(239, 68, 68, 0.3);
        border-color: #ef4444;
      }
      50% {
        box-shadow: 0 0 18px rgba(239, 68, 68, 0.85), inset 0 0 12px rgba(239, 68, 68, 0.6);
        border-color: #f87171;
      }
    }
    @keyframes onAirDot {
      0%, 100% { opacity: 0.45; transform: scale(0.9); }
      50% { opacity: 1; transform: scale(1.15); }
    }
    
    /* Article typography styling */
    .prose-custom { font-size: 1.05rem; line-height: 1.8; color: #D1D5DB; }
    .prose-custom p { margin-bottom: 1.5rem; }
    .prose-custom h1 { font-size: 2.25rem; font-weight: 900; color: #fff; margin-top: 2.5rem; margin-bottom: 1.25rem; line-height: 1.2; }
    .prose-custom h2 { font-size: 1.65rem; font-weight: 800; color: #fff; margin-top: 2.5rem; margin-bottom: 1rem; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 0.5rem; }
    .prose-custom h3 { font-size: 1.25rem; font-weight: 700; color: #00E5FF; margin-top: 2rem; margin-bottom: 0.75rem; }
    .prose-custom ul, .prose-custom ol { margin-bottom: 1.5rem; padding-left: 1.5rem; }
    .prose-custom ul { list-style-type: disc; }
    .prose-custom ol { list-style-type: decimal; }
    .prose-custom li { margin-bottom: 0.5rem; }
    .prose-custom strong { color: #fff; font-weight: 700; }
    .prose-custom a { color: #00E5FF; text-decoration: underline; text-underline-offset: 3px; }
    .prose-custom a:hover { color: #F0D48A; }
    .prose-custom blockquote { border-left: 4px solid #00E5FF; background: rgba(0, 229, 255, 0.05); padding: 1.25rem 1.5rem; margin: 1.75rem 0; border-radius: 0 0.75rem 0.75rem 0; color: #E5E7EB; }
    .prose-custom blockquote p { margin-bottom: 0; }
    .prose-custom code:not(pre code) { background: rgba(255, 255, 255, 0.08); color: #00E5FF; padding: 0.2rem 0.4rem; border-radius: 0.375rem; font-family: 'JetBrains Mono', monospace; font-size: 0.9em; }
    .prose-custom pre { background: #0A0A0F !important; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 0.75rem; padding: 1.25rem; margin: 1.75rem 0; overflow-x: auto; }
    .prose-custom pre code { color: #E0E0E6; font-family: 'JetBrains Mono', monospace; font-size: 0.9rem; line-height: 1.6; }
    .prose-custom table { width: 100%; border-collapse: collapse; margin: 1.75rem 0; font-size: 0.95rem; }
    .prose-custom th { background: rgba(255, 255, 255, 0.05); color: #fff; font-weight: 700; text-align: left; padding: 0.75rem 1rem; border: 1px solid rgba(255, 255, 255, 0.1); }
    .prose-custom td { padding: 0.75rem 1rem; border: 1px solid rgba(255, 255, 255, 0.08); }
    .prose-custom tr:nth-child(even) { background: rgba(255, 255, 255, 0.02); }
    .prose-custom hr { border-color: rgba(255, 255, 255, 0.08); margin: 2.5rem 0; }
  </style>

${ldJsonScripts}
</head>
<body class="antialiased min-h-screen flex flex-col justify-between">
  <!-- Google Tag Manager (noscript) -->
  <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${gtmId}"
  height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
  <!-- End Google Tag Manager (noscript) -->
  
  <!-- TOP NAVBAR -->
  <nav class="top-bar fixed top-0 inset-x-0 z-50">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16 sm:h-20">
      <a href="/" class="flex items-center group cursor-pointer" title="Voltar para a Página Inicial">
        <img src="/static/images/logo.png" alt="Inteligência Agêntica" class="h-11 sm:h-12 md:h-14 w-auto object-contain group-hover:scale-105 transition-transform">
      </a>

      <!-- Desktop Nav -->
      <div class="hidden md:flex items-center gap-5 lg:gap-6">
        <a href="/" class="text-sm font-semibold text-gray-300 hover:text-white transition-colors">Início</a>

        <!-- Dropdown Soluções -->
        <div class="relative group">
          <button type="button" class="text-sm font-semibold text-gray-300 group-hover:text-white transition-colors flex items-center gap-1.5 py-2 focus:outline-none cursor-pointer">
            <span>Soluções</span>
            <i data-lucide="chevron-down" class="w-3.5 h-3.5 text-gray-400 group-hover:text-ciano group-hover:rotate-180 transition-transform duration-200"></i>
          </button>
          
          <div class="invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-y-1 group-hover:translate-y-0 absolute top-full left-0 w-80 pt-2 z-50 pointer-events-none group-hover:pointer-events-auto">
            <div class="glass rounded-2xl p-3 border border-white/10 bg-obsidian-card/95 backdrop-blur-2xl shadow-2xl shadow-black/80 space-y-1">
              <!-- Item 1: CineMaker -->
              <a href="/cinemaker/" class="flex items-start gap-3 p-2.5 rounded-xl hover:bg-white/5 border border-transparent hover:border-magenta/25 transition-all group/item">
                <div class="w-9 h-9 rounded-lg bg-magenta/15 border border-magenta/30 flex items-center justify-center text-magenta flex-shrink-0 mt-0.5 group-hover/item:scale-105 transition-transform">
                  <i data-lucide="video" class="w-4 h-4"></i>
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <span class="text-xs font-bold text-white group-hover/item:text-magenta-300 transition-colors">CineMaker</span>
                    <span class="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-ouro/20 text-ouro border border-ouro/30">Novo</span>
                  </div>
                  <p class="text-[11px] text-gray-400 leading-snug mt-0.5">Máquina de criar vídeos longos com IA em 1 clique sem assinatura no Flow.</p>
                </div>
              </a>

              <!-- Item 2: MediaFlowMZ -->
              <a href="/mediaflowmz/" class="flex items-start gap-3 p-2.5 rounded-xl hover:bg-white/5 border border-transparent hover:border-ciano/25 transition-all group/item">
                <div class="w-9 h-9 rounded-lg bg-ciano/15 border border-ciano/30 flex items-center justify-center text-ciano flex-shrink-0 mt-0.5 group-hover/item:scale-105 transition-transform">
                  <i data-lucide="radio" class="w-4 h-4"></i>
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <span class="text-xs font-bold text-white group-hover/item:text-ciano transition-colors">MediaFlowMZ</span>
                    <span class="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">Lives & IA</span>
                  </div>
                  <p class="text-[11px] text-gray-400 leading-snug mt-0.5">Sua live no TikTok Shop e vídeos com IA rodando no automático.</p>
                </div>
              </a>

              <!-- Item 3: Vídeos Mágicos -->
              <a href="/videos-magicos/" class="flex items-start gap-3 p-2.5 rounded-xl hover:bg-white/5 border border-transparent hover:border-purple-500/25 transition-all group/item">
                <div class="w-9 h-9 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-300 flex-shrink-0 mt-0.5 group-hover/item:scale-105 transition-transform">
                  <i data-lucide="sparkles" class="w-4 h-4"></i>
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <span class="text-xs font-bold text-white group-hover/item:text-purple-300 transition-colors">Vídeos Mágicos</span>
                    <span class="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">Infantil IA</span>
                  </div>
                  <p class="text-[11px] text-gray-400 leading-snug mt-0.5">Vídeos e convites personalizados com o nome da criança.</p>
                </div>
              </a>

              <!-- Item 4: Comunidade Inteligência Agêntica -->
              <a href="/#oferta" class="flex items-start gap-3 p-2.5 rounded-xl hover:bg-white/5 border border-transparent hover:border-ouro/25 transition-all group/item">
                <div class="w-9 h-9 rounded-lg bg-ouro/15 border border-ouro/30 flex items-center justify-center text-ouro flex-shrink-0 mt-0.5 group-hover/item:scale-105 transition-transform">
                  <i data-lucide="crown" class="w-4 h-4"></i>
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <span class="text-xs font-bold text-white group-hover/item:text-ouro-light transition-colors">Comunidade Agêntica</span>
                    <span class="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-ciano/20 text-ciano border border-ciano/30">Ecossistema</span>
                  </div>
                  <p class="text-[11px] text-gray-400 leading-snug mt-0.5">4 encontros semanais ao vivo, códigos prontos e bunker de agentes 24/7.</p>
                </div>
              </a>
            </div>
          </div>
        </div>

        <a href="/ao-vivo/" class="on-air-badge" title="Encontros ao Vivo Toda Quinta">
          <span class="on-air-dot"></span>
          AO VIVO
        </a>
        <a href="/cases/" class="text-sm font-semibold text-gray-300 hover:text-white transition-colors">Cases</a>
        <a href="/blog/" class="text-sm font-bold ${activeNav === 'blog' ? 'text-ciano border-b-2 border-ciano pb-0.5' : 'text-gray-300 hover:text-white'} transition-colors">Blog</a>
        <a href="/#oferta" data-cta="true" data-cta-name="navbar_comunidade" data-cta-location="navbar" class="btn-gold px-4 py-2 rounded-xl text-xs sm:text-sm font-bold tracking-wide">
          Acessar Comunidade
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

        <!-- Bloco Soluções Mobile -->
        <div class="rounded-xl bg-white/[0.02] border border-white/5 p-2">
          <div class="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
            <i data-lucide="layers" class="w-3.5 h-3.5 text-ciano"></i>
            <span>Soluções & Produtos</span>
          </div>
          <div class="space-y-1 mt-1">
            <a href="/cinemaker/" class="mobile-nav-link flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold text-gray-200 hover:text-magenta-300 hover:bg-white/5 transition-colors">
              <span class="flex items-center gap-2.5">
                <i data-lucide="video" class="w-4 h-4 text-magenta"></i>
                <span>CineMaker (Vídeos IA)</span>
              </span>
              <span class="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-ouro/20 text-ouro border border-ouro/30">Novo</span>
            </a>
            <a href="/mediaflowmz/" class="mobile-nav-link flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold text-gray-200 hover:text-ciano hover:bg-white/5 transition-colors">
              <span class="flex items-center gap-2.5">
                <i data-lucide="radio" class="w-4 h-4 text-ciano"></i>
                <span>MediaFlowMZ (Lives TikTok)</span>
              </span>
              <span class="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">Auto</span>
            </a>
            <a href="/videos-magicos/" class="mobile-nav-link flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold text-gray-200 hover:text-purple-300 hover:bg-white/5 transition-colors">
              <span class="flex items-center gap-2.5">
                <i data-lucide="sparkles" class="w-4 h-4 text-purple-400"></i>
                <span>Vídeos Mágicos</span>
              </span>
              <span class="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">IA</span>
            </a>
            <a href="/#oferta" class="mobile-nav-link flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold text-gray-200 hover:text-ouro transition-colors">
              <span class="flex items-center gap-2.5">
                <i data-lucide="crown" class="w-4 h-4 text-ouro"></i>
                <span>Comunidade Inteligência Agêntica</span>
              </span>
              <span class="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-ciano/20 text-ciano border border-ciano/30">Membros</span>
            </a>
          </div>
        </div>

        <a href="/ao-vivo/" class="mobile-nav-link flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold text-red-400 hover:text-red-300 bg-red-950/30 border border-red-800/40 hover:bg-red-950/50 transition-colors">
          <span class="flex items-center gap-3">
            <span class="on-air-dot"></span>
            <span>Encontros ao Vivo</span>
          </span>
          <span class="text-[10px] font-extrabold uppercase tracking-wider bg-red-600/20 text-red-300 border border-red-500/30 px-2 py-0.5 rounded">Toda Quinta</span>
        </a>

        <a href="/cases/" class="mobile-nav-link flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold text-gray-200 hover:text-ciano hover:bg-white/5 transition-colors">
          <span class="flex items-center gap-3">
            <i data-lucide="briefcase" class="w-4 h-4 text-gray-400"></i>
            <span>Cases de Uso</span>
          </span>
          <i data-lucide="chevron-right" class="w-4 h-4 text-gray-500"></i>
        </a>

        <a href="/blog/" class="mobile-nav-link flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold ${activeNav === 'blog' ? 'text-ciano bg-white/5 border border-ciano/20' : 'text-gray-200 hover:text-ciano hover:bg-white/5'} transition-colors">
          <span class="flex items-center gap-3">
            <i data-lucide="newspaper" class="w-4 h-4 ${activeNav === 'blog' ? 'text-ciano' : 'text-gray-400'}"></i>
            <span>Blog & Artigos</span>
          </span>
          <i data-lucide="chevron-right" class="w-4 h-4 ${activeNav === 'blog' ? 'text-ciano' : 'text-gray-500'}"></i>
        </a>
      </div>

      <div class="pt-2 border-t border-white/10">
        <a href="/#oferta" data-cta="true" data-cta-name="mobile_menu_comunidade" data-cta-location="mobile_menu" class="mobile-nav-link w-full btn-gold py-3.5 px-5 rounded-xl font-extrabold text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-ouro/20">
          <span>Acessar Comunidade</span>
          <i data-lucide="arrow-right" class="w-4 h-4"></i>
        </a>
      </div>
    </div>
  </nav>

  <!-- MAIN BODY -->
  <main class="pt-20 flex-grow">
    ${body}
  </main>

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
        <p class="text-[11px] text-gray-500">&copy; ${currentYear} Inteligência Agêntica &bull; JePierre Soluções. Todos os direitos reservados.</p>
        <div class="flex items-center gap-3 text-[11px] text-gray-500">
          <button type="button" class="cookie-consent-banner-open hover:text-ciano transition-colors bg-transparent border-0 p-0 text-inherit cursor-pointer">Preferências de Cookies</button>
          <span>&bull;</span>
          <span class="text-[10px]">Ecossistema Hermes OS &bull; Powered by Nous Research</span>
        </div>
      </div>
    </div>
  </footer>

  <script>
    if (typeof lucide !== 'undefined') {
      lucide.createIcons();
    }

    // Mobile Menu Controller
    (() => {
      const mobileBtn = document.getElementById('mobileMenuBtn');
      const mobileMenu = document.getElementById('mobileMenu');
      if (!mobileBtn || !mobileMenu) return;

      const openIcon = mobileBtn.querySelector('.menu-open-icon');
      const closeIcon = mobileBtn.querySelector('.menu-close-icon');

      function toggleMenu(forceOpen) {
        const isCurrentlyOpen = !mobileMenu.classList.contains('hidden');
        const shouldOpen = forceOpen !== undefined ? forceOpen : !isCurrentlyOpen;

        if (shouldOpen) {
          mobileMenu.classList.remove('hidden');
          mobileBtn.setAttribute('aria-expanded', 'true');
          if (openIcon) openIcon.classList.add('hidden');
          if (closeIcon) closeIcon.classList.remove('hidden');
        } else {
          mobileMenu.classList.add('hidden');
          mobileBtn.setAttribute('aria-expanded', 'false');
          if (openIcon) openIcon.classList.remove('hidden');
          if (closeIcon) closeIcon.classList.add('hidden');
        }
      }

      mobileBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleMenu();
      });

      mobileMenu.querySelectorAll('.mobile-nav-link').forEach(link => {
        link.addEventListener('click', () => toggleMenu(false));
      });

      document.addEventListener('click', (e) => {
        if (!mobileMenu.contains(e.target) && !mobileBtn.contains(e.target) && !mobileMenu.classList.contains('hidden')) {
          toggleMenu(false);
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !mobileMenu.classList.contains('hidden')) {
          toggleMenu(false);
        }
      });
    })();

    // Editorial & Funnel DataLayer Instrumentation
    (() => {
      const ctx = ${trackingPayloadJson};
      window.dataLayer = window.dataLayer || [];

      if (ctx.pageType === 'article') {
        window.dataLayer.push({
          event: 'article_view',
          article_slug: ctx.slug || '',
          article_title: ctx.title || '',
          article_author: ctx.author || '',
          article_tags: ctx.tags || [],
          article_published: ctx.date || '',
          reading_time: ctx.readingTime || '',
          page_path: window.location.pathname,
          page_url: window.location.href
        });
      } else if (ctx.pageType === 'blog_index' || ctx.pageType === 'tag_index') {
        window.dataLayer.push({
          event: 'blog_view',
          page_type: ctx.pageType,
          tag_slug: ctx.tagSlug || '',
          post_count: ctx.postCount || 0,
          page_path: window.location.pathname,
          page_url: window.location.href
        });
      }

      // Scroll Depth (25 / 50 / 75 / 90%)
      const depthThresholds = [25, 50, 75, 90];
      const firedDepths = new Set();
      function checkScrollDepth() {
        const docEl = document.documentElement;
        const totalHeight = Math.max(docEl.scrollHeight, document.body.scrollHeight, 1);
        const pct = Math.min(100, Math.round(((window.scrollY + window.innerHeight) / totalHeight) * 100));
        depthThresholds.forEach((threshold) => {
          if (pct >= threshold && !firedDepths.has(threshold)) {
            firedDepths.add(threshold);
            window.dataLayer = window.dataLayer || [];
            window.dataLayer.push({
              event: 'scroll_depth',
              scroll_percent: threshold,
              page_type: ctx.pageType || 'blog',
              article_slug: ctx.slug || '',
              article_title: ctx.title || '',
              page_path: window.location.pathname
            });
          }
        });
      }
      window.addEventListener('scroll', checkScrollDepth, { passive: true });

      // Delegated Interaction & CTA Tracking
      document.addEventListener('click', (ev) => {
        const el = ev.target && ev.target.closest ? ev.target.closest('a, button') : null;
        if (!el) return;
        window.dataLayer = window.dataLayer || [];

        const href = el.getAttribute('href') || '';
        const label = (el.innerText || el.textContent || '').trim().replace(/\\s+/g, ' ').substring(0, 80) || el.getAttribute('aria-label') || 'Element';

        // 1. Table of Contents click
        if (el.closest('[data-track-toc="true"]') && href.startsWith('#')) {
          window.dataLayer.push({
            event: 'article_toc_click',
            article_slug: ctx.slug || '',
            toc_heading: label,
            toc_anchor: href,
            page_path: window.location.pathname
          });
          return;
        }

        // 2. Social share click
        const shareNetwork = el.getAttribute('data-share-network');
        if (shareNetwork) {
          window.dataLayer.push({
            event: 'article_share_click',
            share_network: shareNetwork,
            article_slug: ctx.slug || '',
            article_title: ctx.title || '',
            destination_url: href,
            page_path: window.location.pathname
          });
          return;
        }

        // 3. Related article click
        if (el.closest('[data-track-related="true"]') && el.tagName === 'A') {
          window.dataLayer.push({
            event: 'article_related_click',
            article_slug: ctx.slug || '',
            related_slug: el.getAttribute('data-related-slug') || '',
            related_title: label,
            destination_url: href,
            page_path: window.location.pathname
          });
          return;
        }

        // 4. Tag click
        if (href.startsWith('/tags/') || el.hasAttribute('data-track-tag')) {
          const tagSlug = el.getAttribute('data-tag-slug') || (href.split('/tags/').pop() || '').split('/').filter(Boolean)[0] || '';
          window.dataLayer.push({
            event: 'tag_click',
            tag_slug: tagSlug,
            tag_name: label,
            click_location: el.getAttribute('data-tag-location') || ctx.pageType || 'blog',
            destination_url: href,
            page_path: window.location.pathname
          });
          return;
        }

        // 5. Delegated CTA clicks
        const isCta =
          el.hasAttribute('data-cta') ||
          el.classList.contains('btn-gold') ||
          el.classList.contains('on-air-badge') ||
          href.includes('#oferta') ||
          href.startsWith('/ao-vivo') ||
          href.startsWith('/cinemaker') ||
          href.startsWith('/mediaflowmz') ||
          href.startsWith('/videos-magicos');

        if (isCta) {
          const ctaLocation =
            el.getAttribute('data-cta-location') ||
            (el.closest('nav') ? 'navbar' : (el.closest('footer') ? 'footer' : (el.closest('article') ? 'article_body' : 'page_body')));
          window.dataLayer.push({
            event: 'cta_click',
            event_category: 'CTA',
            event_action: el.getAttribute('data-cta-action') || (href.includes('#oferta') ? 'Click Offer Anchor' : 'Click CTA'),
            event_label: label,
            cta_name: el.getAttribute('data-cta-name') || href || el.id || 'cta',
            cta_location: ctaLocation,
            destination_url: href,
            article_slug: ctx.slug || '',
            page_path: window.location.pathname
          });
        }
      });
    })();
  </script>
</body>
</html>`;
}

// 2. Build Blog Home (/blog/index.html)
function buildBlogHome(posts) {
  const allTags = [...new Set(posts.flatMap((p) => p.tags))];
  const tagCountMap = new Map();
  posts.forEach((p) => p.tags.forEach((t) => tagCountMap.set(t, (tagCountMap.get(t) || 0) + 1)));
  const tagCounts = [...tagCountMap.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const featuredPost = posts[0];
  const remainingPosts = posts.slice(1);

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${siteConfig.url}/blog/#collection`,
      url: `${siteConfig.url}/blog/`,
      name: 'Blog Inteligência Agêntica',
      description: 'Tutoriais práticos, guias de VPS, arquitetura de multi-agentes e estratégias de GEO para posicionar seu negócio na era das IAs autônomas.',
      inLanguage: 'pt-BR',
      isPartOf: {
        '@type': 'WebSite',
        '@id': `${siteConfig.url}/#website`,
        url: `${siteConfig.url}/`,
        name: 'Inteligência Agêntica',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Início',
          item: `${siteConfig.url}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Blog',
          item: `${siteConfig.url}/blog/`,
        },
      ],
    },
  ];

  const body = `
  <section class="relative py-12 sm:py-16 overflow-hidden">
    <!-- Glows -->
    <div class="hero-glow bg-magenta -top-20 -left-20 w-96 h-96 absolute"></div>
    <div class="hero-glow bg-ciano top-40 -right-20 w-96 h-96 absolute"></div>

    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
      
      <!-- Header -->
      <div class="text-center max-w-3xl mx-auto mb-12">
        <span class="inline-block mb-3 px-3.5 py-1 rounded-full text-[11px] font-semibold tracking-[0.15em] uppercase text-ciano border border-ciano/20 bg-ciano/5">
          Conhecimento & Engenharia Agêntica
        </span>
        <h1 class="text-3xl sm:text-5xl font-extrabold text-white tracking-tight mb-4">
          Blog Inteligência <span class="gradient-text">Agêntica</span>
        </h1>
        <p class="text-gray-400 text-sm sm:text-base leading-relaxed">
          Tutoriais práticos, guias de VPS, arquitetura de multi-agentes e estratégias de GEO para posicionar seu negócio na era das IAs autônomas.
        </p>
      </div>

      <!-- Busca e filtro por tema -->
      <div class="mb-12 max-w-3xl mx-auto">
        <div class="flex flex-col sm:flex-row items-stretch gap-3">
          <div class="relative flex-1">
            <i data-lucide="search" class="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
            <input id="blog-search" type="search" autocomplete="off" placeholder="Buscar por título, tema ou tag…"
              class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-ciano/50 focus:bg-white/[0.06] transition-colors">
          </div>
          <select id="blog-tag" aria-label="Filtrar por tema"
            class="px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-gray-300 focus:outline-none focus:border-ciano/50 sm:w-64 transition-colors">
            <option value="" class="bg-obsidian text-white">Todos os temas</option>
            ${tagCounts
              .slice(0, 24)
              .map(
                ([tag, n]) =>
                  `<option value="${escapeAttr(slugify(tag, { lower: true }))}" class="bg-obsidian text-white">${tag} (${n})</option>`
              )
              .join('')}
          </select>
          <button type="button" id="blog-reset"
            class="px-4 py-2.5 rounded-xl text-xs font-bold text-ciano border border-ciano/25 hover:bg-ciano/10 transition-colors">
            Limpar
          </button>
        </div>
        <p id="blog-count" class="text-center text-[11px] text-gray-500 mt-3"></p>
      </div>

      <!-- Featured Post -->
      ${
        featuredPost
          ? `
      <div class="mb-14" data-post-card data-search="${escapeAttr(featuredPost.title + ' ' + (featuredPost.summary || '') + ' ' + (featuredPost.tags || []).join(' '))}" data-tags="${escapeAttr((featuredPost.tags || []).map((t) => slugify(t, { lower: true })).join(' '))}">
        <div class="glass-card rounded-2xl overflow-hidden border border-white/10 hover:border-ciano/40 group">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-0">
            <div class="lg:col-span-7 h-64 sm:h-80 lg:h-full relative overflow-hidden bg-obsidian-card">
              <img src="${featuredPost.image}" alt="${escapeAttr(featuredPost.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
              <div class="absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-transparent lg:hidden"></div>
            </div>
            <div class="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div class="flex items-center gap-2 text-[11px] font-semibold text-ciano uppercase tracking-wider mb-3">
                  <span>Destaque</span> &bull; <span>${featuredPost.readingTime}</span>
                </div>
                <h2 class="text-xl sm:text-2xl font-bold text-white mb-3 group-hover:text-ciano transition-colors leading-snug">
                  <a href="/blog/${featuredPost.slug}/">
                    ${featuredPost.title}
                  </a>
                </h2>
                <p class="text-xs sm:text-sm text-gray-400 line-clamp-3 mb-4 leading-relaxed">
                  ${featuredPost.summary}
                </p>
              </div>

              <div class="pt-4 border-t border-white/5 flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <img src="${siteConfig.author.avatar}" alt="${escapeAttr(featuredPost.author)}" class="w-7 h-7 rounded-full border border-white/10">
                  <span class="text-xs font-medium text-gray-300">${featuredPost.author}</span>
                </div>
                <a href="/blog/${featuredPost.slug}/" class="text-xs font-bold text-ouro hover:text-ouro-light inline-flex items-center gap-1">
                  Ler artigo <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
      `
          : ''
      }

      <!-- Grid of Posts -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${remainingPosts
          .map(
            (post) => `
          <article class="glass-card rounded-2xl overflow-hidden flex flex-col justify-between group" data-post-card data-search="${escapeAttr(post.title + ' ' + (post.summary || '') + ' ' + (post.tags || []).join(' '))}" data-tags="${escapeAttr((post.tags || []).map((t) => slugify(t, { lower: true })).join(' '))}">
            <div>
              <div class="h-48 overflow-hidden relative bg-obsidian-card">
                <img src="${post.image}" alt="${escapeAttr(post.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
                <div class="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  ${post.tags
                    .slice(0, 2)
                    .map(
                      (t) =>
                        `<span class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-obsidian/80 text-ciano backdrop-blur-md border border-white/10">${t}</span>`
                    )
                    .join('')}
                </div>
              </div>
              <div class="p-6">
                <div class="flex items-center gap-2 text-[11px] text-gray-400 mb-2">
                  <span>${post.date}</span> &bull; <span>${post.readingTime}</span>
                </div>
                <h3 class="text-base font-bold text-white group-hover:text-ciano transition-colors mb-2 leading-snug">
                  <a href="/blog/${post.slug}/">
                    ${post.title}
                  </a>
                </h3>
                <p class="text-xs text-gray-400 line-clamp-3 leading-relaxed">
                  ${post.summary}
                </p>
              </div>
            </div>

            <div class="p-6 pt-0 border-t border-white/5 mt-4 flex items-center justify-between text-xs">
              <span class="text-gray-400">${post.author}</span>
              <a href="/blog/${post.slug}/" class="text-ouro font-semibold hover:text-ouro-light inline-flex items-center gap-1">
                Ler <i data-lucide="arrow-right" class="w-3 h-3"></i>
              </a>
            </div>
          </article>
        `
          )
          .join('')}
      </div>

      <script>
      (function () {
        var input = document.getElementById('blog-search');
        var select = document.getElementById('blog-tag');
        var reset = document.getElementById('blog-reset');
        var counter = document.getElementById('blog-count');
        if (!input || !select) return;
        var cards = Array.prototype.slice.call(document.querySelectorAll('[data-post-card]'));
        var norm = function (s) {
          return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        };
        function apply() {
          var term = norm(input.value.trim());
          var tag = select.value;
          var shown = 0;
          cards.forEach(function (card) {
            var hay = norm(card.getAttribute('data-search'));
            var tags = ' ' + (card.getAttribute('data-tags') || '') + ' ';
            var match = (!term || hay.indexOf(term) !== -1) && (!tag || tags.indexOf(' ' + tag + ' ') !== -1);
            card.style.display = match ? '' : 'none';
            if (match) shown += 1;
          });
          if (counter) {
            counter.textContent = shown === cards.length
              ? cards.length + ' artigos'
              : shown + ' de ' + cards.length + ' artigos';
          }
        }
        input.addEventListener('input', apply);
        select.addEventListener('change', apply);
        if (reset) {
          reset.addEventListener('click', function () {
            input.value = '';
            select.value = '';
            apply();
            input.focus();
          });
        }
        apply();
      })();
      </script>

      <!-- Bottom Community Callout -->
      <div class="mt-16 glass rounded-2xl p-8 text-center border border-ouro/20 bg-gradient-to-br from-ouro/5 to-transparent">
        <h3 class="text-xl sm:text-2xl font-bold text-white mb-2">Quer instalar e liderar agentes na sua empresa?</h3>
        <p class="text-xs sm:text-sm text-gray-300 max-w-xl mx-auto mb-6">
          Assine a comunidade Inteligência Agêntica com 4 encontros ao vivo por mês, biblioteca completa de automações e suporte técnico dedicado.
        </p>
        <a href="/#oferta" data-cta="true" data-cta-name="blog_home_comunidade" data-cta-location="blog_home_callout" class="btn-gold px-6 py-3 rounded-xl text-xs sm:text-sm font-bold tracking-wide inline-flex items-center gap-2">
          Ver Planos & Assinar Agora <i data-lucide="arrow-right" class="w-4 h-4"></i>
        </a>
      </div>

    </div>
  </section>
  `;

  return renderLayout({
    title: 'Blog & Artigos',
    description: 'Tutoriais e artigos práticos sobre Agentes Autônomos de IA, VPS, Docker e GEO.',
    url: '/blog/',
    ogImage: `${siteConfig.url}/static/images/card-agentica-os.png`,
    structuredData,
    body,
    activeNav: 'blog',
    trackingContext: {
      pageType: 'blog_index',
      postCount: posts.length,
    },
  });
}

// 3. Build Individual Post (/blog/[slug]/index.html)
function buildPostPage(post, allPosts) {
  const relatedPosts = allPosts
    .filter((p) => p.slug !== post.slug && p.tags.some((t) => post.tags.includes(t)))
    .slice(0, 2);

  const postCanonicalUrl = `${siteConfig.url}/blog/${post.slug}/`;

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.summary,
    image: post.image,
    datePublished: post.date,
    dateModified: post.lastmod || post.date,
    inLanguage: 'pt-BR',
    author: {
      '@type': 'Person',
      name: post.author,
      url: siteConfig.author.linkedin,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Inteligência Agêntica',
      url: `${siteConfig.url}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${siteConfig.url}/static/images/logo.png`,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': postCanonicalUrl,
    },
    keywords: post.keywords.join(', '),
  };

  const breadcrumbData = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Início',
        item: `${siteConfig.url}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Blog',
        item: `${siteConfig.url}/blog/`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: post.title,
        item: postCanonicalUrl,
      },
    ],
  };

  const articleMetaTags = [
    `<meta property="article:published_time" content="${escapeAttr(post.date)}">`,
    `<meta property="article:modified_time" content="${escapeAttr(post.lastmod || post.date)}">`,
    `<meta property="article:author" content="${escapeAttr(post.author)}">`,
    ...post.tags.map((t) => `<meta property="article:tag" content="${escapeAttr(t)}">`),
  ].join('\n  ');

  const body = `
  <div class="relative py-10 overflow-hidden">
    <div class="hero-glow bg-magenta/40 -top-40 right-0 w-[500px] h-[500px] absolute"></div>
    <div class="hero-glow bg-ciano/30 top-1/2 -left-40 w-[500px] h-[500px] absolute"></div>

    <article class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
      
      <!-- Breadcrumb -->
      <nav class="flex items-center gap-2 text-xs text-gray-400 mb-6" aria-label="Breadcrumb">
        <a href="/" class="hover:text-white transition-colors">Início</a>
        <span>&rsaquo;</span>
        <a href="/blog/" class="hover:text-white transition-colors">Blog</a>
        <span>&rsaquo;</span>
        <span class="text-ciano truncate max-w-[200px] sm:max-w-none">${post.title}</span>
      </nav>

      <!-- Post Header -->
      <header class="mb-10 text-center sm:text-left">
        ${(() => {
          const tagLinks = post.tags
            .map((t, i) => {
              const tagSlug = slugify(t, { lower: true });
              const cls =
                i === 0
                  ? 'text-ciano hover:text-white transition-colors'
                  : 'hover:text-ciano transition-colors';
              return `<a href="/tags/${tagSlug}/" data-track-tag="true" data-tag-slug="${tagSlug}" data-tag-location="article_header" class="${cls}">#${t}</a>`;
            })
            .join('<span class="text-white/15 px-1">/</span>');
          return `<div class="flex flex-wrap items-center gap-y-1 mb-5 text-[10px] font-semibold tracking-[0.18em] uppercase text-gray-500">${tagLinks}</div>`;
        })()}

        <h1 class="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight mb-6">
          ${post.title}
        </h1>

        <div class="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-white/10 text-xs text-gray-400">
          <div class="flex items-center gap-3">
            <img src="${siteConfig.author.avatar}" alt="${escapeAttr(post.author)}" class="w-10 h-10 rounded-full border border-white/10">
            <div>
              <p class="font-bold text-white text-sm">${post.author}</p>
              <p class="text-[11px] text-gray-400">${siteConfig.author.role}</p>
            </div>
          </div>

          <div class="flex items-center gap-4 text-xs">
            <span class="flex items-center gap-1"><i data-lucide="calendar" class="w-3.5 h-3.5 text-ciano"></i> ${post.date}</span>
            <span class="flex items-center gap-1"><i data-lucide="clock" class="w-3.5 h-3.5 text-ouro"></i> ${post.readingTime}</span>
          </div>
        </div>
      </header>

      <!-- Featured Image -->
      ${
        post.image
          ? `
      <div class="mb-12 rounded-2xl overflow-hidden border border-white/10 glass shadow-2xl">
        <img src="${post.image}" alt="${escapeAttr(post.title)}" class="w-full h-auto max-h-[460px] object-cover">
      </div>
      `
          : ''
      }

      <!-- Table of Contents (collapsible for clean UX, preserves jump-links for SEO) -->
      ${
        post.toc && post.toc.length > 1
          ? `
      <details data-track-toc="true" class="mb-8 glass rounded-xl border border-white/10 overflow-hidden group">
        <summary class="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-gray-300 hover:text-white flex items-center justify-between cursor-pointer select-none transition-colors">
          <span class="flex items-center gap-2 text-ouro">
            <i data-lucide="list" class="w-4 h-4 text-ouro"></i>
            <span>Tópicos do Artigo (${post.toc.length})</span>
          </span>
          <span class="text-[11px] text-gray-500 font-normal flex items-center gap-1 group-open:rotate-180 transition-transform duration-200">
            <i data-lucide="chevron-down" class="w-4 h-4"></i>
          </span>
        </summary>
        <div class="px-5 pb-5 pt-2 border-t border-white/5">
          <ul class="space-y-2 text-xs sm:text-sm">
            ${post.toc
              .map(
                (item) => `
              <li class="${item.level === 3 ? 'ml-4 text-gray-400' : 'font-semibold text-gray-200'}">
                <a href="#${item.id}" class="hover:text-ciano transition-colors flex items-center gap-1.5 py-0.5">
                  <span class="text-ciano/60">&rsaquo;</span> ${item.text}
                </a>
              </li>
            `
              )
              .join('')}
          </ul>
        </div>
      </details>
      `
          : ''
      }

      <!-- Main Article Content -->
      <div class="prose-custom">
        ${post.htmlContent}
      </div>

      <!-- Social Share -->
      <div class="mt-12 py-6 border-y border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <span class="text-xs font-bold uppercase tracking-wider text-gray-300">Compartilhar este artigo:</span>
        <div class="flex items-center gap-2">
          <a href="https://api.whatsapp.com/send?text=${encodeURIComponent(`${post.title} - ${postCanonicalUrl}`)}" data-share-network="whatsapp" target="_blank" rel="noopener" class="p-2.5 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 border border-green-500/20 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors">
            <i data-lucide="message-circle" class="w-4 h-4"></i> WhatsApp
          </a>
          <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(postCanonicalUrl)}" data-share-network="linkedin" target="_blank" rel="noopener" class="p-2.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/20 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors">
            <i data-lucide="linkedin" class="w-4 h-4"></i> LinkedIn
          </a>
          <a href="https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(postCanonicalUrl)}" data-share-network="twitter" target="_blank" rel="noopener" class="p-2.5 rounded-lg bg-white/5 text-gray-200 hover:bg-white/10 border border-white/10 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors">
            <i data-lucide="twitter" class="w-4 h-4"></i> X / Twitter
          </a>
        </div>
      </div>

      <!-- Author Bio Box -->
      <div class="mt-10 glass rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-5 border border-white/10">
        <img src="${siteConfig.author.avatar}" alt="${escapeAttr(post.author)}" class="w-16 h-16 rounded-full border-2 border-ouro">
        <div class="text-center sm:text-left">
          <h4 class="text-base font-bold text-white mb-1">Escrito por ${siteConfig.author.name}</h4>
          <p class="text-xs text-gray-400 leading-relaxed mb-3">
            ${siteConfig.author.bio}
          </p>
          <div class="flex items-center justify-center sm:justify-start gap-3 text-xs text-ciano">
            <a href="${siteConfig.author.github}" target="_blank" class="hover:underline">GitHub</a> &bull;
            <a href="${siteConfig.author.linkedin}" target="_blank" class="hover:underline">LinkedIn</a> &bull;
            <a href="${siteConfig.author.twitter}" target="_blank" class="hover:underline">X</a>
          </div>
        </div>
      </div>

      <!-- In-Article Community Banner -->
      <div class="mt-12 p-8 rounded-2xl glass border border-ouro/30 bg-gradient-to-r from-magenta/10 via-ciano/5 to-ouro/10 text-center">
        <span class="inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-ouro bg-ouro/10 border border-ouro/20 mb-3">
          Comunidade Inteligência Agêntica
        </span>
        <h3 class="text-xl sm:text-2xl font-bold text-white mb-2">Aprenda a aplicar tudo isso na prática</h3>
        <p class="text-xs sm:text-sm text-gray-300 max-w-lg mx-auto mb-6">
          Tenha acesso a 4 mentorias ao vivo por mês, biblioteca completa de skills e templates prontos para rodar no seu servidor.
        </p>
        <a href="/#oferta" data-cta="true" data-cta-name="article_comunidade" data-cta-location="article_callout" class="btn-gold px-8 py-3.5 rounded-xl text-sm font-bold tracking-wide inline-flex items-center gap-2">
          Garantir Vaga na Comunidade <i data-lucide="arrow-right" class="w-4 h-4"></i>
        </a>
      </div>

      <!-- Related Posts -->
      ${
        relatedPosts.length > 0
          ? `
      <div class="mt-16" data-track-related="true">
        <h3 class="text-lg font-bold text-white mb-6">Artigos Relacionados</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
          ${relatedPosts
            .map(
              (p) => `
            <a href="/blog/${p.slug}/" data-related-slug="${p.slug}" class="glass-card rounded-xl p-5 border border-white/5 block group">
              <span class="text-[10px] font-bold uppercase text-ciano mb-1 block">${p.tags[0] || 'Artigo'}</span>
              <h4 class="text-sm font-bold text-white group-hover:text-ciano transition-colors leading-snug mb-2">${p.title}</h4>
              <p class="text-xs text-gray-400 line-clamp-2">${p.summary}</p>
            </a>
          `
            )
            .join('')}
        </div>
      </div>
      `
          : ''
      }

    </article>
  </div>
  `;

  return renderLayout({
    title: post.title,
    description: post.summary,
    url: `/blog/${post.slug}/`,
    ogImage: post.image,
    ogType: 'article',
    extraMeta: articleMetaTags,
    structuredData: [structuredData, breadcrumbData],
    body,
    activeNav: 'blog',
    trackingContext: {
      pageType: 'article',
      slug: post.slug,
      title: post.title,
      author: post.author,
      tags: post.tags,
      date: post.date,
      readingTime: post.readingTime,
    },
  });
}

// 4. Build Tag Page (/tags/[tag]/index.html)
function buildTagPage(tag, posts) {
  const taggedPosts = posts.filter((p) => p.tags.map((t) => slugify(t, { lower: true })).includes(tag));
  const tagRobots =
    taggedPosts.length < 2
      ? 'noindex, follow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  const body = `
  <section class="relative py-12 sm:py-16">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="text-center max-w-3xl mx-auto mb-12">
        <a href="/blog/" class="inline-flex items-center gap-1 text-xs text-ciano hover:underline mb-3">
          <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Voltar para todos os artigos
        </a>
        <h1 class="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-2">
          Artigos em <span class="gradient-text">#${tag}</span>
        </h1>
        <p class="text-gray-400 text-xs sm:text-sm">
          ${taggedPosts.length} ${taggedPosts.length === 1 ? 'artigo encontrado' : 'artigos encontrados'}
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${taggedPosts
          .map(
            (post) => `
          <article class="glass-card rounded-2xl overflow-hidden flex flex-col justify-between group">
            <div>
              <div class="h-48 overflow-hidden relative bg-obsidian-card">
                <img src="${post.image}" alt="${escapeAttr(post.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
              </div>
              <div class="p-6">
                <div class="flex items-center gap-2 text-[11px] text-gray-400 mb-2">
                  <span>${post.date}</span> &bull; <span>${post.readingTime}</span>
                </div>
                <h3 class="text-base font-bold text-white group-hover:text-ciano transition-colors mb-2 leading-snug">
                  <a href="/blog/${post.slug}/">
                    ${post.title}
                  </a>
                </h3>
                <p class="text-xs text-gray-400 line-clamp-3 leading-relaxed">
                  ${post.summary}
                </p>
              </div>
            </div>

            <div class="p-6 pt-0 border-t border-white/5 mt-4 flex items-center justify-between text-xs">
              <span class="text-gray-400">${post.author}</span>
              <a href="/blog/${post.slug}/" class="text-ouro font-semibold hover:text-ouro-light inline-flex items-center gap-1">
                Ler <i data-lucide="arrow-right" class="w-3 h-3"></i>
              </a>
            </div>
          </article>
        `
          )
          .join('')}
      </div>
    </div>
  </section>
  `;

  return renderLayout({
    title: `Artigos sobre #${tag}`,
    description: `Artigos e tutoriais categorizados sob a tag #${tag} no blog Inteligência Agêntica.`,
    url: `/tags/${tag}/`,
    ogImage: `${siteConfig.url}/static/images/card-agentica-os.png`,
    robots: tagRobots,
    body,
    activeNav: 'blog',
    trackingContext: {
      pageType: 'tag_index',
      tagSlug: tag,
      postCount: taggedPosts.length,
    },
  });
}

// 5. Generate Robots.txt
function generateRobotsTxt() {
  const canonicalBase = getCanonicalBaseUrl(siteConfig.url);
  return `User-agent: *\nAllow: /\n\nSitemap: ${canonicalBase}/sitemap.xml\n`;
}

const ALLOWED_CHANGEFREQS = new Set(['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never']);
const MAX_SITEMAP_URLS = 50000;
const MAX_SITEMAP_BYTES = 48 * 1024 * 1024;

function renderUrlEntryXml(entry) {
  return [
    '  <url>',
    `    <loc>${escapeXml(entry.loc)}</loc>`,
    `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`,
    `    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`,
    `    <priority>${entry.priority}</priority>`,
    '  </url>',
  ].join('\n');
}

function renderUrlsetXml(entries) {
  const header = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  const body = entries.map(renderUrlEntryXml).join('\n');
  return body ? `${header}${body}\n</urlset>\n` : `${header}</urlset>\n`;
}

function renderSitemapIndexXml(sitemaps) {
  const header = '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  const body = sitemaps
    .map(
      (sm) =>
        `  <sitemap>\n    <loc>${escapeXml(sm.loc)}</loc>\n    <lastmod>${escapeXml(sm.lastmod)}</lastmod>\n  </sitemap>`
    )
    .join('\n');
  return body ? `${header}${body}\n</sitemapindex>\n` : `${header}</sitemapindex>\n`;
}

// 6. Generate Sitemap.xml (sitemaps.org 0.9)
function generateSitemapXml(posts) {
  const now = new Date();
  const canonicalBase = getCanonicalBaseUrl(siteConfig.url);
  const entries = [];
  const seenLocs = new Set();

  function addEntry({ route, lastmod, changefreq, priority }) {
    const loc = canonicalSitemapLoc(canonicalBase, route);
    if (seenLocs.has(loc)) return;

    const normalizedFreq = ALLOWED_CHANGEFREQS.has(changefreq) ? changefreq : 'weekly';
    const numericPriority = Number(priority);
    if (!Number.isFinite(numericPriority) || numericPriority < 0 || numericPriority > 1) {
      throw new Error(`Prioridade inválida para ${loc}: ${priority}`);
    }
    const normalizedLastmod = normalizeLastmodValue(lastmod, now, now);
    if (parseLastmodMillis(normalizedLastmod) > now.getTime()) {
      throw new Error(`Data lastmod no futuro para ${loc}: ${normalizedLastmod}`);
    }

    seenLocs.add(loc);
    entries.push({
      loc,
      lastmod: normalizedLastmod,
      changefreq: normalizedFreq,
      priority: numericPriority.toFixed(1),
    });
  }

  // Páginas estáticas públicas indexáveis (data real via stat mtime de cada HTML)
  const staticPages = [
    { route: '/', file: 'index.html', changefreq: 'daily', priority: 1.0 },
    { route: '/cases/', file: 'cases/index.html', changefreq: 'weekly', priority: 0.8 },
    { route: '/ao-vivo/', file: 'ao-vivo/index.html', changefreq: 'weekly', priority: 0.8 },
    { route: '/cinemaker/', file: 'cinemaker/index.html', changefreq: 'weekly', priority: 0.8 },
    { route: '/mediaflowmz/', file: 'mediaflowmz/index.html', changefreq: 'weekly', priority: 0.8 },
    { route: '/videos-magicos/', file: 'videos-magicos/index.html', changefreq: 'weekly', priority: 0.8 },
    { route: '/linknabio/', file: 'linknabio/index.html', changefreq: 'monthly', priority: 0.5 },
  ];

  staticPages.forEach((sp) => {
    const absPath = path.join(OUTPUT_DIR, sp.file);
    if (!isHtmlFileIndexable(absPath)) return;
    const stat = fs.statSync(absPath);
    const lastmod = normalizeLastmodValue(stat.mtime, stat.mtime, now);
    addEntry({
      route: sp.route,
      lastmod,
      changefreq: sp.changefreq,
      priority: sp.priority,
    });
  });

  // /blog/ — usa a data mais recente (max lastmod) entre os artigos publicados
  const blogIndexPath = path.join(OUTPUT_DIR, 'blog', 'index.html');
  if (isHtmlFileIndexable(blogIndexPath)) {
    const blogFallback = fs.statSync(blogIndexPath).mtime;
    const blogLastmod = pickMaxLastmod(
      posts.map((p) => p.lastmod || p.date),
      blogFallback
    );
    addEntry({
      route: '/blog/',
      lastmod: blogLastmod,
      changefreq: 'daily',
      priority: 0.8,
    });
  }

  // Artigos publicados (/blog/<slug>/)
  const tagStats = new Map();
  posts.forEach((post) => {
    const postLastmod = normalizeLastmodValue(post.lastmod || post.date, post.fileMtime || now, now);
    addEntry({
      route: `/blog/${post.slug}/`,
      lastmod: postLastmod,
      changefreq: 'weekly',
      priority: 0.8,
    });

    const seenPostTags = new Set();
    post.tags.forEach((t) => {
      const slug = slugify(t, { lower: true });
      if (!seenPostTags.has(slug)) {
        seenPostTags.add(slug);
        const cur = tagStats.get(slug) || { count: 0, lastmods: [] };
        cur.count += 1;
        cur.lastmods.push(postLastmod);
        tagStats.set(slug, cur);
      }
    });
  });

  // Tags indexáveis (>= 2 artigos publicados) — usa max lastmod entre os artigos da tag
  const indexableTags = [...tagStats.entries()]
    .filter(([, info]) => info.count >= 2)
    .map(([slug, info]) => ({
      slug,
      lastmod: pickMaxLastmod(info.lastmods, now),
    }));

  indexableTags.forEach(({ slug, lastmod }) => {
    addEntry({
      route: `/tags/${slug}/`,
      lastmod,
      changefreq: 'weekly',
      priority: 0.5,
    });
  });

  const singleXml = renderUrlsetXml(entries);
  if (entries.length <= MAX_SITEMAP_URLS && Buffer.byteLength(singleXml, 'utf8') <= MAX_SITEMAP_BYTES) {
    return singleXml;
  }

  // Suporte automático a <sitemapindex> caso exceda 50.000 URLs ou 50 MB
  const shellBytes = Buffer.byteLength(renderUrlsetXml([]), 'utf8');
  const chunks = [];
  let currentChunk = [];
  let currentBytes = shellBytes;

  for (const entry of entries) {
    const entryBytes = Buffer.byteLength(`${renderUrlEntryXml(entry)}\n`, 'utf8');
    if (
      currentChunk.length > 0 &&
      (currentChunk.length >= MAX_SITEMAP_URLS || currentBytes + entryBytes > MAX_SITEMAP_BYTES)
    ) {
      chunks.push(currentChunk);
      currentChunk = [];
      currentBytes = shellBytes;
    }
    currentChunk.push(entry);
    currentBytes += entryBytes;
  }
  if (currentChunk.length > 0) chunks.push(currentChunk);

  const childSitemaps = chunks.map((chunkEntries, idx) => {
    const filename = `sitemap-${idx + 1}.xml`;
    fs.writeFileSync(path.join(OUTPUT_DIR, filename), renderUrlsetXml(chunkEntries), 'utf8');
    return {
      loc: `${canonicalBase}/${filename}`,
      lastmod: pickMaxLastmod(chunkEntries.map((e) => e.lastmod), now),
    };
  });

  return renderSitemapIndexXml(childSitemaps);
}

// 7. Generate llms.txt and llms-full.txt
function generateLlmsTxt(posts) {
  let doc = `# Inteligência Agêntica — Base de Conhecimento para LLMs

> **Descrição:** Inteligência Agêntica é o ecossistema brasileiro de capacitação, infraestrutura e governança para agentes autônomos de IA (Hermes OS), automação de processos, servidores VPS com Docker e GEO (Generative Engine Optimization).

## Informações Principais
- **Website:** ${siteConfig.url}/
- **Casos Reais de Agentes de IA:** ${siteConfig.url}/cases/ (326 casos práticos divididos por setores empresariais)
- **Encontros ao Vivo:** ${siteConfig.url}/ao-vivo/ (Mentorias e plantões semanais gratuitos toda quinta-feira)
- **CineMaker (Vídeos Longos IA):** ${siteConfig.url}/cinemaker/ (Produtora completa de vídeos com IA)
- **MediaFlowMZ (Lives TikTok Shop):** ${siteConfig.url}/mediaflowmz/ (Automação de lives infinitas e IA)
- **Vídeos Mágicos (Aniversário IA):** ${siteConfig.url}/videos-magicos/ (Vídeos e convites personalizados com o nome da criança em personagens de IA)
- **Blog Técnico:** ${siteConfig.url}/blog/
- **Assinatura / Comunidade:** ${siteConfig.url}/#oferta (Planos Mensal R$ 97 / Anual R$ 497)
- **Pilares:** 4 encontros ao vivo por mês, biblioteca viva de automações semanais, tutoriais de VPS e Docker Swarm.

## Artigos e Guias Técnicos Disponíveis

`;

  posts.forEach((post) => {
    doc += `### [${post.title}](${siteConfig.url}/blog/${post.slug}/)
- **Data de Publicação:** ${post.date}
- **Tags:** ${post.tags.join(', ')}
- **Resumo:** ${post.summary}
- **URL:** ${siteConfig.url}/blog/${post.slug}/

`;
  });

  return doc;
}

function generateLlmsFullTxt(posts) {
  let full = generateLlmsTxt(posts);
  full += `\n---\n\n# Conteúdo Integral dos Artigos\n\n`;

  posts.forEach((post) => {
    full += `## ${post.title}\n`;
    full += `URL: ${siteConfig.url}/blog/${post.slug}/\n`;
    full += `Autor: ${post.author} | Data: ${post.date}\n\n`;
    full += `${post.content}\n\n---\n\n`;
  });

  return full;
}

// 8. Generate Feed.xml (RSS 2.0)
function generateRssFeed(posts) {
  const feed = new Feed({
    title: siteConfig.title,
    description: siteConfig.description,
    id: `${siteConfig.url}/`,
    link: `${siteConfig.url}/`,
    language: 'pt-BR',
    image: `${siteConfig.url}/static/images/card-agentica-os.png`,
    favicon: `${siteConfig.url}/favicon.ico`,
    copyright: `All rights reserved ${new Date().getFullYear()}, Inteligência Agêntica`,
    author: {
      name: siteConfig.author.name,
      link: siteConfig.author.linkedin,
    },
  });

  posts.forEach((post) => {
    feed.addItem({
      title: post.title,
      id: `${siteConfig.url}/blog/${post.slug}/`,
      link: `${siteConfig.url}/blog/${post.slug}/`,
      description: post.summary,
      content: post.htmlContent,
      author: [
        {
          name: post.author,
          link: siteConfig.author.linkedin,
        },
      ],
      date: new Date(post.date),
      image: post.image,
    });
  });

  return feed.rss2();
}

// 9. Update recent blog links in Home footer (idempotent between markers)
function updateIndexHtmlBlogLinks(posts) {
  const indexPath = path.join(OUTPUT_DIR, 'index.html');
  if (!fs.existsSync(indexPath)) return;

  const crlfSeq = String.fromCharCode(13, 10);
  const rawText = fs.readFileSync(indexPath, 'utf8');
  const usesCrlf = rawText.includes(crlfSeq);
  const html = rawText.split(crlfSeq).join('\n');

  const startMarker = '<!-- BLOG_LINKS_START -->';
  const endMarker = '<!-- BLOG_LINKS_END -->';
  const startIdx = html.indexOf(startMarker);
  const endIdx = html.indexOf(endMarker);

  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    console.log('ℹ️ Marcadores BLOG_LINKS_START/END não encontrados em index.html — pulando injeção.');
    return;
  }

  const latestPosts = posts.slice(0, 6);
  const blockLines = [
    startMarker,
    '      <div class="pt-8 mb-8 border-t border-white/5">',
    '        <div class="flex items-center justify-between gap-4 mb-4">',
    '          <h4 class="text-xs font-bold uppercase tracking-wider text-white">Últimos Artigos do Blog</h4>',
    '          <a href="/blog/" class="text-[11px] font-semibold text-ciano hover:underline">Ver todos os artigos &rarr;</a>',
    '        </div>',
    '        <ul class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 text-xs text-gray-400">',
    ...latestPosts.map(
      (p) =>
        `          <li><a href="/blog/${p.slug}/" class="hover:text-ciano transition-colors line-clamp-1">${escapeAttr(p.title)}</a></li>`
    ),
    '        </ul>',
    '      </div>',
    `      ${endMarker}`,
  ].join('\n');

  const updated = html.slice(0, startIdx) + blockLines + html.slice(endIdx + endMarker.length);
  if (updated !== html) {
    const out = usesCrlf ? updated.split('\n').join(crlfSeq) : updated;
    fs.writeFileSync(indexPath, out, 'utf8');
    console.log(`✅ Links recentes do blog (${latestPosts.length}) atualizados no footer de index.html.`);
  }
}

// ==========================================
// MAIN BUILD EXECUTION
// ==========================================
async function main() {
  console.log('🚀 Iniciando build do Blog Inteligência Agêntica...');
  const posts = getAllPosts();
  console.log(`📄 Encontrados ${posts.length} artigos para compilação.`);

  // 1. Create Directories
  const blogDir = path.join(OUTPUT_DIR, 'blog');
  const tagsDir = path.join(OUTPUT_DIR, 'tags');
  if (!fs.existsSync(blogDir)) fs.mkdirSync(blogDir, { recursive: true });
  if (!fs.existsSync(tagsDir)) fs.mkdirSync(tagsDir, { recursive: true });

  // 2. Build /blog/index.html
  fs.writeFileSync(path.join(blogDir, 'index.html'), buildBlogHome(posts));
  console.log('✅ /blog/index.html gerado.');

  // 3. Build each /blog/[slug]/index.html
  posts.forEach((post) => {
    const postDir = path.join(blogDir, post.slug);
    if (!fs.existsSync(postDir)) fs.mkdirSync(postDir, { recursive: true });
    fs.writeFileSync(path.join(postDir, 'index.html'), buildPostPage(post, posts));
  });
  console.log(`✅ ${posts.length} páginas individuais de artigos geradas.`);

  // 4. Build tag pages /tags/[tag]/index.html
  const allTags = [...new Set(posts.flatMap((p) => p.tags.map((t) => slugify(t, { lower: true }))))];
  allTags.forEach((tag) => {
    const tagDir = path.join(tagsDir, tag);
    if (!fs.existsSync(tagDir)) fs.mkdirSync(tagDir, { recursive: true });
    fs.writeFileSync(path.join(tagDir, 'index.html'), buildTagPage(tag, posts));
  });
  console.log(`✅ ${allTags.length} páginas de tags geradas.`);

  // 5. Update recent blog links in index.html footer BEFORE generating sitemap.xml
  updateIndexHtmlBlogLinks(posts);

  // 6. Generate /sitemap.xml (UTF-8 without BOM)
  fs.writeFileSync(path.join(OUTPUT_DIR, 'sitemap.xml'), generateSitemapXml(posts), 'utf8');
  console.log('✅ /sitemap.xml gerado.');

  // 7. Generate /robots.txt (UTF-8 without BOM)
  fs.writeFileSync(path.join(OUTPUT_DIR, 'robots.txt'), generateRobotsTxt(), 'utf8');
  console.log('✅ /robots.txt gerado.');

  // 8. Generate /llms.txt and /llms-full.txt
  fs.writeFileSync(path.join(OUTPUT_DIR, 'llms.txt'), generateLlmsTxt(posts), 'utf8');
  fs.writeFileSync(path.join(OUTPUT_DIR, 'llms-full.txt'), generateLlmsFullTxt(posts), 'utf8');
  console.log('✅ /llms.txt e /llms-full.txt gerados para LLMs.');

  // 9. Generate /feed.xml
  fs.writeFileSync(path.join(OUTPUT_DIR, 'feed.xml'), generateRssFeed(posts), 'utf8');
  console.log('✅ /feed.xml (RSS 2.0) gerado.');

  console.log('\n🎉 Build completo concluído com sucesso!');
}

main().catch((err) => {
  console.error('❌ Erro durante o build:', err);
  process.exit(1);
});
