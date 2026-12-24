import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * GitHub Pages serves project sites from /<repository>/. The workflow passes the real repository
 * name in BASE_PATH; locally the default matches the expected repository name.
 * The same base is used in dev, so path problems show up before deployment.
 */
function basePath(): string {
  const value = process.env.BASE_PATH ?? '/maths-battle/';
  if (!/^\/([A-Za-z0-9._-]+\/)*$/.test(value)) {
    throw new Error(`BASE_PATH must look like "/repo-name/" (got "${value}")`);
  }
  return value;
}

const base = basePath();

/**
 * GitHub Pages cannot send custom HTTP headers, so the Content Security Policy is a meta tag.
 * Build only: the dev server injects inline scripts that this policy would block.
 * 'unsafe-inline' for styles covers React style attributes (progress bar widths) only.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

const contentSecurityPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
    { tag: 'meta', attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' }, injectTo: 'head' },
  ],
};

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    contentSecurityPolicy,
    VitePWA({
      // 'prompt' so a new version never reloads the page in the middle of a round.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: base,
        name: 'Family Maths Battle',
        short_name: 'Maths Battle',
        description: 'Family maths practice for UK 11+ preparation.',
        lang: 'en-GB',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#eef2ff',
        theme_color: '#4f46e5',
        // Relative to the manifest URL, so they resolve under the base path.
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
      devOptions: {
        enabled: true,
        navigateFallback: 'index.html',
      },
    }),
  ],
});
