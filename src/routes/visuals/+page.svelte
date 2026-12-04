<script lang="ts">
  import { onMount } from 'svelte';
  import Builder from '$lib/visuals/Builder.svelte';
  import { base } from '$app/paths';
  import { convertDiagramDocument, readDiagramFence, normalizeDiagramDocument, type DiagramFormat } from '../../../scripts/lib/diagram-formats.ts';
  import { renderDiagramFigure } from '../../../packages/visuals/src/index.ts';
  import { enhanceDiagrams } from '../../../packages/visuals/src/client.ts';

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
  let format = $state<DiagramFormat>('toml');
  let drafts = $state<Record<DiagramFormat, string>>({ toml, json: JSON.stringify(example, null, 2) });
  type History = { past: string[]; future: string[] };
  let histories = $state<Record<DiagramFormat, History>>({ toml: { past: [], future: [] }, json: { past: [], future: [] } });
  let showBuilder = $state(false);
  let locale = $state<'ru' | 'en'>('en');
  let preview = $state<HTMLDivElement>();
  let error = $state('');
  let valid = $state(false);
  let checking = $state(true);
  let copyStatus = $state('');
  let ready = $state(false);
  let conversionError = $state('');
  let highlighted = $state('');
  let showHighlight = $state(false);
  let ru = $derived(locale === 'ru');

  onMount(() => {
    if (new URLSearchParams(location.search).get('lang') === 'ru') locale = 'ru';
    try {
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
    const timer = window.setTimeout(() => {
      try {
        const normalized = normalizeDiagramDocument(source, syntax);
        // The figure renderer validates defaults, finite choices, styles,
        // expressions, geometry and actions before returning safe markup.
        const html = renderDiagramFigure(normalized, language, 'playground', source, syntax);
        host.innerHTML = html;
        error = '';
        valid = true;
      } catch (cause) {
        error = cause instanceof Error ? cause.message : String(cause);
        // Keep the last valid figure visible, clearly marked as stale.
      } finally {
        checking = false;
      }
    }, 200);
    return () => window.clearTimeout(timer);
  });

  $effect(() => {
    const source = drafts[format], syntax = format;
    if (!ready || !showHighlight) return;
    let active = true;
    highlighted = '';
    const timer = window.setTimeout(async () => {
      try {
        const { highlightSource } = await import('$lib/docs/highlighter.client');
        const markup = await highlightSource(source, 'diagram.' + syntax);
        if (active) highlighted = markup;
      } catch {
        // The editable source remains available when highlighting fails.
      }
    }, 200);
    return () => { active = false; window.clearTimeout(timer); };
  });

  function replaceDraft(syntax: DiagramFormat, source: string) {
    if (source === drafts[syntax]) return;
    const history = histories[syntax];
    history.past = [...history.past.slice(-29), drafts[syntax]];
    history.future = [];
    drafts[syntax] = source;
  }

  function undo() {
    const history = histories[format];
    const previous = history.past.pop();
    if (previous === undefined) return;
    history.future.push(drafts[format]);
    drafts[format] = previous;
  }

  function redo() {
    const history = histories[format];
    const next = history.future.pop();
    if (next === undefined) return;
    history.past.push(drafts[format]);
    drafts[format] = next;
  }

  function convert() {
    const target = format === 'json' ? 'toml' : 'json';
    conversionError = '';
    try {
      replaceDraft(target, convertDiagramDocument(drafts[format], format, target));
      format = target;
    } catch (cause) {
      conversionError = cause instanceof Error ? cause.message : String(cause);
    }
  }

  async function copyMarkdown() {
    const fence = '\x60\x60\x60';
    try {
      await navigator.clipboard.writeText(fence + 'diagram ' + format + '\n' + drafts[format] + '\n' + fence);
      copyStatus = ru ? 'Скопировано' : 'Copied';
    } catch {
      copyStatus = ru ? 'Не удалось скопировать. Выделите исходник вручную.' : 'Copy failed. Select the source manually.';
    }
  }

  function resetExample() {
    conversionError = '';
    replaceDraft(format, format === 'toml' ? toml : JSON.stringify(example, null, 2));
  }
</script>

<svelte:head>
  <title>{ru ? 'Редактор схем' : 'Visuals playground'} - Cvolo</title>
</svelte:head>

<main class="mx-auto max-w-[1600px] px-4 py-6 text-zinc-900 sm:px-6 dark:text-zinc-100">
  <div class="mb-5 flex flex-wrap items-start justify-between gap-3">
    <div>
      <h1 class="text-2xl font-semibold">{ru ? 'Редактор схем' : 'Visuals playground'}</h1>
      <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{ru ? 'JSON и TOML · интерактивный предпросмотр · проверка синтаксиса' : 'JSON and TOML · interactive preview · validation'}</p>
    </div>
    <div class="flex items-center gap-3 text-sm">
      <a class="underline underline-offset-4" href={base + '/' + locale + '/main/docs/authoring/03-visuals/3-21-syntax-reference/'}>{ru ? 'Справочник' : 'Syntax reference'}</a>
      <label><span class="sr-only">Language</span><select bind:value={locale} class="rounded border border-zinc-300 p-2 dark:border-zinc-700"><option value="en">EN</option><option value="ru">RU</option></select></label>
    </div>
  </div>
  <div class="grid min-w-0 gap-4 xl:grid-cols-2">
    <section class="min-w-0 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
      <div class="mb-3 flex flex-wrap items-center gap-2">
        <label class="text-sm font-medium" for="visual-format">{ru ? 'Формат' : 'Format'}</label>
        <select id="visual-format" bind:value={format} class="rounded border border-zinc-300 p-2 text-sm dark:border-zinc-700">
          <option value="toml">TOML</option><option value="json">JSON</option>
        </select>
        <button type="button" data-playground-convert onclick={convert} class="rounded border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700">{ru ? 'Преобразовать в' : 'Convert to'} {format === 'json' ? 'TOML' : 'JSON'}</button>
        <button type="button" data-playground-builder aria-pressed={showBuilder} onclick={() => showBuilder = !showBuilder} class="rounded border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700">{ru ? 'Конструктор' : 'Builder'}</button>
        <button type="button" data-playground-undo disabled={!histories[format].past.length} onclick={undo} class="rounded border border-zinc-300 px-3 py-2 text-sm disabled:opacity-40 dark:border-zinc-700">Undo</button>
        <button type="button" data-playground-redo disabled={!histories[format].future.length} onclick={redo} class="rounded border border-zinc-300 px-3 py-2 text-sm disabled:opacity-40 dark:border-zinc-700">Redo</button>
        <button type="button" aria-pressed={showHighlight} onclick={() => showHighlight = !showHighlight} class="rounded border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700">{ru ? 'Подсветка' : 'Highlight'}</button>
        <button type="button" onclick={resetExample} class="rounded border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700">{ru ? 'Загрузить пример' : 'Load example'}</button>
        <button type="button" onclick={copyMarkdown} class="rounded border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700">{ru ? 'Копировать Markdown' : 'Copy Markdown'}</button>
      </div>
      {#if showBuilder}
        {#key format}
          <Builder source={drafts[format]} {format} {locale} onChange={value => replaceDraft(format, value)} />
        {/key}
      {/if}
      <label for="visual-source" class="sr-only">{ru ? 'Исходник схемы' : 'Diagram source'}</label>
      <textarea id="visual-source" value={drafts[format]} oninput={event => replaceDraft(format, event.currentTarget.value)} maxlength={64000} spellcheck={false}
        class="min-h-[500px] w-full resize-y rounded-lg border border-zinc-200 bg-zinc-50 p-3 font-mono text-sm leading-relaxed dark:border-zinc-800 dark:bg-zinc-950"></textarea>
      <p class="mt-2 text-xs text-zinc-500">{ru ? 'У каждого формата свой черновик. Преобразование заменяет черновик целевого формата; внешние библиотеки стилей не загружаются.' : 'Each format has its own draft. Conversion replaces the target draft; external style libraries are not loaded.'}</p>
      {#if conversionError}<p data-playground-conversion-error role="alert" class="mt-2 break-words text-sm text-red-600 dark:text-red-400">{conversionError}</p>{/if}
      {#if showHighlight}
        <div class="doc-prose mt-3 max-h-80 overflow-auto rounded border border-zinc-200 p-2 dark:border-zinc-800" data-playground-highlight>
          {#if highlighted}{@html highlighted}{:else}<pre><code>{drafts[format]}</code></pre>{/if}
        </div>
      {/if}
      <p class="text-xs text-zinc-500" role="status">{copyStatus}</p>
    </section>
    <section class="min-w-0 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
      <h2 class="mb-3 font-semibold">{ru ? 'Предпросмотр' : 'Preview'}</h2>
      <div data-playground-status role="status" aria-live="polite" class="mb-3 text-sm">
        {#if checking}
          <span class="text-zinc-500">{ru ? 'Проверка…' : 'Checking…'}</span>
        {:else if error}
          <span class="font-medium text-red-600 dark:text-red-400">{ru ? 'Ошибка' : 'Error'}</span>
          <pre data-playground-error class="mt-1 whitespace-pre-wrap break-words text-red-600 dark:text-red-400">{error}</pre>
          {#if valid}<p class="mt-1 text-zinc-500">{ru ? 'Показана предыдущая корректная версия.' : 'Showing the last valid version.'}</p>{/if}
        {:else if valid}
          <span class="text-green-700 dark:text-green-400">{ru ? 'Корректная схема' : 'Valid diagram'}</span>
        {/if}
      </div>
      <div bind:this={preview} data-playground-preview></div>
    </section>
  </div>
</main>
