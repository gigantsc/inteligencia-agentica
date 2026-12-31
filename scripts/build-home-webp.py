#!/usr/bin/env python
"""
build-home-webp.py — gera as versões WebP das imagens usadas na home.

Motivo (card t_12511915): a home baixava ~11 MB só de PNG/JPG. Os cards eram
1672x941 (~800 KB cada) exibidos a ~390 px de largura; o logo tinha 425 px para
ser exibido a 105 px. A regra adotada é "largura = 2x o maior tamanho exibido"
(cards 800 px, logo 320 px) com qualidade ~80, e o poster do vídeo em WebP <= 60 KB.

Os ORIGINAIS ficam intactos em disco (o og:image/twitter:image continuam apontando
para os PNGs) — este script só ADICIONA os .webp ao lado deles.

Uso: python scripts/build-home-webp.py
Saída: static/images/<nome>.webp e /poster.webp
"""
import os
import sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "static", "images")

# (origem, destino, largura alvo, qualidade)
JOBS = [
    (os.path.join(IMG, "logo.png"), os.path.join(IMG, "logo.webp"), 320, 82),
    (os.path.join(ROOT, "poster.jpg"), os.path.join(ROOT, "poster.webp"), 1280, 66),
]

CARDS = [
    "card-fabrica-agentes.png",
    "card-agentica-os.png",
    "card-agente-devops.png",
    "card-agente-prospeccao.png",
    "card-agente-seo-geo.png",
    "card-agente-cmo.png",
    "card-agente-frontend.png",
    "card-efeito-jarvis.png",
    "card-bi-conversacional.png",
    "bonus-cinemaker.jpg",
    "bonus-omnivoice.png",
    "bonus-infraestrutura-escalavel.png",
    "bonus-aicin.png",
    "bonus-comunidade.png",
    "bonus-ia-tutor.png",
]
for name in CARDS:
    stem = os.path.splitext(name)[0]
    JOBS.append((os.path.join(IMG, name), os.path.join(IMG, stem + ".webp"), 800, 80))


MAX_KB = 110  # teto do card: nenhuma imagem da home pode passar de ~120 KB

# Variante "-sm" (400 px) para o srcset: no desktop o card é exibido a ~390 px com DPR 1,
# então servir 800 px ali desperdiçava ~90 KB por imagem (image-delivery-insight).
SM_JOBS = []
for src, dst, width, quality in list(JOBS):
    if width >= 800 and os.path.basename(dst) != "poster.webp":
        stem, ext = os.path.splitext(dst)
        SM_JOBS.append((src, stem + "-sm" + ext, 400, 78))
JOBS.extend(SM_JOBS)


def convert(src, dst, width, quality):
    before = os.path.getsize(src)
    im = Image.open(src)
    if im.mode not in ("RGB", "RGBA"):
        im = im.convert("RGBA" if "transparency" in im.info or im.mode == "P" else "RGB")
    if im.mode == "RGBA":
        # WebP com alfa e sem perda visível do logo sobre fundo escuro
        alpha = im.getchannel("A")
        if alpha.getextrema()[0] == 255:
            im = im.convert("RGB")
    if im.width > width:
        height = round(im.height * width / im.width)
        im = im.resize((width, height), Image.LANCZOS)
    im.save(dst, "WEBP", quality=quality, method=6)
    # Ajuste fino: baixa a qualidade em passos de 4 até caber no teto de tamanho.
    q = quality
    while os.path.getsize(dst) > MAX_KB * 1024 and q > 60:
        q -= 4
        im.save(dst, "WEBP", quality=q, method=6)
    after = os.path.getsize(dst)
    print(f"  {os.path.relpath(dst, ROOT):48s} {before // 1024:5d} KB -> {after // 1024:4d} KB "
          f"({im.width}x{im.height})")
    return before, after


def main():
    print("🖼  Gerando WebP da home...")
    total_before = total_after = 0
    for src, dst, width, quality in JOBS:
        if not os.path.exists(src):
            print(f"  ⚠️  origem ausente: {os.path.relpath(src, ROOT)}", file=sys.stderr)
            continue
        b, a = convert(src, dst, width, quality)
        total_before += b
        total_after += a
    print(f"✅ {len(JOBS)} imagens | {(total_before - total_after) / 1024:.0f} KiB economizados "
          f"({total_before / 1024:.0f} KiB -> {total_after / 1024:.0f} KiB)")


if __name__ == "__main__":
    main()
