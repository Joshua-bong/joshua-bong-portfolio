# Chatbot portfolio via OmniRoute

Alur: widget di `index.html` → Cloudflare Worker (`worker.js`) → OmniRoute `/v1/chat/completions`.
API key OmniRoute cuma disimpan di Worker sebagai secret, tidak pernah ke browser.

## Setup

1. **Jalankan OmniRoute dengan URL publik** (HTTPS), mis. Docker `diegosouzapw/omniroute` di VPS/Railway/Fly.
   Buka dashboard (port 20128), sambungkan provider, lalu buat API key di *Dashboard → API Keys*.
2. **Deploy Worker** (butuh akun Cloudflare gratis):
   ```bash
   cd chat-proxy
   # edit wrangler.toml: OMNIROUTE_URL, MODEL (default "auto"), ALLOWED_ORIGINS
   npx wrangler deploy
   npx wrangler secret put OMNIROUTE_KEY
   ```
3. **Aktifkan widget**: di `index.html` isi `var CHAT_ENDPOINT='https://joshua-portfolio-chat.<akun>.workers.dev';`.
   Selama kosong, tombol chat tidak muncul.

## Pengaman
- CORS cuma izinkan origin di `ALLOWED_ORIGINS` (+ localhost untuk tes).
- Maks 10 pesan terakhir, 800 karakter per pesan, `max_tokens` 400. Role `system` dari browser dibuang.
- Isi profil buat bot ada di `SYSTEM_PROMPT` di `worker.js`. Update kalau isi website berubah.
- Belum ada rate limit per IP. Kalau mulai di-spam, tambahkan Cloudflare Rate Limiting rule di route Worker.
