/* global hexo */
'use strict';

const lucide = require('lucide');
const { siGithub } = require('simple-icons');
const { parseDocument, DomUtils } = require('htmlparser2');
const { helper } = hexo.extend;

// Inline only the icon nodes used on each page; no client icon library or font.
helper.register('icon', (name, size = 20) => {
  const svg = `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24"`;
  if (name === 'Github') return `${svg} fill="currentColor"><path d="${siGithub.path}"/></svg>`;
  const nodes = lucide[name].map(([tag, props]) => {
    const attrs = Object.entries(props).map(([key, value]) => `${key}="${value}"`).join(' ');
    return `<${tag} ${attrs}/>`;
  });
  return `${svg} fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${nodes.join('')}</svg>`;
});

helper.register('cover_for', function (post, width) {
  if (post.thumbnailImage || post.coverImage) return this.url_for(post.thumbnailImage || post.coverImage);
  const cover = this.theme.covers[post.slug] || 'hills';
  return this.url_for(`assets/photos/${cover}${width ? '-' + width : ''}.webp`);
});

helper.register('read_minutes', post => {
  const text = DomUtils.textContent(parseDocument(post.content));
  const count = text.match(/[\p{Script=Han}]|[a-z0-9]+/giu)?.length || 0;
  return Math.max(1, Math.ceil(count / 300));
});

helper.register('summary', post => {
  const doc = parseDocument(post.description || post.excerpt || post.content);
  const paragraph = DomUtils.findOne(el => el.name === 'p', doc.children);
  const text = DomUtils.textContent(paragraph || doc).replace(/\s+/g, ' ').trim();
  const chars = Array.from(text);
  return chars.length > 100 ? chars.slice(0, 100).join('') + '…' : text;
});
