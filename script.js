/* Progressive enhancement: all content and links work without JavaScript. */
(() => {
  'use strict';
  document.documentElement.classList.add('js');

  // Mobile navigation toggle
  const menu = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');
  const mobile = window.matchMedia('(max-width: 640px)');

  if (menu && nav) {
    const closeMenu = () => {
      nav.classList.remove('is-open');
      menu.setAttribute('aria-expanded', 'false');
      menu.innerHTML = 'Menu <span aria-hidden="true">+</span>';
    };
    const syncMenu = () => {
      menu.hidden = !mobile.matches;
      closeMenu();
    };
    syncMenu();
    mobile.addEventListener('change', syncMenu);
    menu.addEventListener('click', () => {
      const open = menu.getAttribute('aria-expanded') !== 'true';
      nav.classList.toggle('is-open', open);
      menu.setAttribute('aria-expanded', String(open));
      menu.innerHTML = open
        ? 'Close <span aria-hidden="true">−</span>'
        : 'Menu <span aria-hidden="true">+</span>';
    });
    nav.addEventListener('click', event => {
      if (event.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        menu.focus();
      }
    });
  }

  // Interactive publication category filtering
  const filterBar = document.querySelector('.pub-filters');
  const pubItems = Array.from(document.querySelectorAll('#publication-list .publication'));
  if (filterBar && pubItems.length > 0) {
    filterBar.hidden = false;
    const pills = Array.from(filterBar.querySelectorAll('.filter-pill'));
    filterBar.addEventListener('click', event => {
      const btn = event.target.closest('.filter-pill');
      if (!btn) return;
      const filter = btn.dataset.filter;
      pills.forEach(p => {
        const active = p === btn;
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-pressed', String(active));
      });
      pubItems.forEach(item => {
        const tags = (item.dataset.tags || '').split(/\s+/);
        const show = filter === 'all' || tags.includes(filter);
        item.classList.toggle('is-hidden', !show);
      });
    });
  }

  // Copy primary email button
  const copyButton = document.querySelector('.copy-email');
  const status = document.getElementById('copy-status');
  if (copyButton && status) {
    copyButton.hidden = false;
    copyButton.addEventListener('click', async () => {
      try {
        if (!navigator.clipboard || !window.isSecureContext) {
          throw new Error('Clipboard unavailable');
        }
        await navigator.clipboard.writeText(copyButton.dataset.email);
        status.textContent = 'Email address copied.';
      } catch {
        status.textContent = 'Select the email address above to copy it, or click it to open your mail app.';
      }
    });
  }
})();
