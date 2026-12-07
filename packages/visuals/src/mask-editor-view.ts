import { type DiagramMessages, readDiagramMessages } from './localization.ts';
import { escapeHtml } from './markup.ts';
import { getControls } from './model.ts';
import { changeMask, maskBit, readMask, type MaskControl } from './mask-editor.ts';

export function renderMaskEditor(control: MaskControl,messages: DiagramMessages) {
  const button=(action: string,label: string)=>'<button type="button" data-mask-action="'+action+'"'+
    ((action==='allocate'&&control.default===2**control.count-1)||(action==='free'&&control.default===0)?' disabled':'')+'>'+escapeHtml(label)+'</button>';
  const grid=control.kind==='bits'?Array.from({length:control.count},(_,i)=>{
    const bit=control.count-1-i;
    return '<button type="button" data-mask-action="toggle" data-mask-index="'+bit+'" aria-label="'+(escapeHtml(messages.bit))+bit+'" aria-pressed="'+maskBit(control.default,bit)+'"><small>'+bit+'</small><span>'+Number(maskBit(control.default,bit))+'</span></button>';
  }).join(''):Array.from({length:control.count},(_,i)=>'<button type="button" data-mask-action="release" data-mask-index="'+i+'" aria-label="'+(escapeHtml(messages.freeBlock))+i+'"'+(maskBit(control.default,i)?'':' disabled')+'><small>'+i+'</small><span>'+ (maskBit(control.default,i)?(escapeHtml(messages.used)):(escapeHtml(messages.free)))+'</span></button>').join('');
  return '<fieldset class="book-diagram-control book-mask-editor" data-mask-editor="'+escapeHtml(control.id)+'" data-mask-messages="'+escapeHtml(JSON.stringify(messages))+'"><legend>'+escapeHtml(control.label)+'</legend>'+
    '<input type="hidden" data-diagram-control="'+escapeHtml(control.id)+'" data-mask-state value="'+control.default+'">'+
    '<div class="book-mask-grid">'+grid+'</div><div class="book-mask-actions">'+
    (control.kind==='blocks'?button('allocate',escapeHtml(messages.allocateBlock))+button('free',escapeHtml(messages.freeFirst)):'')+
    button('reset',escapeHtml(messages.reset))+'</div></fieldset>';
}
export function enhanceMaskEditors(container: HTMLElement) {
  function update(editor: HTMLElement,control: MaskControl,value: number) {
    const messages=readDiagramMessages(editor.dataset.maskMessages);
    for(const button of editor.querySelectorAll<HTMLButtonElement>('[data-mask-index]')) {
      const on=maskBit(value,Number(button.dataset.maskIndex));
      const label=button.querySelector('span');
      if(control.kind==='bits') {
        button.setAttribute('aria-pressed',String(on));
        if(label) label.textContent=String(Number(on));
      } else {
        button.disabled=!on;
        if(label) label.textContent=on?(messages.used):(messages.free);
      }
    }
    const allocate=editor.querySelector<HTMLButtonElement>('[data-mask-action="allocate"]');
    const free=editor.querySelector<HTMLButtonElement>('[data-mask-action="free"]');
    if(allocate) allocate.disabled=value===2**control.count-1;
    if(free) free.disabled=value===0;
  }
  function click(event: MouseEvent) {
    if(!(event.target instanceof Element)) return;
    const button=event.target.closest<HTMLButtonElement>('[data-mask-action]');
    const editor=button?.closest<HTMLElement>('[data-mask-editor]');
    const source=editor?.closest<HTMLElement>('[data-diagram-source]')?.dataset.diagramSource;
    const input=editor?.querySelector<HTMLInputElement>('[data-mask-state]');
    if(!button||button.disabled||!editor||!source||!input||!container.contains(editor)) return;
    const control=getControls(source).find(c=>c.id===editor.dataset.maskEditor);
    if(!control||(control.kind!=='bits'&&control.kind!=='blocks')) return;
    const value=changeMask(control,Number(input.value),button.dataset.maskAction??'',Number(button.dataset.maskIndex??0));
    input.value=String(value);
    update(editor,control,value);
    input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  for(const editor of container.querySelectorAll<HTMLElement>('[data-mask-editor]')) {
    const source=editor.closest<HTMLElement>('[data-diagram-source]')?.dataset.diagramSource;
    if(!source) continue;
    const control=getControls(source).find(c=>c.id===editor.dataset.maskEditor);
    if(control&&(control.kind==='bits'||control.kind==='blocks')) update(editor,control,readMask(control,control.default));
  }
  container.addEventListener('click',click);
  return ()=>container.removeEventListener('click',click);
}
