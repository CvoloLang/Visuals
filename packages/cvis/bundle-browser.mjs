import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
await build({
    absWorkingDir: root,
    entryPoints: {
        compiler: '../../src/lib/visuals/compiler.worker.ts',
        language: 'browser-server.ts'
    },
    outdir: 'browser',
    bundle: true,
    platform: 'browser',
    format: 'esm',
    target: 'es2022',
    sourcemap: true,
    logLevel: 'info'
});
