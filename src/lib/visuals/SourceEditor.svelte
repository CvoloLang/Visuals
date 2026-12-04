<script lang="ts">
  import { onMount } from 'svelte';
  import type { editor } from 'monaco-editor';
  import type { PlaygroundFormat } from './playground-language';

  let { drafts, format, locale, diagnostic, onChange }: {
    drafts: Record<PlaygroundFormat, string>;
    format: PlaygroundFormat;
    locale: 'ru' | 'en';
    diagnostic: string;
    onChange: (format: PlaygroundFormat, value: string) => void;
  } = $props();

  let host: HTMLDivElement;
  let markerApi: typeof import('monaco-editor') | undefined;
  let instance: editor.IStandaloneCodeEditor | undefined;
  let models: Record<PlaygroundFormat, editor.ITextModel> | undefined;
  let loaded = $state(false);
  let loadError = $state('');
  let position = $state({ line: 1, column: 1 });
  let viewStates: Partial<Record<PlaygroundFormat, editor.ICodeEditorViewState | null>> = {};
  let activeFormat = $state<PlaygroundFormat>();
  let syncing = false;
  let lspStatus = $state<'connecting' | 'ready' | 'error'>('connecting');
  let lsp: { dispose(): void } | undefined;

  onMount(() => {
    let disposed = false;
    let themeObserver: MutationObserver | undefined;
    const subscriptions: { dispose(): void }[] = [];
    async function mount() {
      try {
        const { initializeEditor, monaco } = await import('./monaco.client');
        await initializeEditor();
        if (disposed) return;
        const theme = () => document.documentElement.classList.contains('dark') ? 'github-dark' : 'github-light';
        markerApi = monaco;
        models = {
          json: monaco.editor.createModel(drafts.json, 'json', monaco.Uri.parse('cvolo://playground/diagram.json')),
          toml: monaco.editor.createModel(drafts.toml, 'toml', monaco.Uri.parse('cvolo://playground/diagram.toml')),
          cvis: monaco.editor.createModel(drafts.cvis, 'cvis', monaco.Uri.parse('cvolo://playground/diagram.cvis'))
        };
        activeFormat = format;
        instance = monaco.editor.create(host, {
          model: models[format], theme: theme(), automaticLayout: true,
          ariaLabel: locale === 'ru' ? 'Исходник схемы' : 'Diagram source',
          fontSize: 14, lineHeight: 22, tabSize: 2, insertSpaces: true,
          'semanticHighlighting.enabled': true, inlayHints: { enabled: 'on' },
          minimap: { enabled: false }, wordWrap: 'on', scrollBeyondLastLine: false,
          renderWhitespace: 'selection', bracketPairColorization: { enabled: true },
          padding: { top: 12, bottom: 12 }, folding: true,
          suggest: { showWords: false }, quickSuggestions: { other: true, comments: false, strings: true },
          scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 }
        });
        for (const syntax of ['json', 'toml', 'cvis'] as const) {
          const model = models[syntax];
          subscriptions.push(model.onDidChangeContent(() => {
            if (!syncing) onChange(syntax, model.getValue());
          }));
        }
        subscriptions.push(instance.onDidChangeCursorPosition(event => {
          position = { line: event.position.lineNumber, column: event.position.column };
        }));
        themeObserver = new MutationObserver(() => monaco.editor.setTheme(theme()));
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        loaded = true;
      } catch (cause) {
        if (!disposed) loadError = cause instanceof Error ? cause.message : String(cause);
      }
    }
    void mount();
    return () => {
      disposed = true;
      themeObserver?.disconnect();
      for (const subscription of subscriptions) subscription.dispose();
      lsp?.dispose();
      instance?.dispose();
      if (models) for (const model of Object.values(models)) model.dispose();
    };
  });

  $effect(() => {
    const values = { json: drafts.json, toml: drafts.toml, cvis: drafts.cvis }, syntax = format, language = locale;
    if (!loaded || !instance || !models) return;
    syncing = true;
    try {
      for (const key of ['json', 'toml', 'cvis'] as const) {
        const model = models[key];
        if (model.getValue() === values[key]) continue;
        // Builder, conversion and example loading are real undoable edits.
        model.pushStackElement();
        model.pushEditOperations([], [{ range: model.getFullModelRange(), text: values[key] }], () => null);
        model.pushStackElement();
      }
      if (syntax !== activeFormat) {
        if (activeFormat) viewStates[activeFormat] = instance.saveViewState();
        instance.setModel(models[syntax]);
        instance.restoreViewState(viewStates[syntax] ?? null);
        activeFormat = syntax;
        const cursor = instance.getPosition();
        if (cursor) position = { line: cursor.lineNumber, column: cursor.column };
      }
      instance.updateOptions({ ariaLabel: language === 'ru' ? 'Исходник схемы' : 'Diagram source' });
    } finally { syncing = false; }
  });

  $effect(() => {
    const message = diagnostic;
    // Track the draft to clear markers immediately when typing.
    const source = drafts.cvis;
    if (!loaded || !models || !markerApi || models.cvis.getValue() !== source) return;
    const match = /^(\d+):(\d+):\s*(.*)/s.exec(message);
    const line = Math.max(1, Math.min(models.cvis.getLineCount(), Number(match?.[1] ?? 1)));
    const column = Math.max(1, Math.min(models.cvis.getLineMaxColumn(line), Number(match?.[2] ?? 1)));
    markerApi.editor.setModelMarkers(models.cvis, 'visuals-compiler', message ? [{
      severity: markerApi.MarkerSeverity.Error, message,
      startLineNumber: line, endLineNumber: line, startColumn: column,
      endColumn: Math.min(column + 1, models.cvis.getLineMaxColumn(line))
    }] : []);
  });

  $effect(() => {
    if (!loaded || format !== 'cvis' || !models || !markerApi || lsp) return;
    let cancelled = false;
    const model = models.cvis, api = markerApi;
    void import('./lsp.client').then(({ connectVisualsLanguage }) => {
      if (!cancelled) lsp = connectVisualsLanguage(api, model, status => lspStatus = status);
    }).catch(error => { lspStatus = 'error'; console.error('CVIS language server initialization failed', error); });
    return () => { cancelled = true; };
  });

  export function undo() { instance?.trigger('toolbar', 'undo', null); }
  export function redo() { instance?.trigger('toolbar', 'redo', null); }
  export function formatSource() { void instance?.getAction('editor.action.formatDocument')?.run(); }
