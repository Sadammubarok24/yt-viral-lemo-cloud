#!/usr/bin/env python3
"""Build a gallery-grade 5x2 labeled Storyboard Contact Sheet from real Lemo-Opuscar rendered stills."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

PROJ = Path("/home/sadam/yt-viral-lemo-cloud/films/menjual-menara-eiffel")
STILLS_DIR = PROJ / "stills"
MANIFEST = json.loads((PROJ / "audio" / "voiceover_manifest.json").read_text(encoding="utf-8"))

STILL_TIMES = [
    ("01", "t_2.6.jpg", "Medium Wide + Cropped FG Right · Slow Pan"),
    ("02", "t_6.5.jpg", "Close-Up Insert + Cropped FG Left · Push-In"),
    ("03", "t_11.8.jpg", "Medium Salon + Cropped FG Left · Pan Right"),
    ("04", "t_17.0.jpg", "Medium Group (6 Dealers) + Cropped Right · Pan"),
    ("05", "t_23.2.jpg", "Caricature Portrait + Hook Shadow · Parallax"),
    ("06", "t_29.6.jpg", "Tight Two-Shot + Gaslight Crachis · Settle"),
    ("07", "t_35.2.jpg", "Dynamic Tracking Train + Cropped FG · Parallax"),
    ("08", "t_40.8.jpg", "Quiet Still Medium + Long Crachis Shadow"),
    ("09", "t_46.2.jpg", "Native Move: Double-Plate Eiffel x2 + Kick"),
    ("10", "t_50.8.jpg", "Seamless Loop Bookend -> Frame 00:00"),
]

files = [STILLS_DIR / fn for _, fn, _ in STILL_TIMES]
for f in files:
    assert f.exists(), f"Missing still: {f}"

COLS = 5
ROWS = 2
CELL_W = 360
CELL_H = 640
META_H = 128
PAD = 18
HEADER_H = 96

W = PAD + COLS * (CELL_W + PAD)
H = HEADER_H + ROWS * (CELL_H + META_H + PAD) + PAD

sheet = Image.new("RGB", (W, H), (29, 26, 22))  # #1D1A16 litho black board
draw = ImageDraw.Draw(sheet)

def load_font(size, bold=False):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    ]
    for p in candidates:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

f_title = load_font(30, bold=True)
f_sub = load_font(17, bold=False)
f_shot = load_font(16, bold=True)
f_cam = load_font(12, bold=False)
f_vo = load_font(13, bold=False)

# Header bar
draw.rectangle([0, 0, W, HEADER_H], fill=(239, 227, 195))  # #EFE3C3 cream paper
draw.line([0, HEADER_H - 3, W, HEADER_H - 3], fill=(224, 96, 44), width=5)
draw.text((24, 16), "STORYBOARD — PRIA YANG MENJUAL MENARA EIFFEL DUA KALI (PARIS, 1925)", fill=(29, 26, 22), font=f_title)
draw.text(
    (24, 58),
    f"Style: Lautrec Belle Epoque Lithograph 2D (Lemo-Opuscar)  |  Format: 9:16 YouTube Shorts (4K 60fps Master)  |  VO: {MANIFEST['total_duration_s']:.2f}s (Zero Dead-Air)",
    fill=(110, 112, 54),
    font=f_sub,
)

def wrap_text(txt, max_chars=44):
    words = txt.split()
    lines, cur = [], ""
    for w in words:
        if len(cur) + len(w) + 1 > max_chars and cur:
            lines.append(cur)
            cur = w
        else:
            cur = f"{cur} {w}".strip()
    if cur:
        lines.append(cur)
    return lines[:3]

scenes = MANIFEST["scenes"]
for idx in range(10):
    col = idx % COLS
    row = idx // COLS
    x = PAD + col * (CELL_W + PAD)
    y = HEADER_H + PAD + row * (CELL_H + META_H + PAD)

    im = Image.open(files[idx]).convert("RGB").resize((CELL_W, CELL_H), Image.Resampling.LANCZOS)
    sheet.paste(im, (x, y))
    draw.rectangle([x, y, x + CELL_W, y + CELL_H], outline=(239, 227, 195), width=2)

    # Metadata panel under each frame
    my = y + CELL_H
    draw.rectangle([x, my, x + CELL_W, my + META_H], fill=(42, 38, 33))
    sc = scenes[idx]
    num, _, cam = STILL_TIMES[idx]
    dur = sc["t1"] - sc["t0"]
    draw.text((x + 10, my + 8), f"SHOT {num}  |  {sc['t0']:.2f}s - {sc['t1']:.2f}s ({dur:.2f}s)", fill=(241, 194, 50), font=f_shot)
    draw.text((x + 10, my + 30), cam, fill=(224, 96, 44), font=f_cam)

    vo_lines = wrap_text(f"VO: \"{sc['tts_text']}\"", max_chars=46)
    for li, ln in enumerate(vo_lines):
        draw.text((x + 10, my + 52 + li * 20), ln, fill=(239, 227, 195), font=f_vo)

out_path = PROJ / "storyboard.jpg"
sheet.save(out_path, quality=92)
print(f"Saved storyboard: {out_path} ({sheet.size})")
