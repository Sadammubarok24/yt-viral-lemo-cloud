#!/usr/bin/env python3
"""Synthesize zero-dead-air Indonesian Voice Over using edge-tts + surgical silence tightening.
Uses two-step execution if needed:
  Step 1 (--synth): runs with system python3 (has edge_tts) to generate raw MP3s + word boundaries.
  Step 2 (--process): runs with Lemo .venv python (has numpy/scipy/soundfile) to tighten pauses,
                      normalize, assemble master WAV, and write exact timeline manifest.
"""
from __future__ import annotations

import argparse
import asyncio
import json
from pathlib import Path
from typing import Any


async def synth_all(lines: list[dict[str, Any]], raw_dir: Path) -> None:
    import edge_tts

    raw_dir.mkdir(parents=True, exist_ok=True)
    for item in lines:
        mp3_path = raw_dir / f"{item['id']}.mp3"
        meta_path = raw_dir / f"{item['id']}.words.json"
        last_err = None
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(
                    item["tts_text"],
                    item.get("voice", "id-ID-ArdiNeural"),
                    rate=item.get("rate", "+12%"),
                    pitch=item.get("pitch", "+0Hz"),
                )
                words = []
                with open(mp3_path, "wb") as f:
                    async for chunk in comm.stream():
                        if chunk["type"] == "audio":
                            f.write(chunk["data"])
                        elif chunk["type"] == "WordBoundary":
                            words.append({
                                "text": chunk["text"],
                                "offset_s": chunk["offset"] / 10_000_000.0,
                                "dur_s": chunk["duration"] / 10_000_000.0,
                            })
                if mp3_path.exists() and mp3_path.stat().st_size > 200:
                    meta_path.write_text(json.dumps(words, ensure_ascii=False, indent=2), encoding="utf-8")
                    last_err = None
                    print(f"[synth] OK {item['id']} ({mp3_path.stat().st_size} bytes, {len(words)} words)")
                    break
            except Exception as exc:
                last_err = exc
                await asyncio.sleep(1.0 * (attempt + 1))
        if last_err:
            raise RuntimeError(f"TTS failed on {item['id']}: {last_err}")


def _trim_and_tighten(y, sr: int, lead_pad: float, tail_pad: float, max_inner_gap: float = 0.14, keep_inner_gap: float = 0.065):
    """Trim leading/trailing silence and surgically tighten meaningless internal pauses."""
    import numpy as np

    if y.ndim > 1:
        y = y.mean(axis=1)
    y = y.astype(np.float32)
    peak = float(np.abs(y).max())
    if peak < 1e-4:
        return y

    # RMS envelope in 10ms frames
    win = max(1, int(0.010 * sr))
    n_frames = len(y) // win
    if n_frames < 2:
        return y
    rms = np.sqrt(np.mean(y[: n_frames * win].reshape(n_frames, win) ** 2, axis=1))
    thresh = max(peak * 0.018, 0.004)
    active = rms > thresh
    idx = np.where(active)[0]
    if len(idx) == 0:
        return y

    # Outer trim
    start_s = max(0, idx[0] * win - int(lead_pad * sr))
    end_s = min(len(y), (idx[-1] + 1) * win + int(tail_pad * sr))
    y = y[start_s:end_s]

    # Recompute frames for internal silence tightening
    n_frames = len(y) // win
    rms = np.sqrt(np.mean(y[: n_frames * win].reshape(n_frames, win) ** 2, axis=1))
    silent = rms <= thresh

    # Find silent runs inside the clip (skip first/last 2 frames)
    out_parts = []
    pos = 0
    i = 0
    xfade = int(0.008 * sr)
    max_gap_frames = int(round(max_inner_gap / 0.010))
    keep_half = int(round((keep_inner_gap * 0.5) * sr))

    while i < n_frames:
        if silent[i]:
            j = i
            while j < n_frames and silent[j]:
                j += 1
            if i > 1 and j < n_frames - 1 and (j - i) > max_gap_frames:
                cut_a = min(len(y), i * win + keep_half)
                cut_b = max(cut_a, j * win - keep_half)
                if cut_b > cut_a + xfade * 2:
                    seg = y[pos:cut_a].copy()
                    if out_parts and len(seg) > xfade:
                        pass
                    out_parts.append(seg)
                    pos = cut_b
            i = j
        else:
            i += 1
    out_parts.append(y[pos:])

    if len(out_parts) == 1:
        return out_parts[0]

    # Smooth 8ms crossfade join between tightened chunks
    res = out_parts[0]
    for nxt in out_parts[1:]:
        if len(res) > xfade and len(nxt) > xfade:
            w = np.linspace(0.0, 1.0, xfade, dtype=np.float32)
            mid = res[-xfade:] * (1.0 - w) + nxt[:xfade] * w
            res = np.concatenate([res[:-xfade], mid, nxt[xfade:]])
        else:
            res = np.concatenate([res, nxt])
    return res


