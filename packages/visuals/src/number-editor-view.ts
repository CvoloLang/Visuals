import { getControls } from './model.ts';
import { readNumberGrid, resizeNumberGrid, type NumberGrid, type NumberControl } from './number-editor.ts';

function escape(value: string) {
  return value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]!);
}

function gridHtml(control: NumberControl, grid: NumberGrid, ru: boolean) {
  const dims = (axis: 'rows'|'columns', value: number, max: number, label: string) =>
    '<label>'+label+' <input type="number" min="1" max="'+max+'" step="1" value="'+value+'" data-number-dimension="'+axis+'"></label>';
  return '<div class="book-number-dimensions">'+
    (control.kind==='matrix'?dims('rows',grid.length,control.maxRows,ru?'Строки':'Rows'):'')+
    dims('columns',grid[0].length,control.maxColumns,control.kind==='array'?(ru?'Длина':'Length'):(ru?'Столбцы':'Columns'))+'</div>'+
    '<div class="book-number-grid-scroll"><div class="book-number-grid" style="--number-columns:'+grid[0].length+'">'+
    grid.map((row,i)=>row.map((value,j)=>'<label><span>'+ (control.kind==='array'?'['+j+']':'['+i+','+j+']')+'</span>'+
      '<input type="number" min="-9999" max="9999" step="1" data-number-cell="'+i+','+j+'" aria-label="'+(ru?'Элемент ':'Element ')+i+', '+j+'" value="'+value+'"></label>').join('')).join('')+
    '</div></div>';
}

export function renderNumberEditor(control: NumberControl, ru: boolean) {
  return '<fieldset class="book-diagram-control book-number-editor" data-diagram-number-editor="'+escape(control.id)+'" data-number-locale="'+(ru?'ru':'en')+'"><legend>'+escape(control.label)+'</legend>'+
    '<input type="hidden" data-diagram-control="'+escape(control.id)+'" data-number-state value="'+escape(JSON.stringify(control.default))+'">'+
    '<div data-number-content>'+gridHtml(control,control.default,ru)+'</div>'+
    '<button type="button" data-number-reset>'+ (ru?'Сбросить':'Reset') +'</button><div data-number-status role="status"></div></fieldset>';
}

export function enhanceNumberEditors(container: HTMLElement) {
  function context(target: Element) {
    const editor=target.closest<HTMLElement>('[data-diagram-number-editor]');
    const figure=editor?.closest<HTMLElement>('[data-diagram-source]');
    const state=editor?.querySelector<HTMLInputElement>('[data-number-state]');
    if (!editor || !figure?.dataset.diagramSource || !state || !container.contains(editor)) return;
    const control=getControls(figure.dataset.diagramSource).find(c=>c.id===editor.dataset.diagramNumberEditor);
    if (!control || (control.kind!=='array' && control.kind!=='matrix')) return;
    return {editor,state,control,grid:readNumberGrid(control,JSON.parse(state.value)),ru:editor.dataset.numberLocale==='ru'};
  }
  function publish(ctx: NonNullable<ReturnType<typeof context>>, grid: NumberGrid, refresh: boolean) {
    const valid=readNumberGrid(ctx.control,grid);
    ctx.state.value=JSON.stringify(valid);
    if (refresh) {
      const content=ctx.editor.querySelector<HTMLElement>('[data-number-content]');
      if (content) content.innerHTML=gridHtml(ctx.control,valid,ctx.ru);
    }
    const status=ctx.editor.querySelector<HTMLElement>('[data-number-status]');
    if (status) status.textContent='';
    ctx.state.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function onInput(event: Event) {
    const input=event.target;
    if (!(input instanceof HTMLInputElement) || (!input.dataset.numberCell && !input.dataset.numberDimension)) return;
    const ctx=context(input);
    if (!ctx) return;
    const dimension=input.dataset.numberDimension;
    if (dimension && event.type!=='change') return;
    const number=input.valueAsNumber;
    try {
      if (dimension) {
        const grid=resizeNumberGrid(ctx.control,ctx.grid,dimension==='rows'?number:ctx.grid.length,dimension==='columns'?number:ctx.grid[0].length);
        publish(ctx,grid,true);
        ctx.editor.querySelector<HTMLInputElement>('[data-number-dimension="'+dimension+'"]')?.focus();
      } else {
        const [i,j]=(input.dataset.numberCell ?? '').split(',').map(Number);
        ctx.grid[i][j]=number;
        publish(ctx,ctx.grid,false);
        input.removeAttribute('aria-invalid');
      }
    } catch {
      input.setAttribute('aria-invalid','true');
      const status=ctx.editor.querySelector<HTMLElement>('[data-number-status]');
      if (status) status.textContent=ctx.ru?'Введите целое число в допустимом диапазоне.':'Enter an integer in the permitted range.';
      if (event.type==='change') {
        const old=readNumberGrid(ctx.control,JSON.parse(ctx.state.value));
        const [i,j]=(input.dataset.numberCell ?? '').split(',').map(Number);
        input.value=String(dimension==='rows'?old.length:dimension==='columns'?old[0].length:old[i][j]);
        input.removeAttribute('aria-invalid');
      }
    }
  }
  function reset(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const button=event.target.closest('[data-number-reset]');
    if (!button) return;
    const ctx=context(button);
    if (ctx) publish(ctx,ctx.control.default,true);
  }
  container.addEventListener('input',onInput);
  container.addEventListener('change',onInput);
  container.addEventListener('click',reset);
  return () => { container.removeEventListener('input',onInput); container.removeEventListener('change',onInput); container.removeEventListener('click',reset); };
}
