#!/usr/bin/env python3
"""
build-fonts.py — baixa e self-hospeda as fontes do Google Fonts.

Motivo: cada página carregava `<link href="https://fonts.googleapis.com/css2?family=...">`
no <head> (render-blocking + DNS/TLS de terceiro no caminho crítico). O index.html tinha
5 blocos duplicados do mesmo link. Este script gera:

    static/fonts/<familia>.woff2     (somente subset latin — uma fonte variável por família)
    static/fonts.css                 (@font-face com font-display: swap + unicode-range)

IMPORTANTE: todas as famílias usadas aqui são fontes VARIÁVEIS — o Google serve o mesmo
arquivo .woff2 para todos os pesos (confirmado: md5 idêntico entre inter-400 e inter-900).
Então baixamos 1 arquivo por família e emitimos um único @font-face com
`font-weight: <min> <max>`, que é a forma correta de declarar eixo variável. Declarar 6
@font-face apontando para o mesmo arquivo faria o navegador baixar/decodificar à toa.

Famílias/pesos mantidos — derivados do uso real (font-family declarado no CSS de cada página
+ pesos computados no navegador), não da lista pedida ao Google:

  Inter               400-900  (541 páginas)
  JetBrains Mono      400-700  (622 páginas)
  Sora                400-800  (só index.html; 300 pedido ao Google não é usado → fora)
  Plus Jakarta Sans   400-800  (só videos-magicos/)
  Fraunces            600      (só videos-magicos/, display, eixo opsz 9..144)
  Bricolage Grotesque 400-800  (só cinemaker/)
  Geist Mono          400-500  (só cinemaker/)
  Space Grotesk       400-700  (content/social/*.html)
  Syne                700-800  (content/social/*.html)

NÃO baixamos: Inter 300 (nenhuma página computa peso 300 — verificado no CSS de todas as
páginas) e nenhum subset além de latin (site pt-BR; o unicode-range latin cobre ã õ ç é ê í
ó ú â ô).

Uso: python scripts/build-fonts.py [--force]
"""
import os
import re
import sys
import hashlib
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS_DIR = os.path.join(ROOT, 'static', 'fonts')
OUT_CSS = os.path.join(ROOT, 'static', 'fonts.css')
FORCE = '--force' in sys.argv

UA = ('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/120.0 Safari/537.36')

# (nome no CSS, slug de arquivo, pesos usados, eixo variável se não for wght puro)
FAMILIES = [
    ('Inter', 'inter', [400, 500, 600, 700, 800, 900], None),
    ('JetBrains Mono', 'jetbrains-mono', [400, 500, 600, 700], None),
    ('Sora', 'sora', [400, 500, 600, 700, 800], None),
    ('Plus Jakarta Sans', 'plus-jakarta-sans', [400, 500, 600, 700, 800], None),
    ('Fraunces', 'fraunces', [600], 'opsz,wght@9..144,600'),
    ('Bricolage Grotesque', 'bricolage-grotesque', [400, 500, 600, 700, 800], None),
    ('Geist Mono', 'geist-mono', [400, 500], None),
    ('Space Grotesk', 'space-grotesk', [400, 500, 700], None),
    ('Syne', 'syne', [700, 800], None),
]

# Quais famílias entram no <link rel=preload> do head (as que pintam o LCP).
PRELOAD = {'Inter', 'Sora'}

LATIN_RANGE = ('U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, '
               'U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, '
               'U+2212, U+2215, U+FEFF, U+FFFD')


def fetch(url, binary=False):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    return data if binary else data.decode('utf-8')


def google_css(family, weights, axis=None):
    fam = family.replace(' ', '+')
    spec = f'family={fam}:{axis}' if axis else f'family={fam}:wght@{";".join(str(w) for w in weights)}'
    return fetch(f'https://fonts.googleapis.com/css2?{spec}&display=swap')


