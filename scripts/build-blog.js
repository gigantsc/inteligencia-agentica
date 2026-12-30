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
import { getSiteShell } from './build-site-shell.js';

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

function formatDateBR(value) {
  if (!value) return '';
  const raw = String(value).trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[3]}/${match[2]}/${match[1]}`;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  const dd = String(parsed.getUTCDate()).padStart(2, '0');
  const mm = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${parsed.getUTCFullYear()}`;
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
  const shell = getSiteShell();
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
  <link rel="stylesheet" href="${shell.cssHref}">
</head>
<body class="antialiased min-h-screen flex flex-col justify-between">
  <!-- Google Tag Manager (noscript) -->
  <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${gtmId}"
  height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
  <!-- End Google Tag Manager (noscript) -->
  
  <!-- TOP NAVBAR -->
${shell.header}

  <!-- MAIN BODY -->
  <main class="pt-20 flex-grow">
    ${body}
  </main>

  <!-- FOOTER -->
${shell.footer}

  <script>
    if (typeof lucide !== 'undefined') {
      lucide.createIcons();
    }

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
  <script src="${shell.jsSrc}" defer></script>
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
                  <span>${formatDateBR(post.date)}</span> &bull; <span>${post.readingTime}</span>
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
            <span class="flex items-center gap-1"><i data-lucide="calendar" class="w-3.5 h-3.5 text-ciano"></i> ${formatDateBR(post.date)}</span>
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
                  <span>${formatDateBR(post.date)}</span> &bull; <span>${post.readingTime}</span>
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
    { route: '/ferramentas-hermes-agent/', file: 'ferramentas-hermes-agent/index.html', changefreq: 'weekly', priority: 0.9 },
    { route: '/comandos/', file: 'comandos/index.html', changefreq: 'weekly', priority: 0.8 },
    { route: '/curso-hermes-agent/', file: 'curso-hermes-agent/index.html', changefreq: 'weekly', priority: 0.9 },
    { route: '/privacidade/', file: 'privacidade/index.html', changefreq: 'yearly', priority: 0.3 },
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
  let toolsCount = '';
  try {
    const tools = JSON.parse(fs.readFileSync(path.join(OUTPUT_DIR, 'data', 'hermes-repos.json'), 'utf8'));
    if (Array.isArray(tools) && tools.length) toolsCount = ` (${tools.length} repositórios: MCPs, skills, interfaces, memória e automação)`;
  } catch (err) {
    toolsCount = ' (curadoria com mais de 100 repositórios)';
  }

  let comandosCount = '';
  try {
    const comandos = JSON.parse(fs.readFileSync(path.join(OUTPUT_DIR, 'data', 'comandos-hermes.json'), 'utf8'));
    if (comandos && Array.isArray(comandos.indice) && comandos.indice.length) {
      comandosCount = ` (${comandos.indice.length} comandos filtráveis por sintoma, categoria e plataforma, com exemplos de uso)`;
    }
  } catch (err) {
    comandosCount = ' (cheatsheet pesquisável de comandos do Hermes Agent)';
  }

  let doc = `# Inteligência Agêntica — Base de Conhecimento para LLMs

> **Descrição:** Inteligência Agêntica é o ecossistema brasileiro de capacitação, infraestrutura e governança para agentes autônomos de IA (Hermes OS), automação de processos, servidores VPS com Docker e GEO (Generative Engine Optimization).

## Informações Principais
- **Website:** ${siteConfig.url}/
- **Casos Reais de Agentes de IA:** ${siteConfig.url}/cases/ (326 casos práticos divididos por setores empresariais)
- **Ferramentas Hermes (Curadoria):** ${siteConfig.url}/ferramentas-hermes-agent/${toolsCount}
- **Comandos do Hermes Agent (cheatsheet pesquisável):** ${siteConfig.url}/comandos/${comandosCount}
- **Curso Hermes Agent em Português (gratuito):** ${siteConfig.url}/curso-hermes-agent/ (curso gratuito com 10 módulos e 40 aulas em texto sobre Hermes Agent)
- **Encontros ao Vivo:** ${siteConfig.url}/ao-vivo/ (Mentorias e plantões semanais gratuitos toda quinta-feira)
- **CineMaker (Vídeos Longos IA):** ${siteConfig.url}/cinemaker/ (Produtora completa de vídeos com IA)
- **MediaFlowMZ (Lives TikTok Shop):** ${siteConfig.url}/mediaflowmz/ (Automação de lives infinitas e IA)
- **Blog Técnico:** ${siteConfig.url}/blog/
- **Assinatura / Comunidade:** ${siteConfig.url}/#oferta (Plano anual R$ 497/ano)
- **Política de Privacidade (LGPD):** ${siteConfig.url}/privacidade/ (tratamento de dados pessoais, cookies e comunicações de marketing)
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

/**
 * Seção "Comandos do Hermes Agent" do llms-full.txt, gerada de data/comandos-hermes.json.
 * É o maior ganho de GEO da página: quem lê /llms-full.txt recebe o inventário inteiro
 * em texto corrido, sem depender de JavaScript nem de fetch.
 */
function generateLlmsComandosSection() {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(path.join(OUTPUT_DIR, 'data', 'comandos-hermes.json'), 'utf8'));
  } catch (err) {
    return '';
  }
  if (!data || !Array.isArray(data.cards) || !Array.isArray(data.indice)) return '';

  const plain = (text) => String(text ?? '').replace(/`/g, '').replace(/\s+/g, ' ').trim();

  let doc = `\n---\n\n# Comandos do Hermes Agent\n\n`;
  doc += `Página de referência: ${siteConfig.url}/comandos/ | Conferido em ${data.atualizado_em}, Hermes v${data.versao_hermes}.\n\n`;
  doc += `${data.cards.length} dores comuns de quem usa o Hermes Agent, com o comando que resolve e um exemplo. Depois vem a lista completa de comandos por categoria.\n\n`;

  (data.grupos || []).forEach((grupo) => {
    const cards = data.cards.filter((c) => c.grupo === grupo.slug);
    if (!cards.length) return;
    doc += `## ${grupo.label}\n\n`;
    cards.forEach((card) => {
      doc += `### ${plain(card.titulo)}\n`;
      doc += `Comando: ${card.comando}\n`;
      doc += `${plain(card.resposta_curta)}\n`;
      (card.exemplos || []).slice(0, 1).forEach((ex) => {
        doc += `Exemplo (${plain(ex.descricao)}): ${plain(ex.codigo)}\n`;
      });
      if (card.risco === 'alto' && card.aviso) doc += `Aviso: ${plain(card.aviso)}\n`;
      doc += `\n`;
    });
  });

  doc += `## Lista completa de comandos por categoria\n\n`;
  const categorias = [...new Set(data.indice.map((c) => c.categoria))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  categorias.forEach((categoria) => {
    const itens = data.indice.filter((c) => c.categoria === categoria);
    if (!itens.length) return;
    doc += `### ${categoria}\n`;
    itens.forEach((cmd) => {
      doc += `- \`${cmd.comando}\`: ${plain(cmd.o_que_faz)}\n`;
    });
    doc += `\n`;
  });

  doc += `## Perguntas frequentes\n\n`;
  (data.faq || []).forEach((f) => {
    doc += `**${plain(f.pergunta)}**\n\n${plain(f.resposta)}\n\n`;
  });

  return doc;
}

function generateLlmsFullTxt(posts) {
  let full = generateLlmsTxt(posts);
  full += generateLlmsComandosSection();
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
