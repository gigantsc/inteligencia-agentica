#!/usr/bin/env python3
"""
build-favicon.py — gera favicon.ico (16/32/48) a partir de static/images/logo.png.

MOTIVO
  https://inteligenciaagentica.com.br/favicon.ico devolvia 404 em todas as páginas, o que
  (a) gera erro no console (reprova `errors-in-console` no Lighthouse) e (b) deixa a aba sem
  ícone.

POR QUE NÃO É UM RESIZE SIMPLES
  logo.png é um lockup horizontal 425x162: monograma 3D "IA" à esquerda (x=8..202) e wordmark
  "INTELIGÊNCIA AGÊNTICA" em duas linhas à direita (x>=177, y=44..112). Reduzir o lockup
  inteiro para 16px vira uma mancha de texto ilegível.

  Recorte retangular também não serve sozinho: as duas linhas do wordmark têm y-bands
  (44..76 e 72..112) que se sobrepõem ao y do monograma, então um corte vertical pega pedaço
  de letra. A extração correta é:
    1. apagar a faixa do wordmark (x>=177 E y em 44..112) na máscara de alpha;
    2. pegar o maior componente conectado restante — é o monograma inteiro, com bbox
       x=8..202 y=4..161 (aspecto 1.23), sem nenhuma letra;
    3. encaixar esse recorte INTEIRO (contain, sem cortar) num quadrado com o fundo obsidian
       do site (#07070A) e 8% de padding.
  Sem palavra-cortada nas bordas e o símbolo lê bem em 16px.

SAÍDAS (raiz do repo, servidas pelo nginx)
    favicon.ico          16x16 + 32x32 + 48x48 (multi-resolução; 48 é o que o Google usa)
    favicon-32.png       para <link rel="icon" sizes="32x32">
    apple-touch-icon.png 180x180 para iOS

USO
    python scripts/build-favicon.py
"""
import os
from collections import deque
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'static', 'images', 'logo.png')
OBSIDIAN = (7, 7, 10, 255)   # --obsidian #07070A
ALPHA_MIN = 40               # limiar que isola o monograma sem perder o bevel
# Faixa ocupada pelo wordmark (medida no lockup 425x162)
WORDMARK_BOX = (177, 44, 425, 112)


def monogram_bbox(img):
    """Apaga a faixa do wordmark e devolve o bbox do maior componente (o monograma)."""
    w, h = img.size
    px = img.load()
    x0w, y0w, x1w, y1w = WORDMARK_BOX
    mask = [[0] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            if px[x, y][3] > ALPHA_MIN and not (x0w <= x < x1w and y0w <= y < y1w):
                mask[y][x] = 1

    seen = [[False] * w for _ in range(h)]
    best = []
    for sy in range(h):
        for sx in range(w):
            if mask[sy][sx] and not seen[sy][sx]:
                q = deque([(sx, sy)])
                seen[sy][sx] = True
                pix = []
                while q:
                    x, y = q.popleft()
                    pix.append((x, y))
                    for dx in (-1, 0, 1):
                        for dy in (-1, 0, 1):
                            nx, ny = x + dx, y + dy
                            if 0 <= nx < w and 0 <= ny < h and mask[ny][nx] and not seen[ny][nx]:
                                seen[ny][nx] = True
                                q.append((nx, ny))
                if len(pix) > len(best):
                    best = pix
    if not best:
        raise SystemExit('❌ não foi possível isolar o monograma em logo.png')
    xs = [p[0] for p in best]
    ys = [p[1] for p in best]
    return min(xs), min(ys), max(xs) + 1, max(ys) + 1


def square_icon(img, pad_frac=0.08, size=512):
    """Encaixa o recorte inteiro (contain) num quadrado obsidian, com padding proporcional."""
    side = max(img.width, img.height)
    pad = int(round(side * pad_frac))
    inner = side - 2 * pad
    scale = min(inner / img.width, inner / img.height)
    rw, rh = max(1, round(img.width * scale)), max(1, round(img.height * scale))
    resized = img.resize((rw, rh), Image.LANCZOS)
    canvas = Image.new('RGBA', (side, side), OBSIDIAN)
    canvas.paste(resized, ((side - rw) // 2, (side - rh) // 2), resized)
    return canvas.resize((size, size), Image.LANCZOS)


def main():
    src = Image.open(SRC).convert('RGBA')
    print(f'origem: {SRC} ({src.width}x{src.height} {src.mode})')

    box = monogram_bbox(src)
    mono = src.crop(box)
    print(f'monograma isolado: bbox {box} -> {mono.width}x{mono.height} '
          f'(aspecto {mono.width / mono.height:.2f})')

    icon = square_icon(mono)
    master = os.path.join(ROOT, 'static', 'images', 'favicon-master.png')
    icon.save(master, optimize=True)
    print(f'   master: static/images/favicon-master.png ({os.path.getsize(master)} bytes, 512x512)')

    ico = os.path.join(ROOT, 'favicon.ico')
    icon.save(ico, format='ICO', sizes=[(16, 16), (32, 32), (48, 48)])
    print(f'✅ favicon.ico — {os.path.getsize(ico)} bytes (16/32/48)')

    p32 = os.path.join(ROOT, 'favicon-32.png')
    icon.resize((32, 32), Image.LANCZOS).save(p32, format='PNG', optimize=True)
    print(f'✅ favicon-32.png — {os.path.getsize(p32)} bytes')

    apple = os.path.join(ROOT, 'apple-touch-icon.png')
    icon.resize((180, 180), Image.LANCZOS).save(apple, format='PNG', optimize=True)
    print(f'✅ apple-touch-icon.png — {os.path.getsize(apple)} bytes (180x180)')

    check = Image.open(ico)
    sizes = sorted({s[0] for s in check.info.get('sizes', {check.size})})
    print(f'   verificação: ICO abre, resoluções = {sizes}')


if __name__ == '__main__':
    main()
