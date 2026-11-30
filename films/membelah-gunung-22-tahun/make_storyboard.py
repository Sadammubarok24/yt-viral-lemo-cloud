#!/usr/bin/env python3
"""Build a 3x3 labeled Storyboard Contact Sheet for 'Membelah Gunung 22 Tahun' (1970s 35mm 3D Sunrise)."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

PROJ = Path("/home/sadam/yt-viral-lemo-cloud/films/membelah-gunung-22-tahun")
STILLS_DIR = PROJ / "stills"
MANIFEST = json.loads((PROJ / "audio" / "voiceover_manifest.json").read_text(encoding="utf-8"))

STILLS = [
    ("01", "t_1.8.jpg", "Low Steadicam Behind Ascent · Side Sun #F0A060"),
    ("02", "t_6.8.jpg", "Low Steadicam Gorge Climb · Long Shadows"),
    ("03", "t_13.2.jpg", "Tight Low Steadicam Steps · Pink Clouds #E6B2AE"),
    ("04", "t_18.5.jpg", "3/4 Front-Side Strike · Warm Lit Body & Face"),
    ("05", "t_24.0.jpg", "Low Steadicam Rear Ascent · Upper Gorge"),
    ("06", "t_31.2.jpg", "Approaching Summit Crest · Golden Haze"),
    ("07", "t_37.6.jpg", "ORBIT FASE 1 (Continuous) · Lit 3/4 Face Reveal"),
    ("08", "t_41.8.jpg", "ORBIT FASE 2 (Rise + Pull-Back) · Valley Below"),
    ("09", "t_45.8.jpg", "Grand Sunrise Vista · Golden -> Blue-Violet Haze"),
]

files = [STILLS_DIR / fn for _, fn, _ in STILLS]
for f in files:
    assert f.exists(), f"Missing still: {f}"

COLS, ROWS = 3, 3
CELL_W, CELL_H = 420, 746
META_H = 128
PAD = 18
HEADER_H = 104

W = PAD + COLS * (CELL_W + PAD)
H = HEADER_H + ROWS * (CELL_H + META_H + PAD) + PAD

sheet = Image.new("RGB", (W, H), (22, 27, 36))  # cool 1970s shadow slate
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

f_title = load_font(23, bold=True)
f_sub = load_font(15, bold=False)
f_shot = load_font(16, bold=True)
f_cam = load_font(13, bold=False)
f_vo = load_font(13, bold=False)

draw.rectangle([0, 0, W, HEADER_H], fill=(30, 38, 52))
draw.line([0, HEADER_H - 3, W, HEADER_H - 3], fill=(240, 160, 96), width=4)
draw.text((24, 16), "STORYBOARD 3D — PRIA YANG MEMBELAH GUNUNG 22 TAHUN (DASHRATH MANJHI, 1960-1982)", fill=(246, 236, 220), font=f_title)
draw.text(
    (24, 60),
    f"Style: 1970s 35mm Realism 3D Sunrise (Lemo-Opuscar / Three.js)  |  Rocky (1976) Steadicam Ascent -> 8.4s Orbit  |  VO: {MANIFEST['total_duration_s']:.2f}s",
    fill=(230, 178, 174),
    font=f_sub,
)

def wrap_text(txt, max_chars=52):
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
for idx in range(9):
    col = idx % COLS
    row = idx // COLS
    x = PAD + col * (CELL_W + PAD)
    y = HEADER_H + PAD + row * (CELL_H + META_H + PAD)

    im = Image.open(files[idx]).convert("RGB").resize((CELL_W, CELL_H), Image.Resampling.LANCZOS)
    sheet.paste(im, (x, y))
    draw.rectangle([x, y, x + CELL_W, y + CELL_H], outline=(127, 163, 207), width=2)

    my = y + CELL_H
    draw.rectangle([x, my, x + CELL_W, my + META_H], fill=(32, 38, 49))
    sc = scenes[idx]
    num, _, cam = STILLS[idx]
    dur = sc["t1"] - sc["t0"]
    draw.text((x + 10, my + 8), f"SHOT {num}  |  {sc['t0']:.2f}s - {sc['t1']:.2f}s ({dur:.2f}s)", fill=(240, 160, 96), font=f_shot)
    draw.text((x + 10, my + 31), cam, fill=(127, 163, 207), font=f_cam)

    vo_lines = wrap_text(f"VO: \"{sc['tts_text']}\"", max_chars=54)
    for li, ln in enumerate(vo_lines):
        draw.text((x + 10, my + 54 + li * 21), ln, fill=(244, 236, 224), font=f_vo)

out_path = PROJ / "storyboard.jpg"
sheet.save(out_path, quality=92)
print(f"Saved 3D storyboard: {out_path} ({sheet.size})")
