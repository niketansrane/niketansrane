/** One Light/Dark toggle. Dark is the default. */
(function() {
  'use strict';

  const THEME_KEY = 'preferred-theme';
  // The active palette comes to the front: neer dosa for Light, ragi bhakari for Dark.
  const PALETTE = `<span class="theme-palette" aria-hidden="true">
    <svg class="theme-bhakari" viewBox="0 0 48 48">
      <path class="theme-food" d="M6 23c-1-5 4-10 9-12 5-2 9-2 14-1 6 0 12 4 13 10s-3 10-9 13c-5 2-13 3-19 0C9 31 7 28 6 23Z" />
      <path class="theme-food-detail" d="M7 25c7 5 20 7 32-1" />
      <path class="theme-food-grain" d="M13 18a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm7-4a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm5 7a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm8-4a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm-3 9a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" />
    </svg>
    <svg class="theme-dosa" viewBox="0 0 48 48">
      <path class="theme-food" d="M6 27c.5-2 2-3 3-4s1-2 2-2l3-3c1-.7 1-2 3-2 .7-1 1-2 2-2l3-3c1-.9 2-2 3-1l16 16c1.7 2.8-3 6.3-7 7.7C25 37 10 34 6 30c-.7-.7-.6-2 0-3Z" />
      <path class="theme-food-detail" d="M8 28c6.6 3.2 19.7 5.2 30.1-.1m-21.5-9 12.5 9.1" />
      <circle class="theme-food-grain" cx="14" cy="26" r="1" />
      <circle class="theme-food-grain" cx="21" cy="24" r="1.25" />
      <circle class="theme-food-grain" cx="24" cy="15" r="1.05" />
      <circle class="theme-food-grain" cx="27.5" cy="21" r=".95" />
      <circle class="theme-food-grain" cx="31" cy="25.5" r="1.1" />
    </svg>
  </span>`;

  function getCurrentTheme() {
    try {
      return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
    } catch (e) {
      return 'dark';
    }
  }

  function setTheme(theme) {
    if (theme === 'light') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}

    // Rich content such as Mermaid diagrams can redraw for the new palette.
    document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: theme } }));
  }

  function init() {
    let theme = getCurrentTheme();
    setTheme(theme);
    const nav = document.querySelector('.contact-links');
    if (!nav) return;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-btn';
    button.innerHTML = PALETTE;

    function updateButton() {
      const next = theme === 'dark' ? 'light' : 'dark';
      const label = 'Switch to ' + next + ' theme';
      button.setAttribute('aria-label', label);
      button.title = label;
    }

    button.addEventListener('click', function() {
      theme = theme === 'dark' ? 'light' : 'dark';
      setTheme(theme);
      updateButton();
    });
    updateButton();
    nav.appendChild(button);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
