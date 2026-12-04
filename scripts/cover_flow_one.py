"""Gera uma capa via Google Flow e aplica o layout editorial do blog."""
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import generate_cover_omniroute as G  # noqa: E402
from flow_batch import gerar  # noqa: E402

PROFILE = r"C:\Users\Jean\AppData\Local\ffroliva\gflow-cli\profile_default"
PROJECT = os.environ.get("FLOW_PROJECT", "19e5f7b8-f3ba-4704-b9e0-05a8b34e1edf")
TMP = os.path.join(ROOT, "static", "images", "_flow_tmp")


def main():
    slug = sys.argv[1]
    cfg = G.TARGETS[slug]
    out = os.path.join(G.STATIC_DIR, cfg["file"])
    png = os.path.join(TMP, slug + ".png")
    url = f"https://flow.google.com/project/{PROJECT}"
    with sync_playwright() as p:
        ctx = p.chromium.launch_persistent_context(
            PROFILE, channel="chrome", headless=False,
            args=["--no-first-run", "--no-default-browser-check"],
            ignore_default_args=["--enable-automation"], viewport={"width": 1400, "height": 900})
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        page.goto(url, wait_until="domcontentloaded", timeout=120000)
        page.wait_for_selector('div.ProseMirror[aria-label="O que você quer criar?"]', timeout=90000)
        page.wait_for_timeout(3000)
        if not gerar(page, ctx, cfg["prompt"], png, timeout=240):
            print("FALHA: nenhuma imagem gerada", flush=True)
            sys.exit(1)
        ctx.close()
    G.build_cover(open(png, "rb").read(), cfg, out)
    print(f"OK: {out}", flush=True)


if __name__ == "__main__":
    main()
