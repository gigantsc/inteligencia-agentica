"""Gera capa 1200x912 para hermes-tabs via OmniRoute (antigravity/gemini-3.1-flash-image)."""
import base64, io, json, os, sys, urllib.request
from PIL import Image, ImageDraw, ImageFont

API_URL = "https://omi.jepierre.com.br/v1/images/generations"
MODEL = "antigravity/gemini-3.1-flash-image"
STATIC_DIR = r"D:\DevCod\inteligencia-agentica\static\images"
SHARED_DIR = r"C:\Users\Jean\OpenBot\Shared"

PROMPT = (
    "High-end editorial dark cyber-classicism artwork for a technology blog cover, "
    "no text, no letters, no words. Deep obsidian black background (#07070A), "
    "electric neon cyan (#00E5FF) and luminous amber-gold (#DFBA6B) rim lighting, "
    "majestic classical Greco-Roman white marble sculpture, fine sculpted marble texture, "
    "dramatic chiaroscuro studio lighting, subtle holographic depth, "
    "minimalist luxury tech editorial aesthetic, photorealistic 8k render. "
    "A classical marble bust of Hermes with winged helmet at center, his left hand "
    "resting on the glowing frame of a modern Chromium browser window filled with "
    "neon cyan data streams, the right hand holding a golden scroll labeled MCP. "
    "Behind him, a floating translucent browser extension icon emitting cyan pulse "
    "waves. Surrounding him, holographic WebSocket streams connecting to floating "
    "chrome browser tabs, all framed by a circular neon cyan approval shield."
)

SLUG = "hermes-tabs-navegador-real-agente-ia"
OUTPUT_FILE = f"{SLUG}.jpg"
KICKER = "INTELIGÊNCIA AGÊNTICA  •  BROWSER USE"
TITLE1 = "Hermes Tabs:"
TITLE2 = "IA no Seu Navegador Real"
SUBTITLE = "Chrome com suas sessões + extensão MV3 + relay MCP = automação visível e segura"


def generate_base(prompt: str, api_key: str) -> bytes:
    data = json.dumps({
        "model": MODEL,
        "prompt": prompt,
        "n": 1,
        "size": "1024x1024"
    }).encode()
    req = urllib.request.Request(
        API_URL,
        data=data,
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"},
        method="POST"
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        result = json.load(resp)
    img_bytes = base64.b64decode(result["data"][0]["b64_json"])
    return img_bytes


def build_cover(img_bytes: bytes, out_path: str):
    im = Image.open(io.BytesIO(img_bytes)).convert("RGB").resize((1200, 912), Image.LANCZOS)
    draw = ImageDraw.Draw(im)

    # Kicker bar
    draw.rectangle([0, 0, 1200, 52], fill=(0, 0, 0))
    kicker = "INTELIGÊNCIA AGÊNTICA  •  HERMES TABS  •  BROWSER USE"
    try:
        font_k = ImageFont.truetype("arialbd.ttf", 17)
    except Exception:
        font_k = ImageFont.load_default()
    kw, _ = draw.textbbox((0, 0), kicker, font=font_k)[2:]
    draw.text(((1200 - kw) // 2, 14), kicker, fill=(0, 229, 255), font=font_k)

    # Divider
    draw.rectangle([0, 52, 1200, 56], fill=(0, 229, 255))

    # Title
    try:
        font_t = ImageFont.truetype("arialbd.ttf", 56)
        font_t2 = ImageFont.truetype("arialbd.ttf", 56)
        font_s = ImageFont.truetype("arial.ttf", 24)
    except Exception:
        font_t = font_t2 = font_s = ImageFont.load_default()

    title1 = "Hermes Tabs:"
    title2 = "IA no Seu Navegador Real"
    sub = "Chrome com suas sessões + extensão MV3 + relay MCP = automação visível e segura"

    tw1, _ = draw.textbbox((0, 0), title1, font=font_t)[2:]
    tw2, _ = draw.textbbox((0, 0), title2, font=font_t2)[2:]
    max_tw = max(tw1, tw2)

    title_y = 620
    draw.text(((1200 - max_tw) // 2, title_y), title1, fill=(255, 255, 255), font=font_t)
    draw.text(((1200 - tw2) // 2, title_y + 62), title2, fill=(255, 255, 255), font=font_t2)

    sw, _ = draw.textbbox((0, 0), sub, font=font_s)[2:]
    draw.text(((1200 - sw) // 2, title_y + 130), sub, fill=(223, 186, 107), font=font_s)

    # Bottom bar
    draw.rectangle([0, 860, 1200, 912], fill=(0, 0, 0))
    draw.rectangle([0, 856, 1200, 860], fill=(0, 229, 255))
    draw.text((30, 872), "inteligenciaagentica.com.br", fill=(0, 229, 255), font=font_s)

    im.save(out_path, "JPEG", quality=95)
    print(f"OK: {out_path}")


def main():
    api_key = os.environ.get("OMI_API_KEY", "")
    if not api_key:
        raise SystemExit("Defina OMI_API_KEY no ambiente")
    os.makedirs(STATIC_DIR, exist_ok=True)
    os.makedirs(SHARED_DIR, exist_ok=True)
    out_path = os.path.join(STATIC_DIR, OUTPUT_FILE)
    print(f"Gerando base: {MODEL}", flush=True)
    img_bytes = generate_base(PROMPT, api_key)
    build_cover(img_bytes, out_path)
    shared = os.path.join(SHARED_DIR, OUTPUT_FILE)
    Image.open(out_path).convert("RGB").save(shared, format="JPEG", quality=94)
    print(f"Copiado para: {shared}")


if __name__ == "__main__":
    main()
