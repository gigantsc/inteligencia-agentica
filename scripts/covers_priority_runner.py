"""Fila prioritaria de capas do blog (padrao novo marble cyber-classicism).

Respeita a janela de cota: quando o OmniRoute responde 429, le o tempo de reset
anunciado, dorme ate lá e so entao tenta de novo — sem ficar batendo na API.
A cada capa gerada atualiza o frontmatter; publica em lotes de DEPLOY_EVERY.

Uso:
    WAIT_UNTIL="2026-12-02 20:41:00" python scripts/covers_priority_runner.py
"""
import json
import os
import re
import shutil
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import generate_cover_omniroute as G  # noqa: E402
from covers_extra_1202 import update_frontmatter  # noqa: E402

SPEC_PATH = os.path.join(ROOT, "content", "covers", "lote-20261202-prioridade.json")
STATE_PATH = SPEC_PATH.replace(".json", ".state.json")
LOG_PATH = SPEC_PATH.replace(".json", ".log")
POSTS_DIR = os.path.join(ROOT, "content", "posts")
DEPLOY_EVERY = int(os.environ.get("DEPLOY_EVERY", "3"))
MAX_HOURS = float(os.environ.get("MAX_HOURS", "14"))
WAIT_UNTIL = os.environ.get("WAIT_UNTIL", "").strip()
RESET_RE = re.compile(r"reset after (\d+)h(\d+)m(\d+)s")


def log(msg):
    line = f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] {msg}"
    print(line, flush=True)
    with open(LOG_PATH, "a", encoding="utf-8") as fh:
        fh.write(line + "\n")


def build_deploy():
    b = subprocess.run(["pnpm", "run", "build"], cwd=ROOT, capture_output=True,
                       text=True, errors="replace", shell=True)
    if b.returncode != 0:
        log(f"BUILD FALHOU: {b.stdout[-300:]}")
        return False
    d = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "sync_deploy.py")],
                       cwd=ROOT, capture_output=True, text=True, errors="replace")
    ok = d.returncode == 0
    log(f"deploy {'ok' if ok else 'FALHOU'}")
    return ok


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
            log(f"aguardando cota: dormindo {int(wait // 60)} min ate {WAIT_UNTIL}")
            time.sleep(wait)
            deadline = time.time() + MAX_HOURS * 3600

    while time.time() < deadline:
        pending = [s for s in spec
                   if not os.path.exists(os.path.join(G.STATIC_DIR, spec[s]["file"]))]
        if not pending:
            log(f"fila completa ({generated} geradas nesta execucao)")
            if since_deploy:
                build_deploy()
            json.dump({"done": list(spec), "generated": generated},
                      open(STATE_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
            return

        log(f"rodada: {len(pending)} pendentes")
        resets = []
        for slug in list(pending):
            cfg = spec[slug]
            out = os.path.join(G.STATIC_DIR, cfg["file"])
            try:
                img = G.generate_base(cfg["prompt"], key)
            except Exception as exc:  # noqa: BLE001
                text = str(exc)
                log(f"   {slug}: {text[:100]}")
                m = RESET_RE.search(text)
                if m:
                    resets.append(int(m.group(1)) * 3600 + int(m.group(2)) * 60 + int(m.group(3)))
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

        wait = max(resets) + 180 if resets else 1200
        wait = min(wait, max(60, int(deadline - time.time())))
        log(f"cota fechada; proxima tentativa em {wait // 60} min")
        time.sleep(wait)

    log(f"prazo de {MAX_HOURS}h esgotado; {generated} capas geradas")


if __name__ == "__main__":
    main()