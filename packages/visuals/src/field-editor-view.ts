import { readFieldRows, orderFields, moveField, parseFieldDeclarations, fieldDeclarations, type FieldControl, type FieldRow } from './field-editor.ts';
import { getControls } from './model.ts';

function escape(value: string) {
  return value.replace(/[&<>"']/g,(char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]!);
}

function labels(ru: boolean) {
  return ru ? {name:'Имя поля',type:'Тип',drag:'Перетащить поле. Для клавиатуры: стрелки вверх и вниз.',remove:'Удалить поле',
    add:'Добавить поле',optimize:'Упорядочить по выравниванию',reset:'Сбросить',invalid:'Допустимы уникальные идентификаторы до 24 символов.'}
    : {name:'Field name',type:'Type',drag:'Drag field. Keyboard: up and down arrows.',remove:'Remove field',
      add:'Add field',optimize:'Order by alignment',reset:'Reset',invalid:'Use unique identifiers of up to 24 characters.'};
}

function icon(action: string) {
  const paths: Record<string,string> = {
    drag:'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',
    remove:'M5 12h14',add:'M12 5v14M5 12h14'
  };
  return '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + paths[action] + '"/></svg>';
}

function rowsHtml(control: FieldControl, rows: FieldRow[], ru: boolean) {
  const l = labels(ru);
  return rows.map((row,index) => {
    function button(action: 'remove',disabled: boolean) {
      return '<button type="button" data-field-action="' + action + '" aria-label="' + l[action] + '" title="' + l[action] + '"' + (disabled?' disabled':'') + '>' + icon(action) + '</button>';
    }
    return '<div class="book-field-row" data-field-row="' + index + '">' +
      '<button type="button" data-field-drag aria-label="' + l.drag + '" title="' + l.drag + '">' + icon('drag') + '</button>' +
      '<input type="text" maxlength="24" autocomplete="off" spellcheck="false" data-field-name aria-label="' + l.name + ' ' + (index+1) + '" value="' + escape(row.name) + '">' +
      '<div class="book-field-types" role="group" aria-label="' + l.type + ' ' + (index+1) + '">' +
      control.types.map((type) => '<button type="button" data-field-action="type" data-field-type="' + escape(type.name) + '" aria-pressed="' + (row.type===type.name) + '" title="' + type.size + ' B · Align ' + type.alignment + '">' + escape(type.name) + '</button>').join('') +
      '</div><div class="book-field-row-actions">' + button('remove',rows.length===1) + '</div></div>';
  }).join('');
}

export function renderFieldEditor(control: FieldControl,ru: boolean) {
  const l = labels(ru);
  const code = control.editor === 'code';
  return '<fieldset class="book-diagram-control book-field-editor" data-diagram-field-editor="' + escape(control.id) + '" data-field-locale="' + (ru?'ru':'en') + '"><legend>' + escape(control.label) + '</legend>' +
    '<input type="hidden" data-diagram-control="' + escape(control.id) + '" data-field-state value="' + escape(JSON.stringify(control.default)) + '">' +
    (code ? '<div class="book-field-code"><textarea data-field-code spellcheck="false" maxlength="1024" rows="7" aria-label="' + escape(control.label) + '">' + escape(fieldDeclarations(control,control.default)) + '</textarea><button type="button" data-field-action="apply">' + (ru?'Применить':'Apply') + '</button><button type="button" data-field-action="reset">' + escape(l.reset) + '</button></div>' :
    '<div class="book-field-rows" data-field-rows>' + rowsHtml(control,control.default,ru) + '</div>' +
    '<div class="book-field-actions"><button type="button" data-field-action="add"' + (control.default.length>=control.maxFields?' disabled':'') + '>' + icon('add') + escape(l.add) + '</button>' +
    '<button type="button" data-field-action="optimize">' + escape(l.optimize) + '</button><button type="button" data-field-action="reset">' + escape(l.reset) + '</button></div>') +
    '<div role="status" data-field-status></div></fieldset>';
}

export function enhanceFieldEditors(container: HTMLElement) {
  function context(target: Element) {
    const editor = target.closest<HTMLElement>('[data-diagram-field-editor]');
    const figure = editor?.closest<HTMLElement>('[data-diagram-source]');
    const state = editor?.querySelector<HTMLInputElement>('[data-field-state]');
    if (!editor || !figure?.dataset.diagramSource || !state || !container.contains(editor)) return;
    const control = getControls(figure.dataset.diagramSource).find((item) => item.id === editor.dataset.diagramFieldEditor);
    if (!control || control.kind !== 'fields') return;
    return {editor,state,control,rows:readFieldRows(control,JSON.parse(state.value)),ru:editor.dataset.fieldLocale==='ru'};
  }

  function publish(ctx: NonNullable<ReturnType<typeof context>>, rows: FieldRow[], refresh: boolean) {
    const validated = readFieldRows(ctx.control,rows);
    ctx.state.value = JSON.stringify(validated);
    if (refresh) {
      const list = ctx.editor.querySelector<HTMLElement>('[data-field-rows]');
      if (list) list.innerHTML = rowsHtml(ctx.control,validated,ctx.ru);
      const code=ctx.editor.querySelector<HTMLTextAreaElement>('[data-field-code]');
      if (code) { code.value=fieldDeclarations(ctx.control,validated); code.removeAttribute('aria-invalid'); }
      const add = ctx.editor.querySelector<HTMLButtonElement>('[data-field-action="add"]');
      if (add) add.disabled = validated.length >= ctx.control.maxFields;
    }
    const status = ctx.editor.querySelector<HTMLElement>('[data-field-status]');
    if (status) status.textContent = '';
    ctx.state.dispatchEvent(new Event('input',{bubbles:true}));
  }

  function onNameInput(event: Event) {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.hasAttribute('data-field-name')) return;
    const ctx = context(input);
    if (!ctx) return;
    const index = Number(input.closest<HTMLElement>('[data-field-row]')?.dataset.fieldRow);
    if (!ctx.rows[index]) return;
    const rows = ctx.rows.map((row,i) => i===index?{...row,name:input.value}:row);
    try { publish(ctx,rows,false); input.removeAttribute('aria-invalid'); }
    catch {
      input.setAttribute('aria-invalid','true');
      if (event.type === 'change') { input.value = ctx.rows[index].name; input.removeAttribute('aria-invalid'); }
      const status = ctx.editor.querySelector<HTMLElement>('[data-field-status]');
      if (status) status.textContent = labels(ctx.ru).invalid;
    }
  }

  function onClick(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('[data-field-action]');
    if (!button || button.disabled) return;
    const ctx = context(button);
    if (!ctx) return;
    let rows = ctx.rows;
    let index = Number(button.closest<HTMLElement>('[data-field-row]')?.dataset.fieldRow);
    const action = button.dataset.fieldAction;
    switch (action) {
      case 'add': {
        if (rows.length >= ctx.control.maxFields) return;
        let suffix=1;
        while (rows.some((row) => row.name==='Field'+suffix)) suffix++;
        rows.push({name:'Field'+suffix,type:ctx.control.types[0].name});
        index=rows.length-1;
        break;
      }
      case 'apply': {
        const code=ctx.editor.querySelector<HTMLTextAreaElement>('[data-field-code]');
        if (!code) return;
        try { rows=parseFieldDeclarations(ctx.control,code.value); }
        catch (error) {
          code.setAttribute('aria-invalid','true');
          const status=ctx.editor.querySelector<HTMLElement>('[data-field-status]');
          if (status) status.textContent=ctx.ru?'Ожидаются уникальные объявления Type Name; из каталога типов.':(error instanceof Error?error.message:'Invalid declarations');
          return;
        }
        code.removeAttribute('aria-invalid');
        publish(ctx,rows,false);
        return;
      }
      case 'reset': rows=ctx.control.default; break;
      case 'optimize': rows=orderFields(ctx.control,rows); break;
      case 'type':
        if (!rows[index]) return;
        rows[index].type=button.dataset.fieldType ?? '';
        break;
      case 'remove':
        if (!rows[index] || rows.length===1) return;
        rows.splice(index,1);
        index=Math.min(index,rows.length-1);
        break;
      default: return;
    }
    publish(ctx,rows,true);
    if (Number.isInteger(index)) {
      const row=ctx.editor.querySelector<HTMLElement>('[data-field-row="'+index+'"]');
      const sameAction=action==='type'
        ? Array.from(row?.querySelectorAll<HTMLButtonElement>('[data-field-type]') ?? []).find((candidate)=>candidate.dataset.fieldType===button.dataset.fieldType)
        : row?.querySelector<HTMLButtonElement>('[data-field-action="'+action+'"]:not(:disabled)');
      (sameAction ?? row?.querySelector<HTMLInputElement>('[data-field-name]'))?.focus();
    }
  }
  // Pointer events work with both mouse and touch. Only the handle disables
  // touch scrolling; the rest of the editor remains normally scrollable.
  let drag: { pointer: number; handle: HTMLButtonElement; ctx: NonNullable<ReturnType<typeof context>>; from: number; to: number } | undefined;
  function clearDrag() {
    if (!drag) return;
    const current = drag;
    drag = undefined;
    for (const row of current.ctx.editor.querySelectorAll('[data-field-row]')) {
      row.removeAttribute('data-dragging');
      row.removeAttribute('data-drop-target');
    }
    if (current.handle.hasPointerCapture(current.pointer)) current.handle.releasePointerCapture(current.pointer);
  }
  function startDrag(event: PointerEvent) {
    if (!(event.target instanceof Element) || !event.isPrimary || event.button !== 0 || drag) return;
    const handle = event.target.closest<HTMLButtonElement>('[data-field-drag]');
    if (!handle) return;
    const ctx = context(handle);
    const from = Number(handle.closest<HTMLElement>('[data-field-row]')?.dataset.fieldRow);
    if (!ctx || !ctx.rows[from]) return;
    event.preventDefault();
    handle.focus();
    handle.setPointerCapture(event.pointerId);
    drag = {pointer:event.pointerId,handle,ctx,from,to:from};
    handle.closest('[data-field-row]')?.setAttribute('data-dragging','');
  }
  function moveDrag(event: PointerEvent) {
    if (!drag || drag.pointer !== event.pointerId) return;
    const hit = container.ownerDocument.elementFromPoint(event.clientX,event.clientY)?.closest<HTMLElement>('[data-field-row]');
    if (!hit || hit.closest('[data-diagram-field-editor]') !== drag.ctx.editor) return;
    const to = Number(hit.dataset.fieldRow);
    if (!drag.ctx.rows[to]) return;
    drag.to = to;
    for (const row of drag.ctx.editor.querySelectorAll('[data-field-row]')) row.removeAttribute('data-drop-target');
    if (to !== drag.from) hit.setAttribute('data-drop-target',to > drag.from ? 'after' : 'before');
  }
  function finishDrag(event: PointerEvent) {
    if (!drag || drag.pointer !== event.pointerId) return;
    const {ctx,from,to} = drag;
    clearDrag();
    if (event.type !== 'pointerup' || from === to) return;
    publish(ctx,moveField(ctx.control,ctx.rows,from,to),true);
    ctx.editor.querySelector<HTMLElement>('[data-field-row="'+to+'"] [data-field-drag]')?.focus();
  }
  function onReorderKey(event: KeyboardEvent) {
    if (!(event.target instanceof Element)) return;
    const handle = event.target.closest('[data-field-drag]');
    if (!handle || !['ArrowUp','ArrowDown'].includes(event.key)) return;
    const ctx = context(handle);
    const from = Number(handle.closest<HTMLElement>('[data-field-row]')?.dataset.fieldRow);
    const to = from + (event.key === 'ArrowUp' ? -1 : 1);
    if (!ctx || !ctx.rows[from]) return;
    event.preventDefault();
    if (!ctx.rows[to]) return;
    publish(ctx,moveField(ctx.control,ctx.rows,from,to),true);
    ctx.editor.querySelector<HTMLElement>('[data-field-row="'+to+'"] [data-field-drag]')?.focus();
  }
  container.addEventListener('pointerdown',startDrag);
  container.addEventListener('pointermove',moveDrag);
  container.addEventListener('pointerup',finishDrag);
  container.addEventListener('pointercancel',finishDrag);
  container.addEventListener('lostpointercapture',finishDrag);
  container.addEventListener('keydown',onReorderKey);
  container.addEventListener('input',onNameInput);
  container.addEventListener('change',onNameInput);
  container.addEventListener('click',onClick);
  return () => { clearDrag(); container.removeEventListener('pointerdown',startDrag); container.removeEventListener('pointermove',moveDrag); container.removeEventListener('pointerup',finishDrag); container.removeEventListener('pointercancel',finishDrag); container.removeEventListener('lostpointercapture',finishDrag); container.removeEventListener('keydown',onReorderKey); container.removeEventListener('input',onNameInput); container.removeEventListener('change',onNameInput); container.removeEventListener('click',onClick); };
}
