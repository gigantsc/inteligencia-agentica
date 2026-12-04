from PIL import Image, ImageDraw
import os

STATIC_DIR = r"D:\DevCod\inteligencia-agentica\static\images"
os.makedirs(STATIC_DIR, exist_ok=True)

width, height = 1200, 912

# Crie a imagem base 1200x912 com o estilo Hermes Cyber-Classicism
# Fundo obsidian #07070A
im = Image.new("RGB", (width, height), (7, 7, 10))

draw = ImageDraw.Draw(im)

# Efeito de lighting split: ciano à esquerda, ouro à direita
# Linha vertical divisória no centro
for y in range(height):
    t = y / height
    # Lado esquerdo: ciano #00E5FF
    left_color = (int(0 * (1-t) + 0 * t), int(229 * (1-t) + 255 * t), int(255 * (1-t) + 0 * t))
    # Lado direito: ouro #DFBA6B
    right_color = (int(223 * (1-t) + 255 * t), int(186 * (1-t) + 186 * t), int(107 * (1-t) + 107 * t))
    draw.line([(width//2, y), (width//2, y)], fill=left_color if True else right_color)

# Desenhar colunas greco-romanas esquelétricas
# Coluna esquerda (ciano)
for i in range(6):
    x = 80 + i * 85
    for y in range(100, 750, 20):
        alpha = int(65 * (1 - abs(x - width/2) / (width/2)))
        draw.rectangle([x-10, y-8, x+10, y+8], fill=(0, 215, 255, alpha))

# Coluna direita (dourado)
for i in range(6):
    x = 1120 - i * 85
    for y in range(100, 750, 20):
        alpha = int(65 * (1 - abs(x - width/2) / (width/2)))
        draw.rectangle([x-10, y-8, x+10, y+8], fill=(223, 186, 107, alpha))

# Busto central de Hermes (elipse simplificada)
center_x, center_y = width // 2, 350
# Contorno do busto
draw.ellipse([center_x - 140, center_y - 180, center_x + 140, center_y + 60], 
              outline=(255, 255, 255, 255), width=3)

# Detalhes do capacete alado
draw.ellipse([center_x - 100, center_y - 150, center_x + 100, center_y - 70], 
              fill=(255, 255, 255, 200), outline=(200, 200, 200, 255), width=1)

# Asas aladas stylized
draw.arc([center_x - 130, center_y - 180, center_x + 130, center_y - 50], 
          start=40, end=140, fill=(255, 255, 255, 180), width=2)
draw.arc([center_x - 130, center_y - 180, center_x + 130, center_y - 50], 
          start=-140, end=-40, fill=(255, 255, 255, 180), width=2)

# Holographic inbox flutuando ao lado direito
inbox_x, inbox_y = 1000, 420
inbox_w, inbox_h = 180, 250
# Retângulo do inbox com efeito holográfico
draw.rounded_rectangle([inbox_x - 10, inbox_y - 10, inbox_x + inbox_w + 10, inbox_y + inbox_h + 10], 
                        radius=15, outline=(0, 229, 255, 255), width=3)
# Interior com "scrolls" dourados
for i in range(3):
    scroll_y = inbox_y + 30 + i * 65
    draw.rounded_rectangle([inbox_x + 25, scroll_y, inbox_x + inbox_w - 25, scroll_y + 40], 
                            radius=8, fill=(223, 186, 107, 120))

# Kicker text area - apenas indicar as cores
# Título principal
title_y = 620
draw.text([90, title_y], "INTELIGÊNCIA AGÊNTICA", fill=(0, 229, 255),)
draw.text([90, title_y + 35], "Inbox de Cron: Continue Onde Parou", fill=(255, 255, 255))
draw.text([90, title_y + 70], "Continuidade e memória em automação", fill=(215, 225, 235))

# Salvar imagem
out_path = os.path.join(STATIC_DIR, "cron-jobs-inteligentes-inbox-de-cron.jpg")
im.save(out_path, format="JPEG", quality=94)
print(f"Cover gerado: {out_path} - 1200x912px")