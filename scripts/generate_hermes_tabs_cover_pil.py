"""Gera capa 1200x912 para hermes-tabs usando Pillow (sem API)."""
import math
from PIL import Image, ImageDraw, ImageFilter, ImageFont


def create_cover():
    width, height = 1200, 912
    im = Image.new("RGB", (width, height), (7, 7, 10))
    draw = ImageDraw.Draw(im, "RGBA")

    # --- Ambient split-lighting glow ---
    glow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow)

    # Left Cyan wash
    for r in range(500, 0, -12):
        alpha = int(30 * (1 - r / 500))
        gdraw.ellipse([-120 - r, 150 - r, 420 + r, 700 + r], fill=(0, 229, 255, alpha))

    # Right Gold wash
    for r in range(500, 0, -12):
        alpha = int(30 * (1 - r / 500))
        gdraw.ellipse([780 - r, 150 - r, 1320 + r, 700 + r], fill=(223, 186, 107, alpha))

    # Bottom floor gradient
    for y in range(560, height):
        p = (y - 560) / (height - 560)
        c = int(20 * p)
        gdraw.line([(0, y), (width, y)], fill=(0, 180, 220, c))

    # --- Classical columns ---
    def draw_column(x, side_color, outline_color, width_=68):
        for fl in range(7):
            fx = x + fl * 10
            gdraw.line([(fx, 150), (fx, 800)], fill=(*side_color[:3], 60), width=2)
        gdraw.rectangle([x - 20, 128, x + width_ + 20, 158], fill=(20, 45, 60, 160), outline=outline_color, width=2)
        gdraw.rectangle([x - 25, 780, x + width_ + 25, 830], fill=(20, 45, 60, 160), outline=outline_color, width=2)

    draw_column(210, (0, 229, 255), (0, 229, 255))      # Left cyan column
    draw_column(930, (223, 186, 107), (223, 186, 107))  # Right gold column

    # Pediment arch
    gdraw.polygon([(600, 100), (190, 140), (1010, 140)], fill=(15, 18, 26, 180), outline=(100, 180, 220, 140))

    # --- Central Hermes marble bust ---
    cx, cy = 600, 440
    gdraw.ellipse([cx - 90, cy - 170, cx + 90, cy + 10], fill=(210, 215, 225, 230), outline=(0, 229, 255, 200), width=2)
    gdraw.polygon([(cx - 70, cy - 120), (cx - 170, cy - 200), (cx - 150, cy - 110), (cx - 80, cy - 90)],
                  fill=(160, 235, 255, 210), outline=(0, 229, 255, 255), width=2)
    gdraw.polygon([(cx + 70, cy - 120), (cx + 170, cy - 200), (cx + 150, cy - 110), (cx + 80, cy - 90)],
                  fill=(245, 220, 160, 210), outline=(223, 186, 107, 255), width=2)
    gdraw.polygon([(cx, cy + 10), (cx - 220, cy + 190), (cx - 180, cy + 260), (cx, cy + 240)],
                  fill=(150, 210, 235, 240), outline=(0, 229, 255, 200), width=2)
    gdraw.polygon([(cx, cy + 10), (cx + 220, cy + 190), (cx + 180, cy + 260), (cx, cy + 240)],
                  fill=(235, 205, 145, 240), outline=(223, 186, 107, 200), width=2)

    # --- Fiber-optic conduits to browser icons ---
    for off in range(-25, 35, 12):
        gdraw.line([(245, 460 + off), (cx - 130, cy + 70 + off)], fill=(0, 229, 255, 170), width=2)
        gdraw.line([(995, 460 + off), (cx + 130, cy + 70 + off)], fill=(223, 186, 107, 170), width=2)

    # --- Holographic browser tabs ---
    def draw_tab(x, y, color, outline):
        tw, th = 300, 140
        gdraw.rectangle([x, y, x + tw, y + th], fill=(10, 25, 35, 200), outline=outline, width=2)
        gdraw.rectangle([x, y, x + tw, y + 34], fill=(*outline[:3], 110))
        gdraw.line([(x, y + 72), (x + tw, y + 72)], fill=(*outline[:3], 80), width=1)
        gdraw.line([(x + 100, y + 34), (x + 100, y + th)], fill=(*outline[:3], 80), width=1)
        # Chrome-like tab badge
        gdraw.ellipse([x + 20, y + 34 + 20, x + 40, y + 34 + 40], fill=outline)

    draw_tab(120, 300, (0, 229, 255), (0, 229, 255))      # Left tab cyan
    draw_tab(780, 300, (223, 186, 107), (223, 186, 107))  # Right tab gold

    # --- MCP hub ring ---
    hy = 680
    for rr in range(70, 0, -10):
        gdraw.ellipse([cx - rr, hy - rr, cx + rr, hy + rr], outline=(0, 229, 255, 140 if rr > 30 else 210), width=2)
    gdraw.ellipse([cx - 28, hy - 28, cx + 28, hy + 28], fill=(223, 186, 107, 220), outline=(255, 255, 255, 255), width=2)
    gdraw.line([(cx, hy - 70), (cx, cy + 240)], fill=(0, 229, 255, 220), width=3)

    # --- Connection lines hub -> tabs ---
    gdraw.line([(cx - 70, hy), (120 + 300, 300 + 140 - 20)], fill=(0, 229, 255, 160), width=2)
    gdraw.line([(cx + 70, hy), (780, 300 + 140 - 20)], fill=(223, 186, 107, 160), width=2)

    # --- MCP browser icon (Chrome colored circle with H badge) ---
    bx, by = cx, 760
    gdraw.ellipse([bx - 34, by - 34, bx + 34, by + 34], fill=(223, 65, 65, 220), outline=(0, 229, 255, 255), width=3)
    gdraw.text((bx - 12, by - 12), "H", fill=(255, 255, 255))

    im.paste(glow, (0, 0), glow)

    # --- Editorial text overlay ---
    d2 = ImageDraw.Draw(im)
    try:
        fk = ImageFont.truetype("arialbd.ttf", 16)
        ft = ImageFont.truetype("arialbd.ttf", 54)
        fs = ImageFont.truetype("arial.ttf", 24)
    except Exception:
        fk = ft = fs = ImageFont.load_default()

    # Top cyan bar
    d2.rectangle([0, 0, width, 48], fill=(0, 0, 0))
    d2.line([0, 44, width, 44], fill=(0, 229, 255), width=4)
    kicker = "INTELIGÊNCIA AGÊNTICA  •  BROWSER USE"
    kw = d2.textbbox((0, 0), kicker, font=fk)[2]
    d2.text(((width - kw) // 2, 10), kicker, fill=(0, 229, 255), font=fk)

    # Title block
    title_y = 630
    t1 = "Hermes Tabs:"
    t2 = "IA no Seu Navegador Real"
    t1w = d2.textbbox((0, 0), t1, font=ft)[2]
    t2w = d2.textbbox((0, 0), t2, font=ft)[2]
    mt = max(t1w, t2w)
    d2.text(((width - mt) // 2, title_y), t1, fill=(255, 255, 255), font=ft)
    d2.text(((width - t2w) // 2, title_y + 60), t2, fill=(255, 255, 255), font=ft)

    sub = "Chrome com suas sessões + extensão MV3 + relay MCP = automação visível e segura"
    sw = d2.textbbox((0, 0), sub, font=fs)[2]
    d2.text(((width - sw) // 2, title_y + 128), sub, fill=(223, 186, 107), font=fs)

    # Bottom bar
    d2.rectangle([0, 860, width, height], fill=(0, 0, 0))
    d2.line([0, 856, width, 856], fill=(0, 229, 255), width=4)
    d2.text((30, 872), "inteligenciaagentica.com.br", fill=(0, 229, 255), font=fs)

    out_path = r"D:\DevCod\inteligencia-agentica\static\images\hermes-tabs-navegador-real-agente-ia.jpg"
    im.save(out_path, "JPEG", quality=95)
    print(f"OK: {out_path}")


if __name__ == "__main__":
    create_cover()
