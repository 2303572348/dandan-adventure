import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  base: './',
  define: { __GAME_VERSION__: JSON.stringify(process.env.npm_package_version ?? '2.0.0') },
  plugins: loadEnv(mode, process.cwd()).VITE_ENABLE_MOBILE === 'true' ? [{
    name: 'mobile-app-metadata',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { name: 'apple-mobile-web-app-capable', content: 'yes' } },
      { tag: 'meta', attrs: { name: 'mobile-web-app-capable', content: 'yes' } },
      { tag: 'meta', attrs: { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' } },
      { tag: 'link', attrs: { rel: 'manifest', href: './manifest.webmanifest' } },
      { tag: 'link', attrs: { rel: 'apple-touch-icon', href: './icon.svg' } },
    ],
  }] : [],
  server: {
    host: true,
    port: 5173,
    strictPort: false,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
}));
