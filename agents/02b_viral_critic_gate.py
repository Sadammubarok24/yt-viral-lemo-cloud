"""Agent 2B: Pre-Render Viral Critic Gate (scores 5 viral metrics; max 1 targeted revision)."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from llm_client import generate_json

CRITIC_SYSTEM = """Kamu adalah Editor Ketat YouTube Shorts Jutaan Views.
Evaluasi naskah secara objektif dan kejam pada 5 metrik (skor 1.0 - 10.0):
1. anti_swipe_hook (0-3 dtk: tanpa basa-basi, langsung mengejutkan, headline <= 5 kata)
2. retention_and_loop (pattern interrupt jelas, ada re-hook, TIDAK ada kata perpisahan/outro, loop nyambung ke awal)
3. broad_mass_appeal (mudah dipahami semua kalangan tanpa jargon teknis)
4. visual_pacing (variasi visual_type bagus & data konkret)
5. youtube_seo (judul <= 60 karakter, menarik, first_comment memicu debat)

Jika rata-rata < 8.2 ATAU anti_swipe_hook < 8.5, tulis instruksi perbaikan singkat hanya untuk bagian yang lemah.
Keluarkan HANYA JSON valid."""

FIX_SYSTEM = """Kamu adalah Penulis Naskah YouTube Shorts Viral. Perbaiki HANYA bagian yang dikritik oleh editor tanpa mengubah struktur JSON. Pertahankan durasi 6-7 beat, bahasa sederhana semua kalangan, zero-outro seamless loop, dan judul <= 58 karakter. Keluarkan HANYA JSON lengkap yang sudah diperbaiki."""


def _deterministic_check(pkg: dict) -> list[str]:
    issues: list[str] = []
    beats = pkg.get("beats", [])
    if len(beats) < 5:
        issues.append("Jumlah beat terlalu sedikit (minimal 5-7 beat).")
    if beats:
        first_vo = (beats[0].get("voiceover") or "").lower()
        for banned in ("halo ", "hai ", "di video kali ini", "selamat datang"):
            if banned in first_vo:
                issues.append(f"Beat 1 mengandung sapaan lemah '{banned.strip()}' — wajib hapus!")
        last_vo = (beats[-1].get("voiceover") or "").lower()
        for banned in ("jangan lupa like", "subscribe", "sekian video", "terima kasih sudah menonton"):
            if banned in last_vo:
                issues.append(f"Beat terakhir mengandung outro terlarang '{banned}' — ganti jadi seamless loop!")
    title = (pkg.get("youtube_seo", {}).get("title") or "").strip()
    if len(title) > 65:
        issues.append(f"Judul terlalu panjang ({len(title)} char, wajib <= 60 char).")
    return issues


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--work-dir", required=True)
    args = ap.parse_args()

    work = Path(args.work_dir)
    pkg_path = work / "02_script_package.json"
    pkg = json.loads(pkg_path.read_text(encoding="utf-8"))
    det_issues = _deterministic_check(pkg)

    eval_prompt = f"""Evaluasi paket naskah YouTube Shorts ini:
{json.dumps(pkg, ensure_ascii=False)}

Temuan aturan otomatis: {json.dumps(det_issues, ensure_ascii=False)}

Keluarkan JSON:
{{
  "scores": {{
    "anti_swipe_hook": 8.5,
    "retention_and_loop": 8.5,
    "broad_mass_appeal": 8.5,
    "visual_pacing": 8.5,
    "youtube_seo": 8.5
  }},
  "average_score": 8.5,
  "passed": true,
  "targeted_fix_notes": ["hanya diisi jika perlu perbaikan"]
}}"""

    review = generate_json(
        prompt=eval_prompt,
        system_instruction=CRITIC_SYSTEM,
        work_dir=work,
        stage="02b_viral_critic",
        max_output_tokens=700,
        temperature=0.2,
    )
    scores = review.get("scores", {})
    vals = [float(v) for v in scores.values() if isinstance(v, (int, float))]
    avg = round(sum(vals) / len(vals), 2) if vals else 8.0
    hook_score = float(scores.get("anti_swipe_hook", avg))
    passed = avg >= 8.2 and hook_score >= 8.5 and not det_issues
    review["average_score"] = avg
    review["passed"] = passed

    if not passed:
        notes = det_issues + review.get("targeted_fix_notes", [])
        print(f"[critic] Skor awal {avg}/10 (Hook {hook_score}) -> jalankan 1x targeted fix...")
        fix_prompt = f"""Perbaiki paket JSON YouTube Shorts berikut berdasarkan catatan ini:
CATATAN PERBAIKAN: {json.dumps(notes, ensure_ascii=False)}

JSON ASLI:
{json.dumps(pkg, ensure_ascii=False)}

Keluarkan JSON utuh yang sudah diperbaiki dengan struktur identik."""
        fixed = generate_json(
            prompt=fix_prompt,
            system_instruction=FIX_SYSTEM,
            work_dir=work,
            stage="02b_targeted_fix",
            max_output_tokens=2200,
            temperature=0.6,
        )
        if fixed.get("beats"):
            pkg_path.write_text(json.dumps(fixed, ensure_ascii=False, indent=2), encoding="utf-8")
            review["fixed_once"] = True
            print("[critic] Targeted fix diterapkan ke 02_script_package.json")
    else:
        print(f"[critic] LULUS langsung! Rata-rata {avg}/10 (Hook {hook_score}/10)")

    (work / "02b_critic_report.json").write_text(json.dumps(review, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
