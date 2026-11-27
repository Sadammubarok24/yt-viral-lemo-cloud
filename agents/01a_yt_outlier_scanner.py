"""Layer 1: YouTube Viral Outlier Scanner (0 LLM tokens).

Uses YouTube Data API v3 (OAuth refresh token or API key) to find recent AI Shorts
whose views massively outperform their channel subscriber count:
    Outlier Score = views / max(subscribers, 1000)

Gracefully degrades to curated benchmark heuristics if YouTube credentials are not yet configured.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
from pathlib import Path
from typing import Any

import httpx

YT_API = "https://www.googleapis.com/youtube/v3"

DEFAULT_QUERIES_ID = [
    "AI terbaru shorts",
    "teknologi AI viral shorts",
    "kecerdasan buatan fakta shorts",
]
DEFAULT_QUERIES_EN = [
    "new AI tool viral shorts",
    "AI breakthrough 2026 shorts",
    "artificial intelligence mind blowing shorts",
]


def _parse_iso_duration(iso: str) -> int:
    m = re.match(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso or "")
    if not m:
        return 0
    return int(m.group(1) or 0) * 3600 + int(m.group(2) or 0) * 60 + int(m.group(3) or 0)


def _get_oauth_access_token(client: httpx.Client) -> str | None:
    cid = os.environ.get("YOUTUBE_CLIENT_ID", "").strip()
    csec = os.environ.get("YOUTUBE_CLIENT_SECRET", "").strip()
    rtok = os.environ.get("YOUTUBE_REFRESH_TOKEN", "").strip()
    if not (cid and csec and rtok):
        return None
    r = client.post(
        "https://oauth2.googleapis.com/token",
        data={
            "client_id": cid,
            "client_secret": csec,
            "refresh_token": rtok,
            "grant_type": "refresh_token",
        },
        timeout=20.0,
    )
    if r.status_code != 200:
        print(f"[outlier] OAuth refresh gagal ({r.status_code}), fallback ke API key/heuristik")
        return None
    return r.json().get("access_token")


def scan_outliers(lang: str = "id", days_back: int = 21) -> dict[str, Any]:
    api_key = os.environ.get("YOUTUBE_API_KEY", "").strip()
    queries = DEFAULT_QUERIES_ID + DEFAULT_QUERIES_EN[:1] if lang == "id" else DEFAULT_QUERIES_EN
    published_after = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=days_back)).strftime(
        "%Y-%m-%dT%H:%M:%SZ"
    )

    with httpx.Client(timeout=25.0) as client:
        access_token = _get_oauth_access_token(client)
        if not access_token and not api_key:
            return {
                "source": "fallback_blueprint",
                "note": "YouTube credentials belum diset; menggunakan benchmark outlier Shorts AI global.",
                "outliers": [],
                "winning_patterns": {
                    "optimal_duration_sec": [32, 46],
                    "top_title_structures": [
                        "AI Baru Ini [Dampak Nyata Mengejutkan] Dalam [Angka] Detik",
                        "95% Orang Belum Tahu Cara AI Ini [Manfaat Sehari-hari]",
                        "Perbandingan [Sebelum] vs [Sesudah] AI — Bedanya Bikin Kaget",
                        "Apa Jadinya Jika AI Bisa [Skenario Masa Depan]?",
                    ],
                    "high_retention_triggers": [
                        "Visual angka besar & grafik bergerak langsung di detik 0.0",
                        "Bahasa santai untuk semua kalangan tanpa istilah teknis rumit",
                        "Perbandingan sebelum vs sesudah yang jelas dalam 3 detik",
                        "Penutup seamless loop tanpa kata perpisahan",
                    ],
                },
            }

        headers = {"Authorization": f"Bearer {access_token}"} if access_token else {}
        base_params = {} if access_token else {"key": api_key}

        video_ids: list[str] = []
        seen: set[str] = set()
        for q in queries:
            params = {
                **base_params,
                "part": "snippet",
                "q": q,
                "type": "video",
                "videoDuration": "short",
                "order": "viewCount",
                "publishedAfter": published_after,
                "maxResults": 12,
            }
            if lang == "id" and "shorts" in q and "AI" in q:
                params["relevanceLanguage"] = "id"
            try:
                r = client.get(f"{YT_API}/search", params=params, headers=headers)
                if r.status_code != 200:
                    print(f"[outlier] search '{q}' HTTP {r.status_code}")
                    continue
                for item in r.json().get("items", []):
                    vid = item.get("id", {}).get("videoId")
                    if vid and vid not in seen:
                        seen.add(vid)
                        video_ids.append(vid)
            except Exception as e:
                print(f"[outlier] error query '{q}': {e}")

        if not video_ids:
            return {"source": "youtube_api_empty", "outliers": [], "winning_patterns": {}}

        # Batch fetch video stats + durations
        videos_meta: list[dict[str, Any]] = []
        channel_ids: set[str] = set()
        for i in range(0, len(video_ids), 50):
            chunk = video_ids[i : i + 50]
            r = client.get(
                f"{YT_API}/videos",
                params={**base_params, "part": "snippet,statistics,contentDetails", "id": ",".join(chunk)},
                headers=headers,
            )
            if r.status_code != 200:
                continue
            for v in r.json().get("items", []):
                dur = _parse_iso_duration(v.get("contentDetails", {}).get("duration", ""))
                if dur <= 0 or dur > 62:
                    continue
                stats = v.get("statistics", {})
                views = int(stats.get("viewCount", 0))
                if views < 15000:
                    continue
                ch_id = v.get("snippet", {}).get("channelId", "")
                if ch_id:
                    channel_ids.add(ch_id)
                videos_meta.append(
                    {
                        "video_id": v["id"],
                        "title": v.get("snippet", {}).get("title", ""),
                        "channel_id": ch_id,
                        "channel_title": v.get("snippet", {}).get("channelTitle", ""),
                        "duration_sec": dur,
                        "views": views,
                        "likes": int(stats.get("likeCount", 0)),
                        "comments": int(stats.get("commentCount", 0)),
                        "published_at": v.get("snippet", {}).get("publishedAt", ""),
                    }
                )

        # Batch fetch channel subscriber counts
        subs_map: dict[str, int] = {}
        ch_list = list(channel_ids)
        for i in range(0, len(ch_list), 50):
            r = client.get(
                f"{YT_API}/channels",
                params={**base_params, "part": "statistics", "id": ",".join(ch_list[i : i + 50])},
                headers=headers,
            )
            if r.status_code != 200:
                continue
            for c in r.json().get("items", []):
                subs_map[c["id"]] = int(c.get("statistics", {}).get("subscriberCount", 0))

        # Compute Outlier Score = views / max(subs, 1000)
        scored: list[dict[str, Any]] = []
        for v in videos_meta:
            subs = subs_map.get(v["channel_id"], 0)
            outlier_score = round(v["views"] / max(subs, 1000), 2)
            eng_rate = round(((v["likes"] + v["comments"] * 5) / max(v["views"], 1)) * 100, 2)
            scored.append(
                {
                    **v,
                    "subscribers": subs,
                    "outlier_score": outlier_score,
                    "engagement_rate_pct": eng_rate,
                }
            )

        scored.sort(key=lambda x: (x["outlier_score"], x["views"]), reverse=True)
        top10 = scored[:10]
        avg_dur = round(sum(x["duration_sec"] for x in top10) / len(top10), 1) if top10 else 38.0
        return {
            "source": "youtube_data_api_v3",
            "scanned_count": len(videos_meta),
            "avg_winning_duration_sec": avg_dur,
            "outliers": top10,
        }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--work-dir", required=True)
    ap.add_argument("--lang", default="id")
    args = ap.parse_args()
    work = Path(args.work_dir)
    work.mkdir(parents=True, exist_ok=True)
    res = scan_outliers(lang=args.lang)
    out = work / "01a_yt_outliers.json"
    out.write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[outlier] Selesai ({res.get('source')}): {len(res.get('outliers', []))} outlier ditemukan -> {out}")


if __name__ == "__main__":
    main()
