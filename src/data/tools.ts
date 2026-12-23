export interface Tool {
  slug: string;
  nama: string;
  navLabel: string;
  ikon: string;
  ringkas: string;
  baru?: boolean;
}

export const tools: Tool[] = [
  { slug: 'kalkulator', nama: 'Kalkulator Profit', navLabel: 'Kalkulator', ikon: 'calculate', ringkas: 'Hitung untung bersih setelah biaya admin, ongkir, dan promo Shopee.' },
  { slug: 'beroas', nama: 'Break Even ROAS', navLabel: 'ROAS', ikon: 'trending_up', ringkas: 'Cari titik impas iklan dari HPP, fee marketplace, dan target profit.' },
  { slug: 'hargajual', nama: 'Cari Harga Jual', navLabel: 'Harga Jual', ikon: 'payments', ringkas: 'Tentukan harga jual ideal dari HPP dan target margin.' },
  { slug: 'adminfee', nama: 'List Biaya Admin', navLabel: 'Biaya Admin', ikon: 'receipt_long', ringkas: 'Cek biaya admin Shopee per kategori untuk toko Star dan Mall.' },
  { slug: 'gox', nama: 'Biaya GOX (1 Des 2026)', navLabel: 'GOX', ikon: 'local_shipping', ringkas: 'Biaya Gratis Ongkir XTRA per kategori, berlaku mulai 1 Des 2026.', baru: true },
];
