#!/usr/bin/env python3
"""Lemo-Opuscar Audio Mixer for 'Pria yang Menjual Menara Eiffel Dua Kali' (1925).
Combines:
  1. Zero-dead-air Indonesian Voice Over (audio/voiceover_master.wav, 52.45s)
  2. Original procedural Belle Epoque Parisian Cabaret/Heist score (118 BPM: upright pizzicato bass,
     dry musette accordion/harmonium stabs, brushed cabaret snare) with deliberate quiet drop at Shot 08
  3. Material Foley locked 0ms to timeline (stamp thuds, newspaper rustle, franc coin ding,
     steam locomotive chug & hiss, Parisian gendarme whistle)
Outputs:
  - out/mix.wav (48 kHz 24-bit stereo, ready for Lemo-Opuscar mux.sh -14 LUFS two-pass mastering)
  - subtitles_id.srt (clean SRT companion)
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


def pizz_bass(midi_note: float, dur: float, sr: int = 48000, vel: float = 0.8) -> np.ndarray:
    """Warm upright pizzicato bass with 2nd & 3rd harmonics so it speaks clearly on mobile speakers."""
    n = int(round(dur * sr))
    t = np.arange(n, dtype=np.float32) / sr
    f0 = midi_to_hz(midi_note)
    # Slight pitch settle on pluck attack
    f_inst = f0 * (1.0 + 0.014 * np.exp(-t / 0.018))
    phase = 2.0 * np.pi * np.cumsum(f_inst) / sr
    sig = (
        0.55 * np.sin(phase)
        + 0.34 * np.sin(2.0 * phase) * np.exp(-t / 0.24)
        + 0.18 * np.sin(3.0 * phase) * np.exp(-t / 0.14)
        + 0.08 * np.sin(4.0 * phase) * np.exp(-t / 0.08)
    )
    atk = np.minimum(1.0, t / 0.006)
    dec = np.exp(-t / max(0.18, dur * 0.65))
    return (sig * atk * dec * vel).astype(np.float32)


def musette_stab(midi_notes: list[int], dur: float, sr: int = 48000, vel: float = 0.35, bp_fn=None) -> np.ndarray:
    """Dry Parisian Belle Epoque accordion / musette reed chord stab (2 slightly detuned reeds)."""
    n = int(round(dur * sr))
    t = np.arange(n, dtype=np.float32) / sr
    sig = np.zeros(n, dtype=np.float32)
    for m in midi_notes:
        f = midi_to_hz(m)
        for detune in (-0.0035, 0.0035):
            fd = f * (1.0 + detune)
            # Reedy odd+even harmonic blend
            ph = 2.0 * np.pi * fd * t
            sig += (0.50 * np.sin(ph) + 0.28 * np.sin(2 * ph) + 0.18 * np.sin(3 * ph) + 0.10 * np.sin(5 * ph))
    sig /= max(1, len(midi_notes) * 2)
    atk = np.minimum(1.0, t / 0.015)
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.06))
    out = sig * atk * rel * vel
    if bp_fn is not None:
        out = bp_fn(out, 320, 3200, 2).astype(np.float32)
    return out


def brush_hit(dur: float, sr: int = 48000, rng=None, accent: bool = False, bp_fn=None) -> np.ndarray:
    n = int(round(dur * sr))
    t = np.arange(n, dtype=np.float32) / sr
    w = rng.standard_normal(n).astype(np.float32)
    w = bp_fn(w, 2200, 9500, 2).astype(np.float32)
    env = np.minimum(1.0, t / 0.004) * np.exp(-t / (0.065 if accent else 0.032))
    return (w * env * (0.28 if accent else 0.14)).astype(np.float32)


def paper_rustle(sfx, dur: float = 0.28, vel: float = 0.55) -> np.ndarray:
    t = sfx.t_(dur)
    w = sfx.bp(sfx.noise(dur), 1400, 6200, 2)
    mod = 0.5 + 0.5 * np.sin(2.0 * np.pi * 17.0 * t)
    env = np.sin(np.pi * t / dur) ** 1.4
    return sfx.norm(w * mod * env) * vel


def train_chug(sfx, dur: float = 4.6, vel: float = 0.32) -> np.ndarray:
    """Rhythmic 1920s steam locomotive chug + escaping steam hiss."""
    sr = sfx.SR
    n = int(round(dur * sr))
    out = np.zeros(n, dtype=np.float32)
    step_s = 0.21
    t_cur = 0.0
    k = 0
    while t_cur < dur - 0.15:
        d = 0.14
        w = sfx.bp(sfx.noise(d), 750 if k % 2 == 0 else 1150, 3400, 2)
        env = np.exp(-sfx.t_(d) / 0.042) * np.minimum(1.0, sfx.t_(d) / 0.008)
        ch = sfx.norm(w * env) * (1.0 if k % 4 == 0 else 0.62)
        s = int(t_cur * sr)
        e = min(n, s + len(ch))
        out[s:e] += ch[: e - s]
        t_cur += step_s
        k += 1
    # Distant steam hiss tail
    hiss_d = min(1.2, dur)
    hiss = sfx.norm(sfx.bp(sfx.noise(hiss_d), 2400, 6800, 2) * np.sin(np.pi * sfx.t_(hiss_d) / hiss_d)) * 0.45
    out[: len(hiss)] += hiss
    return sfx.norm(out) * vel


def gendarme_whistle(sfx, dur: float = 0.42, vel: float = 0.45) -> np.ndarray:
    """Classic Parisian police pea-whistle trill (~2.75 kHz FM trill)."""
    t = sfx.t_(dur)
    f = 2740.0 + 185.0 * np.sin(2.0 * np.pi * 34.0 * t)
    ph = 2.0 * np.pi * np.cumsum(f) / sfx.SR
    sig = 0.72 * np.sin(ph) + 0.22 * np.sin(2.0 * ph) + 0.18 * sfx.bp(sfx.noise(dur), 2200, 4600, 2)
    env = np.minimum(1.0, t / 0.02) * np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.05))
    return sfx.norm(sig * env) * vel


def write_srt(scenes: list[dict], out_srt: Path) -> None:
    def fmt(sec: float) -> str:
        ms = int(round(sec * 1000))
        h = ms // 3600000
        m = (ms % 3600000) // 60000
        s = (ms % 60000) // 1000
        rem = ms % 1000
        return f"{h:02d}:{m:02d}:{s:02d},{rem:03d}"

    blocks = []
    idx = 1
    for sc in scenes:
        chunks = sc.get("sub_chunks") or [sc["tts_text"]]
        t0, t1 = float(sc["t0"]), float(sc["t1"])
        dur = max(0.5, t1 - t0)
        total_chars = sum(len(c) for c in chunks) or 1
        cur = t0
        for ci, ch in enumerate(chunks):
            cdur = dur * (len(ch) / total_chars)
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
    total_dur = float(manifest["total_duration_s"])

    vo, vo_sr = sf.read(str(proj / "audio" / "voiceover_master.wav"), dtype="float32")
    if vo.ndim > 1:
        vo = vo.mean(axis=1)
    assert vo_sr == SR, f"Expected {SR}Hz voiceover, got {vo_sr}Hz"

    n_total = len(vo)
    total_dur = n_total / SR

    # 1. Build Original Belle Epoque Parisian Heist Score (118 BPM)
    music = np.zeros((n_total, 2), dtype=np.float32)
    rng = np.random.default_rng(1925)
    bpm = 118.0
    beat_s = 60.0 / bpm

    # Am -> F -> Dm -> E7 Parisian sneaky cabaret progression (MIDI notes, keeping bass >= MIDI 45)
    prog = [
        (45, [57, 60, 64]),  # Am
        (48, [57, 60, 64]),  # Am/C
        (53, [57, 60, 65]),  # F
        (50, [57, 62, 65]),  # Dm
        (52, [56, 59, 64]),  # E7
        (47, [56, 59, 62]),  # E7/B
        (45, [57, 60, 64]),  # Am
        (52, [56, 59, 64]),  # E7 turnaround
    ]

    # Quiet silence zone: Shot 08 (37.93s -> 43.52s) — Poisson too ashamed to report!
    s08 = next(s for s in scenes if s["id"] == "s08_malu")
    s09 = next(s for s in scenes if s["id"] == "s09_duakali")
    quiet_a, quiet_b = float(s08["t0"]), float(s08["t1"])

    beat_idx = 0
    while beat_idx * beat_s < total_dur:
        bt = beat_idx * beat_s
        in_quiet = (quiet_a <= bt < quiet_b - 0.15)
        bar_step = (beat_idx // 2) % len(prog)
        bass_m, chord_m = prog[bar_step]

        if not in_quiet:
            # Sneaky pizzicato upright bass on downbeats & 3rd beats
            note_m = bass_m if beat_idx % 2 == 0 else bass_m + 7
            pb = pizz_bass(note_m, beat_s * 0.85, SR, vel=0.52 if beat_idx % 2 == 0 else 0.36)
            sfx.add(music, pb, bt, gain=0.22, pan=-0.12)

            # Dry musette accordion off-beat stabs (classic Montmartre bounce)
            if beat_idx % 2 == 1:
                st = musette_stab(chord_m, beat_s * 0.45, SR, vel=0.38, bp_fn=sfx.bp)
                sfx.add(music, st, bt, gain=0.17, pan=0.22)

            # Brushed cabaret snare
            br = brush_hit(0.11, SR, rng=rng, accent=(beat_idx % 2 == 1), bp_fn=sfx.bp)
            sfx.add(music, br, bt, gain=0.18, pan=-0.18)

            # Extra heist urgency double-time tick in Shot 09 (Climax!)
            if bt >= float(s09["t0"]) and bt < float(s09["t1"]):
                br2 = brush_hit(0.08, SR, rng=rng, accent=False, bp_fn=sfx.bp)
                sfx.add(music, br2, bt + beat_s * 0.5, gain=0.16, pan=0.20)
        else:
            # Quiet Shot 08: ONLY sparse clockwork tick-tock so the silence hits hard!
            if beat_idx % 2 == 0:
                tk = sfx.click(pitch=1.25 if (beat_idx // 2) % 2 == 0 else 0.95, v=0.38)
                sfx.add(music, tk, bt, gain=0.14, pan=0.15)

        beat_idx += 1

    # Subtle warm Parisian room tone bed (very gentle, prevents digital vacuum)
    room = sfx.lp(sfx.brown(total_dur), 320, 2) * 0.015
    music[: len(room), 0] += room[: len(music)]
    music[: len(room), 1] += room[: len(music)]

    # 2. Material Foley locked 0ms to visual cues
    foley = np.zeros((n_total, 2), dtype=np.float32)
    sc_map = {s["id"]: s for s in scenes}

    # Shot 01: Hook stamp slam at 0.32s ("DIJUAL x2")
    sfx.add(foley, sfx.thump(0.85, 68), 0.00, gain=0.26, pan=0.0)
    sfx.add(foley, sfx.clack(0.95, 0.75), 0.34, gain=0.24, pan=-0.15)
    sfx.add(foley, sfx.thump(0.75, 82), 0.34, gain=0.24, pan=-0.15)

    # Shot 02: Crisp newspaper rustle
    t2 = sc_map["s02_koran"]["t0"]
    sfx.add(foley, paper_rustle(sfx, 0.32, 0.65), t2 + 0.04, gain=0.30, pan=0.18)

    # Shot 03: Forged wax seal stamp slam
    t3 = sc_map["s03_rencana"]["t0"]
    sfx.add(foley, paper_rustle(sfx, 0.22, 0.45), t3, gain=0.22, pan=-0.1)
    sfx.add(foley, sfx.thump(0.90, 74), t3 + 0.78, gain=0.30, pan=0.05)

    # Shot 04: Secret table whisper sweep
    t4 = sc_map["s04_bisikan"]["t0"]
    sfx.add(foley, sfx.whoosh(0.26, 0.55), t4, gain=0.22, pan=0.0)

    # Shot 05: Fishing hook drop pop ("Poisson = Ikan")
    t5 = sc_map["s05_poisson"]["t0"]
    sfx.add(foley, sfx.pop(0.75), t5 + 0.70, gain=0.24, pan=-0.2)

    # Shot 06: Gold franc coin gleam ding!
    t6 = sc_map["s06_suap"]["t0"]
    sfx.add(foley, sfx.ding(0.65), t6 + 2.05, gain=0.24, pan=-0.08)

    # Shot 07: Steam locomotive chug & hiss racing to Vienna!
    t7 = sc_map["s07_kabur"]["t0"]
    sfx.add(foley, train_chug(sfx, 4.6, 0.42), t7 + 0.10, gain=0.26, pan=0.12)

    # Shot 08: Soft paper droop (quiet beat)
    t8 = sc_map["s08_malu"]["t0"]
    sfx.add(foley, paper_rustle(sfx, 0.26, 0.40), t8 + 0.08, gain=0.20, pan=0.10)

    # Shot 09: Double-plate litho slam (x2!) + Parisian gendarme whistle!
    t9 = sc_map["s09_duakali"]["t0"]
    sfx.add(foley, sfx.thump(0.95, 65), t9 + 0.02, gain=0.34, pan=-0.2)
    sfx.add(foley, sfx.thump(0.95, 76), t9 + 0.16, gain=0.34, pan=0.2)
    sfx.add(foley, gendarme_whistle(sfx, 0.40, 0.55), t9 + 2.65, gain=0.24, pan=0.25)

    # Shot 10: Subtle seamless loop plate sweep
    t10 = sc_map["s10_loop"]["t0"]
    sfx.add(foley, sfx.whoosh(0.24, 0.48), t10, gain=0.20, pan=0.0)

    # 3. Voice processing & intelligent sidechain ducking (voice ~10 dB above music)
    vo_comp = sfx.norm(sfx.compress(vo, thr=0.22, ratio=3.0, att=0.004, rel=0.09), 0.90).astype(np.float32)

    # Smooth voice activity envelope for music ducking (~7 dB duck under voice)
    from scipy.ndimage import uniform_filter1d
    vo_env = uniform_filter1d(np.abs(vo_comp), size=int(0.08 * SR))
    duck = np.clip(1.0 - np.clip(vo_env * 6.5, 0.0, 1.0) * 0.55, 0.42, 1.0).astype(np.float32)

    # Measure RMS balance so voice sits cleanly ~10-12 dB above music bed
    vo_rms = float(np.sqrt(np.mean(vo_comp ** 2))) + 1e-6
    mu_rms = float(np.sqrt(np.mean((music * duck[:, None]) ** 2))) + 1e-6
    target_mu_rms = vo_rms * (10.0 ** (-11.5 / 20.0))  # -11.5 dB below voice
    mu_scale = min(1.8, target_mu_rms / mu_rms)

    mix = np.zeros((n_total, 2), dtype=np.float32)
    mix[:, 0] = vo_comp * 0.92 + music[:, 0] * duck * mu_scale + foley[:, 0]
    mix[:, 1] = vo_comp * 0.92 + music[:, 1] * duck * mu_scale + foley[:, 1]

    # Seamless loop micro-fade (10ms at 0.00s? No, voice starts crisp; 12ms tail safety fade only at end)
    tail_n = int(0.012 * SR)
    mix[-tail_n:, 0] *= np.linspace(1.0, 0.0, tail_n, dtype=np.float32)
    mix[-tail_n:, 1] *= np.linspace(1.0, 0.0, tail_n, dtype=np.float32)

    # Look-ahead limiter
    mix[:, 0] = sfx.limit(mix[:, 0], ceil=0.92)
    mix[:, 1] = sfx.limit(mix[:, 1], ceil=0.92)

    out_dir = proj / "out"
    out_dir.mkdir(parents=True, exist_ok=True)
    mix_path = out_dir / "mix.wav"
    sf.write(str(mix_path), mix, SR, subtype="PCM_24")

    # Also write SRT companion
    srt_path = proj / "subtitles_id.srt"
    write_srt(scenes, srt_path)

    mix_rms = float(np.sqrt(np.mean(mix ** 2)))
    print(f"[mix] OK -> {mix_path} ({total_dur:.2f}s, peak={np.abs(mix).max():.3f}, rms={mix_rms:.3f}, music_scale={mu_scale:.2f})")
    print(f"[srt] OK -> {srt_path}")


if __name__ == "__main__":
    main()
