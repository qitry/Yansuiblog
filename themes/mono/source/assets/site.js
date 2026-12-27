(() => {
  const root = document.documentElement;
  const theme = document.querySelector('[data-theme]');
  const menu = document.querySelector('[data-menu]');
  const nav = document.getElementById('navigation');
  const about = document.getElementById('about');
  let reveal;

  function themeLabel() {
    theme.title = root.classList.contains('dark') ? '切换到浅色' : '切换到深色';
    theme.setAttribute('aria-label', theme.title);
  }
  themeLabel();
  function toggleTheme() {
    const dark = root.classList.toggle('dark');
    themeLabel();
    try { localStorage.setItem('mono-theme', dark ? 'dark' : 'light'); } catch {}
  }
  theme.addEventListener('click', () => {
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      toggleTheme();
      return;
    }
    const rect = theme.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty('--origin', `${x}px ${y}px`);
    root.style.setProperty('--radius', `${radius}px`);
    root.classList.add('theme-switch');
    const transition = reveal = document.startViewTransition(toggleTheme);
    transition.finished.then(() => {
      if (reveal !== transition) return;
      reveal = null;
      root.classList.remove('theme-switch');
      root.style.removeProperty('--origin');
      root.style.removeProperty('--radius');
    });
  });

  function setMenu(open) {
    nav.classList.toggle('expanded', open);
    menu.setAttribute('aria-expanded', open);
  }
  menu.addEventListener('click', () => {
    const open = !nav.classList.contains('expanded');
    setMenu(open);
    if (open) nav.querySelector('a').focus({ preventScroll: true });
  });
  document.addEventListener('click', event => {
    if (nav.classList.contains('expanded') && !menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (nav.classList.contains('expanded') && !nav.contains(event.target) && event.target !== menu) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('expanded')) {
      setMenu(false);
      menu.focus();
    }
  });

  document.querySelector('[data-about]').addEventListener('click', event => {
    event.preventDefault();
    about.showModal();
  });
  about.addEventListener('click', event => {
    if (event.target === about || event.target.closest('[data-close-about]')) about.close();
  });
  function handleHash() {
    if (location.hash !== '#about') return;
    history.replaceState(history.state, '', location.pathname + location.search);
    about.showModal();
  }
  handleHash();
  window.addEventListener('hashchange', handleHash);
})();
