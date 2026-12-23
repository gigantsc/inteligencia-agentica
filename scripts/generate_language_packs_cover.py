"""Capa do artigo "Hermes em portugues - language packs".

Base gerada no OmniRoute managed (cheaperinference/nano-banana-pro) e montada
no padrao Cyber-Classicism do blog via build_cover.

Uso:
  python scripts/generate_language_packs_cover.py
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
    G.STATIC_DIR, "hermes-em-portugues-interface-language-packs-padrao-20261223.jpg"
)

CFG = {
    "file": "hermes-em-portugues-interface-language-packs-padrao-20261223.jpg",
    "prompt": (
        "Dark cyber-classicism editorial cover art, no readable text, no letters, no words, "
        "no watermark. Obsidian black background (#07070A), neon cyan (#00E5FF) and amber-gold "
        "(#DFBA6B) split rim lighting. On the left, a majestic white marble bust of Hermes with "
        "a winged helmet, calm and focused. On the right, a tall monumental carved stone stele "
        "stands on a dark marble plinth like an ancient bilingual tablet: its two faces are "
        "divided by a thin vertical luminous seam, the left half engraved with glowing cyan "
        "abstract ornamental sigils (purely geometric decor, not readable characters) and the "
        "right half engraved with matching amber-gold sigils, mirroring the same pattern in the "
        "other color. The marble hand of Hermes holds a slender golden stylus touching the seam, "
        "and a fine thread of light flows from the cyan column into the golden column, as if a "
        "wording were being carried across. Behind, tall marble columns of a library hall recede "
        "into darkness, each topped by a small cyan light; a greek meander frieze runs along the "
        "plinth. Volumetric haze, dramatic chiaroscuro, photorealistic 8k render, luxury "
        "technology editorial aesthetic."
    ),
    "kicker": "INTELIGÊNCIA AGÊNTICA  •  HERMES AGENT",
    "title1": "Hermes em",
    "title2": "Português.",
    "subtitle": "Interface, avisos e o vocabulário da sua empresa",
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
