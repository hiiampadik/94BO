// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// GitHub Pages: SITE a BASE nastavuje workflow (actions/configure-pages).
// Lokálně běží web na kořeni.
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'ignore',
  integrations: [react()],
  image: { responsiveStyles: true },
  build: { format: 'directory' },
});
