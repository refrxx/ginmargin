// Membaca data tarif yang sama dengan kalkulator, supaya contoh di beranda tidak pernah beda angka.
import { readFileSync } from 'node:fs';

export interface Tarif {
  c: string;
  s: string;
  i: string;
  st: number;
  ml: number;
  goxr: number;
  goxk: number;
}

const sumber = readFileSync('public/fee-data.js', 'utf8');
export const tarif: Tarif[] = new Function(`${sumber};return FEE_ITEMS`)();
export const jumlahKategori = new Set(tarif.map((t) => t.c)).size;

/** Ambil satu baris tarif; build gagal kalau barisnya hilang dari data. */
export function cari(c: string, i: string): Tarif {
  const t = tarif.find((x) => x.c === c && x.i === i);
  if (!t) throw new Error(`Tarif tidak ditemukan: ${c} / ${i}`);
  return t;
}