def parse_latin_faces(css):
    """[(peso, style, url_woff2)] apenas dos blocos precedidos de /* latin */."""
    out = []
    # re.split com grupo de captura devolve [prefixo, subset, bloco, subset, bloco, ..., sufixo].
    # Os subsets ficam nos índices ímpares, do 1 até len-2 (inclusive) — parar em len-2
    # descartaria o ÚLTIMO bloco, que é justamente o peso mais alto da família.
    parts = re.split(r'/\*\s*([a-z0-9-]+)\s*\*/', css)
    for i in range(1, len(parts) - 1, 2):
        if parts[i] != 'latin':
            continue
        m = re.search(r'@font-face\s*\{([^}]*)\}', parts[i + 1])
        if not m:
            continue
        body = m.group(1)
        w = re.search(r'font-weight:\s*(\d+)', body)
        st = re.search(r'font-style:\s*(\w+)', body)
        u = re.search(r'url\((https://[^)]+\.woff2)\)', body)
        if w and u:
            out.append((int(w.group(1)), st.group(1) if st else 'normal', u.group(1)))
    return out


def main():
    os.makedirs(FONTS_DIR, exist_ok=True)
    faces = []       # (family, weight_min, weight_max, style, filename)
    downloaded = 0
    reused = 0

    for family, slug, weights, axis in FAMILIES:
        print(f'· {family} {weights}' + (f' [{axis}]' if axis else ''))
        css = google_css(family, weights, axis)
        latin = parse_latin_faces(css)
        if not latin:
            print(f'  ❌ nenhum bloco latin para {family}')
            continue

        # agrupa por URL: fonte variável → um arquivo cobre vários pesos
        by_url = {}
        for weight, style, url in latin:
            by_url.setdefault((url, style), []).append(weight)

        for (url, style), wl in by_url.items():
            wmin, wmax = min(wl), max(wl)
            filename = f'{slug}' + ('-italic' if style == 'italic' else '') + '.woff2'
            path = os.path.join(FONTS_DIR, filename)
            if FORCE or not os.path.exists(path):
                data = fetch(url, binary=True)
                with open(path, 'wb') as fh:
                    fh.write(data)
                downloaded += 1
                tag = '↓'
            else:
                data = open(path, 'rb').read()
                reused += 1
                tag = '='
            faces.append((family, wmin, wmax, style, filename))
            print(f'    {tag} {filename:32} {len(data) / 1024:6.1f} KiB  peso {wmin}-{wmax}')

    # ---- fonts.css ----
    lines = [
        '/* Fontes self-hospedadas — gerado por scripts/build-fonts.py, não editar à mão.',
        ' * Substitui os <link> do Google Fonts que cada página carregava no <head>.',
        ' * Uma fonte variável por família (subset latin, cobre pt-BR) — o mesmo .woff2',
        ' * serve todos os pesos via eixo wght, por isso font-weight vem como faixa. */',
        '',
    ]
    for family, wmin, wmax, style, filename in faces:
        weight = f'{wmin}' if wmin == wmax else f'{wmin} {wmax}'
        lines += [
            '@font-face {',
            f"  font-family: '{family}';",
            f'  font-style: {style};',
            f'  font-weight: {weight};',
            '  font-display: swap;',
            f"  src: url('/static/fonts/{filename}') format('woff2');",
            f'  unicode-range: {LATIN_RANGE};',
            '}',
        ]
    with open(OUT_CSS, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(lines) + '\n')

    font_files = sorted(os.listdir(FONTS_DIR))
    total = sum(os.path.getsize(os.path.join(FONTS_DIR, f)) for f in font_files)
    print(f'\n✅ {len(faces)} @font-face → {OUT_CSS.replace(ROOT, ".")} '
          f'({os.path.getsize(OUT_CSS) / 1024:.1f} KiB)')
    print(f'✅ {len(font_files)} .woff2 em static/fonts/ ({total / 1024:.0f} KiB) '
          f'| baixados agora: {downloaded}, reaproveitados: {reused}')
    print(f'   preload no build-site-shell: {sorted(PRELOAD)}')

    # limpa sobras de execuções antigas (antes do dedupe por URL)
    for f in font_files:
        m = re.match(r'(.+)-(\d{3})(-italic)?\.woff2$', f)
        if m and os.path.exists(os.path.join(FONTS_DIR, f'{m.group(1)}{m.group(3) or ""}.woff2')):
            os.unlink(os.path.join(FONTS_DIR, f))
            print(f'   removido duplicado: {f}')


if __name__ == '__main__':
    main()
