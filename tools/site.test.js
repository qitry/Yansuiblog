'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readdirSync, readFileSync } = require('node:fs');
const { parseDocument, DomUtils } = require('htmlparser2');

const files = new Set(readdirSync('public', { recursive: true, withFileTypes: true })
  .filter(file => file.isFile())
  .map(file => `${file.parentPath}/${file.name}`.replaceAll('\\', '/').slice('public/'.length)));
const origin = 'https://blog.test';
const read = path => readFileSync(`public/${path}`, 'utf8');

function checkLink(source, href) {
  const url = new URL(href, `${origin}/${source}`);
  if (url.origin !== origin) return;
  const path = decodeURIComponent(url.pathname.slice(1));
  const file = path === '' || path.endsWith('/') ? path + 'index.html' : path;
  assert.ok(files.has(file) || files.has(`${file}/index.html`), `${source} -> ${href}`);
}

test('all local page links and assets resolve in the static output', () => {
  for (const path of ['index.html', 'all-tags/index.html', 'all-categories/index.html', 'all-archives/index.html', 'atom.xml']) {
    assert.ok(files.has(path), path);
  }
  for (const path of files) {
    if (!path.endsWith('.html')) continue;
    const doc = parseDocument(read(path));
    for (const { attribs } of DomUtils.findAll(node => ['a', 'link', 'img', 'script'].includes(node.name), doc.children)) {
      const url = attribs.href || attribs.src;
      if (url) checkLink(path, url);
      if (attribs.srcset?.startsWith('/assets/photos/')) {
        for (const item of attribs.srcset.split(',')) checkLink(path, item.trim().split(/\s+/)[0]);
      }
    }
  }
});

test('search results have unique, reachable article URLs and searchable text', () => {
  const posts = JSON.parse(read('search.json'));
  assert.ok(posts.length > 0);
  assert.equal(new Set(posts.map(post => post.url)).size, posts.length);
  for (const post of posts) {
    assert.ok(post.title && typeof post.body === 'string');
    assert.equal(new URL(post.url, origin).origin, origin);
    checkLink('search.json', post.url);
  }
});
