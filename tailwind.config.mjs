/**
 * tailwind.config.js — configuração única do Tailwind para o site Inteligência Agêntica.
 *
 * Substitui o `<script src="https://cdn.tailwindcss.com">` + `<script>tailwind.config = {...}</script>`
 * que cada página carregava. O resultado é compilado uma vez para /static/tailwind.css.
 *
 * IMPORTANTE — o site tem 8 variantes de `tailwind.config` inline espalhadas pelos HTMLs
 * (index, cases, ferramentas, curso, linknabio, mediaflowmz, videos-magicos e o genérico das
 * 527 páginas de blog). Este arquivo é a UNIÃO de todas elas, para manter o CSS de todas as
 * páginas idêntico ao que o CDN gerava em runtime. Diferenças relevantes:
 *
 *   - `cases/` usa outra paleta: ciano #00F0FF, magenta #D946EF, ouro #F59E0B e
 *     obsidian com DEFAULT/light/card/border. Como o Tailwind resolve `ciano-*` a partir de
 *     `ciano.DEFAULT`, sobrescrever aqui mudaria as 537 outras páginas. Solução: o
 *     scripts/build-tailwind.js gera um segundo arquivo (`/static/tailwind-cases.css`) com
 *     essa paleta, carregado SÓ por cases/index.html (é a mesma técnica que o site já usava:
 *     cada página tinha seu próprio config inline).
 *   - `ferramentas-hermes-agent/` e `cases/` declaram `darkMode: 'class'`, mas nenhuma classe
 *     `dark:` aparece no markup (verificado) — não há custo em omitir.
 *   - `videos-magicos/` usa Plus Jakarta Sans + Fraunces; `cinemaker/` usa Bricolage Grotesque
 *     + Geist Mono; `index.html` usa Sora. Essas famílias não entram no theme do Tailwind:
 *     são aplicadas por CSS próprio de cada página (font-family: 'Sora' etc.), então o
 *     self-host é feito em /static/fonts.css.
 *   - `linknabio/` adiciona whatsapp/whatsapp-dark.
 *   - `curso-hermes-agent/` adiciona magenta-vivo/magenta-claro.
 *
 * `safelist` cobre as classes montadas dinamicamente em JavaScript (template strings), que o
 * scanner do Tailwind CLI não vê: sectorColors do cases, badgeClass do videos-magicos, e as
 * classes trocadas via classList em cinemaker/comandos.
 */
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

/** Paleta base (index.html + 527 páginas + blog + curso + mediaflowz + linknabio). */
const PALETTE_BASE = {
  obsidian: '#07070A',
  'obsidian-light': '#0E0E14',
  'obsidian-card': '#111118',
  magenta: '#C000FF',
  'magenta-dim': '#8B00B8',
  'magenta-vivo': '#C40FFF',
  'magenta-claro': '#D98BFF',
  ciano: '#00E5FF',
  'ciano-dim': '#009DB8',
  ouro: '#DFBA6B',
  'ouro-light': '#F0D48A',
  'ouro-dark': '#B8952E',
  whatsapp: '#25D366',
  'whatsapp-dark': '#1EBE5D',
  // videos-magicos/index.html declara a escala purple 400..900 no theme.extend.
  // Os valores são os defaults do Tailwind, então o CSS gerado é o mesmo; declarar aqui
  // garante que a escala seja emitida mesmo quando só aparecer em safelist.
  purple: {
    400: '#C084FC',
    500: '#A855F7',
    600: '#9333EA',
    700: '#7E22CE',
    800: '#6B21A8',
    900: '#581C87',
  },
};

const FONT_SANS = ['Inter', 'system-ui', '-apple-system', 'sans-serif'];
const FONT_MONO = ['JetBrains Mono', 'monospace'];

/**
 * Classes que só existem dentro de template strings / após classList.add, por arquivo.
 * Fonte: varredura de scripts inline e static/js (ver scripts/build-tailwind.js, que também
 * revalida esta lista a cada build e falha se aparecer classe nova não coberta).
 */
