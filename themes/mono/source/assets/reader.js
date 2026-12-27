(() => {
  const reader = document.querySelector('.reader');
  if (!reader) return;

  const toc = reader.querySelector('.reader-toc');
  if (toc) {
    const desktop = matchMedia('(min-width: 1024px)');
    const syncToc = () => { toc.open = desktop.matches; };
    syncToc();
    desktop.addEventListener('change', syncToc);
    toc.addEventListener('click', event => {
      if (!desktop.matches && event.target.closest('a')) toc.open = false;
    });

    const sections = Array.from(toc.querySelectorAll('a[href]'), link => ({
      link,
      heading: document.getElementById(decodeURIComponent(link.hash.slice(1)))
    })).filter(section => section.heading);
    let active;
    const markCurrent = () => {
      const section = sections.findLast(item => item.heading.getBoundingClientRect().top < 128) || sections[0];
      if (active === section) return;
      active?.link.removeAttribute('aria-current');
      section.link.setAttribute('aria-current', 'location');
      active = section;
    };
    const observer = new IntersectionObserver(markCurrent, { rootMargin: '-128px 0px 0px', threshold: 1 });
    for (const { heading } of sections) observer.observe(heading);
    window.addEventListener('hashchange', markCurrent);
  }

  function copyButton(label, text) {
    const button = document.getElementById('reader-copy').content.firstElementChild.cloneNode(true);
    button.title = label;
    button.setAttribute('aria-label', label);
    const status = button.querySelector('[role="status"]');
    let timer;
    button.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(text());
        button.dataset.state = 'done';
        status.textContent = '已复制';
      } catch {
        button.dataset.state = 'error';
        status.textContent = '复制失败';
      }
      timer = setTimeout(() => {
        delete button.dataset.state;
        status.textContent = '';
      }, 1800);
    });
    return button;
  }

  reader.querySelector('.reader-share')?.append(copyButton('复制文章链接', () => location.origin + location.pathname));
  for (const block of reader.querySelectorAll('figure.highlight')) {
    const code = block.querySelector('.code pre');
    if (!code) continue;
    let caption = block.querySelector('figcaption');
    if (!caption) {
      caption = document.createElement('figcaption');
      caption.textContent = block.classList[1] || '';
      block.prepend(caption);
    }
    // The highlighted lines are separated by <br>, not newline text nodes.
    caption.append(copyButton('复制代码', () => code.innerText.replace(/\n$/, '')));
  }

  const dialog = document.querySelector('.reader-zoom');
  const preview = dialog.querySelector('img');
  dialog.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', async () => {
    // Keep the image visible during the native dialog's fade-out.
    await Promise.allSettled(dialog.getAnimations().map(animation => animation.finished));
    if (!dialog.open) preview.removeAttribute('src');
  });
  for (const image of reader.querySelectorAll('.reader-body img')) {
    if (image.closest('a, button')) continue;
    image.tabIndex = 0;
    image.setAttribute('role', 'button');
    image.setAttribute('aria-label', `查看大图 ${image.alt}`);
    image.setAttribute('data-zoom', '');
    image.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        image.click();
      }
    });
    image.addEventListener('click', () => {
      preview.src = image.currentSrc || image.src;
      preview.alt = image.alt;
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  }
})();
