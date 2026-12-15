#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460): o guarda-roupa do
ARA 625, com os valores reais da demo (14 arquivos, 200,2 MiB, 1 sem
regra, 1 conflito). A etiqueta viva balança no cabideiro durante o GIF."""
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
FONTE = "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"
FONTE_B = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
W, H = 820, 460
PRATELEIRAS = [("Documentos", 3, "550,0 KiB"), ("Financeiro", 2, "150,0 KiB"),
               ("Imagens", 2, "3,5 MiB"), ("Instaladores", 2, "120,0 MiB"),
               ("Vídeo", 1, "70,0 MiB"), ("Sem prateleira", 1, "1,2 KiB")]
PECAS = ["#d9a05b", "#8fbc94", "#93a8c4", "#d98c7a", "#b39ddb", "#c9b458"]
ETIQUETAS = ["Financeiro", "Arquivo morto", "Documentos", "Mídia", "E-books"]


def fonte(tamanho, bold=False):
    return ImageFont.truetype(FONTE_B if bold else FONTE, tamanho)


def cena(t):
    """t em [0,1]: fase do balanço das etiquetas."""
    img = Image.new("RGB", (W, H), "#e8dcc4")
    d = ImageDraw.Draw(img)
    d.rectangle([0, 400, W, H], fill="#d9c8a6")
    d.text((36, 28), "ARA 625 · Organizador Pro", font=fonte(31, True), fill="#4a3018")
    d.text((36, 68), "guarda-roupa de regras vivas — 14 arquivos · 200,2 MiB · 1 sem regra · 1 conflito",
           font=fonte(16), fill="#7a5c40")
    # armário
    d.rounded_rectangle([36, 104, 560, 438], 10, fill="#7d512c", outline="#54331a", width=7)
    d.rectangle([28, 92, 568, 110], fill="#54331a")
    for i, (nome, conta, tamanho) in enumerate(PRATELEIRAS):
        y = 122 + i * 52
        d.rectangle([54, y + 38, 542, y + 46], fill="#8a5a33")  # tábua
        d.text((60, y + 4), nome, font=fonte(16, True), fill="#f7ecd2")
        d.text((536, y + 4), f"{conta} · {tamanho}", font=fonte(14), fill="#f0dcba", anchor="ra")
        for j in range(conta):
            x = 250 + j * 62
            d.rounded_rectangle([x, y + 12, x + 54, y + 38], 4,
                                fill=PECAS[(i + j) % len(PECAS)], outline="#5d3c1e")
    # cabideiro com etiquetas vivas
    d.rounded_rectangle([584, 104, 788, 438], 10, fill="#5d3c1e", outline="#54331a", width=5)
    d.text((686, 128), "Etiquetas vivas", font=fonte(18, True), fill="#f7ecd2", anchor="mm")
    d.line([604, 152, 768, 152], fill="#c8ccd2", width=5)
    for i, nome in enumerate(ETIQUETAS):
        balanco = int(math.sin(t * 2 * math.pi + i * 0.9) * 7)
        cy = 176 + i * 42
        d.line([686, 152 + i * 6, 686 + balanco, cy], fill="#c9ab7c", width=2)
        cor = "#b8b0a4" if nome == "E-books" else "#fdf6e3"
        d.rounded_rectangle([686 + balanco - 62, cy, 686 + balanco + 62, cy + 32], 4,
                            fill=cor, outline="#c9ab7c", width=2)
        d.text((686 + balanco, cy + 16), nome, font=fonte(14, True), fill="#3a2812", anchor="mm")
    d.text((686, 392), "nada se move\nsem --aplicar", font=fonte(15), fill="#f0dcba", anchor="mm", align="center")
    return img


def main():
    assets = RAIZ / "assets"
    assets.mkdir(exist_ok=True)
    cena(0.3).save(assets / "print.png")
    quadros = [cena(i / 12) for i in range(12)]
    quadros[0].save(assets / "demo.gif", save_all=True, append_images=quadros[1:],
                    duration=130, loop=0)
    print("assets gerados: print.png, demo.gif (12 quadros)")


if __name__ == "__main__":
    main()