export const SAFELIST = [
  // cases/index.html — sectorColors
  'bg-cyan-500/10', 'text-cyan-400', 'border-cyan-500/20',
  'bg-purple-500/10', 'text-purple-400', 'border-purple-500/20',
  'bg-emerald-500/10', 'text-emerald-400', 'border-emerald-500/20',
  'bg-amber-500/10', 'text-amber-400', 'border-amber-500/20',
  'bg-pink-500/10', 'text-pink-400', 'border-pink-500/20',
  'bg-blue-500/10', 'text-blue-400', 'border-blue-500/20',
  'bg-white/10', 'text-white', 'border-white/20',
  // cases/index.html — modal (classList.add/remove)
  'opacity-0', 'pointer-events-none',
  // videos-magicos/index.html — badgeClass + estados do carrossel/galeria
  'bg-emerald-500/20', 'border-emerald-500/30',
  'bg-pink-500/20', 'text-pink-300', 'border-pink-500/30',
  'bg-amber-500/20', 'text-amber-300', 'border-amber-500/30',
  'bg-teal-500/20', 'text-teal-300', 'border-teal-500/30',
  'ring-2', 'ring-purple-400', 'bg-purple-950/40', 'shadow-purple-500/25',
  'border-purple-400/40', 'bg-[#121218]/90',
  'border-purple-500/60', 'bg-purple-950/20', 'border-white/10',
  'hover:border-white/20', 'bg-purple-950/20',
  'opacity-100', 'group-hover:opacity-100',
  // cinemaker/index.html — toggles do player/accordion (classList.add/remove)
  'border-[#FF4D12]/40', 'bg-[#151518]', 'bg-[#121214]',
  'bg-white', 'text-black', 'border-white', 'rotate-180', 'text-white/40',
  // cinemaker/index.html — classes montadas em template string (varredura do build)
  'selection:bg-[#FF4D12]', 'hover:border-[#FF4D12]/30', 'hover:bg-[#FF4D12]/[0.03]',
  'group-hover:bg-[#FF4D12]', 'hover:bg-[#FF5A26]',
  // casos genéricos montados em JS (varredura do build)
  'focus:bg-white/[0.06]', 'hover:bg-white/[0.02]',
  'group-hover:text-magenta-300', 'sm:p-3.5', 'sm:p-4.5',
  // comandos (card t_9865a876) — filtros e estado das buscas
  'hidden', 'is-active', 'is-done', 'show',
];

/** Configuração compartilhada pela maioria das páginas. */
export const baseConfig = {
  content: [
    // Varre a árvore inteira menos node_modules/tools/dist — glob negativo em vez de
    // listar 600 caminhos, para pegar páginas novas (ex.: /comandos/) automaticamente.
    path.join(ROOT, '**/*.html').replace(/\\/g, '/'),
    path.join(ROOT, 'static/**/*.js').replace(/\\/g, '/'),
    '!' + path.join(ROOT, 'node_modules/**').replace(/\\/g, '/'),
    '!' + path.join(ROOT, 'tools/**').replace(/\\/g, '/'),
    '!' + path.join(ROOT, 'dist/**').replace(/\\/g, '/'),
  ],
  safelist: SAFELIST,
  theme: {
    extend: {
      colors: PALETTE_BASE,
      fontFamily: {
        sans: FONT_SANS,
        mono: FONT_MONO,
      },
    },
  },
};

/**
 * Config exclusivo da HOME (index.html): mesma paleta do site, mas `content` restrito ao que
 * a home realmente usa (index.html + partials do header/footer + os JS que montam classes).
 *
 * Por quê: /static/tailwind.css cobre 543 páginas e ~70% dele era código morto na home
 * (67,8 KiB de 96,7 KiB apontados pelo `unused-css-rules`). Como o CSS é render-blocking,
 * esses bytes entravam no caminho crítico do LCP. O CSS da home sai em
 * /static/tailwind-home.css e é carregado só por ela.
 */
export const homeConfig = {
  content: [
    path.join(ROOT, 'index.html').replace(/\\/g, '/'),
    path.join(ROOT, 'partials/**/*.html').replace(/\\/g, '/'),
    path.join(ROOT, 'static/**/*.js').replace(/\\/g, '/'),
  ],
  safelist: SAFELIST,
  theme: baseConfig.theme,
};

/**
 * Config exclusivo de cases/index.html: mesma paleta de nomes com OUTROS valores.
 * O Tailwind CLI resolve `ciano/10` a partir de `ciano.DEFAULT`, então aqui ciano precisa
 * ser objeto. Nada mais no site usa esses valores, por isso o CSS extra é carregado só
 * pela página de cases.
 */
export const casesConfig = {
  content: [path.join(ROOT, 'cases/index.html'), path.join(ROOT, 'static/**/*.js')],
  safelist: SAFELIST,
  theme: {
    extend: {
      fontFamily: { sans: FONT_SANS, mono: FONT_MONO },
      colors: {
        obsidian: {
          DEFAULT: '#07070A',
          light: '#0D0D12',
          card: '#12121A',
          border: '#1E1E2E',
        },
        ciano: { DEFAULT: '#00F0FF', light: '#5CF6FF', dark: '#00B4D8' },
        magenta: { DEFAULT: '#D946EF', light: '#E879F9', dark: '#A21CAF' },
        ouro: { DEFAULT: '#F59E0B', light: '#FCD34D', dark: '#D97706' },
        // a página usa purple/emerald/amber/pink/blue do default do Tailwind — não sobrescrever
      },
    },
  },
};

export default baseConfig;
