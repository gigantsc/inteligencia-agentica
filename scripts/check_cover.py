"""Valida uma capa do blog antes de publicar.

Uso:
    python scripts/check_cover.py static/images/<slug>-padrao-YYYYMMDD.jpg

Checa dimensoes 1200x912, modo RGB, e se o MD5 nao se repete em
static/images/*.jpg (nunca publicar capa copiada). Sai com codigo 1 em
qualquer falha, para o chamador poder abortar o deploy sem PIL inline.
"""
import glob
import hashlib
import json
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMAGES = os.path.join(ROOT, "static", "images")
WIDTH, HEIGHT = 1200, 912


def md5(path):
    with open(path, "rb") as fh:
        return hashlib.md5(fh.read()).hexdigest()


def main(argv):
    if len(argv) < 2:
        print("uso: python scripts/check_cover.py <caminho-da-capa.jpg>")
        return 2
    path = argv[1]
    if not os.path.isabs(path):
        path = os.path.join(ROOT, path)
    out = {"file": path, "ok": False, "errors": []}

    if not os.path.exists(path):
        out["errors"].append("arquivo nao existe")
        print(json.dumps(out, ensure_ascii=False))
        return 1

    try:
        with Image.open(path) as im:
            out["size"] = list(im.size)
            out["mode"] = im.mode
            out["format"] = im.format
            if im.size != (WIDTH, HEIGHT):
                out["errors"].append(f"dimensoes {im.size} != {(WIDTH, HEIGHT)}")
            if im.mode != "RGB":
                out["errors"].append(f"modo {im.mode} != RGB")
    except Exception as exc:  # noqa: BLE001
        out["errors"].append(f"ilegivel: {exc}")
        print(json.dumps(out, ensure_ascii=False))
        return 1

    out["bytes"] = os.path.getsize(path)
    out["mtime"] = os.path.getmtime(path)
    digest = md5(path)
    out["md5"] = digest
    base = os.path.basename(path)
    dups = [
        os.path.basename(p)
        for p in glob.glob(os.path.join(IMAGES, "*.jpg"))
        if os.path.basename(p) != base and md5(p) == digest
    ]
    if base == "card-agentica-os.png":
        out["errors"].append("capa e o fallback card-agentica-os.png")
    if dups:
        out["errors"].append("md5 repetido em: " + ", ".join(dups[:5]))
    out["ok"] = not out["errors"]
    print(json.dumps(out, ensure_ascii=False))
    return 0 if out["ok"] else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
