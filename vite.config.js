import { renderSeries } from './content/render.mjs';
import { defineConfig } from 'vite';
import { resolve } from 'path';
import { readFileSync, existsSync, mkdirSync, copyFileSync, readdirSync } from 'fs';

const __dirname = import.meta.dirname;

/**
 * htmlPartials — custom Vite plugin.
 *
 * Replaces <!--#include file="path/to/partial.html"--> directives
 * with the file contents before Vite processes the HTML.
 * Also injects per-page data (active nav link, lang, alternate URL)
 * via <!--#page data-key="value"--> front-matter comments.
 *
 * This removes the need for an external templating dependency.
 */
function htmlPartials() {
  const pageContent = JSON.parse(readFileSync(resolve(__dirname, 'content/pages.json'), 'utf8'));
  return {
    name: 'html-partials',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const base = resolve(__dirname, 'src');

        // 1. Parse page metadata from <!--#page key="value" --> comments
        const meta = {};
        html = html.replace(/<!--#page\s+(.*?)-->/gs, (_, attrs) => {
          const matches = [...attrs.matchAll(/(\w+)="([^"]*)"/g)];
          matches.forEach(([, k, v]) => { meta[k] = v; });
          return '';
        });

        // Replace editor-managed, text-only content. Values are escaped so
        // content editors can never inject markup or scripts into the site.
        html = html.replace(/\{\{content:([\w.]+)\}\}/g, (_, key) => {
          const value = key.split('.').reduce((node, part) => node?.[part], pageContent);
          if (typeof value !== 'string') {
            console.warn(`[page-content] Missing value: ${key}`);
            return '';
          }
          return value.replace(/[&<>"']/g, char => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
          })[char]);
        });

        // 2. Resolve <!--#include file="..." --> to file contents
        html = html.replace(/<!--#include\s+file="([^"]+)"\s*-->/g, (match, filePath) => {
          const abs = resolve(base, filePath);
          if (!existsSync(abs)) {
            console.warn(`[html-partials] Missing partial: ${abs}`);
            return `<!-- MISSING: ${filePath} -->`;
          }
          let partial = readFileSync(abs, 'utf8');

          // Inject page-specific values into partials
          // Active nav: inject class="active" only on <a> tags inside <nav>,
          // matching the exact filename. The wordmark also uses href="index.html"
          // so we scope the replacement to only links inside .mainnav.
          if (meta.page) {
            const escaped = meta.page.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            // Replace inside the nav block only: find nav, inject, put nav back
            partial = partial.replace(
              /(<nav class="mainnav"[^>]*>)([\s\S]*?)(<\/nav>)/,
              (_, open, navBody, close) => {
                const updated = navBody.replace(
                  new RegExp(`(href="${escaped}")`),
                  '$1 class="active"'
                );
                return open + updated + close;
              }
            );
          }
          // Language alternate link
          if (meta.lang)   partial = partial.replace(/\[\[lang\]\]/g,   meta.lang);
          if (meta.altUrl) partial = partial.replace(/\[\[altUrl\]\]/g, meta.altUrl);
          if (meta.altLang) partial = partial.replace(/\[\[altLang\]\]/g, meta.altLang);
          if (meta.ticker) partial = partial.replace(/\[\[ticker\]\]/g, meta.ticker);

          return partial;
        });

        if (html.includes('<!--series-catalogue-->')) {
          const series = JSON.parse(readFileSync(resolve(__dirname, 'content/bali.json'), 'utf8'));
          const lang = meta.page.endsWith('-en.html') ? 'en' : 'es';
          const content = renderSeries(series, lang);
          html = html.replace('<!--series-catalogue-->', '<div id="series-catalogue">' + content + '</div><!--series-end-->');
        }
        if (process.env.VITE_MOBILE_APP_PREVIEW === '1') {
          html = html.replace('</head>', '<link rel="manifest" href="/mobile-app.webmanifest"><link rel="apple-touch-icon" href="/app-icon-192.png"></head>');
        }
        return html;
      }
    }
  };
}

// Enumerate published HTML entry points in src/
// Vite MPA: each listed HTML file is its own entry
const pages = [
  'index', 'portfolio', 'sobre-mi', 'contacto', 'video',
  'taller-volver-a-mirar', 'muestra',
  'index-en', 'portfolio-en', 'sobre-mi-en',
  'contacto-en', 'video-en', 'taller-volver-a-mirar-en',
];

const input = Object.fromEntries(
  pages.map(p => [p, resolve(__dirname, `src/${p}.html`)])
);

/** copyEditor — copies editor/ static files into dist/editor/ after build. */
function copyAdminTools() {
  return {
    name: 'copy-editor',
    closeBundle() {
      for (const directory of ['editor', 'content-editor', 'admin']) {
        const src = resolve(__dirname, directory);
        const dest = resolve(__dirname, 'dist', directory);
        mkdirSync(dest, { recursive: true });
        for (const f of readdirSync(src)) {
          if (['.py', '.mjs', '.md'].some(ext => f.endsWith(ext))) continue;
          copyFileSync(resolve(src, f), resolve(dest, f));
        }
      }
      for (const [directory, name] of [['editor', 'series'], ['content-editor', 'textos']]) {
        copyFileSync(resolve(__dirname, directory, 'index.html'), resolve(__dirname, 'dist/admin', name + '.html'));
      }
    }
  };
}

export default defineConfig({
  root: 'src',
  appType: 'mpa',
  base: '/',
  publicDir: resolve(__dirname, 'src/public'),

  plugins: [
    htmlPartials(),
    copyAdminTools(),
  ],

  css: {
    devSourcemap: true,
  },

  build: {
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
    minify: 'terser',
    terserOptions: {
      compress: { drop_console: true },
    },
    rollupOptions: {
      input,
      output: {
        // Deterministic asset names — avoids cache-busting churn on unchanged files
        assetFileNames: 'assets/[name]-[hash][extname]',
        chunkFileNames: 'js/[name]-[hash].js',
        entryFileNames: 'js/[name]-[hash].js',
      },
    },
    // Separate CSS per page is not needed — one shared bundle is fine
    // since all pages share the same CSS
    cssCodeSplit: false,
  },

  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@css': resolve(__dirname, 'src/css'),
      '@js': resolve(__dirname, 'src/js'),
      '@components': resolve(__dirname, 'src/components'),
    },
  },

  server: {
    port: 5173,
    open: true,
  },
});
