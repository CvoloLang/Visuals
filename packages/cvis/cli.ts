#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { compileVisuals } from './compiler.ts';
import { exportVisuals, type OutputFormat } from './export.ts';

const usage = [
    'Usage: cvis check <input.cvis> [more.cvis ...]',
    '       cvis export <input.cvis> [json|toml|svg] [output-file] [light|dark]',
    '       cvis <input.cvis> [json|toml|svg] [output-file] [light|dark]',
    '       cvis --help'
].join('\n');

function readSource(input: string): string {
    return readFileSync(input === '-' ? 0 : input,'utf8');
}

function check(inputs: string[]): void {
    if (!inputs.length) throw new Error(usage);
    for (const input of inputs) {
        try {
            compileVisuals(readSource(input));
        } catch (cause) {
            console.error(input + ': ' + (cause instanceof Error ? cause.message : String(cause)));
            process.exitCode = 1;
        }
    }
}

function run(args: string[]): void {
    if (args.length === 1 && ['--help','-h'].includes(args[0])) {
        console.log(usage);
        return;
    }
    if (args[0] === 'check') {
        check(args.slice(1));
        return;
    }
    if (args[0] === 'export') args = args.slice(1);
    const [input, format = 'json', output, theme = 'light', ...extra] = args;
    if (!input || extra.length || !['json','toml','svg'].includes(format) || !['light','dark'].includes(theme)) {
        throw new Error(usage);
    }
    try {
        const result = exportVisuals(readSource(input),format as OutputFormat,theme as 'light' | 'dark');
        if (output && output !== '-') writeFileSync(output,result,'utf8');
        else process.stdout.write(result);
    } catch (cause) {
        throw new Error(input + ': ' + (cause instanceof Error ? cause.message : String(cause)),{cause});
    }
}

try {
    run(process.argv.slice(2));
} catch (cause) {
    console.error(cause instanceof Error ? cause.message : String(cause));
    process.exitCode = 1;
}
