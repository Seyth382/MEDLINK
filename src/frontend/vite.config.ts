import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { Connect, Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

function interfaceDocuments(): Plugin {
  const resolve: Connect.NextHandleFunction = (req, _res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const destination = req.headers['sec-fetch-dest'];
    const html = destination
      ? destination === 'document' || destination === 'iframe'
      : req.headers.accept
          ?.split(',')
          .some((type) => type.trim().split(';')[0] === 'text/html');
    if (!html) return next();
    let pathname: string;
    try {
      pathname = decodeURIComponent(
        new URL(req.url ?? '/', 'http://vite.local').pathname,
      );
    } catch {
      return next();
    }
    if (
      /^\/api(?:\/|$)/.test(pathname) ||
      /^\/(?:assets|src|node_modules)(?:\/|$)/.test(pathname) ||
      pathname.startsWith('/@') ||
      pathname.startsWith('/__') ||
      /(?:^|\/)[^/]*\.[^/]*(?:\/|$)/.test(pathname)
    )
      return next();
    req.url = '/index.html';
    next();
  };
  return {
    name: 'medlink-interface-documents',
    configureServer(server) {
      server.middlewares.use(resolve);
    },
    configurePreviewServer(server) {
      server.middlewares.use(resolve);
    },
  };
}

const proxy = {
  '^/api(?:/|\\?|$)': {
    target: process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:8000',
    changeOrigin: false,
  },
};

export default defineConfig({
  appType: 'mpa',
  plugins: [interfaceDocuments(), react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy,
  },
  preview: { proxy },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
});
