export type MaskControl = {
  id: string; label: string; count: number; blockBytes: number; default: number;
} & ({kind:'bits'} | {kind:'blocks'});

function fail(message: string): never { throw new Error('Diagram: '+message); }
function integer(value: unknown,min: number,max: number,label: string): number {
  if (typeof value!=='number' || !Number.isInteger(value) || value<min || value>max) fail('invalid '+label);
  return value;
}
export function parseMaskControl(item: Record<string, unknown>,id: string,label: string): MaskControl {
  if (Object.keys(item).some(k=>!['kind','id','label','count','blockBytes','default'].includes(k))) fail('unknown mask control property');
  const kind=item.kind==='bits'?'bits':'blocks';
  const count=integer(item.count??8,1,kind==='bits'?16:24,'mask count');
  if (kind==='bits' && item.blockBytes!==undefined) fail('blockBytes requires blocks');
  const blockBytes=integer(item.blockBytes??16,1,4096,'block bytes');
  return {kind,id,label,count,blockBytes,default:integer(item.default??0,0,2**count-1,'mask value')};
}
export function readMask(control: MaskControl,value: unknown) {
  return integer(value,0,2**control.count-1,'mask value');
}
export function maskBit(value: number,index: number): boolean {
  return Math.floor(value/2**index)%2===1;
}
export function changeMask(control: MaskControl,value: unknown,action: string,index=0): number {
  const mask=readMask(control,value);
  if (action==='reset') return control.default;
  if (action==='toggle' && control.kind==='bits') {
    integer(index,0,control.count-1,'bit index');
    return mask+(maskBit(mask,index)?-1:1)*2**index;
  }
  if (control.kind==='blocks' && (action==='allocate'||action==='free')) {
    for (let i=0;i<control.count;i++) {
      if (maskBit(mask,i)===(action==='free')) return mask+(action==='free'?-1:1)*2**i;
    }
    return mask;
  }
  if (control.kind==='blocks' && action==='release') {
    integer(index,0,control.count-1,'block index');
    return maskBit(mask,index)?mask-2**index:mask;
  }
  return fail('unknown mask action');
}
export function maskProjection(control: MaskControl,value: unknown,pick: unknown): unknown {
  const mask=readMask(control,value);
  const used=Array.from({length:control.count},(_,i)=>maskBit(mask,i)).filter(Boolean).length;
  switch(pick) {
    case 'unsigned': return mask;
    case 'signed': return mask>=2**(control.count-1)?mask-2**control.count:mask;
    case 'binary': return '0b'+mask.toString(2).padStart(control.count,'0');
    case 'hex': return '0x'+mask.toString(16).toUpperCase().padStart(Math.ceil(control.count/4),'0');
    case 'used': return used*control.blockBytes;
    case 'free': return (control.count-used)*control.blockBytes;
    case 'capacity': return control.count*control.blockBytes;
    case 'layout': {
      if(control.kind==='blocks') return {kind:'memory-layout',id:'heap-'+control.id,segments:Array.from({length:control.count},(_,i)=>({
        id:'block-'+i,name:maskBit(mask,i)?'Used':'Free',bytes:control.blockBytes,tone:maskBit(mask,i)?'owner':'success',
        link:control.id+'-block-'+i,description:'Offset: '+i*control.blockBytes+' B'
      }))};
      return {kind:'row',gap:4,children:Array.from({length:control.count},(_,i)=>{
        const index=control.count-1-i;
        return {kind:'node',id:control.id+'-bit-'+index,title:maskBit(mask,index)?'1':'0',text:String(index),width:38,tone:maskBit(mask,index)?'success':'neutral'};
      })};
    }
    default: return fail('unknown mask projection');
  }
}
