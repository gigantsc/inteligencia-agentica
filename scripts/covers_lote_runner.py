"""Gera as capas do lote 2026-12-02 (padrão Cyber-Classicism / antigravity).

Resiliente a cota: quando o OmniRoute responde 429, lê o tempo de reset da
mensagem, espera e continua sozinho. A cada N capas (e antes de cada espera)
atualiza o frontmatter, roda o build e publica no servidor.

Uso:
    python scripts/covers_lote_runner.py [--dry-run]
"""
import json
import os
import re
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import generate_cover_omniroute as G  # noqa: E402

SPEC_PATH = os.path.join(ROOT, "content", "covers", "lote-20261202.json")
POSTS_DIR = os.path.join(ROOT, "content", "posts")
STATE_PATH = os.path.join(ROOT, "content", "covers", "lote-20261202.state.json")
LOG_PATH = os.path.join(ROOT, "content", "covers", "lote-20261202.log")
DEPLOY_EVERY = int(os.environ.get("DEPLOY_EVERY", "4"))

RESET_RE = re.compile(r"reset after (\d+)h(\d+)m(\d+)s")


def log(msg):
    line = f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] {msg}"
    print(line, flush=True)
    with open(LOG_PATH, "a", encoding="utf-8") as fh:
        fh.write(line + "\n")


def load_state():
    if os.path.exists(STATE_PATH):
        return json.load(open(STATE_PATH, encoding="utf-8"))
    return {"done": [], "failed": {}, "deploys": 0}


def save_state(state):
    json.dump(state, open(STATE_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def update_frontmatter(slug, filename):
    path = os.path.join(POSTS_DIR, slug + ".md")
    text = open(path, encoding="utf-8").read()
    url = f"https://inteligenciaagentica.com.br/static/images/{filename}"
    new, n = re.subn(r'^image:\s*".*"$', f'image: "{url}"', text, count=1, flags=re.M)
    if n != 1:
        raise RuntimeError(f"frontmatter sem image: {slug}")
    open(path, "w", encoding="utf-8", newline="").write(new)
    log(f"   frontmatter atualizado: {slug}")


def rebuild_and_deploy(state):
    log("   build + deploy do lote...")
    b = subprocess.run(["pnpm", "run", "build"], cwd=ROOT, capture_output=True, text=True, errors="replace", shell=True)
    if b.returncode != 0:
        log(f"   BUILD FALHOU: {b.stdout[-400:]}")
        return False
    d = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "sync_deploy.py")],
                       cwd=ROOT, capture_output=True, text=True, errors="replace")
    ok = d.returncode == 0
    state["deploys"] = state.get("deploys", 0) + 1
    save_state(state)
    log(f"   deploy {'ok' if ok else 'FALHOU'}: {d.stdout.strip().splitlines()[-1] if d.stdout else ''}")
    return ok


def sleep_until_reset(exc, state):
    text = str(exc)
    m = RESET_RE.search(text)
    if m:
        secs = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + int(m.group(3))
        wait = secs + 150
        log(f"   cota esgotada; dormindo {wait // 60} min até o reset")
    else:
        wait = 900
        log(f"   erro sem prazo de reset; tentando de novo em {wait // 60} min ({text[:120]})")
    rebuild_and_deploy(state)
    time.sleep(wait)


def main():
    dry = "--dry-run" in sys.argv
    spec = json.load(open(SPEC_PATH, encoding="utf-8"))
    state = load_state()
    key = os.environ.get("OMI_API_KEY")
    if not key:
        raise SystemExit("OMI_API_KEY ausente")

    pending = [s for s in spec if not os.path.exists(os.path.join(G.STATIC_DIR, spec[s]["file"]))]
    limit = int(os.environ.get("LIMIT", "0"))
    if limit:
        pending = pending[:limit]
    log(f"lote com {len(spec)} alvos, {len(pending)} pendentes: {', '.join(pending[:6])}...")
    if dry:
        for s in pending:
            print(s, len(spec[s]["prompt"]))
        return

    since_deploy = 0
    for slug in pending:
        cfg = spec[slug]
        out = os.path.join(G.STATIC_DIR, cfg["file"])
        while True:
            try:
                img = G.generate_base(cfg["prompt"], key)
                break
            except Exception as exc:  # noqa: BLE001
                state["failed"][slug] = str(exc)[:180]
                save_state(state)
                if "429" in str(exc) or "rate_limit" in str(exc) or "402" in str(exc):
                    sleep_until_reset(exc, state)
                    since_deploy = 0
                    continue
                log(f"   {slug}: erro {str(exc)[:120]}; pulando")
                break
        else:
            continue

        try:
            G.build_cover(img, cfg, out)
        except Exception as exc:  # noqa: BLE001
            log(f"   {slug}: falha ao montar capa ({exc}); pulando")
            continue

        update_frontmatter(slug, cfg["file"])
        state["done"].append(slug)
        state["failed"].pop(slug, None)
        save_state(state)
        since_deploy += 1
        log(f"OK {slug} ({os.path.getsize(out) // 1024} KB)")

        if since_deploy >= DEPLOY_EVERY:
            rebuild_and_deploy(state)
            since_deploy = 0

    if since_deploy:
        rebuild_and_deploy(state)
    log(f"fim do lote: {len(state['done'])} capas geradas")


if __name__ == "__main__":
    main()
