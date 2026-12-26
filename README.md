# GinMargin

Tools untuk seller Shopee: kalkulator profit, break even ROAS, cari harga jual, daftar biaya admin, dan biaya GOX.
Situs statis dibangun dengan [Astro](https://astro.build), gaya visual mengikuti rgvizlab.web.id. Deploy ke Vercel.
Fungsi serverless di `api/` (OAuth Shopee sandbox, lihat `README-SHOPEE-SANDBOX.md`) tetap jalan berdampingan.

## Perintah

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # output ke dist/
npm run preview   # cek hasil build
npm test          # tes fungsi server (lib/)
```

## Struktur

- `src/pages/` halaman: `index`, `kalkulator`, `beroas`, `hargajual`, `adminfee`, `gox` (URL bersih, mis. `/kalkulator`).
- `src/layouts/Base.astro` kerangka HTML, `ToolLayout.astro` kepala halaman + footer untuk tiap alat.
- `src/components/` Nav, Footer, Button, banner changelog.
- `src/data/tools.ts` daftar alat (dipakai nav, footer, beranda). `src/data/changelog.ts` isi banner changelog.
- `src/styles/site.css` gaya situs (nav, hero, tombol, footer), `src/styles/calc-theme.css` tema kalkulator.
- `src/scripts/ribbon.ts` pita gradien WebGL di hero.
- `src/styles/tools.css` gaya komponen kalkulator (kartu, input, tabel).
- `public/fee-data.js` data tarif biaya admin/GOX yang dibaca semua kalkulator. Edit di sini saat tarif berubah.

Logika tiap kalkulator tidak diubah: skripnya dimuat apa adanya (`<script is:inline>`) di masing-masing halaman `.astro`.

## Update changelog

Ubah `src/data/changelog.ts` dan naikkan `version` supaya banner muncul lagi untuk pengguna yang sudah menutupnya.
