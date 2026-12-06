import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BUILT = new Date().toISOString();

/**
 * Content-Security-Policy: every inline <script> of the built pages is hashed into the header in dist/.htaccess
 * (placeholder __CSP_SCRIPT_HASHES__), so the policy follows the code and no inline script can be injected.
 */
const cspHashes = () => ({
  name: 'csp-hashes',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const root = fileURLToPath(dir);
      const hashes = new Set();
      const walk = async (d) => {
        for (const e of await readdir(d, { withFileTypes: true })) {
          const f = path.join(d, e.name);
          if (e.isDirectory()) await walk(f);
          else if (e.name.endsWith('.html')) {
            const html = await readFile(f, 'utf8');
            for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
              if (/\ssrc=/.test(m[1]) || /type="application\/(ld\+)?json"/.test(m[1])) continue;
              hashes.add(`'sha256-${createHash('sha256').update(m[2]).digest('base64')}'`);
            }
          }
        }
      };
      await walk(root);
      const file = path.join(root, '.htaccess');
      const conf = await readFile(file, 'utf8');
      if (!conf.includes('__CSP_SCRIPT_HASHES__')) throw new Error('CSP: placeholder __CSP_SCRIPT_HASHES__ missing in .htaccess');
      await writeFile(file, conf.replace('__CSP_SCRIPT_HASHES__', [...hashes].join(' ')));
      logger.info(`CSP: ${hashes.size} inline script hash(es) written to .htaccess`);
    },
  },
});

export default defineConfig({
  // Local dev/preview reachable through an ngrok tunnel (Vite blocks unknown hosts otherwise).
  vite: { server: { allowedHosts: ['.ngrok-free.dev', '.ngrok-free.app', '.ngrok.io', '.ngrok.app'] }, preview: { allowedHosts: ['.ngrok-free.dev', '.ngrok-free.app', '.ngrok.io', '.ngrok.app'] } },
  site: 'https://mohamedmelekchtourou.com',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  // The Trophies screen is gone: its old addresses land on the console.
  redirects: {
    '/trophees': '/fr/',
    '/trophies': '/',
  },
  i18n: {
    defaultLocale: 'en',
    locales: ['fr', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    cspHashes(),
    sitemap({
      filter: (page) => !page.includes('/404'),
      changefreq: 'monthly',
      serialize(item) {
        const u = new URL(item.url);
        const p = u.pathname;
        item.priority = p === '/' || p === '/fr/' ? 1.0 : 0.8;
        item.lastmod = BUILT;
        // FR and EN slugs differ (/projets/x/ <-> /projects/x/; English is at the root, the French home is /fr/), so the
        // hreflang pairs are mapped by hand.
        const toFr = [[/^\/projects\//, '/projets/'], [/^\/library\/$/, '/bibliotheque/'], [/^\/profile\/$/, '/profil/'], [/^\/media\/$/, '/medias/'], [/^\/$/, '/fr/']];
        const toEn = [[/^\/projets\//, '/projects/'], [/^\/bibliotheque\/$/, '/library/'], [/^\/profil\/$/, '/profile/'], [/^\/medias\/$/, '/media/'], [/^\/fr\/$/, '/']];
        const isFr = toEn.some(([re]) => re.test(p));
        const fr = isFr ? p : toFr.reduce((s, [re, to]) => s.replace(re, to), p);
        const en = isFr ? toEn.reduce((s, [re, to]) => s.replace(re, to), p) : p;
        item.links = [
          { lang: 'fr', url: u.origin + fr },
          { lang: 'en', url: u.origin + en },
          { lang: 'x-default', url: u.origin + en },
        ];
        return item;
      },
    }),
  ],
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
});
