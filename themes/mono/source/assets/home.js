(() => {
  const views = document.querySelectorAll('.view-selector button');
  const root = document.documentElement;
  const entries = document.querySelector('.entries');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let reflow;

  function rearrange(update) {
    entries.classList.add('arranged');
    if (reduced.matches) return update();
    if (!document.startViewTransition || !CSS.supports('view-transition-name', 'match-element')) {
      update();
      entries.animate([{ opacity: .5, translate: '0 10px' }, { opacity: 1, translate: '0 0' }],
        { duration: 280, easing: 'cubic-bezier(.19, 1, .3, 1)' });
      return;
    }
    // Only snapshot the moving parts. Never animate the entire grid as one bitmap.
    root.classList.add('reflow');
    const transition = reflow = document.startViewTransition(update);
    transition.finished.then(() => {
      if (reflow !== transition) return;
      reflow = null;
      root.classList.remove('reflow');
    });
  }
  function setView(view) {
    root.dataset.view = view;
    for (const button of views) {
      const selected = button.dataset.view === view;
      button.dataset.state = selected ? 'on' : 'off';
      button.setAttribute('aria-pressed', selected);
    }
  }
  setView(root.dataset.view || 'grid');
  for (const button of views) {
    button.addEventListener('click', () => {
      if (button.dataset.state === 'on' && !reflow) return;
      rearrange(() => {
        setView(button.dataset.view);
        try { localStorage.setItem('mono-view', button.dataset.view); } catch {}
      });
    });
  }

  // Keep real category links for paginated sites, new tabs and non-JS readers.
  const filter = document.querySelector('[data-filter]');
  filter?.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (link.hasAttribute('aria-current') && !reflow) return;
    rearrange(() => {
      filter.querySelector('[aria-current]').removeAttribute('aria-current');
      link.setAttribute('aria-current', 'true');
      for (const entry of entries.children) {
        const categories = Array.from(entry.querySelectorAll('[data-slot="badge"]'));
        entry.hidden = link !== filter.firstElementChild && !categories.some(c => c.href === link.href);
      }
    });
  });

  const landscape = document.querySelector('.landscape');
  if (!landscape) return;
  // Templates keep alternate photos off the critical path. Decode before revealing.
  const photos = [landscape.querySelector('img'), ...Array.from(landscape.querySelectorAll('template'), t => t.content.firstElementChild)];
  let index = 0;
  let current = photos[0];
  for (const button of document.querySelectorAll('[data-step]')) {
    button.addEventListener('click', async () => {
      const step = Number(button.dataset.step);
      index = (index + step + photos.length) % photos.length;
      const photo = photos[index];
      if (photo === current) return;
      if (!landscape.contains(photo)) {
        photo.classList.add('inactive');
        landscape.append(photo);
      }
      try {
        await photo.decode();
        if (photos[index] !== photo) return;
        if (!reduced.matches) {
          photo.animate([{ transform: `translateX(${step * 2.5}%) scale(1.07)` }, { transform: 'none' }],
            { duration: 820, easing: 'cubic-bezier(.19, 1, .3, 1)' });
        }
        current.classList.add('inactive');
        photo.classList.remove('inactive');
        current = photo;
      } catch {
        if (photos[index] === photo) index = photos.indexOf(current);
      }
    });
  }
})();
