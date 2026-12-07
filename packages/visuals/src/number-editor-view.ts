import { type DiagramMessages, readDiagramMessages } from './localization.ts';
import { escapeHtml } from './markup.ts';
import { getControls, type NumberWindows } from './model.ts';
import { readNumberGrid, resizeNumberGrid, type NumberGrid, type NumberControl } from './number-editor.ts';


function gridHtml(control: NumberControl, grid: NumberGrid, messages: DiagramMessages, pageRow=0, pageColumn=0) {
  const rowSize=control.kind==='array'?1:4, columnSize=control.kind==='array'?12:4;
  const rows=Math.ceil(grid.length/rowSize), columns=Math.ceil(grid[0].length/columnSize);
  pageRow=Math.min(Math.max(0,pageRow),rows-1);
  pageColumn=Math.min(Math.max(0,pageColumn),columns-1);
  const rowStart=pageRow*rowSize, columnStart=pageColumn*columnSize;
  const visibleColumns=Math.min(columnSize,grid[0].length-columnStart);
  const pager=(axis: string, page: number, pages: number, label: string) => pages<=1?'':
    '<div class="book-number-pager"><span>'+label+'</span><button type="button" data-number-page="'+axis+'" data-number-delta="-1" aria-label="'+(escapeHtml(messages.previousPage))+'"'+(page===0?' disabled':'')+'>‹</button><span>'+ (page+1)+' / '+pages+'</span><button type="button" data-number-page="'+axis+'" data-number-delta="1" aria-label="'+(escapeHtml(messages.nextPage))+'"'+(page===pages-1?' disabled':'')+'>›</button></div>';
  const dims = (axis: 'rows'|'columns', value: number, max: number, label: string) =>
    '<label>'+label+' <span class="book-number-stepper"><button type="button" data-number-resize="'+axis+'" data-number-delta="-1" aria-label="'+(escapeHtml(messages.decrease))+' '+label+'"'+(value===1?' disabled':'')+'>−</button><input type="number" min="1" max="'+max+'" step="1" value="'+value+'" data-number-dimension="'+axis+'"><button type="button" data-number-resize="'+axis+'" data-number-delta="1" aria-label="'+(escapeHtml(messages.increase))+' '+label+'"'+(value===max?' disabled':'')+'>+</button></span></label>';
  return '<div class="book-number-dimensions">'+
    (control.kind==='matrix'?dims('rows',grid.length,control.maxRows,escapeHtml(messages.rows)):'')+
    dims('columns',grid[0].length,control.maxColumns,control.kind==='array'?(escapeHtml(messages.length)):(escapeHtml(messages.columns)))+'</div>'+
    pager('rows',pageRow,rows,escapeHtml(messages.rows))+pager('columns',pageColumn,columns,escapeHtml(messages.elements))+
    '<div class="book-number-grid-scroll" data-number-page-row="'+pageRow+'" data-number-page-column="'+pageColumn+'"><div class="book-number-grid" style="--number-columns:'+visibleColumns+'">'+
    grid.slice(rowStart,rowStart+rowSize).map((row,y)=>row.slice(columnStart,columnStart+columnSize).map((value,x)=>{
      const i=rowStart+y,j=columnStart+x;
      return '<label><span>'+ (control.kind==='array'?'['+j+']':'['+i+','+j+']')+'</span>'+
      '<input type="number" min="-9999" max="9999" step="1" data-number-cell="'+i+','+j+'" aria-label="'+(escapeHtml(messages.element))+i+', '+j+'" value="'+value+'"></label>';
    }).join('')).join('')+
    '</div></div>';
}

export function renderNumberEditor(control: NumberControl, messages: DiagramMessages) {
  return '<fieldset class="book-diagram-control book-number-editor" data-diagram-number-editor="'+escapeHtml(control.id)+'" data-number-kind="'+control.kind+'" data-number-messages="'+escapeHtml(JSON.stringify(messages))+'"><legend>'+escapeHtml(control.label)+'</legend>'+
    '<input type="hidden" data-diagram-control="'+escapeHtml(control.id)+'" data-number-state value="'+escapeHtml(JSON.stringify(control.default))+'">'+
    '<div data-number-content>'+gridHtml(control,control.default,messages)+'</div>'+
    '<button type="button" data-number-reset>'+ (escapeHtml(messages.reset)) +'</button><div data-number-status role="status"></div></fieldset>';
}

