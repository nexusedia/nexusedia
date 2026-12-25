// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';

// Nexusedia is a static-first website. Set SITE_URL in the environment
// when the real domain is final; the placeholder is only for local builds.
const siteUrl = process.env.SITE_URL ?? 'https://nexusedia.1mshakir111.workers.dev';

export default defineConfig({
  site: siteUrl,
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