</script>

<div class="relative flex min-h-0 flex-1 flex-col" data-editor-ready={loaded} data-editor-format={activeFormat}>
  <div bind:this={host} id="visual-source" class="min-h-0 flex-1 overflow-hidden"></div>
  {#if !loaded}
    <div class="absolute inset-0 grid place-items-center p-6 text-sm text-zinc-500">
      {#if loadError}<p role="alert">{locale === 'ru' ? 'Ошибка редактора: ' : 'Editor initialization failed: '}{loadError}</p>
      {:else}<p>{locale === 'ru' ? 'Загрузка редактора…' : 'Loading editor…'}</p>{/if}
    </div>
  {/if}
  <div class="flex shrink-0 items-center justify-between border-t border-zinc-200 px-3 py-1.5 text-xs text-zinc-500 dark:border-zinc-800">
    <span>{format.toUpperCase()} · UTF-8 {#if format === 'cvis'}<span data-cvis-lsp-status={lspStatus}> · LSP: {lspStatus === 'ready' ? (locale === 'ru' ? 'готов' : 'ready') : lspStatus === 'error' ? (locale === 'ru' ? 'ошибка' : 'error') : (locale === 'ru' ? 'подключение' : 'connecting')}</span>{/if}</span>
    <span>{locale === 'ru' ? 'Стр.' : 'Ln'} {position.line}, {locale === 'ru' ? 'стлб.' : 'Col'} {position.column}</span>
  </div>
</div>
