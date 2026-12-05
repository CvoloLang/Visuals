<script lang="ts">
  import { onMount } from 'svelte';
  import { base } from '$app/paths';
  import WorkspaceSelect from '$lib/visuals/WorkspaceSelect.svelte';
  import Builder from '$lib/visuals/Builder.svelte';
  import SourceEditor from '$lib/visuals/SourceEditor.svelte';
  import { Braces, Copy, FileCode, PanelLeft, Redo2, Undo2, ArrowLeftRight, BookOpen, RotateCcw, Moon, Sun, Github } from '@lucide/svelte';
  import { convertDiagramDocument, readDiagramFence, type DiagramFormat } from '../../../scripts/lib/diagram-formats.ts';
  import { normalizePlaygroundSource, type PlaygroundFormat } from '$lib/visuals/playground-language';
  import wave from '../../../packages/cvis/examples/wave.cvis?raw';
  import network from '../../../packages/cvis/examples/network.cvis?raw';
  import pendulum from '../../../packages/cvis/examples/pendulum.cvis?raw';
  import counter from '../../../packages/cvis/examples/counter.cvis?raw';
  import components from '../../../packages/cvis/examples/components.cvis?raw';
  import { renderDiagramFigure } from '@cvolo/visuals';
  import { enhanceDiagrams } from '@cvolo/visuals/client';

  const example = {
    title: 'Interactive formula',
    controls: [{ kind: 'slider', id: 'a', label: 'Amplitude', min: 0, max: 3, step: 0.1, default: 1 }],
    data: { samples: { $op: 'linspace', args: [-6, 6, 61] } },
    body: { kind: 'column', children: [
      { kind: 'math', latex: 'y = a\\sin(x)', style: { fontSize: 24 } },
      { kind: 'chart', id: 'wave', chartType: 'line', xValues: { $ref: 'samples' }, yDomain: [-3, 3],
        series: [{ id: 'value', label: 'y', values: { $map: { $ref: 'samples' }, as: 'x',
          template: { $op: 'mul', args: [{ $var: 'a' }, { $op: 'sin', args: [{ $var: 'x' }] }] } } }] }
    ] }
  };
  const toml = [
    'title = "Interactive formula"', '',
    '[[controls]]', 'kind = "slider"', 'id = "a"', 'label = "Amplitude"',
    'min = 0', 'max = 3', 'step = 0.1', 'default = 1', '',
    '[data]', 'samples = { "$op" = "linspace", args = [-6, 6, 61] }', '',
    '[body]', 'kind = "column"', '',
    '[[body.children]]', 'kind = "math"', "latex = 'y = a\\sin(x)'", 'style = { fontSize = 24 }', '',
    '[[body.children]]', 'kind = "chart"', 'id = "wave"', 'chartType = "line"',
    'xValues = { "$ref" = "samples" }', 'yDomain = [-3, 3]', '',
    '[[body.children.series]]', 'id = "value"', 'label = "y"',
    'values = { "$map" = { "$ref" = "samples" }, as = "x", template = { "$op" = "mul", args = [{ "$var" = "a" }, { "$op" = "sin", args = [{ "$var" = "x" }] }] } }'
  ].join('\n');
  let format = $state<PlaygroundFormat>('toml');
  let drafts = $state<Record<PlaygroundFormat, string>>({ toml, json: JSON.stringify(example, null, 2), cvis: wave });
  let sourceEditor: ReturnType<typeof SourceEditor> | undefined = $state();
  let split = $state(50);
  let editorPane: HTMLElement;
  let previewPane: HTMLElement;
  let dragging = $state(false);
  let showBuilder = $state(false);
  let builderVisible = $derived(showBuilder && format !== 'cvis');
  let dslExample = $state('wave');
  const dslExamples: Record<string,string> = {wave,network,pendulum,counter,components};
  let dslDiagnostic = $state('');
  let locale = $state<'ru' | 'en'>('en');
  let preview = $state<HTMLDivElement>();
  let error = $state('');
  let valid = $state(false);
  let checking = $state(true);
  let copyStatus = $state('');
  let ready = $state(false);
  let dark = $state(false);
  let conversionError = $state('');
  let ru = $derived(locale === 'ru');

  onMount(() => {
    dark = document.documentElement.classList.contains('dark');
    if (new URLSearchParams(location.search).get('lang') === 'ru') locale = 'ru';
    try {
      const cvisSource = sessionStorage.getItem('cvolo-cvis-book-example');
      if (cvisSource !== null) {
        sessionStorage.removeItem('cvolo-cvis-book-example');
        drafts.cvis = cvisSource;
        format = 'cvis';
      }
      const incoming = sessionStorage.getItem('cvolo-visuals-import');
      if (incoming) {
        sessionStorage.removeItem('cvolo-visuals-import');
        const document = readDiagramFence(incoming);
        drafts[document.format] = document.source;
        format = document.format;
      }
    } catch (cause) {
      conversionError = cause instanceof Error ? cause.message : String(cause);
    }
    const cleanup = preview ? enhanceDiagrams(preview) : () => {};
    ready = true;
    return cleanup;
  });

  $effect(() => {
    const source = drafts[format], syntax = format, language = locale, host = preview;
    if (!ready || !host) return;
    checking = true;
    copyStatus = '';
    let cancelled = false;
    dslDiagnostic = '';
    const timer = window.setTimeout(async () => {
      try {
        const normalized = await normalizePlaygroundSource(source, syntax);
        if (cancelled) return;
        // The figure renderer validates defaults, finite choices, styles,
        // expressions, geometry and actions before returning safe markup.
        const html = renderDiagramFigure(normalized, language, 'playground', syntax === 'cvis' ? normalized : source, syntax === 'cvis' ? 'json' : syntax);
        host.innerHTML = html;
        error = '';
        valid = true;
      } catch (cause) {
        if (cancelled) return;
        error = cause instanceof Error ? cause.message : String(cause);
        if (syntax === 'cvis') dslDiagnostic = error;
        // Keep the last valid figure visible, clearly marked as stale.
      } finally {
        if (!cancelled) checking = false;
      }
    }, 200);
    return () => { cancelled = true; window.clearTimeout(timer); };
  });

  function toggleTheme() {
    dark = !dark;
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.setItem('cvolo-visuals-theme', dark ? 'dark' : 'light'); } catch {}
  }

  function replaceDraft(syntax: PlaygroundFormat, source: string) {
    drafts[syntax] = source;
  }

  function startResize(event: PointerEvent) {
    if (event.button !== 0) return;
    dragging = true;
    event.currentTarget instanceof HTMLElement && event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  function resize(event: PointerEvent) {
    if (!dragging) return;
    const left = editorPane.getBoundingClientRect().left;
    const right = previewPane.getBoundingClientRect().right;
    split = Math.max(25, Math.min(75, (event.clientX - left) / (right - left) * 100));
  }

  function resizeKey(event: KeyboardEvent) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    split = event.key === 'Home' ? 25 : event.key === 'End' ? 75 : Math.max(25, Math.min(75, split + (event.key === 'ArrowLeft' ? -5 : 5)));
  }

  async function convert(target?: DiagramFormat) {
    const syntax = format, source = drafts[syntax];
    const destination = target ?? (syntax === 'json' ? 'toml' : 'json');
    conversionError = '';
    try {
      const normalized = await normalizePlaygroundSource(source, syntax);
      const result = convertDiagramDocument(normalized, 'json', destination);
      if (format !== syntax || drafts[syntax] !== source) return;
      replaceDraft(destination, result);
      format = destination;
    } catch (cause) {
      if (format === syntax && drafts[syntax] === source) conversionError = cause instanceof Error ? cause.message : String(cause);
    }
  }

  async function copyMarkdown() {
    const fence = '\x60\x60\x60';
    try {
      const source = drafts[format], syntax = format;
      // Book Markdown currently accepts JSON/TOML only.
      const text = syntax === 'cvis' ? await normalizePlaygroundSource(source, syntax) : source;
      await navigator.clipboard.writeText(fence + 'diagram ' + (syntax === 'cvis' ? 'json' : syntax) + '\n' + text + '\n' + fence);
      copyStatus = ru ? 'Скопировано' : 'Copied';
    } catch {
      copyStatus = ru ? 'Не удалось скопировать. Выделите исходник вручную.' : 'Copy failed. Select the source manually.';
    }
  }

  function resetExample() {
    conversionError = '';
    replaceDraft(format, format === 'cvis' ? dslExamples[dslExample] : format === 'toml' ? toml : JSON.stringify(example, null, 2));
  }
