#!/usr/bin/env python3
"""Lemo-Opuscar 1970s Cinema Audio Mixer for 'Pria yang Membelah Gunung 22 Tahun' (Dashrath Manjhi).
Combines:
  1. Zero-dead-air Indonesian Voice Over (audio/voiceover_master.wav, 46.96s)
  2. Grounded 1970s Cinema Score (warm analog French horn / brass & low cello drone swelling
     triumphantly during the 8.4s Garrett Brown summit orbit — Rocky 1976 spirit, original melody!)
  3. Material Foley locked 0ms to ascent: dusty stone footsteps, metallic hammer-on-chisel clinks
     with canyon echo, quarry rock crumble, and crisp sunrise mountain wind bed.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def warm_horn(midi_note: float, dur: float, sr: int = 48000, vel: float = 0.55, lp_fn=None) -> np.ndarray:
    """Warm 1970s analog French horn / brass swell with gentle vibrato & mellow brass harmonics."""
    n = int(round(dur * sr))
    t = np.arange(n, dtype=np.float32) / sr
    f0 = midi_to_hz(midi_note)
    vib = 1.0 + 0.004 * np.sin(2.0 * np.pi * 5.1 * t) * np.minimum(1.0, t / 0.5)
    ph = 2.0 * np.pi * np.cumsum(f0 * vib) / sr
    sig = (
        0.55 * np.sin(ph)
        + 0.38 * np.sin(2.0 * ph)
        + 0.22 * np.sin(3.0 * ph)
        + 0.11 * np.sin(4.0 * ph)
        + 0.05 * np.sin(5.0 * ph)
    )
    atk = np.minimum(1.0, t / min(0.32, dur * 0.28))
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / min(0.42, dur * 0.3)))
    out = (sig * atk * rel * vel).astype(np.float32)
    if lp_fn is not None:
        out = lp_fn(out, 1950, 2).astype(np.float32)
    return out


def stone_step(sfx, rng, vel: float = 0.35) -> np.ndarray:
    d = 0.095
    t = sfx.t_(d)
    grit = sfx.bp(sfx.noise(d), 900, 4200, 2) * np.exp(-t / 0.024)
    thud = np.sin(2.0 * np.pi * (95 + rng.random() * 25) * t) * np.exp(-t / 0.018) * 0.65
    return sfx.norm(grit * 0.85 + thud) * vel


def chisel_clink(sfx, vel: float = 0.55) -> np.ndarray:
    """Forged iron hammer striking iron chisel on sandstone + subtle canyon rock slapback echo!"""
    d = 0.55
    t = sfx.t_(d)
    ring = sum(
        a * np.sin(2.0 * np.pi * f * t) * np.exp(-t / tau)
        for f, a, tau in [(2480, 0.75, 0.09), (3820, 0.55, 0.06), (5210, 0.35, 0.04), (1180, 0.3, 0.08)]
    )
    crack = sfx.bp(sfx.noise(d), 1400, 5600, 2) * np.exp(-t / 0.015) * 0.7
    dry = sfx.norm(ring + crack) * vel
    # Canyon slapback echo at 180ms
    echo = np.zeros_like(dry)
    off = int(0.18 * sfx.SR)
    echo[off:] = sfx.lp(dry[:-off], 2200, 2) * 0.32
    return dry + echo


def write_srt(scenes: list[dict], out_srt: Path) -> None:
    def fmt(sec: float) -> str:
        ms = int(round(sec * 1000))
        h = ms // 3600000
        m = (ms % 3600000) // 60000
        s = (ms % 60000) // 1000
        rem = ms % 1000
        return f"{h:02d}:{m:02d}:{s:02d},{rem:03d}"

    blocks, idx = [], 1
    for sc in scenes:
        chunks = sc.get("sub_chunks") or [sc["tts_text"]]
        t0, t1 = float(sc["t0"]), float(sc["t1"])
        dur = max(0.5, t1 - t0)
        tot = sum(len(c) for c in chunks) or 1
        cur = t0
        for ci, ch in enumerate(chunks):
            cdur = dur * (len(ch) / tot)
            nxt = t1 if ci == len(chunks) - 1 else cur + cdur
            blocks.append(f"{idx}\n{fmt(cur)} --> {fmt(nxt)}\n{ch}\n")
            idx += 1
            cur = nxt
    out_srt.write_text("\n".join(blocks), encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--proj", required=True)
    ap.add_argument("--lemo-lib", required=True)
    args = ap.parse_args()

    proj = Path(args.proj).resolve()
    lemo_lib = Path(args.lemo_lib).resolve()
    sys.path.insert(0, str(lemo_lib / "core" / "audio"))
    import sfx  # noqa: E402

    SR = sfx.SR
    manifest = json.loads((proj / "audio" / "voiceover_manifest.json").read_text(encoding="utf-8"))
    scenes = manifest["scenes"]

    vo, vo_sr = sf.read(str(proj / "audio" / "voiceover_master.wav"), dtype="float32")
    if vo.ndim > 1:
        vo = vo.mean(axis=1)
    assert vo_sr == SR
    n_total = len(vo)
    total_dur = n_total / SR

    rng = np.random.default_rng(1976)
    music = np.zeros((n_total, 2), dtype=np.float32)
    foley = np.zeros((n_total, 2), dtype=np.float32)

    # 1. Sunrise Mountain Wind Ambience (rises subtly as hero reaches open summit!)
    t_all = np.arange(n_total, dtype=np.float32) / SR
    wind_raw = sfx.bp(sfx.brown(total_dur), 160, 620, 2)[:n_total]
    summit_open = np.clip((t_all - 32.0) / 7.0, 0.0, 1.0)
    wind_env = (0.025 + 0.035 * summit_open) * (0.85 + 0.15 * np.sin(2.0 * np.pi * 0.22 * t_all))
    music[:, 0] += wind_raw * wind_env
    music[:, 1] += np.roll(wind_raw, 1400) * wind_env

    # 2. Original 1970s Inspirational Ascent Score (D minor -> Bb -> C -> D major sunrise crest!)
    chords = [
        (0.0, 6.2, [50, 57, 62], 0.22),    # Dm — grit & determination
        (6.2, 6.0, [46, 53, 58], 0.22),    # Bb — 1959 tragedy weight
        (12.2, 5.8, [48, 55, 60], 0.24),   # C — 55 km struggle
        (18.0, 6.2, [50, 57, 62], 0.28),   # Dm — oath with hammer & chisel
        (24.2, 5.8, [46, 53, 62], 0.30),   # Bbadd9 — climbing despite mockery
        (30.0, 4.8, [48, 55, 64], 0.34),   # Csus — approaching summit
        # 8.4s CONTINUOUS SUMMIT ORBIT TRIUMPH (D major open fifths & warm brass fanfare!)
        (34.8, 5.2, [50, 57, 62, 66], 0.50),  # D major sunrise bloom!
        (40.0, 4.2, [55, 59, 62, 67], 0.46),  # G major valley panorama!
        (44.2, 2.8, [50, 57, 62], 0.32),      # D resolve into loop
    ]
    for t0, dur, notes, gain in chords:
        for ni, m in enumerate(notes):
            pan = -0.35 + (ni / max(1, len(notes) - 1)) * 0.70
            h = warm_horn(m, min(dur + 0.45, total_dur - t0), SR, vel=0.52, lp_fn=sfx.lp)
            sfx.add(music, h, t0, gain=gain * (0.85 if ni == 0 else 0.65), pan=pan)

    # Low rhythmic heartbeat/timpani pulse during the uphill ascent (0..34.8s)
    pulse_t = 0.0
    while pulse_t < 34.6:
        sfx.add(music, sfx.thump(0.55, 62), pulse_t, gain=0.14, pan=0.0)
        pulse_t += 0.62

    # 3. Material Foley locked 0ms to visual actions!
    # Dusty footsteps during climbing phases (0..15.8s and 21.2..34.6s)
    for seg_a, seg_b in [(0.15, 15.6), (21.3, 34.5)]:
        ft = seg_a
        k = 0
        while ft < seg_b:
            sfx.add(foley, stone_step(sfx, rng, 0.38), ft, gain=0.22, pan=-0.12 if k % 2 == 0 else 0.12)
            ft += 0.58 + (rng.random() - 0.5) * 0.04
            k += 1

    # Metallic hammer-on-chisel strikes during Shot 04 (15.86..21.14s) + distant echoes during montage
    for hit_t in [16.4, 17.5, 18.6, 19.7, 20.6, 25.4, 29.8]:
        sfx.add(foley, chisel_clink(sfx, 0.62), hit_t, gain=0.28, pan=0.15)

    # Subtle triumphant warm low swell hit at summit crest (34.80s)
    sfx.add(foley, sfx.thump(0.75, 58), 34.80, gain=0.28, pan=0.0)

    # 4. Broadcast Voice Mixing + Sidechain Ducking
    from scipy.ndimage import uniform_filter1d
    vo_comp = sfx.norm(sfx.compress(vo, thr=0.22, ratio=3.0, att=0.004, rel=0.09), 0.90).astype(np.float32)
    vo_env = uniform_filter1d(np.abs(vo_comp), size=int(0.08 * SR))
    duck = np.clip(1.0 - np.clip(vo_env * 6.0, 0.0, 1.0) * 0.52, 0.45, 1.0).astype(np.float32)

    vo_rms = float(np.sqrt(np.mean(vo_comp ** 2))) + 1e-6
    mu_rms = float(np.sqrt(np.mean((music * duck[:, None]) ** 2))) + 1e-6
    mu_scale = min(1.8, (vo_rms * (10.0 ** (-11.0 / 20.0))) / mu_rms)

    mix = np.zeros((n_total, 2), dtype=np.float32)
    mix[:, 0] = vo_comp * 0.92 + music[:, 0] * duck * mu_scale + foley[:, 0]
    mix[:, 1] = vo_comp * 0.92 + music[:, 1] * duck * mu_scale + foley[:, 1]

    tail_n = int(0.015 * SR)
    mix[-tail_n:, 0] *= np.linspace(1.0, 0.0, tail_n, dtype=np.float32)
    mix[-tail_n:, 1] *= np.linspace(1.0, 0.0, tail_n, dtype=np.float32)

    mix[:, 0] = sfx.limit(mix[:, 0], ceil=0.92)
    mix[:, 1] = sfx.limit(mix[:, 1], ceil=0.92)

    out_dir = proj / "out"
    out_dir.mkdir(parents=True, exist_ok=True)
    mix_path = out_dir / "mix.wav"
    sf.write(str(mix_path), mix, SR, subtype="PCM_24")

    srt_path = proj / "subtitles_id.srt"
    write_srt(scenes, srt_path)
    print(f"[mix] OK -> {mix_path} ({total_dur:.2f}s, peak={np.abs(mix).max():.3f}, rms={float(np.sqrt(np.mean(mix**2))):.3f})")


if __name__ == "__main__":
    main()
