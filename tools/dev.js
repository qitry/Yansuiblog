#!/usr/bin/env node
'use strict';

// 开发模式：hexo generate --watch 持续写入 public/，BrowserSync 监听 public/ 并注入页面
// CSS 变更会热替换 <link> 不刷新页面，HTML/JS 变更自动刷新浏览器
const { spawn, spawnSync } = require('child_process');
const path = require('path');
const browserSync = require('browser-sync');

const root = path.resolve(__dirname, '..');
process.chdir(root);

const hexoBin = require.resolve('hexo-cli/bin/hexo');
const port = Number(process.env.PORT || 3000);

// 先完整生成一次，避免打开时页面还是空的或旧的
const first = spawnSync(process.execPath, [hexoBin, 'generate'], { cwd: root, stdio: 'inherit' });
if (first.status !== 0) process.exit(first.status || 1);

const watcher = spawn(process.execPath, [hexoBin, 'generate', '--watch'], { cwd: root, stdio: 'inherit' });

const bs = browserSync.create();
let closing = false;

function shutdown(code) {
  if (closing) return;
  closing = true;
  try { watcher.kill('SIGTERM'); } catch (e) {}
  try { bs.exit(); } catch (e) {}
  process.exit(code == null ? 0 : code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
watcher.on('exit', code => {
  if (!closing) {
    console.error(`[dev] hexo generate --watch 已退出（code ${code}）`);
    shutdown(code || 1);
  }
});

bs.init({
  server: { baseDir: 'public', index: 'index.html' },
  port,
  open: false,
  notify: false,
  ui: false,
  ghostMode: false,
  files: ['public/**/*.{html,htm,xml,json,js,css,svg,png,jpg,jpeg,webp,gif,woff,woff2,ttf,eot}'],
  watchOptions: { ignoreInitial: true },
  reloadDebounce: 150,
  reloadDelay: 50,
  snippetOptions: {
    rule: {
      match: /<\/body>/i,
      fn: (snippet, match) => snippet + match
    }
  }
});
