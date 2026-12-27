/* global hexo */
'use strict';

const { readFileSync } = require('node:fs');
const { dirname, join } = require('node:path');
const { compile, optimize } = require('@tailwindcss/node');
const { cva } = require('class-variance-authority');

// shadcn/ui New York (v4) Button, Badge and Toggle, adapted for static EJS slots.
// https://ui.shadcn.com/r/styles/new-york-v4/ (see assets/shadcn-LICENSE.txt)
const focus = 'inline-flex shrink-0 items-center justify-center rounded-md text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0';
const buttonVariants = cva(`${focus} gap-2`, {
  variants: {
    variant: {
      default: 'bg-primary text-primary-foreground hover:bg-primary/90',
      outline: 'border border-input bg-background shadow-xs hover:bg-accent hover:text-accent-foreground',
      ghost: 'hover:bg-accent hover:text-accent-foreground'
    },
    size: { default: 'h-9 px-4 py-2', sm: 'h-8 px-3', icon: 'size-9' }
  },
  defaultVariants: { variant: 'ghost', size: 'icon' }
});
const badgeVariants = cva('inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-colors', {
  variants: { variant: { secondary: 'bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/80' } },
  defaultVariants: { variant: 'secondary' }
});
const toggleVariants = cva(`${focus} h-8 min-w-9 px-1.5 hover:text-foreground data-[state=on]:bg-background data-[state=on]:text-accent-foreground data-[state=on]:shadow-xs`);
hexo.extend.helper.register('buttonVariants', buttonVariants);
hexo.extend.helper.register('badgeVariants', badgeVariants);
hexo.extend.helper.register('toggleVariants', toggleVariants);

// Compile the component variants once per Hexo process, without a second watcher.
async function componentCSS() {
  const compiler = await compile(`
    @layer theme, base, utilities;
    @import 'tailwindcss/theme.css' layer(theme);
    @import 'tailwindcss/utilities.css' layer(utilities);
    @theme inline {
      --color-background: var(--background);
      --color-foreground: var(--foreground);
      --color-primary: var(--primary);
      --color-primary-foreground: var(--primary-foreground);
      --color-secondary: var(--secondary);
      --color-secondary-foreground: var(--secondary-foreground);
      --color-accent: var(--accent);
      --color-accent-foreground: var(--accent-foreground);
      --color-input: var(--border);
      --color-ring: var(--ring);
    }`, { base: hexo.base_dir, onDependency() {} });
  const classes = [buttonVariants(), buttonVariants({ variant: 'outline', size: 'sm' }),
    buttonVariants({ variant: 'default', size: 'default' }), badgeVariants(), toggleVariants()];
  return optimize(compiler.build(classes.join(' ').split(' ')), { minify: true }).code;
}

const fonts = {
  manrope: '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2',
  instrument: '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2'
};
let styles;
hexo.extend.generator.register('mono-assets', async () => {
  styles ??= await componentCSS();
  const routes = [{ path: 'assets/ui.css', data: styles }];
  for (const [name, file] of Object.entries(fonts)) {
    const src = require.resolve(file);
    routes.push({ path: `assets/${name}.woff2`, data: readFileSync(src) });
    routes.push({ path: `assets/${name}-LICENSE.txt`, data: readFileSync(join(dirname(src), '../LICENSE')) });
  }
  routes.push({ path: 'assets/lucide-LICENSE.txt', data: readFileSync(join(dirname(require.resolve('lucide/package.json')), 'LICENSE')) });
  return routes;
});
