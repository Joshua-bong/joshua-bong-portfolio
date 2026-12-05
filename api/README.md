# Chatbot portfolio via OmniRoute

Alur: widget di `index.html` → `/api/chat` (Vercel Function, `api/chat.mjs`) → OmniRoute `/v1/chat/completions`.
API key OmniRoute cuma ada di Environment Variables Vercel, tidak pernah ke browser.

## Setup
1. **Online-kan OmniRoute** dengan URL HTTPS publik (mis. Docker `diegosouzapw/omniroute` di VPS/Railway/Fly).
   Buka dashboard (port 20128), sambungkan provider AI, lalu buat API key di *Dashboard → API Keys*.
2. **Isi env di Vercel** (Project → Settings → Environment Variables):
   - `OMNIROUTE_URL` = URL OmniRoute (tanpa `/v1`)
   - `OMNIROUTE_KEY` = API key tadi
   - `OMNIROUTE_MODEL` = opsional, default `auto`
3. **Redeploy.** Tombol "Ask about me" muncul sendiri. Selama env kosong, tombol tidak tampil.

## Pengaman
- Hanya terima request dari domain website sendiri.
- Maks 10 pesan terakhir, 800 karakter per pesan, `max_tokens` 400. Role `system` dari browser dibuang.
- Isi profil buat bot ada di `SYSTEM_PROMPT` di `api/chat.mjs`. Update kalau isi website berubah.
- Belum ada rate limit per IP. Kalau mulai di-spam, aktifkan Vercel Firewall rate limit untuk `/api/chat`.
