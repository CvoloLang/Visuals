<script lang="ts">
  import { onMount } from 'svelte';
  import type { editor } from 'monaco-editor';
  import type { DiagramFormat } from '../../../scripts/lib/diagram-formats.ts';

  let { drafts, format, locale, onChange }: {
    drafts: Record<DiagramFormat, string>;
    format: DiagramFormat;
    locale: 'ru' | 'en';
    onChange: (format: DiagramFormat, value: string) => void;
  } = $props();

  let host: HTMLDivElement;
  let instance: editor.IStandaloneCodeEditor | undefined;
  let models: Record<DiagramFormat, editor.ITextModel> | undefined;
  let loaded = $state(false);
  let loadError = $state('');
  let position = $state({ line: 1, column: 1 });
  let viewStates: Partial<Record<DiagramFormat, editor.ICodeEditorViewState | null>> = {};
  let activeFormat = $state<DiagramFormat>();
  let syncing = false;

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
        models = {
          json: monaco.editor.createModel(drafts.json, 'json', monaco.Uri.parse('cvolo://playground/diagram.json')),
          toml: monaco.editor.createModel(drafts.toml, 'toml', monaco.Uri.parse('cvolo://playground/diagram.toml'))
        };
        activeFormat = format;
        instance = monaco.editor.create(host, {
          model: models[format], theme: theme(), automaticLayout: true,
          ariaLabel: locale === 'ru' ? 'Исходник схемы' : 'Diagram source',
          fontSize: 14, lineHeight: 22, tabSize: 2, insertSpaces: true,
          minimap: { enabled: false }, wordWrap: 'on', scrollBeyondLastLine: false,
          renderWhitespace: 'selection', bracketPairColorization: { enabled: true },
          padding: { top: 12, bottom: 12 }, folding: true,
          suggest: { showWords: false }, quickSuggestions: { other: true, comments: false, strings: true },
          scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 }
        });
        for (const syntax of ['json', 'toml'] as const) {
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
      instance?.dispose();
      if (models) for (const model of Object.values(models)) model.dispose();
    };
  });

  $effect(() => {
    const values = { json: drafts.json, toml: drafts.toml }, syntax = format, language = locale;
    if (!loaded || !instance || !models) return;
    syncing = true;
    try {
      for (const key of ['json', 'toml'] as const) {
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
    <span>{format.toUpperCase()} · UTF-8</span>
    <span>{locale === 'ru' ? 'Стр.' : 'Ln'} {position.line}, {locale === 'ru' ? 'стлб.' : 'Col'} {position.column}</span>
  </div>
</div>
