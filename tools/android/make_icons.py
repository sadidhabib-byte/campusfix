"""Draws the CampusFix launcher icons (teal background, white "CF") into the Capacitor Android project.

Run from the repo root after `npx cap add android`:  python tools/android/make_icons.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RES = Path(__file__).resolve().parents[2] / "frontend" / "android" / "app" / "src" / "main" / "res"
TEAL = (15, 157, 138)
FONT = "C:/Windows/Fonts/arialbd.ttf"
# Launcher icon is 48 dp; the adaptive-icon foreground layer is 108 dp
DENSITY = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}


def letters(draw, size, box):
    font = ImageFont.truetype(FONT, int(size * 0.42))
    x0, y0, x1, y1 = draw.textbbox((0, 0), "CF", font=font)
    draw.text(((box - (x1 - x0)) / 2 - x0, (box - (y1 - y0)) / 2 - y0), "CF", font=font, fill="white")


for name, scale in DENSITY.items():
    folder = RES / f"mipmap-{name}"
    side = round(48 * scale)

    square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    d = ImageDraw.Draw(square)
    d.rounded_rectangle((0, 0, side - 1, side - 1), radius=side // 5, fill=TEAL)
    letters(d, side, side)
    square.save(folder / "ic_launcher.png")

    round_icon = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    d = ImageDraw.Draw(round_icon)
    d.ellipse((0, 0, side - 1, side - 1), fill=TEAL)
    letters(d, side, side)
    round_icon.save(folder / "ic_launcher_round.png")

    # Foreground for adaptive icons: letters sized to the 72 dp safe zone, background colour comes from XML
    fg_side = round(108 * scale)
    fg = Image.new("RGBA", (fg_side, fg_side), (0, 0, 0, 0))
    letters(ImageDraw.Draw(fg), round(72 * scale), fg_side)
    fg.save(folder / "ic_launcher_foreground.png")

(RES / "values" / "ic_launcher_background.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0F9D8A</color>\n</resources>\n',
    encoding="utf-8",
)
print("icons written to", RES)