def process_all(lines: list[dict[str, Any]], raw_dir: Path, out_dir: Path) -> None:
    import numpy as np
    import soundfile as sf
    from scipy.signal import resample_poly

    SR_TARGET = 48000
    out_dir.mkdir(parents=True, exist_ok=True)
    clean_dir = out_dir / "voice_clips"
    clean_dir.mkdir(parents=True, exist_ok=True)

    segments = []
    manifest = []
    cursor = 0.0

    for idx, item in enumerate(lines):
        mp3_path = raw_dir / f"{item['id']}.mp3"
        y, sr = sf.read(str(mp3_path), dtype="float32")
        if y.ndim > 1:
            y = y.mean(axis=1)
        if sr != SR_TARGET:
            from math import gcd
            g = gcd(SR_TARGET, sr)
            y = resample_poly(y, SR_TARGET // g, sr // g).astype(np.float32)

        raw_dur = len(y) / SR_TARGET
        lead_pad = 0.000 if idx == 0 else 0.015
        tail_pad = 0.025 if idx < len(lines) - 1 else 0.015
        y_clean = _trim_and_tighten(y, SR_TARGET, lead_pad=lead_pad, tail_pad=tail_pad, max_inner_gap=0.14, keep_inner_gap=0.065)

        # Gentle broadcast voice compression + normalize to -1.5 dBFS peak
        y_comp = np.tanh(y_clean * 1.45) / np.tanh(1.45)
        pk = float(np.abs(y_comp).max())
        if pk > 1e-4:
            y_comp = (y_comp * (0.86 / pk)).astype(np.float32)

        clip_dur = len(y_comp) / SR_TARGET
        gap_after = float(item.get("gap_after", 0.035))
        t0 = round(cursor, 3)
        t1 = round(cursor + clip_dur + gap_after, 3)
        voice_end = round(cursor + clip_dur, 3)
        cursor = t1

        clip_wav = clean_dir / f"{item['id']}.wav"
        sf.write(str(clip_wav), y_comp, SR_TARGET, subtype="PCM_24")

        gap_samples = int(round(gap_after * SR_TARGET))
        segments.append(y_comp)
        if gap_samples > 0:
            segments.append(np.zeros(gap_samples, dtype=np.float32))

        manifest.append({
            **item,
            "t0": t0,
            "voice_end": voice_end,
            "t1": t1,
            "raw_dur": round(raw_dur, 3),
            "clean_dur": round(clip_dur, 3),
            "dead_air_cut_s": round(max(0.0, raw_dur - clip_dur), 3),
            "clip_wav": str(clip_wav),
        })
        print(
            f"[process] {item['id']:12s} | {t0:6.2f}s -> {t1:6.2f}s | raw={raw_dur:.2f}s clean={clip_dur:.2f}s (cut {raw_dur - clip_dur:+.2f}s)"
        )

    master = np.concatenate(segments)
    total_dur = round(len(master) / SR_TARGET, 3)
    master_path = out_dir / "voiceover_master.wav"
    sf.write(str(master_path), master, SR_TARGET, subtype="PCM_24")

    out_manifest = {
        "total_duration_s": total_dur,
        "sample_rate": SR_TARGET,
        "voice": lines[0].get("voice", "id-ID-ArdiNeural"),
        "master_wav": str(master_path),
        "total_dead_air_removed_s": round(sum(m["dead_air_cut_s"] for m in manifest), 3),
        "scenes": manifest,
    }
    (out_dir / "voiceover_manifest.json").write_text(json.dumps(out_manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n[DONE] Voice Over Master: {master_path} | Total Duration: {total_dur:.2f}s | Dead-air trimmed: {out_manifest['total_dead_air_removed_s']:.2f}s")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dir", required=True)
    ap.add_argument("--synth", action="store_true")
    ap.add_argument("--process", action="store_true")
    args = ap.parse_args()

    proj = Path(args.dir).resolve()
    lines = json.loads((proj / "lines.json").read_text(encoding="utf-8"))
    raw_dir = proj / "audio" / "raw_tts"
    out_dir = proj / "audio"

    if args.synth:
        asyncio.run(synth_all(lines, raw_dir))
    if args.process:
        process_all(lines, raw_dir, out_dir)


if __name__ == "__main__":
    main()
