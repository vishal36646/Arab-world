import { defineConfig } from 'astro/config';

// When the final domain is known, add:  site: 'https://your-domain.com'
export default defineConfig({
  server: { port: 4322 },
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'auto' },
});
