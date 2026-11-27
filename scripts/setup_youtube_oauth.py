"""One-time local helper to obtain YOUTUBE_REFRESH_TOKEN for GitHub Actions Secrets.

Usage (on your laptop after downloading client_secret.json from Google Cloud Console):
    python3 scripts/setup_youtube_oauth.py client_secret.json
"""
from __future__ import annotations

import json
import sys
from pathlib import Path
from google_auth_oauthlib.flow import InstalledAppFlow

SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.force-ssl",
]


def main() -> None:
    if len(sys.argv) < 2:
        print("Pemakaian: python3 scripts/setup_youtube_oauth.py path/ke/client_secret.json")
        sys.exit(1)
    secret_path = Path(sys.argv[1])
    if not secret_path.exists():
        print(f"File tidak ditemukan: {secret_path}")
        sys.exit(1)

    raw = json.loads(secret_path.read_text(encoding="utf-8"))
    cfg = raw.get("installed") or raw.get("web") or {}

    flow = InstalledAppFlow.from_client_secrets_file(str(secret_path), SCOPES)
    creds = flow.run_local_server(port=8085, prompt="consent", access_type="offline")

    print("\n" + "=" * 68)
    print("BERHASIL! Salin 3 nilai berikut ke GitHub Repo -> Settings -> Secrets -> Actions:")
    print("=" * 68)
    print(f"YOUTUBE_CLIENT_ID     = {cfg.get('client_id', '')}")
    print(f"YOUTUBE_CLIENT_SECRET = {cfg.get('client_secret', '')}")
    print(f"YOUTUBE_REFRESH_TOKEN = {creds.refresh_token}")
    print("=" * 68)
    print("PENTING: JANGAN pernah commit client_secret.json atau token ke Git!")


if __name__ == "__main__":
    main()
