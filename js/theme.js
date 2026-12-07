(function () {
  'use strict';
  const html = document.documentElement;
  const toggle = document.getElementById('themeToggle');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  let preference;
  try { preference = localStorage.getItem('theme'); } catch (_) { /* Storage may be unavailable. */ }
  function setTheme(theme) {
    html.dataset.theme = theme;
    toggle.setAttribute('aria-label', 'Dark theme');
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(html).getPropertyValue('--bg').trim();
    toggle.setAttribute('aria-pressed', String(theme === 'dark'));
  }
  setTheme(['light', 'dark'].includes(preference) ? preference : systemTheme.matches ? 'dark' : 'light');
  toggle.hidden = false;
  toggle.addEventListener('click', function () {
    preference = html.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(preference);
    try { localStorage.setItem('theme', preference); } catch (_) { /* Keep the session preference. */ }
  });
  systemTheme.addEventListener('change', function (event) {
    if (!['light', 'dark'].includes(preference)) setTheme(event.matches ? 'dark' : 'light');
  });
})();
