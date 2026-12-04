"""Vigia de cota: completa as capas pendentes do lote extra 2026-12-02.

Tenta cada pendente a cada INTERVAL segundos (round-robin curto), atualiza o
frontmatter das que saem, rebuilda e publica incrementalmente. Sai quando nao
ha mais pendentes ou quando MAX_HOURS expira.

Uso: python scripts/covers_extra_watch.py
"""
import json
import os
import shutil
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import generate_cover_omniroute as G  # noqa: E402
from covers_extra_1202 import SPEC_PATH, update_frontmatter  # noqa: E402

LOG = os.path.join(ROOT, "content", "covers", "lote-20261202-extra.log")
INTERVAL = int(os.environ.get("INTERVAL", "1800"))
MAX_HOURS = float(os.environ.get("MAX_HOURS", "8"))
DEPLOY_EVERY = int(os.environ.get("DEPLOY_EVERY", "2"))
WAIT_UNTIL = os.environ.get("WAIT_UNTIL", "").strip()


def log(msg):
    line = f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] {msg}"
    print(line, flush=True)
    with open(LOG, "a", encoding="utf-8") as fh:
        fh.write(line + "\n")


def build_deploy():
    b = subprocess.run(["pnpm", "run", "build"], cwd=ROOT, capture_output=True,
                       text=True, errors="replace", shell=True)
    if b.returncode != 0:
        log(f"BUILD FALHOU: {b.stdout[-300:]}")
        return False
    d = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "sync_deploy.py")],
                       cwd=ROOT, capture_output=True, text=True, errors="replace")
    log(f"deploy {'ok' if d.returncode == 0 else 'FALHOU'}")
    return d.returncode == 0


def main():
    key = os.environ.get("OMI_API_KEY")
    if not key:
        raise SystemExit("OMI_API_KEY ausente")
    spec = json.load(open(SPEC_PATH, encoding="utf-8"))
    deadline = time.time() + MAX_HOURS * 3600
    generated = 0
    since_deploy = 0

    if WAIT_UNTIL:
        target = time.mktime(time.strptime(WAIT_UNTIL, "%Y-%m-%d %H:%M:%S"))
        wait = target - time.time()
        if wait > 0:
            log(f"aguardando janela de cota: dormindo {int(wait // 60)} min ate {WAIT_UNTIL}")
            time.sleep(wait)
            deadline = time.time() + MAX_HOURS * 3600
            log("janela aberta; iniciando geracao")

    while time.time() < deadline:
        pending = [s for s in spec
                   if not os.path.exists(os.path.join(G.STATIC_DIR, spec[s]["file"]))]
        if not pending:
            log("lote extra completo")
            if since_deploy:
                build_deploy()
            return
        log(f"rodada: {len(pending)} pendentes")
        for slug in list(pending):
            cfg = spec[slug]
            out = os.path.join(G.STATIC_DIR, cfg["file"])
            try:
                img = G.generate_base(cfg["prompt"], key)
            except Exception as exc:  # noqa: BLE001
                log(f"   {slug}: {str(exc)[:100]}")
                continue
            G.build_cover(img, cfg, out)
            os.makedirs(G.SHARED_DIR, exist_ok=True)
            shutil.copyfile(out, os.path.join(G.SHARED_DIR, cfg["file"]))
            update_frontmatter(slug, cfg["file"])
            generated += 1
            since_deploy += 1
            log(f"OK {slug} ({os.path.getsize(out) // 1024} KB)")
            if since_deploy >= DEPLOY_EVERY:
                build_deploy()
                since_deploy = 0
        if since_deploy:
            build_deploy()
            since_deploy = 0
        time.sleep(INTERVAL)

    log(f"prazo esgotado; {generated} capas geradas nesta execucao")


if __name__ == "__main__":
    main()