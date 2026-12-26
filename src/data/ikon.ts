// Ikon Lucide (https://lucide.dev), dibaca saat build lalu ditanam sebagai SVG.
import data from '@iconify-json/lucide/icons.json';

const ikon = data.icons as Record<string, { body: string }>;

/** SVG sebuah ikon Lucide versi tegas. Build gagal kalau namanya salah. */
export function svgIkon(nama: string): string {
  if (!ikon[nama]) throw new Error(`Ikon Lucide tidak ditemukan: ${nama}`);
  // Ujung "square", bukan "butt": titik pada ikon (misalnya info) hilang kalau ujungnya butt
  const isi = ikon[nama].body
    .replaceAll('stroke-linecap="round"', 'stroke-linecap="square"')
    .replaceAll('stroke-linejoin="round"', 'stroke-linejoin="miter"')
    .replaceAll('stroke-width="2"', 'stroke-width="1.75"');
  return `<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" aria-hidden="true">${isi}</svg>`;
}

/** Ikon yang dipasang lewat skrip halaman alat (window.gmIkon). */
const dinamis = [
  'baby',
  'book-open',
  'briefcase',
  'camera',
  'car',
  'chevron-down',
  'footprints',
  'gamepad-2',
  'gem',
  'handbag',
  'headphones',
  'heart-pulse',
  'info',
  'laptop',
  'layout-grid',
  'luggage',
  'mosque',
  'motorbike',
  'notebook-pen',
  'paw-print',
  'plug',
  'puzzle',
  'search-x',
  'shirt',
  'smartphone',
  'sofa',
  'sparkles',
  'ticket',
  'trash',
  'trending-up',
  'triangle-exclamation-point',
  'utensils',
  'volleyball',
  'watch',
];
export const skripIkon = `window.GM_IKON=${JSON.stringify(Object.fromEntries(dinamis.map((n) => [n, svgIkon(n)])))};window.gmIkon=function(n){return GM_IKON[n]||''};`;
