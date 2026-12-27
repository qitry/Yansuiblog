/* global hexo */
'use strict';

const { parseDocument } = require('htmlparser2');
const { url_for } = require('hexo-util');

// Hexo renders numbered code blocks as a table with a separate gutter.
function text(node) {
  if (node.type === 'text') return node.data;
  if (node.type !== 'tag' || node.attribs.class === 'gutter' || 'hidden' in node.attribs) return '';
  if (node.name === 'br') return ' ';
  return node.children.map(text).join('');
}

hexo.extend.generator.register('mono-search', function ({ posts }) {
  const index = posts.sort('-date').filter(post => post.search !== false).map(post => ({
    title: post.title || '未命名文章',
    url: url_for.call(this, post.path, { relative: false }),
    date: post.date.format('YYYY-MM-DD'),
    topics: [...post.categories.map(c => c.name), ...post.tags.map(t => t.name)].join(' · '),
    body: parseDocument(post.content).children.map(text).join(' ').replace(/\s+/g, ' ').trim()
  }));

  return { path: 'search.json', data: JSON.stringify(index) };
});
