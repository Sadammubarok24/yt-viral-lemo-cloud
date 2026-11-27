"""Weekly Closed-Loop Performance Learner (0 LLM tokens).

Fetches actual YouTube views/likes/comments of past uploaded videos via YouTube Data API v3
and updates history/performance_memory.json so Agent 1 & Agent 2 double down on winning archetypes & styles.
"""
from __future__ import annotations

import datetime as dt
import json
import os
from collections import defaultdict
from pathlib import Path

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build


def main() -> None:
    hist_path = Path("history/published_topics.json")
    mem_path = Path("history/performance_memory.json")
    if not hist_path.exists():
        print("[learn] Belum ada riwayat video.")
        return

    hist = json.loads(hist_path.read_text(encoding="utf-8"))
    items = [it for it in hist.get("items", []) if it.get("video_id")]
    if not items:
        print("[learn] Belum ada video_id yang tercatat.")
        return

    cid = os.environ.get("YOUTUBE_CLIENT_ID", "").strip()
    csec = os.environ.get("YOUTUBE_CLIENT_SECRET", "").strip()
    rtok = os.environ.get("YOUTUBE_REFRESH_TOKEN", "").strip()
    if not (cid and csec and rtok):
        print("[learn] Credentials YouTube belum diset, lewati.")
        return

    creds = Credentials(
        token=None,
        refresh_token=rtok,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=cid,
        client_secret=csec,
    )
    creds.refresh(Request())
    yt = build("youtube", "v3", credentials=creds)

    by_id = {it["video_id"]: it for it in items}
    vids = list(by_id.keys())
    stats_map = {}
    for i in range(0, len(vids), 50):
        resp = yt.videos().list(part="statistics", id=",".join(vids[i : i + 50])).execute()
        for v in resp.get("items", []):
            st = v.get("statistics", {})
            stats_map[v["id"]] = {
                "views": int(st.get("viewCount", 0)),
                "likes": int(st.get("likeCount", 0)),
                "comments": int(st.get("commentCount", 0)),
            }

    arch_views: dict[str, list[int]] = defaultdict(list)
    style_views: dict[str, list[int]] = defaultdict(list)
    ranked = []
    for vid, it in by_id.items():
        st = stats_map.get(vid, {"views": 0, "likes": 0, "comments": 0})
        arch_views[it.get("archetype", "unknown")].append(st["views"])
        style_views[it.get("style", "unknown")].append(st["views"])
        ranked.append({"title": it.get("title"), "archetype": it.get("archetype"), "style": it.get("style"), **st})

    ranked.sort(key=lambda x: x["views"], reverse=True)
    top_arch = sorted(((k, round(sum(v) / len(v), 1)) for k, v in arch_views.items()), key=lambda x: x[1], reverse=True)
    top_style = sorted(((k, round(sum(v) / len(v), 1)) for k, v in style_views.items()), key=lambda x: x[1], reverse=True)

    insights = []
    if top_arch:
        insights.append(f"Arketipe dengan rata-rata views tertinggi di channel ini: {top_arch[0][0]} ({top_arch[0][1]} views).")
    if top_style:
        insights.append(f"Style Lemo-Opuscar terkuat: {top_style[0][0]} ({top_style[0][1]} views).")
    if ranked:
        insights.append(f"Video terpopuler sejauh ini: '{ranked[0]['title']}' ({ranked[0]['views']} views, {ranked[0]['comments']} komentar).")

    memory = {
        "updated_at": dt.datetime.now(dt.timezone.utc).isoformat(),
        "videos_analyzed": len(ranked),
        "archetype_ranking": top_arch,
        "style_ranking": top_style,
        "top_videos": ranked[:5],
        "top_insights": insights,
    }
    mem_path.write_text(json.dumps(memory, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[learn] Performance memory diperbarui ({len(ranked)} video dianalisis).")


if __name__ == "__main__":
    main()