</script>

<svelte:head>
  <title>{ru ? 'Редактор схем' : 'Visuals playground'} - Cvolo</title>
</svelte:head>

<main class="workspace" class:dragging>
  <div class="workspace-toolbar">
    <div class="flex min-w-0 items-center gap-2">
      <FileCode class="size-5 shrink-0 text-teal-500" />
      <h1 class="whitespace-nowrap font-semibold">{ru ? 'Редактор схем' : 'Visuals Playground'}</h1>
    </div>
    <div class="toolbar-group">
      <button type="button" class="tool" data-playground-builder disabled={format === "cvis"} aria-pressed={builderVisible} onclick={() => showBuilder = !showBuilder} title={ru ? 'Структура' : 'Structure'}><PanelLeft class="size-4" /><span>{ru ? 'Структура' : 'Structure'}</span></button>
      <span class="toolbar-divider"></span>
      <button type="button" class="tool icon-tool" data-playground-undo onclick={() => sourceEditor?.undo()} aria-label="Undo" title="Undo (Ctrl+Z)"><Undo2 class="size-4" /></button>
      <button type="button" class="tool icon-tool" data-playground-redo onclick={() => sourceEditor?.redo()} aria-label="Redo" title="Redo"><Redo2 class="size-4" /></button>
      <button type="button" class="tool" onclick={resetExample}><RotateCcw class="size-4" /><span>{ru ? 'Пример' : 'Example'}</span></button>
    </div>
    <div class="toolbar-group ml-auto">
      <a class="tool" href={base + '/docs/' + locale + '/01-introduction/' }><BookOpen class="size-4" /><span>{ru ? 'Книга CVIS' : 'CVIS Book'}</span></a>
      <a class="tool icon-tool" href="https://github.com/CvoloLang/Visuals" target="_blank" rel="noreferrer" aria-label="GitHub"><Github class="size-4" /></a>
      <button type="button" class="tool icon-tool" onclick={toggleTheme} aria-label={ru ? "Переключить тему" : "Toggle theme"}>{#if dark}<Sun class="size-4" />{:else}<Moon class="size-4" />{/if}</button>
      <WorkspaceSelect id="visual-language" label="Language" value={locale} items={[{value:'en',label:'EN'},{value:'ru',label:'RU'}]} onChange={value => { if (value === 'en' || value === 'ru') locale = value; }} />
    </div>
  </div>
  <div class="workspace-panes" class:with-builder={builderVisible} style:--editor-split={split + 'fr'} style:--preview-split={(100 - split) + 'fr'}>
    {#if builderVisible}
      <aside class="builder-pane">
        <div class="pane-heading"><PanelLeft class="size-4 text-zinc-500" />{ru ? 'Структура' : 'Structure'}</div>
        <div class="builder-scroll">
          {#if format !== "cvis"}
          {#key format}
            <Builder source={drafts[format]} {format} {locale} onChange={value => replaceDraft(format, value)} />
          {/key}
          {/if}
        </div>
      </aside>
    {/if}
    <section class="editor-pane" bind:this={editorPane}>
      <div class="pane-heading editor-toolbar">
        <div class="flex items-center gap-2">
          <FileCode class="size-4 text-teal-500" />
          <span class="font-mono text-xs">diagram.{format}</span>
        </div>
        <div class="toolbar-group ml-auto">
          <WorkspaceSelect id="visual-format" label={ru ? 'Формат' : 'Format'} value={format} items={[{value:'toml',label:'TOML'},{value:'json',label:'JSON'},{value:'cvis',label:'CVIS'}]} onChange={value => { if (value === 'toml' || value === 'json' || value === 'cvis') format = value; }} />
          {#if format === 'cvis'}
            <WorkspaceSelect id="visual-example" label={ru ? 'Пример DSL' : 'DSL example'} value={dslExample} items={Object.keys(dslExamples).map(value => ({value,label:value[0].toUpperCase()+value.slice(1)}))} onChange={value => { dslExample = value; resetExample(); }} />
            <button type="button" class="tool" data-cvis-export="json" onclick={() => convert('json')}>JSON</button>
            <button type="button" class="tool" data-cvis-export="toml" onclick={() => convert('toml')}>TOML</button>
          {:else}
          <button type="button" class="tool icon-tool" data-playground-convert onclick={() => convert()} title={ru ? 'Преобразовать в ' + (format === 'json' ? 'TOML' : 'JSON') : 'Convert to ' + (format === 'json' ? 'TOML' : 'JSON')} aria-label={ru ? 'Преобразовать формат' : 'Convert format'}><ArrowLeftRight class="size-4" /></button>
          {/if}
          {#if format === 'json' || format === 'cvis'}<button type="button" class="tool icon-tool" onclick={() => sourceEditor?.formatSource()} title={ru ? 'Форматировать исходник' : 'Format source'} aria-label="Format source"><Braces class="size-4" /></button>{/if}
          <button type="button" class="tool icon-tool" data-playground-copy onclick={copyMarkdown} title={ru ? 'Копировать Markdown' : 'Copy Markdown'} aria-label={ru ? 'Копировать Markdown' : 'Copy Markdown'}><Copy class="size-4" /></button>
        </div>
      </div>
      <SourceEditor bind:this={sourceEditor} {drafts} {format} {locale} diagnostic={dslDiagnostic} onChange={replaceDraft} />
      {#if conversionError}<div class="pane-message text-red-600 dark:text-red-400" data-playground-conversion-error role="alert">{conversionError}</div>{/if}
      {#if copyStatus}<div class="pane-message" role="status">{copyStatus}</div>{/if}
    </section>
    <div class="splitter" role="separator" tabindex="0" aria-label={ru ? 'Размер панелей' : 'Resize editor and preview'} aria-orientation="vertical" aria-valuemin={25} aria-valuemax={75} aria-valuenow={Math.round(split)}
      onpointerdown={startResize} onpointermove={resize} onpointerup={() => dragging = false} onpointercancel={() => dragging = false} onlostpointercapture={() => dragging = false} onkeydown={resizeKey}></div>
    <section class="preview-pane" bind:this={previewPane}>
      <div class="pane-heading">
        <span>{ru ? 'Предпросмотр' : 'Preview'}</span>
        <span data-playground-status role="status" aria-live="polite" class="ml-auto text-xs">
          {#if checking}<span class="text-zinc-500">{ru ? 'Проверка…' : 'Checking…'}</span>
          {:else if error}<span class="text-red-600 dark:text-red-400">{ru ? 'Ошибка' : 'Error'}</span>{#if valid}<span class="ml-2 text-zinc-500">{ru ? 'Показана предыдущая корректная версия.' : 'Showing the last valid version.'}</span>{/if}
          {:else if valid}<span class="text-green-700 dark:text-green-400">{ru ? 'Корректная схема' : 'Valid diagram'}</span>{/if}
          {#if error}<span class="sr-only">{error}</span>{/if}
        </span>
      </div>
      {#if error}<pre data-playground-error class="pane-message max-h-40 overflow-auto whitespace-pre-wrap break-words text-red-600 dark:text-red-400">{error}</pre>{/if}
      <div class="preview-scroll">
        <div bind:this={preview} data-playground-preview></div>
      </div>
    </section>
  </div>
</main>

<style>
  .workspace { display: flex; flex-direction: column; height: calc(100dvh - var(--header-h)); min-height: 0; width: 100%; color: var(--work-fg); background: var(--work-bg); --work-bg: #f4f4f5; --work-panel: #fff; --work-fg: #27272a; --work-border: #e4e4e7; --work-hover: #e4e4e7; --work-active: var(--brand-selected); }
  :global(.dark) .workspace { --work-bg: #09090b; --work-panel: var(--brand-code-surface); --work-fg: #e4e4e7; --work-border: #27272a; --work-hover: #27272a; --work-active: var(--brand-selected); }
  .workspace-toolbar { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; padding: 8px 14px; border-bottom: 1px solid var(--work-border); background: var(--work-panel); flex-shrink: 0; }
  .toolbar-group { display: flex; align-items: center; gap: 4px; }
  .toolbar-divider { width: 1px; height: 20px; background: var(--work-border); margin: 0 4px; }
  .tool { display: inline-flex; align-items: center; gap: 6px; padding: 6px 8px; border-radius: 5px; font-size: 12px; white-space: nowrap; color: inherit; cursor: pointer; }
  .tool:disabled { opacity:.4; cursor:default; }
  .tool:hover { background: var(--work-hover); }
  .tool[aria-pressed="true"] { background: var(--work-active); color: inherit; }
  .icon-tool { padding: 7px; }
  .workspace-panes { display: grid; grid-template-columns: minmax(0, var(--editor-split)) 6px minmax(0, var(--preview-split)); flex: 1; min-height: 0; min-width: 0; }
  .workspace-panes.with-builder { grid-template-columns: clamp(280px, 22vw, 360px) minmax(0, var(--editor-split)) 6px minmax(0, var(--preview-split)); }
  .editor-pane, .preview-pane, .builder-pane { display: flex; flex-direction: column; min-width: 0; min-height: 0; background: var(--work-panel); overflow: hidden; }
  .builder-pane { border-right: 1px solid var(--work-border); }
  .pane-heading { display: flex; align-items: center; gap: 8px; min-height: 40px; padding: 5px 12px; border-bottom: 1px solid var(--work-border); font-size: 13px; font-weight: 500; flex-shrink: 0; }
  .editor-toolbar { justify-content: space-between; flex-wrap: wrap; }
  .builder-scroll, .preview-scroll { flex: 1; min-height: 0; overflow: auto; }
  .builder-scroll { padding: 0; }
  .preview-scroll { padding: 16px; background: var(--work-bg); }
  .preview-scroll :global(.book-diagram) { max-width: 100%; }
  .pane-message { margin: 0; padding: 8px 12px; border-top: 1px solid var(--work-border); font-size: 12px; }
  .splitter { background: var(--work-border); cursor: col-resize; touch-action: none; position: relative; }
  .splitter:hover, .splitter:focus-visible, .dragging .splitter { background: var(--brand-accent); }
  .dragging { user-select: none; cursor: col-resize; }
  @media (max-width: 900px) {
    .workspace { height: auto; min-height: calc(100dvh - var(--header-h)); }
    .workspace-panes, .workspace-panes.with-builder { display: flex; flex-direction: column; }
    .editor-pane { height: 65dvh; min-height: 320px; }
    .preview-pane { min-height: 360px; }
    .builder-pane { max-height: 50dvh; border-bottom: 1px solid var(--work-border); }
    .splitter { display: none; }
    .workspace-toolbar { gap: 6px; }
  }
</style>
