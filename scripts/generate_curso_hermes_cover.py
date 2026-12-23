"""Capa/OG da pagina /curso-hermes-agent/ (Curso Hermes Agent em Portugues, gratuito).

Base gerada no OmniRoute managed (cheaperinference/nano-banana-pro) e montada
no padrao Cyber-Classicism do blog via build_cover.

Uso:
  python scripts/generate_curso_hermes_cover.py            # gera se nao existir
  python scripts/generate_curso_hermes_cover.py --force    # regera

Saida: static/images/curso-hermes-agent-padrao-20261222.jpg (1200x912, RGB, JPG)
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
    G.STATIC_DIR, "curso-hermes-agent-padrao-20261222.jpg"
)

CFG = {
    "file": "curso-hermes-agent-padrao-20261222.jpg",
    "prompt": (
        "Dark cyber-classicism editorial cover art, no text, no letters, no words, no watermark, "
        "no readable characters anywhere. "
        "Obsidian black background (#07070A), electric neon cyan (#00E5FF) and amber-gold (#DFBA6B) "
        "split rim lighting. "
        "On the left, a majestic white marble bust of Hermes with a winged helmet on his head, "
        "serene and authoritative, carved in fine classical Greco-Roman style. To his right, a "
        "monumental sleek obsidian console slab of polished black marble and brushed brass stands on a "
        "dark plinth, its thin glass surface glowing with rows of abstract luminous cyan command lines "
        "drawn as pure geometric bars, dots and dashes without any legible glyphs, casting a soft cyan "
        "light onto the marble cheek of the statue. Just in front of the slab, a flat carved black "
        "marble console surface with a few lit amber keys. No vintage CRT monitor, no retro computer, "
        "no plastic: only dark marble, brass and glass. Behind them, tall fluted Greek marble columns "
        "rise into volumetric haze, their tops fading into darkness, braided with thin golden filigree "
        "and tiny cyan circuit filaments that run down the flutes like veins of light. Broken column "
        "fragments and a faint greek meander frieze on the plinth. "
        "Dramatic chiaroscuro, deep shadows, subtle holographic depth, luxury technology editorial "
        "aesthetic, photorealistic 8k render, sharp marble texture detail."
    ),
    "kicker": "INTELIGÊNCIA AGÊNTICA  •  HERMES AGENT",
    "title1": "Curso Hermes Agent",
    "title2": "em Português",
    "subtitle": "GRATUITO  •  DA INSTALAÇÃO AOS AGENTES AUTÔNOMOS",
}

MAX_BYTES = 400 * 1024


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


def otimizar(out_path):
    """Mantem JPG abaixo de 400 KB, qualidade minima 85."""
    if os.path.getsize(out_path) <= MAX_BYTES:
        return os.path.getsize(out_path)
    im = Image.open(out_path).convert("RGB")
    for q in (92, 90, 88, 86, 85):
        im.save(out_path, format="JPEG", quality=q, optimize=True)
        size = os.path.getsize(out_path)
        if size <= MAX_BYTES:
            return size
    return os.path.getsize(out_path)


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
    size = otimizar(OUT)
    final = Image.open(OUT)
    print(f"OK: {OUT} | {final.size[0]}x{final.size[1]} {final.mode} | {size // 1024} KB", flush=True)


if __name__ == "__main__":
    main()
