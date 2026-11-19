# Shopee Open Platform v2 — Sandbox (terbatas)

## Ruang lingkup saat ini

Hanya pembuat **URL otorisasi sandbox bertanda tangan** yang berjalan lokal.
Sesuai keputusan saat ini:

- Belum ada endpoint `/api/shopee/callback`.
- Belum ada pertukaran kode otorisasi menjadi token.
- Belum ada penyimpanan token.
- Tidak menyentuh produksi dan tidak mengajukan Go-Live.

Endpoint yang dipakai:

```text
https://openplatform.sandbox.test-stable.shopee.sg/api/v2/shop/auth_partner
```

Signature:

```text
HMAC-SHA256(partner_key, `${partner_id}/api/v2/shop/auth_partner${timestamp}`)
```

Hash lowercase hexadecimal. `timestamp` adalah Unix seconds dan URL hanya valid
5 menit. Parameter query: `partner_id`, `timestamp`, `sign`, `redirect`.
Domain `redirect` divalidasi terhadap `ginmargin.web.id`.

## Environment variables

Salin `.env.example` menjadi `.env.local` lalu isi sendiri:

```text
SHOPEE_PARTNER_ID=...
SHOPEE_PARTNER_KEY=...
SHOPEE_REDIRECT_URL=https://ginmargin.web.id/api/shopee/callback
```

`.env.local` dan `.shopee-auth-url.txt` sudah masuk `.gitignore`.

Untuk Vercel, isi variabel dengan nama sama **hanya di environment Preview/Sandbox**
ketika endpoint callback dan storage sudah disetujui. Jangan isi di Production.

## Menjalankan tes

```bash
npm test
```

Tes memakai partner key palsu dan nilai tetap. Tidak ada credential asli yang
dibaca, dicetak, atau dikirim ke jaringan.

## Mencoba alur tanpa mempublikasikan credential

```bash
npm run shopee:auth-url
```

Script:

- membaca credential hanya dari `.env.local` di proses lokal;
- menghitung signature di server-side (Node);
- menulis URL ke `.shopee-auth-url.txt`;
- hanya mencetak status aman ke terminal — tidak mencetak partner key maupun URL.

Buka file tersebut secara lokal untuk memeriksa host, path, dan parameter, lalu hapus
file tersebut setelah selesai. Jangan tempel isi file ke log, chat, issue, atau
dokumen. Jangan jalankan otorisasi sungguhan sampai callback dan storage token
disetujui.

## Catatan redirect

`https://ginmargin.web.id/api/shopee/callback` tetap cocok dengan Test Redirect
URL Domain `https://ginmargin.web.id/` karena aturan Shopee memvalidasi domain,
bukan path penuh. Endpoint callback belum ada, jadi jangan mengirim otorisasi
nyata ke URL tersebut saat ini.
