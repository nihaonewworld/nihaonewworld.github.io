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

  const hamburger = document.getElementById('hamburger');
  const menu = document.getElementById('navMenu');
  function setMenu(open) {
    hamburger.classList.toggle('active', open);
    menu.classList.toggle('active', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  hamburger.hidden = false;
  html.classList.add('menu-ready');
  hamburger.addEventListener('click', function () { setMenu(hamburger.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (event) { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && hamburger.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      hamburger.focus();
    }
  });
  document.addEventListener('click', function (event) {
    if (!event.target.closest('#navbar')) setMenu(false);
  });
  document.getElementById('navbar').addEventListener('focusout', function () {
    setTimeout(function () {
      if (!document.activeElement.closest('#navbar')) setMenu(false);
    }, 0);
  });
  const desktopNav = window.matchMedia('(min-width: 769px)');
  const navActions = hamburger.parentElement;
  function arrangeMenu() {
    setMenu(false);
    // Keep keyboard navigation in the same order as the visible controls.
    if (desktopNav.matches) navActions.before(menu);
    else navActions.after(menu);
  }
  arrangeMenu();
  desktopNav.addEventListener('change', arrangeMenu);

  const navLinks = Array.from(menu.querySelectorAll('.nav-link'));
  const sections = navLinks.map(function (link) { return document.querySelector(link.getAttribute('href')); });
  const navbar = document.getElementById('navbar');
  const backToTop = document.getElementById('backToTop');
  backToTop.classList.add('is-floating');
  let scheduled = false;
  let activeSection = -1;
  function updateScroll() {
    const top = window.scrollY;
    let active = -1;
    sections.forEach(function (section, index) {
      if (section && section.getBoundingClientRect().top <= 160) active = index;
    });
    const hideBackToTop = top < window.innerHeight * 0.75;
    if (backToTop.hidden !== hideBackToTop) backToTop.hidden = hideBackToTop;
    navbar.classList.toggle('scrolled', top > 10);
    if (active !== activeSection) {
      navLinks.forEach(function (link, index) {
        link.classList.toggle('active', index === active);
        if (index === active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      activeSection = active;
    }
    scheduled = false;
  }
  function scheduleScroll() {
    if (!scheduled) { scheduled = true; window.requestAnimationFrame(updateScroll); }
  }
  window.addEventListener('scroll', scheduleScroll, { passive: true });
  window.addEventListener('resize', scheduleScroll);
  updateScroll();

  const profileEmail = document.getElementById('profileEmailLink');
  const configuredEmail = String((window.siteConfig || {}).email || '').trim();
  if (/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(configuredEmail)) {
    profileEmail.href = 'mailto:' + configuredEmail;
  }
  const contactForm = document.getElementById('contactForm');
  const contactStatus = document.getElementById('contactStatus');
  document.getElementById('contactSubmit').disabled = false;
  contactForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const name = document.getElementById('contactName');
    const email = document.getElementById('contactEmail');
    const message = document.getElementById('contactMessage');
    [name, email, message].forEach(function (field) {
      field.value = field.value.trim();
    });
    if (!contactForm.reportValidity()) return;
    const subject = 'Website enquiry from ' + name.value;
    const body = 'Name: ' + name.value + '\nReply email: ' + email.value + '\n\n' + message.value;
    const destination = profileEmail.getAttribute('href');
    window.location.href = destination + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    contactStatus.textContent = 'Draft requested. Send it from your email app. If nothing opens, check that an email app is configured; your message remains here.';
  });
  // Motion is optional: content stays visible without JS or observer support.
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  // Keep wheel and trackpad scrolling native. Align once after a gesture settles.
  const chapters = Array.from(document.querySelectorAll('main > section[id]'));
  let startingChapter = null;
  let settleTimer = 0;
  let reboundFrame = 0;
  function chapterInView() {
    const header = navbar.getBoundingClientRect().bottom;
    const readingLine = header + (window.innerHeight - header) * 0.35;
    return chapters.findLast(function (chapter) {
      return chapter.getBoundingClientRect().top <= readingLine;
    }) || chapters[0];
  }
  function cancelAlignment() {
    clearTimeout(settleTimer);
    cancelAnimationFrame(reboundFrame);
    startingChapter = null;
  }
  function finishGesture() {
    const previous = startingChapter;
    startingChapter = null;
    const chapter = chapterInView();
    if (!previous || chapters.indexOf(chapter) <= chapters.indexOf(previous)) return;
    const start = window.scrollY;
    const limit = html.scrollHeight - window.innerHeight;
    const target = Math.max(0, Math.min(limit,
      start + chapter.getBoundingClientRect().top - navbar.getBoundingClientRect().bottom));
    const distance = target - start;
    if (Math.abs(distance) < 2) return;
    const overshoot = Math.sign(distance) * Math.min(7, Math.abs(distance) * 0.08);
    const peak = Math.max(0, Math.min(limit, target + overshoot));
    const began = performance.now();
    function align(now) {
      const t = Math.min(1, (now - began) / 360);
      const y = t < 0.75
        ? peak + (start - peak) * (1 - t / 0.75) ** 3
        : target + (peak - target) * ((1 - t) / 0.25) ** 2;
      window.scrollTo({ top: y, behavior: 'instant' });
      if (t < 1) reboundFrame = requestAnimationFrame(align);
    }
    reboundFrame = requestAnimationFrame(align);
  }
  function scheduleAlignment() {
    if (!startingChapter) return;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(finishGesture, 100);
  }
  function beginGesture() {
    cancelAnimationFrame(reboundFrame);
    if (!desktopNav.matches || !finePointer.matches || reducedMotion.matches) return;
    if (!startingChapter) startingChapter = chapterInView();
    scheduleAlignment();
  }
  window.addEventListener('wheel', function (event) {
    if (!event.ctrlKey && !event.shiftKey && event.deltaY > Math.abs(event.deltaX)) beginGesture();
    else cancelAlignment();
  }, { passive: true });
  window.addEventListener('keydown', function (event) {
    if (!event.defaultPrevented && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey &&
        !event.target.closest('input, textarea, select, button, [contenteditable]') &&
        ['ArrowDown', 'PageDown', ' '].includes(event.key)) beginGesture();
    else cancelAlignment();
  });
  window.addEventListener('scroll', scheduleAlignment, { passive: true });
  window.addEventListener('pointerdown', cancelAlignment, { passive: true });
  window.addEventListener('click', cancelAlignment);
  window.addEventListener('resize', cancelAlignment);
  window.addEventListener('blur', cancelAlignment);
  reducedMotion.addEventListener('change', cancelAlignment);
  finePointer.addEventListener('change', cancelAlignment);

  const profile = document.querySelector('.profile');
  const runningAnimations = new Set();
  function resetTilt() {
    profile.style.removeProperty('--tilt-x');
    profile.style.removeProperty('--tilt-y');
  }
  profile.addEventListener('pointermove', function (event) {
    if (reducedMotion.matches || !finePointer.matches) return;
    const rect = profile.getBoundingClientRect();
    const x = Math.max(-0.5, Math.min(0.5, (event.clientX - rect.left) / rect.width - 0.5));
    const y = Math.max(-0.5, Math.min(0.5, (event.clientY - rect.top) / rect.height - 0.5));
    profile.style.setProperty('--tilt-x', (-y * 5) + 'deg');
    profile.style.setProperty('--tilt-y', (x * 5) + 'deg');
  });
  profile.addEventListener('pointerleave', resetTilt);
  profile.addEventListener('pointercancel', resetTilt);
  finePointer.addEventListener('change', resetTilt);
  reducedMotion.addEventListener('change', function () {
    resetTilt();
    if (reducedMotion.matches) {
      runningAnimations.forEach(function (animation) { animation.cancel(); });
      runningAnimations.clear();
    }
  });
  if ('IntersectionObserver' in window && 'animate' in Element.prototype) {
    const reveals = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        reveals.unobserve(entry.target);
        if (reducedMotion.matches || entry.target.contains(document.activeElement)) return;
        const animation = entry.target.animate([
          { opacity: 0.65, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 380, easing: 'cubic-bezier(.2,.7,.3,1)' });
        runningAnimations.add(animation);
        animation.onfinish = animation.oncancel = function () { runningAnimations.delete(animation); };
      });
    }, { threshold: 0.08 });
    document.querySelectorAll('.section-heading, .capability, .workflow-grid li, .pub-item, .contact-panel').forEach(function (element) {
      if (element.getBoundingClientRect().top >= window.innerHeight) reveals.observe(element);
    });
  }
  document.getElementById('year').textContent = new Date().getFullYear();
})();
