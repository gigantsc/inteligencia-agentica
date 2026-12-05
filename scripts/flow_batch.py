"""Gera as capas pendentes no Google Flow (Playwright) e monta no padrao do blog.

Uma sessao de browser, um prompt por post; baixa a imagem gerada, aplica o
layout da capa (generate_cover_omniroute.build_cover), atualiza o frontmatter
e publica em lotes.
"""
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import generate_cover_omniroute as G  # noqa: E402
from covers_extra_1202 import update_frontmatter  # noqa: E402

SPEC = os.environ.get("COVER_SPEC") or os.path.join(ROOT, "content", "covers", "lote-20261202-prioridade.json")
PROFILE = r"C:\Users\Jean\AppData\Local\ffroliva\gflow-cli\profile_default"
PROJECT = os.environ.get("FLOW_PROJECT", "19e5f7b8-f3ba-4704-b9e0-05a8b34e1edf")
TMP = os.path.join(ROOT, "static", "images", "_flow_tmp")
LIMIT = int(os.environ.get("LIMIT", "0"))
DEPLOY_EVERY = int(os.environ.get("DEPLOY_EVERY", "5"))
LOG = os.path.join(ROOT, "content", "covers", "flow-batch.log")


def log(msg):
    line = f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] {msg}"
    print(line, flush=True)
    with open(LOG, "a", encoding="utf-8") as fh:
        fh.write(line + "\n")


def build_deploy():
    import subprocess
    if os.environ.get("SKIP_DEPLOY"):
        log("SKIP_DEPLOY: build/deploy pulado")
        return True
    b = subprocess.run(["pnpm", "run", "build"], cwd=ROOT, capture_output=True,
                       text=True, errors="replace", shell=True)
    if b.returncode != 0:
        log(f"BUILD FALHOU: {b.stdout[-300:]}")
        return False
    d = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "sync_deploy.py")],
                       cwd=ROOT, capture_output=True, text=True, errors="replace")
    log(f"deploy {'ok' if d.returncode == 0 else 'FALHOU'}")
    return d.returncode == 0


def gerar(page, ctx, prompt, out_png, timeout=180):
    before = set(page.eval_on_selector_all("img", "e => e.map(x => x.src)"))
    box = page.locator('div.ProseMirror')
    box.click()
    page.keyboard.press("Control+A")
    page.keyboard.press("Delete")
    page.keyboard.insert_text(prompt)
    page.wait_for_timeout(700)
    page.get_by_role("button", name="Iniciar geração").click()
    deadline = time.time() + timeout
    src = None
    while time.time() < deadline:
        page.wait_for_timeout(4000)
        imgs = page.eval_on_selector_all("img", "e => e.map(x => x.src)")
        novos = [s for s in imgs if s not in before]
        if novos:
            src = novos[-1]
            break
    if not src:
        return None
    page.wait_for_timeout(3000)
    resp = ctx.request.get(src)
    data = resp.body()
    os.makedirs(os.path.dirname(out_png), exist_ok=True)
    open(out_png, "wb").write(data)
    return out_png


def main():
    spec = json.load(open(SPEC, encoding="utf-8"))
    pend = [s for s in spec if not os.path.exists(os.path.join(G.STATIC_DIR, spec[s]["file"]))]
    if LIMIT:
        pend = pend[:LIMIT]
    log(f"{len(pend)} pendentes")

    feitos = 0
    since_deploy = 0
    with sync_playwright() as p:
        ctx = p.chromium.launch_persistent_context(
            PROFILE, channel="chrome", headless=False,
            args=["--no-first-run", "--no-default-browser-check"],
            ignore_default_args=["--enable-automation"], viewport={"width": 1400, "height": 900})
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        page.goto(f"https://flow.google.com/project/{PROJECT}", wait_until="domcontentloaded", timeout=120000)
        page.wait_for_selector("div.ProseMirror", timeout=90000)
        page.wait_for_timeout(3000)

        for slug in pend:
            cfg = spec[slug]
            png = os.path.join(TMP, slug + ".png")
            try:
                got = gerar(page, ctx, cfg["prompt"], png)
            except Exception as exc:  # noqa: BLE001
                log(f"{slug}: erro {str(exc)[:120]}")
                continue
            if not got:
                log(f"{slug}: sem imagem (timeout)")
                continue
            out = os.path.join(G.STATIC_DIR, cfg["file"])
            try:
                G.build_cover(open(png, "rb").read(), cfg, out)
                os.makedirs(G.SHARED_DIR, exist_ok=True)
                import shutil
                shutil.copyfile(out, os.path.join(G.SHARED_DIR, cfg["file"]))
                update_frontmatter(slug, cfg["file"])
            except Exception as exc:  # noqa: BLE001
                log(f"{slug}: falha ao montar ({str(exc)[:120]})")
                continue
            feitos += 1
            since_deploy += 1
            log(f"OK {slug} ({os.path.getsize(out) // 1024} KB)")
            if since_deploy >= DEPLOY_EVERY:
                build_deploy()
                since_deploy = 0
        ctx.close()

    if since_deploy:
        build_deploy()
    log(f"fim: {feitos} capas geradas")


if __name__ == "__main__":
    main()