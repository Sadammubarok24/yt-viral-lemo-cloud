"""Prepare Lemo-Opuscar film bundle in Cloud Job 1:
1. Synthesizes voiceover via Microsoft edge-tts (zero-dead-air 0.00s trim on Beat 1!).
2. Computes exact beat timeline & SFX event list.
3. Mixes voiceover + Lemo-Opuscar procedural SFX (core/audio/sfx.py) + subtle CC0 synth bed -> mix.wav.
4. Builds self-contained build/film/ directory with index.html, lemo_short_engine.js, and spec.json.
"""
from __future__ import annotations

import argparse
import asyncio
import io
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

import numpy as np
import soundfile as sf

SR_OUT = 48000


def _decode_mp3_to_float(mp3_path: Path, sr: int = SR_OUT) -> np.ndarray:
    r = subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3_path), "-ar", str(sr), "-ac", "1", "-f", "wav", "-"],
        capture_output=True,
        check=True,
    )
    y, _ = sf.read(io.BytesIO(r.stdout), dtype="float32")
    return y


def _trim_silence(y: np.ndarray, sr: int, lead_pad: float, tail_pad: float) -> np.ndarray:
    if len(y) == 0:
        return y
    peak = float(np.abs(y).max())
    if peak < 1e-4:
        return y
    nz = np.where(np.abs(y) > peak * 0.025)[0]
    if not len(nz):
        return y
    a = max(0, int(nz[0]) - int(lead_pad * sr))
    b = min(len(y), int(nz[-1]) + int(tail_pad * sr))
    return y[a:b]


async def _synth_all(lines: list[dict[str, Any]], cache_dir: Path) -> dict[str, Path]:
    import edge_tts

    cache_dir.mkdir(parents=True, exist_ok=True)
    out_map: dict[str, Path] = {}
    for line in lines:
        mp3 = cache_dir / f"{line['id']}.mp3"
        last_err = None
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(
                    line["text"],
                    line.get("voice", "id-ID-ArdiNeural"),
                    rate=line.get("rate", "+8%"),
                    pitch=line.get("pitch", "+0Hz"),
                )
                await comm.save(str(mp3))
                if mp3.exists() and mp3.stat().st_size > 200:
                    last_err = None
                    break
            except Exception as e:
                last_err = e
                await asyncio.sleep(1.5 * (attempt + 1))
        if last_err:
            raise RuntimeError(f"edge-tts gagal pada {line['id']}: {last_err}")
        out_map[line["id"]] = mp3
    return out_map


