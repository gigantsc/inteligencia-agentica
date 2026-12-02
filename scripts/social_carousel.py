"""Gera carrosséis 1080x1350 + legendas para as comparações do blog.

Uso:
    python scripts/social_carousel.py content/social/specs/vs-chatgpt.json
    python scripts/social_carousel.py --all

Cada spec gera: content/social/<slug>/slide1.png ... slide5.png,
post-instagram.txt e post-x.txt.

Requer Google Chrome (render headless) e conexão para as webfonts.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPECS_DIR = os.path.join(ROOT, "content", "social", "specs")
OUT_ROOT = os.path.join(ROOT, "content", "social")

CHROME_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]

BASE_CSS = """
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Space+Grotesk:wght@400;500;700&family=JetBrains+Mono:wght@400;700&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1350px;overflow:hidden}
body{
  background:
    radial-gradient(900px 700px at 78% 8%, rgba(0,229,255,.10), transparent 62%),
    radial-gradient(760px 620px at 8% 96%, rgba(223,186,107,.09), transparent 60%),
    #07070A;
  color:#F5F7FA;font-family:'Space Grotesk',sans-serif;
  display:flex;flex-direction:column;justify-content:space-between;
  padding:78px 72px 64px;
}
.grid{position:absolute;inset:0;background-image:
  linear-gradient(rgba(255,255,255,.028) 1px,transparent 1px),
  linear-gradient(90deg,rgba(255,255,255,.028) 1px,transparent 1px);
  background-size:90px 90px;pointer-events:none}
