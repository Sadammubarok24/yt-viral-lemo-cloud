"""Layer 3: Deep Viral Fusion Agent (1x Gemini JSON call, ~2,500 tokens).

Fuses:
  - Layer 1: YouTube Shorts Outlier patterns (01a_yt_outliers.json)
  - Layer 2: Fresh 24-72h AI trend candidates (01b_ai_trends.json)
  - Closed-loop channel memory (history/performance_memory.json)

Selects the #1 topic with highest Million-View Potential for broad Indonesian (or English) audiences.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from llm_client import generate_json

SYSTEM_PROMPT = """Kamu adalah Kepala Riset Konten Viral YouTube Shorts spesialis AI yang fokus menghasilkan JUTAAN VIEWS untuk SEMUA KALANGAN (pelajar, pekerja kantoran, ibu rumah tangga, kreator, hingga anak tech).

Aturan ketat:
1. Hindari jargon teknis rumit! Terjemahkan terobosan AI menjadi dampak nyata dalam kehidupan sehari-hari, waktu, uang, pekerjaan, atau masa depan manusia.
2. Pilih 1 topik dengan skor Million-View Potential tertinggi (0-100) dari kandidat yang diberikan.
3. Cocokkan topik dengan 1 dari 6 Arketipe Jutaan Views:
   - scale_escalation (evolusi/lompatan dramatis)
   - shocking_benchmark (rekor/perbandingan angka yang bikin kaget)
   - contrarian_myth (95% orang salah paham tentang X)
   - future_shock (apa yang terjadi jika AI melakukan X)
   - visual_breakdown (cara kerja AI dijelaskan secara super mudah & visual)
   - micro_hack (trik AI gratis yang langsung menghemat waktu)
4. Cocokkan dengan 1 dari 4 style animasi Lemo-Opuscar 4K:
   - dark-tech-keynote
   - data-storytelling
   - blueprint
   - sci-fi-hologram-hud
5. Keluarkan HANYA JSON valid sesuai skema yang diminta."""


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--work-dir", required=True)
    ap.add_argument("--lang", default="id")
    ap.add_argument("--style", default="auto")
    ap.add_argument("--perf-memory", default="history/performance_memory.json")
    args = ap.parse_args()

    work = Path(args.work_dir)
    outliers = json.loads((work / "01a_yt_outliers.json").read_text(encoding="utf-8"))
    trends = json.loads((work / "01b_ai_trends.json").read_text(encoding="utf-8"))
    perf = {}
    pm = Path(args.perf_memory)
    if pm.exists():
        try:
            perf = json.loads(pm.read_text(encoding="utf-8"))
        except Exception:
            pass

    compact_outliers = [
        {"title": o.get("title", "")[:80], "dur": o.get("duration_sec"), "outlier_x": o.get("outlier_score")}
        for o in outliers.get("outliers", [])[:6]
    ]
    compact_trends = [
        {"src": c.get("source"), "title": c.get("title", "")[:140], "sum": c.get("summary", "")[:180], "url": c.get("url", "")}
        for c in trends.get("candidates", [])[:6]
    ]

    lang_desc = "Bahasa Indonesia santai, mudah dipahami semua kalangan" if args.lang == "id" else "Clear, punchy English for broad global audiences"
    style_rule = (
        f"WAJIB gunakan recommended_style = '{args.style}'"
        if args.style and args.style != "auto"
        else "Pilih style terbaik dari: dark-tech-keynote, data-storytelling, blueprint, sci-fi-hologram-hud"
    )

    user_prompt = f"""Bahasa output: {lang_desc}
Aturan style: {style_rule}

[DATA OUTLIER YOUTUBE SHORTS VIRAL]
{json.dumps(compact_outliers or outliers.get("winning_patterns", {}), ensure_ascii=False)}

[KANDIDAT TREN AI TERBARU 24-72 JAM]
{json.dumps(compact_trends, ensure_ascii=False)}

[MEMORI PERFORMA CHANNEL SEBELUMNYA]
{json.dumps(perf.get("top_insights", []), ensure_ascii=False)}

Hasilkan JSON tepat dengan struktur ini:
{{
  "selected_topic": "Judul topik ringkas dan jelas",
  "archetype": "salah satu dari 6 arketipe",
  "recommended_style": "salah satu dari 4 style Lemo-Opuscar",
  "million_view_score": 88,
  "score_breakdown": {{
    "broad_mass_appeal": 23,
    "curiosity_shock": 22,
    "visual_escalation": 18,
    "emotional_debate": 13,
    "first_mover_timing": 12
  }},
  "why_mass_audience_cares": "1-2 kalimat kenapa semua kalangan akan peduli",
  "verified_facts": [
    "fakta nyata 1 dengan angka atau perbandingan konkret",
    "fakta nyata 2 yang mudah dibayangkan orang awam",
    "fakta nyata 3 sebagai klimaks/payoff"
  ],
  "visual_data_points": [
    {{"label": "label singkat", "value": 95, "unit": "%"}}
  ],
  "hook_candidates": [
    "Opsi hook 1 (kontras/kejutan, maks 12 kata)",
    "Opsi hook 2 (pertanyaan rasa penasaran, maks 12 kata)",
    "Opsi hook 3 (mitos vs fakta, maks 12 kata)"
  ],
  "source_urls": ["url sumber"],
  "target_keywords": ["keyword 1", "keyword 2", "keyword 3", "keyword 4"]
}}"""

    res = generate_json(
        prompt=user_prompt,
        system_instruction=SYSTEM_PROMPT,
        work_dir=work,
        stage="01c_viral_fusion",
        max_output_tokens=1600,
        temperature=0.6,
    )
    out = work / "01_deep_viral_research.json"
    out.write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[fusion] Topik terpilih: {res.get('selected_topic')} | Skor: {res.get('million_view_score')}/100 | Style: {res.get('recommended_style')}")


if __name__ == "__main__":
    main()