/** Read the current editor page independently of its complete value array. */
export function numberEditorWindows(figure: HTMLElement): NumberWindows {
  const result: NumberWindows=Object.create(null);
  for (const editor of figure.querySelectorAll<HTMLElement>('[data-diagram-number-editor]')) {
    const view=editor.querySelector<HTMLElement>('[data-number-page-row]');
    const id=editor.dataset.diagramNumberEditor;
    if(!id||!view) continue;
    const array=editor.dataset.numberKind==='array';
    result[id]={rowOffset:Number(view.dataset.numberPageRow??0)*(array?1:4),
      columnOffset:Number(view.dataset.numberPageColumn??0)*(array?12:4)};
  }
  return result;
}

export function enhanceNumberEditors(container: HTMLElement) {
  function context(target: Element) {
    const editor=target.closest<HTMLElement>('[data-diagram-number-editor]');
    const figure=editor?.closest<HTMLElement>('[data-diagram-source]');
    const state=editor?.querySelector<HTMLInputElement>('[data-number-state]');
    if (!editor || !figure?.dataset.diagramSource || !state || !container.contains(editor)) return;
    const control=getControls(figure.dataset.diagramSource).find(c=>c.id===editor.dataset.diagramNumberEditor);
    if (!control || (control.kind!=='array' && control.kind!=='matrix')) return;
    return {editor,state,control,grid:readNumberGrid(control,JSON.parse(state.value)),messages:readDiagramMessages(editor.dataset.numberMessages)};
  }
  function page(ctx: NonNullable<ReturnType<typeof context>>) {
    const view=ctx.editor.querySelector<HTMLElement>('[data-number-page-row]');
    return {row:Number(view?.dataset.numberPageRow??0),column:Number(view?.dataset.numberPageColumn??0)};
  }
  function refreshGrid(ctx: NonNullable<ReturnType<typeof context>>, grid: NumberGrid, row: number, column: number) {
    const content=ctx.editor.querySelector<HTMLElement>('[data-number-content]');
    if (content) content.innerHTML=gridHtml(ctx.control,grid,ctx.messages,row,column);
  }
  function publish(ctx: NonNullable<ReturnType<typeof context>>, grid: NumberGrid, refresh: boolean) {
    const valid=readNumberGrid(ctx.control,grid);
    ctx.state.value=JSON.stringify(valid);
    if (refresh) {
      const {row,column}=page(ctx);
      refreshGrid(ctx,valid,row,column);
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
        if (!Number.isFinite(number) || !Number.isInteger(number)) throw new Error('Invalid dimension');
        const bounded=Math.min(dimension==='rows'?ctx.control.maxRows:ctx.control.maxColumns,Math.max(1,number));
        const grid=resizeNumberGrid(ctx.control,ctx.grid,dimension==='rows'?bounded:ctx.grid.length,dimension==='columns'?bounded:ctx.grid[0].length);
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
      if (status) status.textContent=ctx.messages.enterAnIntegerInThePermittedRange;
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
    const button=event.target.closest<HTMLButtonElement>('[data-number-reset],[data-number-page],[data-number-resize]');
    if (!button || button.disabled) return;
    const ctx=context(button);
    if (!ctx) return;
    if (button.hasAttribute('data-number-reset')) {
      publish(ctx,ctx.control.default,true);
      refreshGrid(ctx,ctx.control.default,0,0);
      return;
    }
    const delta=Number(button.dataset.numberDelta);
    if (button.dataset.numberPage) {
      const axis=button.dataset.numberPage;
      const {row,column}=page(ctx);
      refreshGrid(ctx,ctx.grid,row+(axis==='rows'?delta:0),column+(axis==='columns'?delta:0));
      ctx.state.dispatchEvent(new Event('input',{bubbles:true}));
      ctx.editor.querySelector<HTMLElement>('[data-number-page="'+axis+'"][data-number-delta="'+delta+'"]:not(:disabled),[data-number-cell]')?.focus();
    } else {
      const axis=button.dataset.numberResize;
      const rows=ctx.grid.length+(axis==='rows'?delta:0);
      const columns=ctx.grid[0].length+(axis==='columns'?delta:0);
      publish(ctx,resizeNumberGrid(ctx.control,ctx.grid,rows,columns),true);
      const next=ctx.editor.querySelector<HTMLButtonElement>('[data-number-resize="'+axis+'"][data-number-delta="'+delta+'"]:not(:disabled)');
      (next??ctx.editor.querySelector<HTMLInputElement>('[data-number-dimension="'+axis+'"]'))?.focus();
    }
  }
  container.addEventListener('input',onInput);
  container.addEventListener('change',onInput);
  container.addEventListener('click',reset);
  return () => { container.removeEventListener('input',onInput); container.removeEventListener('change',onInput); container.removeEventListener('click',reset); };
}
