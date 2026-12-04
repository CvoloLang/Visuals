import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker.js?worker';
import JsonWorker from 'monaco-editor/esm/vs/language/json/json.worker.js?worker';
import { shikiToMonaco } from '@shikijs/monaco';
import { createHighlighter } from 'shiki';
import grammar from '../../../experiments/visuals-language/syntaxes/visuals.tmLanguage.json';
import schema from '../../../packages/visuals/diagram.schema.json';

let initialization: Promise<void> | undefined;

/** Initialize the host editor once. All assets and workers are bundled by
 * Vite; the renderer package has no dependency on this integration. */
export function initializeEditor(): Promise<void> {
  initialization ??= (async () => {
    const environment = globalThis as typeof globalThis & {
      MonacoEnvironment?: { getWorker: (id: string, label: string) => Worker };
    };
    environment.MonacoEnvironment = {
      getWorker: (_id, label) => label === 'json' ? new JsonWorker() : new EditorWorker()
    };
    if (!monaco.languages.getLanguages().some(language => language.id === 'toml')) {
      monaco.languages.register({ id: 'toml', extensions: ['.toml'] });
    }
    monaco.languages.setLanguageConfiguration('toml', {
      comments: { lineComment: '#' },
      brackets: [['{', '}'], ['[', ']']],
      autoClosingPairs: [{ open: '{', close: '}' }, { open: '[', close: ']' }, { open: '"', close: '"' }, { open: "'", close: "'" }],
      surroundingPairs: [{ open: '{', close: '}' }, { open: '[', close: ']' }, { open: '"', close: '"' }, { open: "'", close: "'" }]
    });
    monaco.languages.register({ id: 'cvis', extensions: ['.cvis'] });
    monaco.languages.setLanguageConfiguration('cvis', {
      comments: { lineComment: '//', blockComment: ['/*', '*/'] },
      brackets: [['{', '}'], ['[', ']'], ['(', ')']],
      autoClosingPairs: [{ open: '{', close: '}' }, { open: '[', close: ']' }, { open: '(', close: ')' }, { open: '"', close: '"' }]
    });
    const highlighter = await createHighlighter({
      themes: ['github-dark', 'github-light'],
      langs: ['json', 'toml', { ...grammar, name: 'cvis' }]
    });
    // Both Monaco distributions expose the same standalone API. Shiki
    // declares its adapter against monaco-editor-core, not the full bundle.
    shikiToMonaco(highlighter, monaco as unknown as Parameters<typeof shikiToMonaco>[1]);
    monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
      validate: true,
      allowComments: false,
      enableSchemaRequest: false,
      schemas: [{ uri: 'cvolo://schemas/diagram.json', fileMatch: ['**/diagram.json'], schema }]
    });
  })().catch(cause => {
    initialization = undefined;
    throw cause;
  });
  return initialization;
}

export { monaco };
