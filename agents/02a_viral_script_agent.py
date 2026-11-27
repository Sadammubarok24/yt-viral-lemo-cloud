"""Agent 2A: Viral YouTube Shorts Scriptwriter, Retention Curve & SEO Engineer (~3,000 tokens)."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from llm_client import generate_json

SYSTEM_PROMPT = """Kamu adalah Penulis Naskah YouTube Shorts Viral kelas dunia yang menargetkan Viewed vs Swiped Away >= 85% dan Average Percentage Viewed >= 110% untuk audiens SEMUA KALANGAN.

ATURAN WAJIB RETENTION CURVE:
1. Durasi target: 32 sampai 45 detik (6 sampai 8 beat pendek, masing-masing 4-6 detik).
2. BEAT 1 (0-3 detik — Anti-Swipe Gate):
   - DILARANG menyapa ("Halo guys", "Pernah nggak sih", "Di video kali ini").
   - Langsung lontarkan klaim mengejutkan / pertanyaan penasaran yang dimengerti semua kalangan.
   - Teks layar (headline) MAKSIMAL 4-5 kata pendek & tegas!
3. BEAT 2 (Open Loop): Validasi hook + buka misteri utama yang jawabannya muncul di beat akhir.
4. BEAT 3-6 (High-Density Value + Pattern Interrupt): Setiap beat wajib mengganti jenis visual (hero_stat, bar_chart, vs_compare, pipeline_flow, timeline_scale, checklist_card, hud_alert) + sisipkan 1 Re-Hook di tengah ("Tapi tunggu, bagian paling gilanya...").
5. BEAT TERAKHIR (Zero-Outro Seamless Loop):
   - DILARANG KERAS mengucapkan "Sekian", "Terima kasih", "Jangan lupa like dan subscribe"!
   - Akhiri pada puncak payoff + kalimat jembatan pendek yang secara alami menyambung kembali ke kalimat pertama di Beat 1 agar penonton menonton ulang (seamless loop)!
6. Gaya bahasa: Mengalir seperti bercerita ke teman, sangat mudah dimengerti orang awam, tanpa jargon teknis berat.
7. SEO YouTube Shorts:
   - Judul <= 58 karakter, memancing klik tapi jujur (non-clickbait kosong) + keyword utama.
   - Deskripsi ringkas kaya keyword alami + 3 hashtag (#Shorts + 2 tag AI relevan).
   - First Comment otomatis: 1 pertanyaan debat A vs B yang super mudah dijawab di kolom komentar.
8. Keluarkan HANYA JSON valid."""


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--work-dir", required=True)
    ap.add_argument("--lang", default="id")
    args = ap.parse_args()

    work = Path(args.work_dir)
    brief = json.loads((work / "01_deep_viral_research.json").read_text(encoding="utf-8"))

    lang_note = (
        "Bahasa Indonesia natural, percakapan modern yang hangat, jelas untuk pelajar, pekerja, hingga orang tua (hindari istilah Inggris rumit tanpa penjelasan singkat)."
        if args.lang == "id"
        else "Crisp, conversational English understandable by everyone from teens to non-tech adults."
    )

    prompt = f"""Bahasa: {lang_note}

[HASIL RISET VIRAL]
{json.dumps(brief, ensure_ascii=False)}

Susun paket naskah & SEO YouTube Shorts lengkap dalam format JSON tepat seperti ini:
{{
  "topic": "{brief.get('selected_topic', '')}",
  "style": "{brief.get('recommended_style', 'dark-tech-keynote')}",
  "archetype": "{brief.get('archetype', 'shocking_benchmark')}",
  "seamless_loop_bridge": "Jelaskan singkat bagaimana kalimat beat terakhir menyambung ke beat 1",
  "beats": [
    {{
      "id": "b1",
      "role": "hook",
      "voiceover": "Kalimat narasi 10-16 kata yang langsung memukul rasa penasaran",
      "headline": "TEKS BESAR 3-5 KATA",
      "subline": "Keterangan pendek maks 7 kata",
      "visual_type": "hero_stat | bar_chart | vs_compare | pipeline_flow | timeline_scale | checklist_card | hud_alert",
      "visual_data": {{
        "big_number": "10x",
        "label": "Lebih Cepat",
        "items": [
          {{"label": "Cara Lama", "value": 20}},
          {{"label": "AI Baru", "value": 96}}
        ]
      }},
      "sfx": "thump | whoosh | pop | click | ding | ignite"
    }}
  ],
  "youtube_seo": {{
    "title": "Judul <= 58 karakter yang bikin penasaran + keyword #Shorts",
    "description": "2-3 kalimat ringkasan kaya keyword + fakta singkat + 3 hashtag (#Shorts #AI #Teknologi)",
    "tags": ["ai terbaru", "teknologi ai", "shorts indonesia", "fakta ai", "kecerdasan buatan"],
    "first_comment": "Pertanyaan singkat A vs B pemicu debat komentar"
  }}
}}

Pastikan jumlah beats antara 6 sampai 7 beat (total 90-130 kata narasi untuk durasi ~36-46 detik). Setiap beat wajib punya visual_type yang bervariasi agar terjadi Pattern Interrupt tiap 4-6 detik!"""

    res = generate_json(
        prompt=prompt,
        system_instruction=SYSTEM_PROMPT,
        work_dir=work,
        stage="02a_viral_script",
        max_output_tokens=2200,
        temperature=0.72,
    )
    out = work / "02_script_package.json"
    out.write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[script] Judul: {res.get('youtube_seo', {}).get('title')} | Beats: {len(res.get('beats', []))}")


if __name__ == "__main__":
    main()
