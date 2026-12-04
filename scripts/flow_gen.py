"""Gera uma imagem no Google Flow via Playwright usando o perfil logado do gflow.

Uso:
    python scripts/flow_gen.py --prompt "..." --out arquivo.png [--project ID] [--aspect 4:3] [--inspect]
"""
import argparse
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

PROFILE = r"C:\Users\Jean\AppData\Local\ffroliva\gflow-cli\profile_default"
DEFAULT_PROJECT = "19e5f7b8-f3ba-4704-b9e0-05a8b34e1edf"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--prompt", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--project", default=DEFAULT_PROJECT)
    ap.add_argument("--aspect", default="")
    ap.add_argument("--timeout", type=int, default=180)
    ap.add_argument("--inspect", action="store_true")
    a = ap.parse_args()

    url = f"https://flow.google.com/project/{a.project}"
    with sync_playwright() as p:
        ctx = p.chromium.launch_persistent_context(
            PROFILE, channel="chrome", headless=False,
            args=["--no-first-run", "--no-default-browser-check"],
            ignore_default_args=["--enable-automation"], viewport={"width": 1400, "height": 900})
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        page.goto(url, wait_until="domcontentloaded", timeout=120000)
        page.wait_for_selector('div.ProseMirror[aria-label="O que você quer criar?"]', timeout=90000)
        page.wait_for_timeout(3000)

        if a.inspect:
            page.get_by_role("button", name="Gatilho de configurações").click()
            page.wait_for_timeout(1500)
            txt = page.inner_text("body")
            print(txt[:1200])
            ctx.close()
            return

        if a.aspect:
            try:
                page.get_by_role("button", name="Gatilho de configurações").click()
                page.wait_for_timeout(1200)
                page.get_by_text(a.aspect, exact=True).first.click()
                page.wait_for_timeout(800)
                page.keyboard.press("Escape")
                page.wait_for_timeout(500)
                print(f"aspect {a.aspect} selecionado", flush=True)
            except Exception as exc:  # noqa: BLE001
                print(f"aviso: nao consegui trocar aspect ({str(exc)[:80]})", flush=True)

        before = set(page.eval_on_selector_all("img", "els => els.map(e => e.src)"))
        box = page.locator('div.ProseMirror[aria-label="O que você quer criar?"]')
        box.click()
        page.wait_for_timeout(300)
        page.keyboard.insert_text(a.prompt)
        page.wait_for_timeout(800)
        page.get_by_role("button", name="Iniciar geração").click()
        print("prompt enviado", flush=True)

        deadline = time.time() + a.timeout
        src = None
        while time.time() < deadline:
            page.wait_for_timeout(4000)
            imgs = page.eval_on_selector_all("img", "els => els.map(e => e.src)")
            novos = [s for s in imgs if s not in before and "googleusercontent" in s]
            if novos:
                src = novos[-1]
                print("imagem encontrada:", src[:120], flush=True)
                break
        if not src:
            page.screenshot(path=a.out.replace(".png", "_erro.png"))
            print("ERRO: nenhuma imagem nova", flush=True)
            ctx.close()
            sys.exit(2)

        page.wait_for_timeout(4000)
        resp = ctx.request.get(src)
        data = resp.body()
        os.makedirs(os.path.dirname(a.out), exist_ok=True)
        open(a.out, "wb").write(data)
        print(f"salvo {a.out} ({len(data)//1024} KB)", flush=True)
        ctx.close()


if __name__ == "__main__":
    main()