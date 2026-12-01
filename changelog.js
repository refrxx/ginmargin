(function () {
  'use strict';

  // Update version ini tiap ada changelog baru. User yang sudah menutup
  // banner pada versi tertentu tidak akan melihatnya lagi sampai versi naik.
  var CHANGELOG_VERSION = '2026-12-01';
  var STORAGE_KEY = 'ginmargin-changelog-seen';

  var CHANGELOG = {
    message: 'Update 1 Des 2026 — cek tarif biaya admin & Gratis Ongkir XTRA terbaru.',
    link: { href: 'gox', label: 'Lihat detail' }
  };

  function readSeen() {
    try {
      return window.localStorage.getItem(STORAGE_KEY) || '';
    } catch (e) {
      return '';
    }
  }

  function markSeen() {
    try {
      window.localStorage.setItem(STORAGE_KEY, CHANGELOG_VERSION);
    } catch (e) {
      // localStorage bisa diblokir; banner tetap bisa ditutup untuk sesi ini.
    }
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function buildBanner() {
    var banner = el('div', 'changelog-banner');
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'polite');

    var icon = el('span', 'material-symbols-outlined changelog-icon', 'campaign');
    icon.setAttribute('aria-hidden', 'true');

    var body = el('div', 'changelog-body');
    body.appendChild(el('strong', 'changelog-tag', 'Changelog'));
    body.appendChild(el('span', 'changelog-message', CHANGELOG.message));

    var link = el('a', 'changelog-link', CHANGELOG.link.label);
    link.href = CHANGELOG.link.href;
    link.appendChild(el('span', 'changelog-arrow', '→'));
    link.addEventListener('click', markSeen);
    body.appendChild(link);

    var close = el('button', 'changelog-close');
    close.type = 'button';
    close.setAttribute('aria-label', 'Tutup notifikasi changelog');
    close.appendChild(el('span', 'material-symbols-outlined', 'close'));
    close.addEventListener('click', function () {
      markSeen();
      banner.remove();
      document.documentElement.classList.remove('has-changelog');
    });

    banner.appendChild(icon);
    banner.appendChild(body);
    banner.appendChild(close);
    return banner;
  }

  function init() {
    if (readSeen() === CHANGELOG_VERSION) return;

    // Tool pages punya .header-hero; index.html cuma punya <nav>.
    var anchor = document.querySelector('.header-hero') || document.querySelector('nav');
    if (!anchor) return;

    document.documentElement.classList.add('has-changelog');
    anchor.insertAdjacentElement('afterend', buildBanner());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
