import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, searchForWorkspaceRoot } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: '@cvolo/visuals/client', replacement: root + 'packages/visuals/dist/client.js' },
      { find: '@cvolo/visuals/styles.css', replacement: root + 'packages/visuals/dist/diagram.css' },
      { find: '@cvolo/visuals/schema.json', replacement: root + 'packages/visuals/diagram.schema.json' },
      { find: '@cvolo/visuals', replacement: root + 'packages/visuals/dist/index.js' }
    ]
  },
  plugins: [tailwindcss(), sveltekit()],
  optimizeDeps: {
    include: ['shiki', 'monaco-editor', '@shikijs/monaco', '@lucide/svelte', 'bits-ui', 'i18next', 'smol-toml']
  },
  server: { fs: { strict: true, allow: [searchForWorkspaceRoot(root)] } }
});
