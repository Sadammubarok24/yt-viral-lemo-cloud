"""Zero-dependency one-time helper to obtain YOUTUBE_REFRESH_TOKEN for GitHub Actions Secrets.

Uses only Python 3 standard library (no pip install / no venv needed on Ubuntu 24.04!).

Usage:
    python3 /home/sadam/yt-viral-lemo-cloud/scripts/setup_youtube_oauth.py ~/Downloads/client_secret.json
"""
from __future__ import annotations

import http.server
import json
import sys
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from pathlib import Path

SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.force-ssl",
]
PORT = 8085
REDIRECT_URI = f"http://localhost:{PORT}/"


def main() -> None:
    if len(sys.argv) < 2:
        print("Pemakaian: python3 /home/sadam/yt-viral-lemo-cloud/scripts/setup_youtube_oauth.py path/ke/client_secret.json")
        sys.exit(1)

    secret_path = Path(sys.argv[1]).expanduser()
    if not secret_path.exists():
        print(f"File tidak ditemukan: {secret_path}")
        sys.exit(1)

    raw = json.loads(secret_path.read_text(encoding="utf-8"))
    cfg = raw.get("installed") or raw.get("web") or {}
    client_id = cfg.get("client_id", "").strip()
    client_secret = cfg.get("client_secret", "").strip()
    if not (client_id and client_secret):
        print("File JSON tidak valid (tidak ditemukan client_id / client_secret).")
        sys.exit(1)

    auth_params = urllib.parse.urlencode(
        {
            "client_id": client_id,
            "redirect_uri": REDIRECT_URI,
            "response_type": "code",
            "scope": " ".join(SCOPES),
            "access_type": "offline",
            "prompt": "consent",
        }
    )
    auth_url = f"https://accounts.google.com/o/oauth2/v2/auth?{auth_params}"

    result: dict[str, str] = {}

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self) -> None:
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            if "code" in qs:
                result["code"] = qs["code"][0]
                body = b"<h2>Berhasil!</h2><p>Anda bisa menutup tab browser ini dan kembali ke terminal.</p>"
            else:
                result["error"] = qs.get("error", ["unknown"])[0]
                body = f"<h2>Gagal: {result['error']}</h2>".encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, format: str, *args) -> None:
            return

    server = http.server.HTTPServer(("127.0.0.1", PORT), Handler)
    print(f"Membuka browser untuk login Google YouTube OAuth...\nJika browser tidak terbuka otomatis, buka link ini:\n{auth_url}\n")
    try:
        webbrowser.open(auth_url)
    except Exception:
        pass

    server.handle_request()
    server.server_close()

    if "code" not in result:
        print(f"Otorisasi gagal atau dibatalkan: {result.get('error', 'tidak ada kode')}")
        sys.exit(1)

    token_data = urllib.parse.urlencode(
        {
            "code": result["code"],
            "client_id": client_id,
            "client_secret": client_secret,
            "redirect_uri": REDIRECT_URI,
            "grant_type": "authorization_code",
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        "https://oauth2.googleapis.com/token",
        data=token_data,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            tokens = json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        print(f"Gagal menukar kode ke token (HTTP {e.code}): {e.read().decode('utf-8', errors='replace')}")
        sys.exit(1)

    refresh_token = tokens.get("refresh_token", "")
    if not refresh_token:
        print("Refresh token tidak dikembalikan Google. Coba cabut akses app di myaccount.google.com/permissions lalu ulangi.")
        sys.exit(1)

    print("\n" + "=" * 72)
    print("BERHASIL! Salin 3 nilai ini ke GitHub -> Settings -> Secrets -> Actions:")
    print("=" * 72)
    print(f"YOUTUBE_CLIENT_ID     = {client_id}")
    print(f"YOUTUBE_CLIENT_SECRET = {client_secret}")
    print(f"YOUTUBE_REFRESH_TOKEN = {refresh_token}")
    print("=" * 72)
    print("PENTING: JANGAN pernah commit client_secret.json atau token ke Git!")


if __name__ == "__main__":
    main()
