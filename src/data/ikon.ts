// Ikon Radix (https://www.radix-ui.com/icons), dibaca saat build lalu ditanam sebagai SVG.
import data from '@iconify-json/radix-icons/icons.json';

const ikon = data.icons as Record<string, { body: string }>;

/** SVG sebuah ikon Radix. Build gagal kalau namanya salah. */
export function svgIkon(nama: string): string {
  if (!ikon[nama]) throw new Error(`Ikon Radix tidak ditemukan: ${nama}`);
  return `<svg width="1em" height="1em" viewBox="0 0 15 15" fill="none" aria-hidden="true">${ikon[nama].body}</svg>`;
}

/** Ikon yang dipasang lewat skrip halaman alat (window.gmIkon). */
const dinamis = [
  'archive', 'backpack', 'bar-chart', 'bookmark', 'camera', 'chevron-down', 'circle-backslash', 'clock', 'cookie',
  'exclamation-triangle', 'face', 'gear', 'globe', 'heart', 'home', 'info-circled', 'laptop', 'lap-timer',
  'lightning-bolt', 'magic-wand', 'mobile', 'moon', 'pencil-1', 'person', 'plus-circled', 'reader', 'rocket',
  'ruler-horizontal', 'sketch-logo', 'speaker-loud', 'star', 'timer', 'trash', 'view-grid',
];
export const skripIkon = `window.GM_IKON=${JSON.stringify(Object.fromEntries(dinamis.map((n) => [n, svgIkon(n)])))};window.gmIkon=function(n){return GM_IKON[n]||''};`;
