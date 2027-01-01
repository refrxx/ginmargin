import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Animasi masuk untuk semua halaman. Mati otomatis kalau pengguna minta gerakan dikurangi.
const kurangi = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!kurangi) {
  gsap.registerPlugin(ScrollTrigger);
  const sel = (s: string) => gsap.utils.toArray<HTMLElement>(s);
  const ease = 'power3.out';
  const sekali = { clearProps: 'opacity,transform,visibility', overwrite: 'auto' } as const;

  // Nav turun sedikit saat halaman dibuka
  gsap.from('.gm-nav', { y: -24, opacity: 0, duration: 0.6, ease, ...sekali });

  // Hero beranda / plugin dan judul halaman alat: muncul berurutan
  const hero = sel('.gm-hero-in > *, .gm-top-in > *');
  if (hero.length) {
    gsap.from(hero, { y: 28, opacity: 0, duration: 0.8, ease, stagger: 0.1, delay: 0.1, ...sekali });
  }
  gsap.from('.pl-hero-img', { y: 36, scale: 0.96, opacity: 0, duration: 1, ease, delay: 0.25, ...sekali });

  // Bagian lain: muncul saat masuk layar, blok di dalam bagian yang sama berurutan
  const bagian = sel('main > section:not(.gm-hero), main > nav.gm-rule, main > .gm-tool > *:not(.gm-top)');
  bagian.forEach((el) => {
    const anak = Array.from(el.querySelectorAll<HTMLElement>(':scope > .gm-frame > *, :scope > .gm-frame > .gm-bento > *, :scope > *'))
      .filter((a, i, arr) => arr.indexOf(a) === i && !a.classList.contains('gm-frame'));
    const target = anak.length ? anak : [el];
    gsap.from(target, {
      y: 32,
      opacity: 0,
      duration: 0.75,
      ease,
      stagger: 0.08,
      ...sekali,
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });

  // Footer
  gsap.from('footer > *', {
    y: 20, opacity: 0, duration: 0.7, ease, stagger: 0.08, ...sekali,
    scrollTrigger: { trigger: 'footer', start: 'top 95%', once: true },
  });
}
