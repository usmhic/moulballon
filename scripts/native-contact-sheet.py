"""Prints every screenshot below a folder as one JPEG in base64: phones small, tablets twice as wide."""
import base64, io, pathlib, sys
from PIL import Image

PHONE, GAP, SHEET = 270, 8, 8 * (270 + 8)
files = sorted(pathlib.Path(sys.argv[1]).rglob("*.png"), key=lambda file: file.name)
placed, x, y, tallest = [], 0, 0, 0
for number, file in enumerate(files, 1):
    print("shot", number, file.relative_to(sys.argv[1]))
    shot = Image.open(file).convert("RGB")
    width = PHONE if shot.width < 0.6 * shot.height else 2 * PHONE + GAP
    shot = shot.resize((width, shot.height * width // shot.width))
    if x + width > SHEET:
        x, y, tallest = 0, y + tallest + GAP, 0
    placed.append((shot, (x, y)))
    x, tallest = x + width + GAP, max(tallest, shot.height)
sheet = Image.new("RGB", (SHEET, y + tallest), "#888")
for shot, place in placed:
    sheet.paste(shot, place)
out = io.BytesIO()
sheet.save(out, "JPEG", quality=70)
text = base64.b64encode(out.getvalue()).decode()
for i in range(0, len(text), 4000):
    print("sheet:" + text[i : i + 4000])
