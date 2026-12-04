<script lang="ts">
  import { ChevronRight, Box, Layers, Plus, Trash2, Lock, Info, SlidersHorizontal } from '@lucide/svelte';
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

  const labels: Record<string, [string, string]> = {
    node: ['Card', 'Карточка'], text: ['Text', 'Текст'], metric: ['Metric', 'Показатель'],
    math: ['Formula', 'Формула'], rect: ['Rectangle', 'Прямоугольник'], circle: ['Circle', 'Круг'],
    line: ['Line', 'Линия'], row: ['Horizontal layout', 'Горизонтальный ряд'],
    column: ['Vertical layout', 'Вертикальная колонка'], group: ['Group', 'Группа'],
    grid: ['Grid', 'Сетка'], canvas: ['Free canvas', 'Свободный холст'], chart: ['Chart', 'График'],
    title: ['Title', 'Заголовок'], code: ['Value', 'Значение'], latex: ['LaTeX', 'LaTeX'],
    x: ['X position', 'Координата X'], y: ['Y position', 'Координата Y'],
    width: ['Width', 'Ширина'], height: ['Height', 'Высота'], gap: ['Spacing', 'Интервал'], columns: ['Columns', 'Колонки']
  };

  function label(key: string) { return labels[key]?.[ru ? 1 : 0] ?? key; }

  function isContainer(key: string) {
    return ['row','column','group','grid','canvas','cells','section','stackFlow','ellipse'].includes(key);
  }

  let canRemove = $derived(Boolean(node && selected.length && Array.isArray(parent?.children) && parent.children.length > 1));
  let targetPath = $derived(canAppend(node) ? selected : canAppend(parent) ? selected.slice(0,-1) : undefined);
  let target = $derived(parsed && targetPath ? elementAt(parsed,targetPath) : undefined);
</script>

