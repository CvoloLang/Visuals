/** Authored Visuals model, including unevaluated runtime expressions. */
export type VisualsModel = Record<string, unknown>;
export type OutputFormat = 'json' | 'toml' | 'svg';
export declare function compileVisuals(source: string): VisualsModel;
export declare function exportVisuals(source: string, format: OutputFormat, theme?: 'light' | 'dark'): string;
