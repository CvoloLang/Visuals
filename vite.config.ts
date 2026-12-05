import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, searchForWorkspaceRoot } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  plugins: [tailwindcss(), sveltekit()],
  optimizeDeps: {
    include: ['shiki', 'monaco-editor', '@shikijs/monaco', '@lucide/svelte', 'bits-ui', 'i18next', 'smol-toml']
  },
  server: { fs: { strict: true, allow: [searchForWorkspaceRoot(root)] } }
});
