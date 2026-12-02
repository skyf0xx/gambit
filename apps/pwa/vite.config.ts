import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LANDING_LOCALES } from './scripts/landing-i18n.mjs';

const root = resolve(import.meta.dirname, '../..');
const appPkg = JSON.parse(readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf8'));

// Origins the built app may talk to. Add self-hosted proxy origins at build
// time: VITE_EXTRA_CONNECT_SRC="https://proxy.example.com https://x.example"
// Editing this list also requires editing vercel.json's CSP header by hand —
// the test in test/vercel.test.ts only checks the two stay in sync when no
// VITE_EXTRA_CONNECT_SRC is set at build time.
export const BASE_CONNECT_SRC = [
  'https://generativelanguage.googleapis.com',
  'https://api.anthropic.com',
  'https://api.openai.com',
  'https://openrouter.ai',
  'https://api.deepseek.com',
];
// Gambit's own Umami Cloud site. Only Vercel builds of this repo count
// usage; a self-hosted build sends nothing unless it sets UMAMI_WEBSITE_ID.
const GAMBIT_UMAMI_ID = 'e95c25a6-54f3-4cd2-a063-b7d401c606d5';
const umamiId = process.env.UMAMI_WEBSITE_ID ?? (process.env.VERCEL ? GAMBIT_UMAMI_ID : '');

const extra = (process.env.VITE_EXTRA_CONNECT_SRC ?? '').split(/\s+/).filter(Boolean);
const connectSrc = [...BASE_CONNECT_SRC, ...extra];

export const csp = (frameAncestors = false) =>
  [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    `connect-src 'self' ${connectSrc.join(' ')}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
    ...(frameAncestors ? ["frame-ancestors 'none'"] : []),
  ].join('; ');

// Strict CSP for production builds only (dev needs HMR inline scripts), as a
// meta tag. The frame-ancestors variant is set as a response header by
// vercel.json instead, since that directive has no effect in a meta tag.
function cspPlugin(): Plugin {
  return {
    name: 'gambit-csp',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp() }, injectTo: 'head-prepend' },
    ],
    generateBundle() {
      // Vendored BMAD material ships with its attribution and license.
      for (const f of ['ATTRIBUTION.md', 'LICENSE']) {
        this.emitFile({
          type: 'asset',
          fileName: `licenses/BMAD/${f}`,
          source: readFileSync(resolve(import.meta.dirname, 'vendor/BMAD', f), 'utf8'),
        });
      }
    },
  };
}

// Link-preview scrapers need absolute URLs for og:image / og:url. Self-hosted
// builds override the origin with SITE_URL (e.g. "https://gambit.example").
const siteUrl = (process.env.SITE_URL || 'https://gambit-notes.vercel.app').replace(/\/+$/, '');

function ogPlugin(): Plugin {
  return {
    name: 'gambit-og',
    transformIndexHtml: (_html, ctx) => {
      // app.html is served at /app (vercel.json rewrite); index.html is the
      // landing page, and <locale>/index.html its translations
      // (scripts/landing-i18n.mjs), each pointing search engines at the rest.
      const app = ctx.path.endsWith('app.html');
      const locale = /^\/([a-z]{2})\/index\.html$/.exec(ctx.path)?.[1];
      const page = `${siteUrl}/${app ? 'app' : locale ? `${locale}/` : ''}`;
      const alternates = app ? [] : [['en', `${siteUrl}/`], ...LANDING_LOCALES.map((l) => [l, `${siteUrl}/${l}/`]), ['x-default', `${siteUrl}/`]];
      return [
        ...alternates.map(([hreflang, href]) => ({ tag: 'link', attrs: { rel: 'alternate', hreflang, href }, injectTo: 'head' as const })),
        { tag: 'meta', attrs: { property: 'og:image', content: `${siteUrl}/og-image.jpg` }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'twitter:image', content: `${siteUrl}/og-image.jpg` }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:url', content: page }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'canonical', href: page }, injectTo: 'head' },
      ];
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    cspPlugin(),
    ogPlugin(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png', 'avatar.webp'],
      manifest: {
        name: 'Gambit',
        short_name: 'Gambit',
        description: 'Local-first strategy and planning with your own model key.',
        theme_color: '#F8F5EE',
        background_color: '#F8F5EE',
        display: 'standalone',
        start_url: '/app',
        icons: [
          { src: 'android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      // The app shell answers only for /app; / is the landing page.
      workbox: { navigateFallback: '/app.html', navigateFallbackAllowlist: [/^\/app/], globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,woff2}'] },
    }),
  ],
  define: {
    __APP_VERSION__: JSON.stringify(appPkg.version),
    __CONNECT_SRC__: JSON.stringify(connectSrc),
    __OLLAMA_PROXY__: JSON.stringify(!!process.env.VERCEL),
    __UMAMI_WEBSITE_ID__: JSON.stringify(umamiId),
  },
  // Font files must never be inlined as data: URIs — the CSP's img-src
  // allows data: but there is no font-src exception for it, so an inlined
  // font would be blocked at runtime. 8KB default -> 0 disables inlining.
  //
  // The skill catalogue ships as raw text, bundled at build time. It goes in
  // a chunk of its own so neither it nor the app code outgrows the service
  // worker's 2 MiB precache limit, and the app works offline as before.
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: (id: string) => (/\/(skills|domain-skills)\/.*\.md\?raw$/.test(id) ? 'skills' : null) }] } },
      input: { landing: resolve(import.meta.dirname, 'index.html'), app: resolve(import.meta.dirname, 'app.html'), ...Object.fromEntries(LANDING_LOCALES.map((l) => [`landing-${l}`, resolve(import.meta.dirname, l, 'index.html')])) },
    },
  },
  server: { fs: { allow: [root] } },
  test: { environment: 'node', include: ['test/**/*.test.{ts,tsx}'], setupFiles: ['test/setup.ts'] },
});