.top{display:flex;justify-content:space-between;align-items:center;position:relative;z-index:2}
.brand{font-family:'JetBrains Mono',monospace;font-size:19px;letter-spacing:.24em;color:#00E5FF;text-transform:uppercase}
.counter{font-family:'JetBrains Mono',monospace;font-size:17px;letter-spacing:.14em;color:rgba(245,247,250,.42)}
.mid{position:relative;z-index:2}
.kicker{font-family:'JetBrains Mono',monospace;font-size:21px;letter-spacing:.2em;color:#DFBA6B;text-transform:uppercase;margin-bottom:30px}
h1{font-family:'Syne',sans-serif;font-weight:800;font-size:92px;line-height:1.02;letter-spacing:-.03em}
.gold{color:#DFBA6B}
.cyan{color:#00E5FF}
.sub{margin-top:34px;font-size:31px;line-height:1.42;color:rgba(245,247,250,.76);max-width:860px}
.bottom{display:flex;justify-content:space-between;align-items:flex-end;position:relative;z-index:2;font-family:'JetBrains Mono',monospace;font-size:18px;color:rgba(245,247,250,.5)}
.bar{width:88px;height:6px;background:linear-gradient(90deg,#00E5FF,#DFBA6B);border-radius:3px;margin-bottom:22px}
.points{display:flex;flex-direction:column;gap:34px;margin-top:12px}
.point{display:flex;gap:26px;align-items:flex-start}
.num{font-family:'JetBrains Mono',monospace;font-size:26px;color:#00E5FF;padding-top:6px;min-width:52px}
.point h3{font-family:'Syne',sans-serif;font-weight:700;font-size:42px;line-height:1.14;letter-spacing:-.015em;margin-bottom:12px}
.point p{font-size:27px;line-height:1.42;color:rgba(245,247,250,.72)}
table{width:100%;border-collapse:collapse;margin-top:6px}
th,td{text-align:left;padding:26px 18px;border-bottom:1px solid rgba(255,255,255,.10);font-size:27px;line-height:1.34}
th{font-family:'JetBrains Mono',monospace;font-size:18px;letter-spacing:.16em;text-transform:uppercase;color:rgba(245,247,250,.45);padding-bottom:16px}
td:first-child{color:rgba(245,247,250,.62);width:46%}
td:last-child{color:#F5F7FA;font-weight:500}
th:last-child{color:#00E5FF}
.tag{display:inline-block;font-family:'JetBrains Mono',monospace;font-size:16px;letter-spacing:.12em;padding:8px 14px;border:1px solid rgba(0,229,255,.4);border-radius:999px;color:#00E5FF;margin-bottom:26px}
.card{background:linear-gradient(155deg,rgba(0,229,255,.10),rgba(223,186,107,.08));border:1px solid rgba(255,255,255,.14);border-radius:34px;padding:56px 48px}
.cta-url{font-family:'JetBrains Mono',monospace;font-size:44px;color:#00E5FF;letter-spacing:-.01em;margin-top:34px;word-break:break-all}
.quote{font-family:'Syne',sans-serif;font-weight:700;font-size:56px;line-height:1.14;letter-spacing:-.02em}
.small{font-size:27px;line-height:1.46;color:rgba(245,247,250,.7)}
"""


def chrome_path():
    for c in CHROME_CANDIDATES:
        if os.path.exists(c):
            return c
    raise SystemExit("Chrome/Edge não encontrado")


def page(body, cls=""):
    return f"""<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<style>{BASE_CSS}</style></head><body class="{cls}"><div class="grid"></div>{body}</body></html>"""


def top(label, counter):
    return (
        f'<div class="top"><div class="brand">INTELIGÊNCIA AGÊNTICA</div>'
        f'<div class="counter">{label} · {counter}</div></div>'
    )


def bottom(left, right="arraste →"):
    return f'<div class="bottom"><div>{left}</div><div>{right}</div></div>'


def slide_cover(spec, idx):
    body = (
        top("COMPARATIVO", f"{idx}/12")
        + f'<div class="mid"><div class="kicker">{spec["kicker"]}</div>'
        f'<h1>{spec["title1"]}<br><span class="gold">{spec["title2"]}</span></h1>'
        f'<div class="sub">{spec["subtitle"]}</div></div>'
        + bottom(
            '<div><div class="bar"></div>inteligenciaagentica.com.br</div>',
            f'{spec["competitor"]} · 2026',
        )
    )
    return page(body)


def slide_points(spec, idx):
    pts = "".join(
        f'<div class="point"><div class="num">0{i+1}</div><div>'
        f'<h3>{p["h"]}</h3><p>{p["p"]}</p></div></div>'
        for i, p in enumerate(spec["points"])
    )
    body = (
        top("O QUE MUDA", f"{idx}/12")
        + f'<div class="mid"><div class="kicker">{spec["points_kicker"]}</div>'
        f'<div class="points">{pts}</div></div>'
        + bottom("onde a maioria erra a comparação")
    )
    return page(body)


def slide_table(spec, idx):
    rows = "".join(
        f"<tr><td>{r[0]}</td><td>{r[1]}</td></tr>" for r in spec["rows"]
    )
    body = (
        top("LADO A LADO", f"{idx}/12")
        + f'<div class="mid"><div class="kicker">{spec["table_kicker"]}</div>'
        f'<h1 style="font-size:64px;margin-bottom:34px">{spec["table_headline"]}</h1>'
        f'<table><thead><tr><th>{spec["competitor"]}</th><th>Agente autônomo</th></tr></thead>'
        f"<tbody>{rows}</tbody></table></div>"
        + bottom("recorte do comparativo completo no blog")
    )
    return page(body)


def slide_honesty(spec, idx):
    body = (
        top("HONESTIDADE", f"{idx}/12")
        + f'<div class="mid"><div class="tag">nem tudo é vitória</div>'
        f'<div class="quote">{spec["honesty_headline"]}</div>'
        f'<div class="sub small" style="margin-top:38px">{spec["honesty_text"]}</div></div>'
        + bottom("quem compara de verdade diz onde perde")
    )
    return page(body)


def slide_cta(spec, idx):
    bullets = "".join(
        f'<div class="small" style="margin-top:16px">— {b}</div>' for b in spec["cta_bullets"]
    )
    body = (
        top("COMUNIDADE", f"{idx}/12")
        + '<div class="mid"><div class="card">'
        '<div class="kicker">não monte isso no escuro</div>'
        '<div class="quote">Comunidade<br>Inteligência Agêntica</div>'
        f"{bullets}"
        '<div class="cta-url">inteligenciaagentica.com.br</div>'
        "</div></div>"
        + bottom("encontros ao vivo semanais · link na bio", "→")
    )
    return page(body)


SLIDES = [slide_cover, slide_points, slide_table, slide_honesty, slide_cta]


def render(html, out_png):
    html_path = os.path.splitext(out_png)[0] + ".html"
    with open(html_path, "w", encoding="utf-8") as fh:
        fh.write(html)
    cmd = [
        chrome_path(),
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--force-device-scale-factor=1",
        "--window-size=1080,1350",
        "--virtual-time-budget=8000",
        f"--screenshot={out_png}",
        f"file:///{html_path.replace(os.sep, '/')}",
    ]
    subprocess.run(cmd, capture_output=True, timeout=120)
    if not os.path.exists(out_png):
        raise SystemExit(f"falhou ao renderizar {out_png}")


def caption_instagram(spec):
    tags = " ".join(spec["hashtags"])
    return f"""{spec["ig_hook"]}

{spec["ig_body"]}

O comparativo completo, com tabela de custo e o que ninguém fala, está no blog — link na bio.

{tags}
"""


def caption_x(spec):
    text = spec["x_post"]
    assert len(text) <= 280, f"post X com {len(text)} caracteres"
    return text + "\n"


def process(spec_path):
    spec = json.load(open(spec_path, encoding="utf-8"))
    out_dir = os.path.join(OUT_ROOT, spec["slug"])
    os.makedirs(out_dir, exist_ok=True)
    for i, fn in enumerate(SLIDES, start=1):
        html = fn(spec, i)
        png = os.path.join(out_dir, f"slide{i}.png")
        render(html, png)
        print(f"  {png}", flush=True)
    with open(os.path.join(out_dir, "post-instagram.txt"), "w", encoding="utf-8") as fh:
        fh.write(caption_instagram(spec))
    with open(os.path.join(out_dir, "post-x.txt"), "w", encoding="utf-8") as fh:
        fh.write(caption_x(spec))
    print(f"  legendas em {out_dir}", flush=True)


def main():
    args = sys.argv[1:]
    if not args:
        raise SystemExit("uso: python scripts/social_carousel.py <spec.json> | --all")
    specs = (
        sorted(
            os.path.join(SPECS_DIR, f)
            for f in os.listdir(SPECS_DIR)
            if f.endswith(".json")
        )
        if args[0] == "--all"
        else args
    )
    for s in specs:
        print(f"=> {os.path.basename(s)}", flush=True)
        process(s)


if __name__ == "__main__":
    main()