<section data-visual-builder class="structure">
  <div class="intro">
    <Info size={15} class="shrink-0 text-violet-500" />
    <p>{ru ? 'Выберите элемент в дереве, измените его свойства или добавьте новый. Код и схема обновятся автоматически.' : 'Select an element to edit its properties, or insert a new one. Code and preview update automatically.'}</p>
  </div>
  <div class="section">
    <h2 class="section-title">{ru ? 'Структура схемы' : 'Diagram structure'} <span>{entries.length}</span></h2>
    {#if !parsed || !entries.length}
      <p class="hint">{ru ? 'Исправьте исходник, чтобы увидеть дерево элементов.' : 'Correct the source to see the element tree.'}</p>
    {:else}
      <div class="tree" role="group" aria-label={ru ? 'Элементы' : 'Elements'}>
        {#each entries as entry (entry.path.join('.'))}
          <button type="button" data-builder-path={entry.path.join('.')} aria-pressed={selected.join('.') === entry.path.join('.')}
            onclick={() => select(entry.path)} style:padding-left={Math.min(10 + entry.depth * 14, 90) + 'px'}
            title={entry.label + ' (' + entry.kind + ')'} class="tree-item">
            {#if entry.opaque}<Lock size={14} class="shrink-0"/>
            {:else if isContainer(entry.kind)}<Layers size={14} class="shrink-0"/>
            {:else}<Box size={14} class="shrink-0"/>{/if}
            <span class="tree-label">{entry.opaque ? (ru ? 'Шаблон' : 'Template') : entry.label === entry.kind ? label(entry.kind) : entry.label}</span>
            <span class="kind">{entry.kind}</span>
            {#if selected.join('.') === entry.path.join('.')}<ChevronRight size={12} class="shrink-0"/>{/if}
          </button>
        {/each}
      </div>
    {/if}
    <div class="insert">
      <label for="builder-kind" class="field-label">{ru ? 'Добавить элемент' : 'Insert element'}</label>
      <div class="insert-row">
        <select id="builder-kind" data-builder-kind bind:value={kind} class="field" aria-label={ru ? 'Тип элемента' : 'Element kind'}>
          {#each palette as item}<option value={item}>{label(item)} ({item})</option>{/each}
        </select>
        <button type="button" data-builder-add class="primary" disabled={!targetPath || (target?.kind === 'cells' && kind !== 'node')}
          onclick={() => { if (targetPath) apply(document => appendElement(document, targetPath!, kind)); }} aria-label={ru ? 'Добавить элемент' : 'Add element'}><Plus size={17}/></button>
      </div>
      <p class="hint">{target ? (ru ? 'В контейнер: ' : 'Into: ') + label(String(target.kind)) : (ru ? 'Выберите контейнер с обычными дочерними элементами.' : 'Select a container with literal children.')}</p>
    </div>
  </div>
  <div class="section">
    <h2 class="section-title"><SlidersHorizontal size={14}/>{ru ? 'Свойства' : 'Properties'}</h2>
    {#if node}
      <div class="selection">
        <div class="min-w-0">
          <strong>{label(String(node.kind))}</strong>
          <p class="path" title={'body' + selected.map(i => '.children[' + i + ']').join('')}>{'body' + selected.map(i => '.children[' + i + ']').join('')}</p>
        </div>
        <button type="button" class="remove" data-builder-remove disabled={!canRemove} onclick={() => apply(document => removeElement(document, selected))}
          title={ru ? 'Удалить элемент' : 'Remove element'} aria-label={ru ? 'Удалить элемент' : 'Remove element'}><Trash2 size={15}/></button>
      </div>
      <div class="fields">
        {#each properties as property}
          {@const value = node[property]}
          <label class="property">
            <span class="field-label">{label(property)} <span class="kind">{property}</span></span>
            {#if computed(value)}
              <span class="locked" title={JSON.stringify(value)}><Lock size={12}/>{ru ? 'Выражение — в коде' : 'Expression — edit in code'}</span>
            {:else}
              <input data-builder-property={property} type={(numericProperties as readonly string[]).includes(property) ? 'number' : 'text'}
                step="any" value={String(value ?? '')} placeholder={ru ? 'Авто / не задано' : 'Auto / unset'}
                onchange={event => setProperty(property, event.currentTarget)} class="field" />
            {/if}
          </label>
        {/each}
      </div>
    {:else}
      <p class="hint">{ru ? 'Выберите элемент. Шаблоны доступны только в исходнике.' : 'Select an element. Templates are source-only.'}</p>
    {/if}
    {#if error}<p data-builder-error role="alert" class="error">{error}</p>{/if}
  </div>
  <details class="help">
    <summary>{ru ? 'Как работает панель?' : 'How does this panel work?'}</summary>
    <p>{ru ? 'Контейнеры организуют дочерние элементы. При выборе обычного элемента новый добавляется в его родительский контейнер. Размеры можно оставить автоматическими; x/y доступны у элементов холста. Поля с выражениями редактируются в коде. Изменения проверяются до записи; комментарии и исходное форматирование при этом теряются. Отменяйте правки через Undo.' : 'Containers organize child elements. Selecting a leaf inserts into its parent. Leave dimensions unset for automatic sizing; canvas children expose x/y. Computed fields are edited in code. Changes are validated before writing, but comments and formatting are not retained. Use Undo to revert edits.'}</p>
  </details>
</section>

<style>
  .structure { display:flex; flex-direction:column; gap:0; min-width:0; font-size:13px; }
  .intro { display:flex; align-items:flex-start; gap:8px; padding:12px; color:inherit; line-height:1.5; border-bottom:1px solid var(--work-border); }
  .intro p { margin:0; font-size:12px; opacity:.85; }
  .section { padding:12px; border-bottom:1px solid var(--work-border); min-width:0; }
  .section-title { display:flex; align-items:center; gap:7px; font-size:12px; font-weight:600; margin:0 0 10px; }
  .section-title span { margin-left:auto; font-size:11px; opacity:.6; }
  .tree { max-height:260px; overflow:auto; }
  .tree-item { display:flex; align-items:center; gap:7px; width:100%; min-height:32px; padding:5px 8px; text-align:left; border-radius:5px; cursor:pointer; color:inherit; }
  .tree-item:hover { background:var(--work-hover); }
  .tree-item[aria-pressed="true"] { background:var(--work-active); }
  .tree-label { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .kind { font-family:ui-monospace,monospace; font-size:10px; opacity:.65; flex-shrink:0; }
  .insert { margin-top:14px; display:grid; gap:6px; }
  .insert-row { display:grid; grid-template-columns:minmax(0,1fr) 34px; gap:6px; }
  .field { display:block; width:100%; min-width:0; height:34px; color:inherit; background:var(--work-bg); border:1px solid var(--work-border); border-radius:5px; padding:5px 8px; font-size:12px; }
  .field:focus { outline:1px solid #8b5cf6; outline-offset:-1px; }
  .field-label { display:flex; align-items:center; justify-content:space-between; gap:6px; font-size:12px; font-weight:500; }
  .primary, .remove { display:grid; place-items:center; width:34px; height:34px; border-radius:5px; cursor:pointer; }
  .primary { background:#6d28d9; color:white; }
  .primary:hover { background:#7c3aed; }
  .remove { border:1px solid var(--work-border); color:inherit; }
  .remove:hover { background:var(--work-hover); }
  button:disabled { opacity:.4; cursor:default; }
  .hint { margin:0; font-size:11px; opacity:.7; line-height:1.45; overflow-wrap:anywhere; }
  .selection { display:flex; justify-content:space-between; align-items:center; gap:6px; padding:8px; border:1px solid var(--work-border); border-radius:6px; margin-bottom:12px; }
  .path { margin:3px 0 0; font-family:ui-monospace,monospace; font-size:10px; opacity:.65; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .fields { display:grid; gap:10px; }
  .property { display:grid; gap:4px; min-width:0; }
  .locked { display:flex; align-items:center; gap:5px; padding:8px; background:var(--work-bg); border-radius:5px; font-size:11px; opacity:.8; }
  .error { color:#dc2626; font-size:12px; line-height:1.5; overflow-wrap:anywhere; margin-top:10px; }
  :global(.dark) .error { color:#fca5a5; }
  .help { padding:12px; font-size:12px; opacity:.85; line-height:1.5; }
  .help summary { cursor:pointer; font-weight:500; }
  .help p { margin-top:8px; }
</style>