def _subtle_bed(dur: float, sr: int = SR_OUT) -> np.ndarray:
    """Generates a gentle, royalty-free procedural low-mid pulse ambient bed."""
    n = int(round(dur * sr))
    t = np.arange(n, dtype=np.float32) / sr
    # Soft warm root chord (D minor / tech cinema feel)
    freqs = (73.42, 110.0, 146.83, 220.0)
    sig = sum(a * np.sin(2 * np.pi * f * t) for f, a in zip(freqs, (0.45, 0.25, 0.18, 0.10)))
    pulse = 0.65 + 0.35 * np.sin(2 * np.pi * 2.0 * t)  # 120 BPM subtle pulse
    fade_in = np.minimum(1.0, t / 0.25)
    fade_out = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.20))
    return (sig * pulse * fade_in * fade_out * 0.055).astype(np.float32)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--work-dir", required=True)
    ap.add_argument("--lemo-lib", required=True)
    ap.add_argument("--engines-dir", default="engines")
    ap.add_argument("--max-duration", type=float, default=0.0, help="Optional trim cap for fast test renders (seconds)")
    args = ap.parse_args()

    work = Path(args.work_dir).resolve()
    lemo_lib = Path(args.lemo_lib).resolve()
    sys.path.insert(0, str(lemo_lib / "core" / "audio"))
    import sfx  # noqa: E402 (official Lemo-Opuscar procedural SFX module)

    lines = json.loads((work / "lines.json").read_text(encoding="utf-8"))
    spec = json.loads((work / "film_spec.json").read_text(encoding="utf-8"))

    mp3_map = asyncio.run(_synth_all(lines, work / "voices_cache"))

    # Decode & trim voices: Beat 1 has 0.00s leading silence for Anti-Swipe Gate!
    voices: dict[str, np.ndarray] = {}
    scenes_timed: list[dict[str, Any]] = []
    events: list[dict[str, Any]] = []
    cursor = 0.0

    for idx, sc in enumerate(spec["scenes"]):
        bid = sc["id"]
        y = _decode_mp3_to_float(mp3_map[bid], SR_OUT)
        lead = 0.0 if idx == 0 else 0.02
        tail = 0.06 if idx < len(spec["scenes"]) - 1 else 0.04
        y = _trim_silence(y, SR_OUT, lead, tail)
        dur = max(2.2, round(len(y) / SR_OUT, 3))
        # Ensure headline passes readcheck.mjs (need = chars/15 + 1.5s)
        head_chars = len("".join(sc.get("headline", "").split()))
        sub_chars = len("".join(sc.get("subline", "").split()))
        min_read = max(head_chars / 15.0 + 1.65, sub_chars / 15.0 + 1.65, 2.2)
        beat_dur = round(max(dur + 0.12, min_read), 3)

        t0 = round(cursor, 3)
        t1 = round(cursor + beat_dur, 3)
        cursor = t1
        voices[bid] = y
        scenes_timed.append({**sc, "t0": t0, "t1": t1, "voice_dur": dur})
        events.append({"t": t0, "type": sc.get("sfx", "whoosh"), "id": bid})

        if args.max_duration > 0 and cursor >= args.max_duration:
            break

    total_dur = round(cursor, 3)
    if args.max_duration > 0 and total_dur > args.max_duration:
        total_dur = round(args.max_duration, 3)
        scenes_timed[-1]["t1"] = total_dur

    # Mix stereo 48kHz audio buffer
    buf = np.zeros((int(round((total_dur + 0.1) * SR_OUT)), 2), dtype=np.float32)
    bed = _subtle_bed(total_dur, SR_OUT)
    buf[: len(bed), 0] += bed
    buf[: len(bed), 1] += bed

    sfx_map = {
        "thump": lambda: sfx.thump(0.85, 68),
        "whoosh": lambda: sfx.whoosh(0.28, 0.65),
        "pop": lambda: sfx.pop(0.75),
        "click": lambda: sfx.click(1.0, 0.7),
        "ding": lambda: sfx.ding(0.55),
        "ignite": lambda: sfx.ignite(0.65),
    }

    for sc in scenes_timed:
        y = voices[sc["id"]]
        # Gentle compression on voice for crisp mobile playback
        y = sfx.norm(y, 0.88)
        sfx.add(buf, y, sc["t0"], gain=0.92, pan=0.0)
        cue_fn = sfx_map.get(sc.get("sfx", "whoosh"), sfx_map["whoosh"])
        sfx.add(buf, cue_fn(), sc["t0"], gain=0.28, pan=0.0)

    # Final stereo look-ahead limiting
    buf[:, 0] = sfx.limit(buf[:, 0], ceil=0.92)
    buf[:, 1] = sfx.limit(buf[:, 1], ceil=0.92)
    buf = buf[: int(round(total_dur * SR_OUT))]

    mix_path = work / "mix.wav"
    sf.write(str(mix_path), buf, SR_OUT, subtype="PCM_24")

    # Assemble Lemo-Opuscar film directory
    film_dir = work / "film"
    film_dir.mkdir(parents=True, exist_ok=True)
    engines_dir = Path(args.engines_dir).resolve()
    shutil.copy2(engines_dir / "index.html", film_dir / "index.html")
    shutil.copy2(engines_dir / "lemo_short_engine.js", film_dir / "lemo_short_engine.js")

    final_spec = {
        **spec,
        "duration": total_dur,
        "scenes": scenes_timed,
        "events": events,
    }
    (film_dir / "spec.json").write_text(json.dumps(final_spec, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[prepare] Selesai: {len(scenes_timed)} scenes | Total durasi: {total_dur}s | mix.wav: {mix_path}")


if __name__ == "__main__":
    main()
