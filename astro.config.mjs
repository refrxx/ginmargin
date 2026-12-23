import { defineConfig } from 'astro/config';

// Output "file" menghasilkan kalkulator.html dst., disajikan Vercel sebagai /kalkulator
// (cleanUrls di vercel.json), jadi URL lama tetap hidup.
export default defineConfig({
  site: 'https://ginmargin.web.id',
  trailingSlash: 'never',
  build: { format: 'file' },
});
