// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

// https://astro.build/config
export default defineConfig({
  // TODO: ganti dengan domain produksi final (dibutuhkan untuk canonical, OG, dan sitemap).
  site: 'https://stadim.example.com',
  output: 'static',
  integrations: [svelte()],
});
