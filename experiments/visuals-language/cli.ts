import { readFileSync, writeFileSync } from 'node:fs';
import { exportVisuals, type OutputFormat } from './export.ts';

try {
    const [input, format = 'json', output, theme = 'light', ...extra] = process.argv.slice(2);
    if (!input || extra.length || !['json','toml','svg'].includes(format) || !['light','dark'].includes(theme)) {
        throw new Error('Usage: npm run compile -- input.cvis [json|toml|svg] [output-file] [light|dark]');
    }
    const result = exportVisuals(readFileSync(input,'utf8'), format as OutputFormat, theme as 'light' | 'dark');
    if (output) writeFileSync(output,result,'utf8');
    else process.stdout.write(result);
} catch (cause) {
    console.error(cause instanceof Error ? cause.message : String(cause));
    process.exitCode = 1;
}
