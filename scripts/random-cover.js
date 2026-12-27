/* global hexo */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const COVERS_REL = 'assets/images/covers';

function listCovers() {
  const dir = path.join(hexo.source_dir, COVERS_REL);
  try {
    return fs.readdirSync(dir)
      .filter(name => /\.(jpe?g|png|webp)$/i.test(name))
      .sort();
  } catch (e) {
    return [];
  }
}

// 为没有指定 coverImage 的文章分配一张稳定的随机头图（按文章路径哈希，不会每次重新生成都变）
hexo.extend.filter.register('before_post_render', function(post) {
  if (hexo.config.theme !== 'tranquilpeak' || post.layout !== 'post') return post;
  if (!post.coverImage) {
    const covers = listCovers();
    if (covers.length) {
      const seed = post.source || post.path || post.title || '';
      const hash = crypto.createHash('md5').update(seed).digest();
      post.coverImage = '/' + COVERS_REL + '/' + covers[hash.readUInt32BE(0) % covers.length];
    }
  }
  if (!post.coverSize) post.coverSize = 'compact';
  return post;
}, 1);
