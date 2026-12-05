import { build } from 'esbuild';
import { mkdirSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
await build({
    absWorkingDir: root,
    entryPoints: {index:'index.ts',lsp:'language-service.ts',cli:'cli.ts',server:'server.ts'},
    outdir:'dist',
    bundle:true,
    packages:'external',
    platform:'node',
    format:'esm',
    target:'node22',
    sourcemap:true,
    logLevel:'info'
});
mkdirSync(new URL('dist/',import.meta.url),{recursive:true});
copyFileSync(new URL('index.d.ts',import.meta.url),new URL('dist/index.d.ts',import.meta.url));

copyFileSync(new URL('lsp.d.ts',import.meta.url),new URL('dist/lsp.d.ts',import.meta.url));
