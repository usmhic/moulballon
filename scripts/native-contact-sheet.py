"""Prints every screenshot below a folder as one small JPEG in base64, eight to a row."""
import base64, io, pathlib, sys
from PIL import Image

WIDTH = 270
files = sorted(pathlib.Path(sys.argv[1]).rglob("*.png"), key=lambda file: file.name)
shots = []
for file in files:
    shot = Image.open(file).convert("RGB")
    shots.append(shot.resize((WIDTH, shot.height * WIDTH // shot.width)))
    print("shot", len(shots), file.relative_to(sys.argv[1]))
rows = [shots[i : i + 8] for i in range(0, len(shots), 8)]
sheet = Image.new("RGB", (8 * (WIDTH + 8), sum(max(s.height for s in row) + 8 for row in rows)), "#888")
y = 0
for row in rows:
    for x, shot in enumerate(row):
        sheet.paste(shot, (x * (WIDTH + 8), y))
    y += max(s.height for s in row) + 8
out = io.BytesIO()
sheet.save(out, "JPEG", quality=70)
text = base64.b64encode(out.getvalue()).decode()
for i in range(0, len(text), 4000):
    print("sheet:" + text[i : i + 4000])
# TEMPORARY: the website's pictures, one by one.
for file in sorted(pathlib.Path(sys.argv[1]).rglob("phone-*.png")):
    out = io.BytesIO()
    shot = Image.open(file).convert("RGB")
    shot.resize((780, shot.height * 780 // shot.width), Image.LANCZOS).save(out, "WEBP", quality=88)
    text = base64.b64encode(out.getvalue()).decode()
    for i in range(0, len(text), 4000):
        print(f"site:{file.parent.name}/{file.name}:{text[i : i + 4000]}")
