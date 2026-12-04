"""Gera as capas restantes do dia 2026-12-02 no padrao novo (marble cyber-classicism).

Round-robin curto entre os alvos: captura janelas de cota do OmniRoute sem
prender o processo por horas. Atualiza o frontmatter apenas das capas geradas.
Uso:
    python scripts/covers_extra_1202.py [--dry-run]
"""
import json
import os
import re
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import generate_cover_omniroute as G  # noqa: E402

SPEC_PATH = os.path.join(ROOT, "content", "covers", "lote-20261202-extra.json")
POSTS_DIR = os.path.join(ROOT, "content", "posts")
MAX_ROUNDS = int(os.environ.get("MAX_ROUNDS", "5"))
GAP = int(os.environ.get("GAP", "45"))


def update_frontmatter(slug, filename):
    path = os.path.join(POSTS_DIR, slug + ".md")
    text = open(path, encoding="utf-8").read()
    url = f"https://inteligenciaagentica.com.br/static/images/{filename}"
    new, n = re.subn(r'^image:\s*".*"$', f'image: "{url}"', text, count=1, flags=re.M)
    if n != 1:
        raise RuntimeError(f"frontmatter sem image: {slug}")
    open(path, "w", encoding="utf-8", newline="").write(new)
    print(f"   frontmatter atualizado: {slug}", flush=True)


def main():
    spec = json.load(open(SPEC_PATH, encoding="utf-8"))
    key = os.environ.get("OMI_API_KEY")
    if not key:
        raise SystemExit("OMI_API_KEY ausente")

    pending = [s for s in spec if not os.path.exists(os.path.join(G.STATIC_DIR, spec[s]["file"]))]
    print(f"{len(pending)} pendentes de {len(spec)}", flush=True)
    if "--dry-run" in sys.argv:
        return

    done, failed = [], {}
    for rnd in range(1, MAX_ROUNDS + 1):
        print(f"-- rodada {rnd}: {len(pending)} alvos", flush=True)
        for slug in list(pending):
            cfg = spec[slug]
            out = os.path.join(G.STATIC_DIR, cfg["file"])
            try:
                img = G.generate_base(cfg["prompt"], key)
            except Exception as exc:  # noqa: BLE001
                failed[slug] = str(exc)[:160]
                print(f"   {slug}: {failed[slug][:110]}", flush=True)
                continue
            G.build_cover(img, cfg, out)
            shared = os.path.join(G.SHARED_DIR, cfg["file"])
            os.makedirs(G.SHARED_DIR, exist_ok=True)
            import shutil
            shutil.copyfile(out, shared)
            update_frontmatter(slug, cfg["file"])
            done.append(slug)
            pending.remove(slug)
            failed.pop(slug, None)
            print(f"OK {slug} ({os.path.getsize(out) // 1024} KB)", flush=True)
        if not pending:
            break
        if rnd < MAX_ROUNDS:
            print(f"   aguardando {GAP}s para nova rodada", flush=True)
            time.sleep(GAP)

    print(f"RESUMO ok={len(done)} pendentes={len(pending)}", flush=True)
    if pending:
        print("PENDING " + ",".join(pending), flush=True)
        for s in pending:
            print(f"   {s}: {failed.get(s, 'nao tentado')[:140]}", flush=True)


if __name__ == "__main__":
    main()