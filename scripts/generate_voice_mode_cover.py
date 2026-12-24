"""Capa do artigo "Voice Mode - o agente que ouve e fala".

Base gerada no OmniRoute managed (cheaperinference/nano-banana-pro) e montada
no padrao Cyber-Classicism do blog via build_cover.

Uso:
  python scripts/generate_voice_mode_cover.py [--force]
"""

import base64
import io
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
OUT = os.path.join(
    G.STATIC_DIR, "voice-mode-agente-ouve-fala-voz-padrao-20261224.jpg"
)

CFG = {
    "file": "voice-mode-agente-ouve-fala-voz-padrao-20261224.jpg",
    "prompt": (
        "Dark cyber-classicism editorial cover art, no readable text, no letters, no words, "
        "no watermark. Obsidian black background (#07070A), neon cyan (#00E5FF) and amber-gold "
        "(#DFBA6B) split rim lighting. On the left, a majestic white marble bust of Hermes with "
        "a winged helmet, head slightly turned as if listening. On the right, a monumental "
        "carved marble acoustic horn shaped like an ancient oracle's speaking trumpet, mounted "
        "on a dark marble plinth, its mouthpiece glowing cyan and its wide bell glowing "
        "amber-gold. Between the bust and the horn, concentric sound ripples are carved in "
        "relief into the air as thin luminous stone rings, half cyan and half gold, expanding "
        "outward like a voice travelling across the room. A slender bronze tuning fork stands "
        "upright beside the plinth, vibrating with a faint halo of light; a greek meander frieze "
        "runs along the base. Behind, tall marble columns of a temple hall recede into darkness. "
        "Volumetric haze, dramatic chiaroscuro, photorealistic 8k render, luxury technology "
        "editorial aesthetic."
    ),
    "kicker": "INTELIGÊNCIA AGÊNTICA  •  HERMES AGENT",
    "title1": "Falar com",
    "title2": "o Agente.",
    "subtitle": "Voice Mode: áudio do cliente, voz e canais de mensagem",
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
    res = subprocess.run(cmd, input=payload, capture_output=True, timeout=300)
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


def load_env_file(path):
    """Carrega KEY=VALUE do .env do perfil (sem shell sourcing)."""
    if not os.path.exists(path):
        return
    with open(path, encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k, v = k.strip(), v.strip().strip('"').strip("'")
            if k and k not in os.environ:
                os.environ[k] = v


def main():
    load_env_file(
        os.environ.get(
            "COVER_ENV_FILE",
            "C:/Users/jp/AppData/Local/hermes/profiles/radar-conteudo/.env",
        )
    )
    api_key = os.environ.get(KEY_ENV, "")
    if not api_key:
        raise SystemExit(f"Defina {KEY_ENV} no ambiente")
    if os.path.exists(OUT) and "--force" not in sys.argv:
        raise SystemExit(f"{OUT} ja existe; use --force para regerar")
    print(f"Gerando base ({MODEL})...", flush=True)
    img_bytes = generate_base(CFG["prompt"], api_key)
    Image.open(io.BytesIO(img_bytes)).verify()
    G.build_cover(img_bytes, CFG, OUT)
    print(f"OK: {OUT}", flush=True)


if __name__ == "__main__":
    main()
