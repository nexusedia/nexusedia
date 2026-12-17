// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// Nexusedia is a static-first website. Set SITE_URL in the environment
// when the real domain is final; the placeholder is only for local builds.
const siteUrl = process.env.SITE_URL ?? 'https://nexusedia.example.com';

export default defineConfig({
  site: siteUrl,
  output: 'static',
  trailingSlash: 'ignore',
  vite: {
    plugins: [tailwindcss()],
  },
});
