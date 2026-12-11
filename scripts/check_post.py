"""Verifica um post do blog antes do build.

Uso:
    python scripts/check_post.py <slug>

Checa campos de frontmatter, contagem de secoes/tabelas/palavras, termos
proibidos, CTA, bloco "Em resumo" e se o arquivo de capa indicado existe em
static/images (basename). Sai com codigo 1 em qualquer falha.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
POSTS = os.path.join(ROOT, "content", "posts")
IMAGES = os.path.join(ROOT, "static", "images")

FIELDS = ["title:", "date:", "lastmod:", "summary:", "tags:", "keywords:",
          "author:", "image:", "draft:"]
FORBIDDEN = ["flyhermes", "utm_", "jepierRe.com.br".lower(), "hospedado e gerenciado"]
MIN_WORDS, MAX_WORDS = 1400, 2600
MIN_H2, MAX_H2 = 7, 13


def main(argv):
    if len(argv) < 2:
        print(json.dumps({"ok": False, "errors": ["uso: check_post.py <slug>"]}))
        return 2
    slug = argv[1].replace(".md", "")
    path = os.path.join(POSTS, slug + ".md")
    out = {"slug": slug, "ok": False, "errors": [], "warnings": []}
    if not os.path.exists(path):
        out["errors"].append("post nao existe: " + path)
        print(json.dumps(out, ensure_ascii=False))
        return 1

    raw = open(path, encoding="utf-8").read()
    if not raw.startswith("---"):
        out["errors"].append("frontmatter ausente")
        print(json.dumps(out, ensure_ascii=False))
        return 1
    parts = raw.split("---", 2)
    front, body = parts[1], parts[2]

    out["missing_fields"] = [f for f in FIELDS if f not in front]
    if out["missing_fields"]:
        out["errors"].append("campos ausentes: " + ", ".join(out["missing_fields"]))

    m = re.search(r'^image:\s*"([^"]+)"', front, re.M)
    if not m:
        out["errors"].append("image: nao parseavel")
    else:
        url = m.group(1)
        base = os.path.basename(url)
        out["image"] = base
        if not os.path.exists(os.path.join(IMAGES, base)):
            out["errors"].append("arquivo de capa inexistente em static/images: " + base)
        if base == "card-agentica-os.png":
            out["errors"].append("image aponta para o fallback card-agentica-os.png")

    words = len(body.split())
    out["words"] = words
    prose = re.sub(r"```.*?```", "", body, flags=re.S)
    prose = "\n".join(l for l in prose.splitlines() if not l.strip().startswith("|"))
    prose_words = len(prose.split())
    out["prose_words"] = prose_words
    if prose_words < MIN_WORDS or prose_words > MAX_WORDS:
        out["warnings"].append(f"prosa fora da faixa {MIN_WORDS}-{MAX_WORDS}: {prose_words}")

    h2 = len(re.findall(r"^## ", body, re.M))
    out["h2"] = h2
    if h2 < MIN_H2 or h2 > MAX_H2:
        out["warnings"].append(f"secoes ## fora da faixa {MIN_H2}-{MAX_H2}: {h2}")

    out["tables"] = body.count("|---")
    if out["tables"] < 2:
        out["errors"].append("menos de 2 tabelas comparativas")

    low = body.lower()
    hits = [w for w in FORBIDDEN if w in low]
    if hits:
        out["errors"].append("termos proibidos: " + ", ".join(hits))

    out["cta"] = "inteligenciaagentica.com.br/#oferta" in body
    if not out["cta"]:
        out["errors"].append("CTA da comunidade ausente")

    out["em_resumo"] = body.lstrip().startswith("> **Em resumo:**")
    if not out["em_resumo"]:
        out["errors"].append("abertura 'Em resumo' ausente")

    out["faq"] = "## FAQ" in body
    out["veredito"] = "## Veredito" in body
    out["referencias"] = bool(re.search(r"^## Refer", body, re.M))
    for key in ("faq", "veredito", "referencias"):
        if not out[key]:
            out["errors"].append(f"secao obrigatoria ausente: {key}")

    out["ok"] = not out["errors"]
    print(json.dumps(out, ensure_ascii=False))
    return 0 if out["ok"] else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
