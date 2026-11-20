# Shopee Open Platform v2 — Sandbox

Integrasi ini khusus **sandbox**. Tidak memakai host produksi, tidak melakukan
API write ke Shopee, dan tidak mengajukan Go-Live.

## Arsitektur

- Website HTML tetap statis.
- Vercel Function: `api/shopee/callback.js` → `/api/shopee/callback`
- Database: Neon Postgres (`shopee_tokens`)
- Token disimpan terenkripsi AES-256-GCM memakai `node:crypto`.
- Refresh token dilakukan internal oleh `lib/token-store.js` saat access token
  mendekati kedaluwarsa. Tidak ada endpoint refresh publik.

## Endpoint Shopee yang dipakai

Sandbox host:

```text
https://openplatform.sandbox.test-stable.shopee.sg
```

| Fungsi | Path | Sign base string |
|---|---|---|
| Authorization | `/api/v2/shop/auth_partner` | `${partner_id}${path}${timestamp}` |
| Tukar kode | `/api/v2/auth/token/get` | `${partner_id}${path}${timestamp}` |
| Refresh token | `/api/v2/auth/access_token/get` | `${partner_id}${path}${timestamp}` |

Signature: HMAC-SHA256, lowercase hexadecimal, timestamp Unix seconds.
Kode otorisasi sekali pakai dan berlaku 10 menit.

Redirect callback:

```text
https://ginmargin.web.id/api/shopee/callback
```

Domain ini cocok dengan Test Redirect URL Domain `https://ginmargin.web.id/`
karena Shopee memvalidasi domain, bukan path penuh.

Host yang diizinkan oleh validasi lokal:

```text
ginmargin.web.id
test.ginmargin.web.id
```

Untuk menguji branch `test`, gunakan
`https://test.ginmargin.web.id/api/shopee/callback` **dan** daftarkan domain
`test.ginmargin.web.id` di Shopee Console → Test Redirect URL Domain. Shopee
membandingkan domain secara persis, jadi mengubah env var saja tidak cukup.

## Environment variables

Salin `.env.example` menjadi `.env.local`, lalu isi sendiri:

```text
SHOPEE_ENV=sandbox
SHOPEE_PARTNER_ID=...
SHOPEE_PARTNER_KEY=...
SHOPEE_REDIRECT_URL=https://ginmargin.web.id/api/shopee/callback
DATABASE_URL=postgresql://...
TOKEN_ENCRYPTION_KEY=...
```

`TOKEN_ENCRYPTION_KEY` adalah base64 dari 32 byte acak. Buat lokal:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Salin hasilnya langsung ke `.env.local` dan Vercel. Jangan tempel di chat, log,
issue, atau commit.

`.env`, `.env.local`, `.env.*.local`, `.shopee-auth-url.txt`, dan `node_modules/`
sudah masuk `.gitignore`.

## Setup Neon

1. Buat project/branch Neon khusus Sandbox/Preview.
2. Salin connection string ke `DATABASE_URL` di `.env.local`.
3. Jalankan migrasi lewat Neon SQL editor dengan isi
   `db/migrations/001_shopee_tokens.sql`, atau:

   ```powershell
   npm run db:migrate
   ```

Migrasi membuat tabel `shopee_tokens` dengan ciphertext, IV, auth tag, waktu
kedaluwarsa access token, dan waktu kedaluwarsa refresh token.

## Setup Vercel

Di Vercel → Project Settings → Environment Variables, isi untuk **Preview only**:

```text
SHOPEE_ENV=sandbox
SHOPEE_PARTNER_ID
SHOPEE_PARTNER_KEY
SHOPEE_REDIRECT_URL=https://ginmargin.web.id/api/shopee/callback
DATABASE_URL
TOKEN_ENCRYPTION_KEY
```

Tandai sebagai sensitive/encrypted. Jangan isi di Production. Jangan deploy
sebelum database dan env var siap.

## Menjalankan tes dan build

```powershell
npm test
npm run build
```

`npm test` memakai mock untuk Shopee dan database. Tidak ada credential asli,
tidak ada network, dan tidak ada token yang dicetak.

`npm run build` hanya melakukan syntax check karena website tetap statis.

## Membuat URL otorisasi

```powershell
npm run shopee:auth-url
```

Script membaca credential dari `.env.local`, menghitung signature server-side,
lalu menulis URL ke `.shopee-auth-url.txt`. Terminal hanya menampilkan status
aman. Buka file secara lokal, jangan tempel isinya ke log/chat, dan hapus file
setelah selesai.

## Perilaku callback

- Hanya menerima `GET`.
- Memvalidasi `code` dan tepat satu dari `shop_id` / `main_account_id`.
- Menukar kode ke Shopee sandbox.
- Menyimpan semua shop yang diotorisasi ke Neon dalam bentuk terenkripsi.
- Mengembalikan halaman statis aman tanpa code/token.
- Error upstream dikembalikan sebagai pesan generik.

## Langkah manual yang masih diperlukan

1. Rotasi Partner Key jika nilai lama pernah terekspos.
2. Buat Neon project/branch Sandbox.
3. Jalankan migrasi.
4. Isi env var di Vercel Preview/Sandbox.
5. Deploy setelah disetujui.
6. Uji otorisasi sandbox dengan akun test.
