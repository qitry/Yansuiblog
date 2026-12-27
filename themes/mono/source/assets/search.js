(() => {
  const dialog = document.querySelector('#search-dialog');
  const input = dialog.querySelector('input');
  const list = dialog.querySelector('#search-results');
  const status = dialog.querySelector('[role="status"]');
  const retry = dialog.querySelector('[data-retry-search]');
  const template = dialog.querySelector('template').content.firstElementChild;
  let posts;
  let loading = false;
  let active;

  function select(option, scroll = false) {
    active?.setAttribute('aria-selected', 'false');
    active = option;
    if (!option) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    input.setAttribute('aria-activedescendant', option.id);
    option.setAttribute('aria-selected', 'true');
    if (scroll) option.scrollIntoView({ block: 'nearest' });
  }

  function highlight(target, text, query) {
    const start = query ? text.toLowerCase().indexOf(query) : -1;
    if (start < 0) {
      target.textContent = text;
      return;
    }
    const mark = document.createElement('mark');
    const end = start + query.length;
    mark.textContent = text.slice(start, end);
    target.append(text.slice(0, start), mark, text.slice(end));
  }

  function render() {
    if (!posts) return;
    const query = input.value.trim().toLowerCase();
    // Keep the newest posts first within each group of matches.
    const matches = [[], [], []];
    for (const post of posts) {
      if (!query || post.title.toLowerCase().includes(query)) matches[0].push(post);
      else if (post.topics.toLowerCase().includes(query)) matches[1].push(post);
      else {
        const at = post.body.toLowerCase().indexOf(query);
        if (at >= 0) {
          const excerpt = (at > 8 ? '…' : '') + post.body.slice(Math.max(0, at - 8), at + query.length + 50);
          matches[2].push({ ...post, excerpt });
        }
      }
    }

    const results = matches.flat();
    const rows = results.slice(0, query ? results.length : 6).map((post, index) => {
      const row = template.cloneNode(true);
      row.id = `search-option-${index}`;
      row.href = post.url;
      row.querySelector('time').textContent = post.date;
      highlight(row.querySelector('strong'), post.title, query);
      highlight(row.querySelector('.search-summary span'), post.excerpt || post.topics, query);
      return row;
    });
    status.textContent = !results.length ? (query ? '没有找到相关文章' : '暂无文章')
      : query ? `${results.length} 篇文章` : '最近文章';
    list.replaceChildren(...rows);
    list.hidden = !rows.length;
    input.setAttribute('aria-expanded', String(!list.hidden));
    list.scrollTop = 0;
    select(rows[0]);
  }

  async function load() {
    if (posts) return render();
    if (loading) return;
    loading = true;
    retry.hidden = true;
    status.textContent = '正在加载…';
    try {
      const response = await fetch(dialog.dataset.index);
      if (!response.ok) throw Error(response.status);
      posts = await response.json();
      render();
    } catch {
      posts = null;
      status.textContent = '暂时无法加载文章';
      retry.hidden = false;
    } finally {
      loading = false;
    }
  }

  function open() {
    if (!dialog.open) {
      input.value = '';
      dialog.showModal();
      load();
    }
    input.focus();
  }

  document.querySelectorAll('[data-search]').forEach(button => button.addEventListener('click', open));
  dialog.querySelector('[data-close-search]').addEventListener('click', () => dialog.close());
  retry.addEventListener('click', () => { input.focus(); load(); });
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('a')) dialog.close();
  });
  list.addEventListener('pointermove', event => {
    const row = event.target.closest('a');
    if (row && active !== row && event.pointerType === 'mouse') select(row);
  });
  input.addEventListener('input', event => { if (!event.isComposing) render(); });
  input.addEventListener('compositionend', render);
  document.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (dialog.open) dialog.close();
      else open();
    } else if (dialog.open && active && event.target === input) {
      if (event.key === 'Enter') {
        event.preventDefault();
        active.click();
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        select(event.key === 'ArrowDown' ? active.nextElementSibling || list.firstElementChild
          : active.previousElementSibling || list.lastElementChild, true);
      }
    }
  });

  function openFromHash() {
    if (location.hash !== '#search') return;
    history.replaceState(history.state, '', location.pathname + location.search);
    open();
  }
  window.addEventListener('hashchange', openFromHash);
  openFromHash();
})();
