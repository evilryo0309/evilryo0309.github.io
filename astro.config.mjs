import { satteri } from '@astrojs/markdown-satteri'
import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://evilryo0309.github.io',
  build: { format: 'preserve' },
  // Beside the site and not in node_modules, so a copy of the site builds on its own (tests/build).
  cacheDir: './.astro/cache',
  markdown: { processor: satteri({ features: { smartPunctuation: false } }), shikiConfig: { theme: 'vesper' } },
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
})
