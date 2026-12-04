<script lang="ts">
  import { parseDiagramDocument, type DiagramFormat } from '../../../scripts/lib/diagram-formats.ts';
  import { renderDiagramFigure } from '../../../packages/visuals/src/index.ts';
  import { appendElement, availableProperties, canAppend, editDocument, elementAt, elementTree,
    numericProperties, palette, removeElement, setElementProperty, type ElementPath, type PaletteKind, type Property } from './builder';

  let { source, format, locale, onChange }: {
    source: string; format: DiagramFormat; locale: 'ru' | 'en'; onChange: (value: string) => void;
  } = $props();
  let selected = $state<ElementPath>([]);
  let kind = $state<PaletteKind>('node');
  let error = $state('');
  let ru = $derived(locale === 'ru');
  let parsed = $derived.by(() => {
    try { return parseDiagramDocument(source, format); }
    catch { return undefined; }
  });
  let entries = $derived(parsed ? elementTree(parsed) : []);
  let node = $derived(parsed ? elementAt(parsed, selected) : undefined);
  let parent = $derived(parsed && selected.length ? elementAt(parsed, selected.slice(0, -1)) : undefined);
  let properties = $derived(node ? availableProperties(node, parent) : []);

  function select(path: ElementPath) {
    selected = path;
    error = '';
  }

  function apply(edit: (document: Record<string, unknown>) => ElementPath | void) {
    error = '';
    try {
      let nextPath = selected;
      const next = editDocument(source, format, document => {
        const updated = edit(document);
        if (updated) nextPath = updated;
      });
      // Check the exact same authored model before replacing any draft.
      renderDiagramFigure(JSON.stringify(parseDiagramDocument(next, format)), locale, 'builder');
      onChange(next);
      selected = nextPath;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : String(cause);
    }
  }

  function setProperty(property: Property, input: HTMLInputElement) {
    apply(document => setElementProperty(document, selected, property, input.value));
    if (error) input.value = String(node?.[property] ?? '');
  }

  function computed(value: unknown) {
    return value !== undefined && typeof value !== 'string' && typeof value !== 'number';
  }
</script>

<section data-visual-builder class="flex flex-col gap-4">
  <div class="min-w-0">
    <h2 class="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">{ru ? 'Дерево элементов' : 'Element tree'}</h2>
    {#if !parsed || !entries.length}
      <p class="text-xs leading-relaxed text-zinc-500">{ru ? 'Нет доступного дерева body. Исправьте или разверните исходник.' : 'No editable body tree. Correct or expand the source.'}</p>
    {:else}
      <div class="max-h-80 overflow-auto" role="group" aria-label={ru ? 'Элементы' : 'Elements'}>
        {#each entries as entry (entry.path.join('.'))}
          <button type="button" data-builder-path={entry.path.join('.')} aria-pressed={selected.join('.') === entry.path.join('.')}
            onclick={() => select(entry.path)} style:padding-left={(8 + entry.depth * 12) + 'px'}
            class="block w-full truncate rounded px-2 py-1.5 text-left text-sm hover:bg-zinc-100 aria-pressed:bg-violet-100 dark:hover:bg-zinc-800 dark:aria-pressed:bg-violet-950">
            <span class="font-mono text-xs text-zinc-500">{entry.kind}</span> {entry.label}{entry.opaque ? ' · 🔒' : ''}
          </button>
        {/each}
      </div>
    {/if}
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <select aria-label={ru ? 'Тип элемента' : 'Element kind'} data-builder-kind bind:value={kind} class="rounded border border-zinc-300 p-1.5 text-sm dark:border-zinc-700">
        {#each palette as item}<option value={item}>{item}</option>{/each}
      </select>
      <button type="button" data-builder-add disabled={!canAppend(node)} onclick={() => apply(document => appendElement(document, selected, kind))}
        class="rounded border border-zinc-300 px-2 py-1.5 text-sm disabled:opacity-40 dark:border-zinc-700">{ru ? 'Добавить потомка' : 'Add child'}</button>
      <button type="button" data-builder-remove disabled={!node || !selected.length} onclick={() => apply(document => removeElement(document, selected))}
        class="rounded border border-zinc-300 px-2 py-1.5 text-sm disabled:opacity-40 dark:border-zinc-700">{ru ? 'Удалить' : 'Remove'}</button>
    </div>
  </div>
  <div class="min-w-0 border-t border-zinc-200 pt-3 dark:border-zinc-800">
    <h2 class="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">{ru ? 'Свойства' : 'Properties'}</h2>
    {#if node}
      <p class="mb-2 font-mono text-xs text-zinc-500">{'body' + selected.map(i => '.children[' + i + ']').join('')}</p>
      <div class="grid gap-2">
        {#each properties as property}
          {@const value = node[property]}
          <label class="grid grid-cols-[75px_minmax(0,1fr)] items-center gap-2 text-xs">
            <span class="font-mono">{property}</span>
            {#if computed(value)}
              <span class="truncate text-zinc-500" title={JSON.stringify(value)}>{ru ? 'Выражение · только код' : 'Expression · source only'}</span>
            {:else}
              <input data-builder-property={property} type={(numericProperties as readonly string[]).includes(property) ? 'number' : 'text'}
                step="any" value={String(value ?? '')} onchange={event => setProperty(property, event.currentTarget)}
                class="min-w-0 rounded border border-zinc-300 bg-transparent px-2 py-1.5 dark:border-zinc-700" />
            {/if}
          </label>
        {/each}
      </div>
    {:else}
      <p class="text-xs text-zinc-500">{ru ? 'Выберите обычный элемент. Шаблоны редактируются в коде.' : 'Select a literal element. Templates are edited in source.'}</p>
    {/if}
  </div>
  <p class="text-xs text-zinc-500">{ru ? 'Изменения проверяются перед записью. Форматирование и комментарии при визуальном редактировании не сохраняются; выражения остаются в исходной модели.' : 'Edits are validated before writing. Visual edits reserialize the source and do not retain comments or formatting; expressions remain in the authored model.'}</p>
  {#if error}<p data-builder-error role="alert" class="break-words text-xs text-red-600 dark:text-red-400">{error}</p>{/if}
</section>
