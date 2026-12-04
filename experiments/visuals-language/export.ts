import { parse, stringify } from 'smol-toml';
import { renderDiagramSvg } from '../../packages/visuals/src/index.ts';
import { compileVisuals } from './compiler.ts';

export type OutputFormat = 'json' | 'toml' | 'svg';

/** Export authored model data, preserving state expressions rather than
 * materializing the initial view. SVG is the only static output. */
export function exportVisuals(source: string, format: OutputFormat, theme: 'light' | 'dark' = 'light'): string {
    const model = compileVisuals(source);
    const json = JSON.stringify(model, null, 2);
    if (format === 'json') return json + '\n';
    if (format === 'svg') return renderDiagramSvg(json, theme);
    if (format !== 'toml') throw new Error('Unknown output format ' + format);
    const toml = stringify(JSON.parse(json));
    function canonical(value: unknown): unknown {
        if (Array.isArray(value)) return value.map(canonical);
        if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0).map(([key,child]) => [key,canonical(child)]));
        return value;
    }
    if (JSON.stringify(canonical(parse(toml))) !== JSON.stringify(canonical(JSON.parse(json)))) throw new Error('TOML conversion would change diagram data');
    return toml;
}
