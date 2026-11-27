"""Direct Resumable Upload to YouTube Shorts via YouTube Data API v3 + Auto First Comment + Telegram Report."""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
from pathlib import Path
from typing import Any

import httpx
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.force-ssl",
]


def _build_youtube_client():
    cid = os.environ.get("YOUTUBE_CLIENT_ID", "").strip()
    csec = os.environ.get("YOUTUBE_CLIENT_SECRET", "").strip()
    rtok = os.environ.get("YOUTUBE_REFRESH_TOKEN", "").strip()
    if not (cid and csec and rtok):
        raise RuntimeError(
            "YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET / YOUTUBE_REFRESH_TOKEN belum diset di GitHub Actions Secrets."
        )
    creds = Credentials(
        token=None,
        refresh_token=rtok,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=cid,
        client_secret=csec,
        scopes=SCOPES,
    )
    creds.refresh(Request())
    return build("youtube", "v3", credentials=creds)


def _send_telegram(message: str) -> None:
    bot = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    chat = os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    if not (bot and chat):
        return
    try:
        with httpx.Client(timeout=20.0) as client:
            client.post(
                f"https://api.telegram.org/bot{bot}/sendMessage",
                json={"chat_id": chat, "text": message, "parse_mode": "HTML", "disable_web_page_preview": False},
            )
    except Exception as e:
        print(f"[telegram] gagal kirim notif: {e}")


def _append_history(history_path: Path, entry: dict[str, Any]) -> None:
    data = {"items": []}
    if history_path.exists():
        try:
            data = json.loads(history_path.read_text(encoding="utf-8"))
        except Exception:
            pass
    data.setdefault("items", []).append(entry)
    data["items"] = data["items"][-120:]
    history_path.parent.mkdir(parents=True, exist_ok=True)
    history_path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--work-dir", required=True)
    ap.add_argument("--video", required=True)
    ap.add_argument("--privacy", default="public", choices=["public", "unlisted", "private"])
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--history", default="history/published_topics.json")
    args = ap.parse_args()

    work = Path(args.work_dir)
    script_pkg = json.loads((work / "02_script_package.json").read_text(encoding="utf-8"))
    research = json.loads((work / "01_deep_viral_research.json").read_text(encoding="utf-8"))
    critic = json.loads((work / "02b_critic_report.json").read_text(encoding="utf-8")) if (work / "02b_critic_report.json").exists() else {}
    tokens = json.loads((work / "token_usage.json").read_text(encoding="utf-8")) if (work / "token_usage.json").exists() else {}

    seo = script_pkg.get("youtube_seo", {})
    title = (seo.get("title") or research.get("selected_topic") or "Tren AI Terbaru")[:95]
    if "#shorts" not in title.lower() and len(title) <= 88:
        title = f"{title} #Shorts"
    desc = seo.get("description") or research.get("why_mass_audience_cares", "")
    if "#Shorts" not in desc:
        desc = f"{desc}\n\n#Shorts #AI #Teknologi"
    tags = [str(t)[:40] for t in (seo.get("tags") or ["AI", "Shorts", "Teknologi"])[:12]]
    first_comment = (seo.get("first_comment") or "").strip()

    if args.dry_run:
        msg = (
            f"🧪 <b>DRY-RUN SELESAI (Cloud 4K 120FPS → 4K 60FPS)</b>\n"
            f"📌 <b>Judul:</b> {title}\n"
            f"🎯 <b>Arketipe:</b> {research.get('archetype')} | <b>Style:</b> {script_pkg.get('style')}\n"
            f"🔥 <b>Skor Viral:</b> {research.get('million_view_score')}/100 (Critic {critic.get('average_score', '-')}/10)\n"
            f"🪙 <b>Total Token:</b> {tokens.get('total', 0):,}\n"
            f"ℹ️ Upload dilewati karena mode dry_run=true."
        )
        print(msg)
        _send_telegram(msg)
        return

    yt = _build_youtube_client()
    body = {
        "snippet": {
            "title": title,
            "description": desc,
            "tags": tags,
            "categoryId": "28",  # Science & Technology
            "defaultLanguage": "id",
        },
        "status": {
            "privacyStatus": args.privacy,
            "selfDeclaredMadeForKids": False,
        },
    }

    media = MediaFileUpload(args.video, chunksize=8 * 1024 * 1024, resumable=True, mimetype="video/mp4")
    req = yt.videos().insert(part="snippet,status", body=body, media_body=media)
    resp = None
    while resp is None:
        status, resp = req.next_chunk()
        if status:
            print(f"[youtube] Upload progress: {int(status.progress() * 100)}%")

    video_id = resp["id"]
    actual_privacy = resp.get("status", {}).get("privacyStatus", args.privacy)
    url = f"https://youtube.com/shorts/{video_id}"
    print(f"[youtube] UPLOAD BERHASIL! URL: {url} (privacy: {actual_privacy})")

    # Auto-post First Comment (Debate Trigger)
    if first_comment and actual_privacy != "private":
        try:
            yt.commentThreads().insert(
                part="snippet",
                body={
                    "snippet": {
                        "videoId": video_id,
                        "topLevelComment": {"snippet": {"textOriginal": first_comment}},
                    }
                },
            ).execute()
            print("[youtube] First comment pemicu debat berhasil diposting!")
        except Exception as e:
            print(f"[youtube] Peringatan: gagal posting first comment: {e}")

    entry = {
        "published_at": dt.datetime.now(dt.timezone.utc).isoformat(),
        "video_id": video_id,
        "url": url,
        "topic": research.get("selected_topic", title),
        "title": title,
        "archetype": research.get("archetype", ""),
        "style": script_pkg.get("style", ""),
        "million_view_score": research.get("million_view_score", 0),
        "critic_score": critic.get("average_score", 0),
        "tokens_used": tokens.get("total", 0),
        "privacy": actual_privacy,
    }
    _append_history(Path(args.history), entry)
    (work / "upload_result.json").write_text(json.dumps(entry, ensure_ascii=False, indent=2), encoding="utf-8")

    note_priv = (
        "\n⚠️ <i>Status dikunci Private oleh Google Cloud (project belum terverifikasi audit YouTube API). Ubah ke Public 1 klik di YouTube Studio.</i>"
        if actual_privacy == "private" and args.privacy == "public"
        else ""
    )
    msg = (
        f"🚀 <b>YOUTUBE SHORTS 4K 60FPS BERHASIL TAYANG!</b>\n"
        f"📌 <b>Judul:</b> {title}\n"
        f"🔗 <b>Link:</b> {url}\n"
        f"🔒 <b>Privasi:</b> {actual_privacy}\n"
        f"🎯 <b>Arketipe:</b> {entry['archetype']} | <b>Style:</b> {entry['style']}\n"
        f"🔥 <b>Skor Viral:</b> {entry['million_view_score']}/100 (Critic {entry['critic_score']}/10)\n"
        f"🪙 <b>Total Token:</b> {entry['tokens_used']:,}{note_priv}"
    )
    _send_telegram(msg)


if __name__ == "__main__":
    main()
