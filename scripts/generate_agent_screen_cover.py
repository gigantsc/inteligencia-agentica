"""Capa do artigo Agent Screen (tela do agente na VPS).

Base gerada no OmniRoute managed (cheaperinference/nano-banana-pro) e montada
no padrao Cyber-Classicism do blog via build_cover.

Uso:
  set -a; . /c/Users/jp/AppData/Local/hermes/profiles/radar-conteudo/.env; set +a
  python scripts/generate_agent_screen_cover.py
"""

import base64
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from PIL import Image  # noqa: E402
import generate_cover_omniroute as G  # noqa: E402

API_URL = os.environ.get(
    "COVER_API_URL",
    "https://e5185120-2368-47e9-9c04-e2f997f58c81.managed.omniroute.online/v1/images/generations",
)
MODEL = os.environ.get("COVER_IMAGE_MODEL", "cheaperinference/nano-banana-pro")
KEY_ENV = os.environ.get("COVER_KEY_ENV", "HERMES_CUSTOM_OMNIROUTE_MANAGED_API_KEY")
OUT = os.path.join(G.STATIC_DIR, "agent-screen-tela-do-agente-padrao-20261218.jpg")

CFG = {
    "file": "agent-screen-tela-do-agente-padrao-20261218.jpg",
    "prompt": (
        "Dark cyber-classicism editorial cover art, no text, no letters, no words, no watermark. "
        "Obsidian black background (#07070A), neon cyan (#00E5FF) and amber-gold (#DFBA6B) split rim lighting. "
        "A majestic white marble bust of Hermes with a winged helmet on the left, looking toward a tall "
        "floating obsidian glass display on the right; inside the display glows a miniature classical "
        "desktop made of marble columns and a tiny golden mouse cursor, framed by cyan light. "
        "A sculpted marble human hand reaches from the lower right toward a small gold control lever at the "
        "edge of the display, suggesting a handover of control. Thin fiber-optic cables and a faint "
        "holographic grid connect the bust to the screen. Volumetric haze, dramatic chiaroscuro, "
        "photorealistic 8k render, luxury technology editorial aesthetic."
    ),
    "kicker": "INTELIGÊNCIA AGÊNTICA  •  AGENT SCREEN",
    "title1": "A Tela do Agente:",
    "title2": "Ver, Assumir e Devolver",
    "subtitle": "Login, 2FA e CAPTCHA sem entregar a senha ao modelo",
}


def generate_base(prompt, api_key):
    payload = json.dumps(
        {"model": MODEL, "prompt": prompt, "n": 1, "size": "1024x1024"}
    ).encode("utf-8")
    cmd = [
        "curl", "-sS", "-w", "\nHTTP:%{http_code}", "-X", "POST", API_URL,
        "-H", f"Authorization: Bearer {api_key}",
        "-H", "Content-Type: application/json",
        "-H", "User-Agent: Mozilla/5.0",
        "--data-binary", "@-",
    ]
    res = subprocess.run(cmd, input=payload, capture_output=True, timeout=240)
    out = res.stdout.decode("utf-8", errors="replace")
    if "\nHTTP:" not in out:
        raise RuntimeError(f"Sem resposta HTTP: {out[:300]}")
    body, code = out.rsplit("\nHTTP:", 1)
    if code.strip() != "200":
        raise RuntimeError(f"HTTP {code.strip()}: {body[:300]}")
    item = json.loads(body)["data"][0]
    if item.get("b64_json"):
        return base64.b64decode(item["b64_json"])
    url = item.get("url", "")
    if url.startswith("data:"):
        return base64.b64decode(url.split(",", 1)[1])
    raise RuntimeError(f"Resposta sem imagem utilizavel: {url[:120]}")


def main():
    api_key = os.environ.get(KEY_ENV, "")
    if not api_key:
        raise SystemExit(f"Defina {KEY_ENV} no ambiente")
    if os.path.exists(OUT) and "--force" not in sys.argv:
        raise SystemExit(f"{OUT} ja existe; use --force para regerar")
    print(f"Gerando base ({MODEL})...", flush=True)
    img_bytes = generate_base(CFG["prompt"], api_key)
    Image.open(__import__("io").BytesIO(img_bytes)).verify()
    G.build_cover(img_bytes, CFG, OUT)
    print(f"OK: {OUT}", flush=True)


if __name__ == "__main__":
    main()
