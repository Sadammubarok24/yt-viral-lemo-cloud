# YT Viral Lemo Cloud — 100% Cloud-Isolated 4K 120 FPS YouTube Shorts Automation

Otomasi produksi & publikasi **YouTube Shorts** berbasis **Lemo-Opuscar** yang **100% gratis**, **super hemat token (~10.000–12.500 token/video)**, dan berjalan **100% di Cloud Workspace (GitHub Actions Public Repo — 16 Runner Paralel)** tanpa membebani CPU/RAM/storage laptop Anda (**0 byte video disimpan di laptop**).

## Fitur Utama
- **3-Layer Deep Million-View Viral Research Engine**:
  1. **Layer 1 — YouTube Viral Outlier Scanner**: Memindai Shorts AI terbaru dan menghitung `Outlier Score = Views / Subscribers` via YouTube Data API v3 (0 token LLM).
  2. **Layer 2 — Emerging AI Trends (24–72 jam)**: Mengumpulkan sinyal dari Hacker News, GitHub Trending, Hugging Face Daily Papers, Reddit, dan ArXiv + anti-duplikat 14 hari (0 token LLM).
  3. **Layer 3 — Viral Fusion & Million-View Matrix**: Memilih 1 topik terbaik untuk **semua kalangan (Bahasa Indonesia)** dan memetakannya ke 6 arketipe jutaan views.
- **Retention Curve & Viral Critic Gate**:
  - Zero-Dead-Air Audio (`0.00s`), Frame-0 Visual Shock, Pattern Interrupt tiap 3–4 detik, Mid-Video Re-Hook, **Zero-Outro Seamless Loop**, Safe-Zone YouTube Shorts, dan Auto First Comment pemicu debat.
  - Wajib lulus skor Viral Critic `>= 8.2/10` (Hook `>= 8.5/10`) sebelum render 4K dimulai.
- **4 Parametric Lemo-Opuscar 4K 120 FPS Engines**: `dark-tech-keynote`, `data-storytelling`, `blueprint`, `sci-fi-hologram-hud`.
- **Distributed 4K 120 FPS → Native 4K 60 FPS Mastering**: Render native `2160×3840 @ 120 FPS` across **16 runner paralel** (64 vCPU / 256 GB RAM gratis), lalu di-master ke **Native 4K 60 FPS (`BT.709`, `−14 LUFS`)** untuk memicu codec **VP9/AV1 bitrate tinggi** YouTube.
- **Closed-Loop Performance Learning Mingguan**: Mempelajari performa nyata video channel Anda tiap minggu agar riset & script semakin tajam.

---

## Panduan Setup YouTube Data API v3 (100% Gratis — 5 Menit)

Ikuti langkah berikut sekali saja agar GitHub Actions bisa mengunggah Shorts langsung ke channel YouTube Anda:

### Langkah 1: Buat Project & Aktifkan YouTube Data API v3
1. Buka **[Google Cloud Console](https://console.cloud.google.com/)** dan login dengan akun Google yang terhubung ke channel YouTube Anda.
2. Klik pemilih project di pojok kiri atas → **New Project** → beri nama `yt-shorts-automation` → **Create**.
3. Di menu kiri, buka **APIs & Services → Library**.
4. Cari **`YouTube Data API v3`** → klik → tekan **Enable**.

### Langkah 2: Konfigurasi OAuth Consent Screen
1. Buka **APIs & Services → OAuth consent screen** (atau **Google Auth Platform → Branding / Audience**).
2. Pilih tipe **External** → **Create**.
3. Isi **App name** (misal `YT Shorts Lemo Automation`), **User support email**, dan **Developer contact email** → **Save and Continue**.
4. Pada bagian **Scopes**, klik **Add or Remove Scopes**, cari & centang:
   - `https://www.googleapis.com/auth/youtube.upload`
   - `https://www.googleapis.com/auth/youtube.force-ssl`
5. Pada bagian **Test users**, klik **Add Users** → masukkan alamat email Google channel YouTube Anda → **Save**.

### Langkah 3: Buat OAuth Client ID (Desktop App)
1. Buka **APIs & Services → Credentials** → klik **+ Create Credentials → OAuth client ID**.
2. Pilih **Application type: Desktop app**, beri nama `yt-local-oauth` → **Create**.
3. Klik **Download JSON** dan simpan sebagai `client_secret.json` di laptop Anda (**jangan pernah di-upload ke GitHub!**).

### Langkah 4: Ambil `YOUTUBE_REFRESH_TOKEN` (Sekali Saja di Laptop — Tanpa `pip install`!)
Jalankan 1 perintah ringan berikut di terminal laptop Anda:
```bash
python3 /home/sadam/yt-viral-lemo-cloud/scripts/setup_youtube_oauth.py ~/Downloads/client_secret*.json
```
Browser akan terbuka → login ke akun Google channel YouTube Anda → klik **Continue / Allow** → terminal akan mencetak 3 nilai:
- `YOUTUBE_CLIENT_ID`
- `YOUTUBE_CLIENT_SECRET`
- `YOUTUBE_REFRESH_TOKEN`

### Langkah 5: Masukkan ke GitHub Actions Encrypted Secrets
Buka repository GitHub Anda → **Settings → Secrets and variables → Actions → New repository secret**, lalu tambahkan:
1. `GEMINI_API_KEY` *(dari Google AI Studio — gratis)*
2. `YOUTUBE_CLIENT_ID`
3. `YOUTUBE_CLIENT_SECRET`
4. `YOUTUBE_REFRESH_TOKEN`
5. `TELEGRAM_BOT_TOKEN` *(opsional, untuk notifikasi link live)*
6. `TELEGRAM_CHAT_ID` *(opsional)*

> **Catatan tentang Privasi `public` di YouTube API:**
> Project Google Cloud yang masih dalam mode *Testing* (belum melewati *YouTube API Compliance Audit*) terkadang secara otomatis mengunci video hasil upload API ke status `private`. Jika itu terjadi, Anda tetap bisa klik 1 tombol ubah ke **Public** di YouTube Studio, atau ajukan verifikasi gratis *YouTube API Audit* di Google Cloud Console agar langsung tayang `public` otomatis.
