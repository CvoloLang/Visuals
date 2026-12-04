import { escapeXml } from '../markup.ts';
import { fail } from './validation.ts';

type Glyph = { kind: 'text'; value: string; x: number; y: number; size: number } |
  { kind: 'line'; x: number; y: number; x2: number; y2: number; weight: number };
export type MathBox = { width: number; ascent: number; descent: number; glyphs: Glyph[] };

const symbols: Record<string, string> = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', theta: 'θ', lambda: 'λ',
  mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', psi: 'ψ', omega: 'ω',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Omega: 'Ω',
  cdot: '·', times: '×', div: '÷', pm: '±', mp: '∓', approx: '≈', le: '≤', leq: '≤',
  ge: '≥', geq: '≥', ne: '≠', neq: '≠', infty: '∞', partial: '∂', nabla: '∇',
  sum: '∑', prod: '∏', int: '∫', sin: 'sin', cos: 'cos', tan: 'tan', log: 'log', ln: 'ln',
  exp: 'exp', rightarrow: '→', leftarrow: '←', to: '→', '%': '%', '{': '{', '}': '}'
};

function shifted(box: MathBox, x: number, y: number): Glyph[] {
  return box.glyphs.map(glyph => glyph.kind === 'text'
    ? { ...glyph, x: glyph.x + x, y: glyph.y + y }
    : { ...glyph, x: glyph.x + x, y: glyph.y + y, x2: glyph.x2 + x, y2: glyph.y2 + y });
}

function textBox(value: string, size: number): MathBox {
  const width = [...value].reduce((total, char) => total + size * (/[il.,:;|]/.test(char) ? .32 : /[MW∑∏]/.test(char) ? .95 : /[()\[\]]/.test(char) ? .42 : .65), 0);
  const operatorSpace = /^[=+−×÷·±∓≈≤≥≠→←]$/.test(value) ? size * .16 : 0;
  const functionSpace = /^(sin|cos|tan|log|ln|exp)$/.test(value) ? size * .08 : 0;
  const left = operatorSpace + functionSpace;
  return { width:width + 2*left, ascent:size*.85, descent:size*.25, glyphs:[{ kind:'text', value, x:left, y:0, size }] };
}

function sequence(boxes: MathBox[]): MathBox {
  let width = 0;
  const glyphs: Glyph[] = [];
  for (const box of boxes) {
    glyphs.push(...shifted(box, width, 0));
    width += box.width;
  }
  return { width, ascent: Math.max(0, ...boxes.map(box => box.ascent)), descent: Math.max(0, ...boxes.map(box => box.descent)), glyphs };
}

/** A deliberately bounded TeX math subset. Never executes macros, emits HTML,
 * loads fonts/resources, or accepts arbitrary SVG. Layout is pure data. */
export function layoutMath(source: string, size: number): MathBox {
  if (!source.trim() || source.length > 512) fail('latex must contain 1–512 characters');
  let at = 0, tokens = 0;
  function error(message: string): never { fail('latex at character ' + (at + 1) + ': ' + message); }
  function skip() { while (at < source.length && /\s/.test(source[at])) at++; }
  function budget(depth: number) { if (++tokens > 256 || depth > 12) error('formula exceeds complexity limit'); }
  function group(font: number, depth: number): MathBox {
    skip();
    if (source[at++] !== '{') error('expected a braced group');
    const result = list(font, depth + 1);
    if (source[at++] !== '}') error('unclosed group');
    if (!result.glyphs.length) error('empty group');
    return result;
  }
  function atom(font: number, depth: number): MathBox {
    budget(depth);
    skip();
    const char = source[at++];
    if (char === '{') { at--; return group(font, depth); }
    if (!char || /[}^_$&#~]/.test(char)) error('unexpected token');
    if (char !== '\\') return textBox(char === '-' ? '−' : char, font);
    const command = /^[A-Za-z]+/.exec(source.slice(at))?.[0] ?? source[at];
    if (!command) error('unfinished command');
    at += command.length;
    if (command === ',' || command === ';' || command === ' ') return { width: font * .2, ascent: 0, descent: 0, glyphs: [] };
    if (command === 'frac') {
      const a = group(font * .86, depth), b = group(font * .86, depth);
      const width = Math.max(a.width, b.width) + font * .3;
      const bar = -font * .25, top = bar - font * .18 - a.descent, bottom = bar + font * .18 + b.ascent;
      return { width, ascent: a.ascent - top, descent: Math.max(0, bottom + b.descent),
        glyphs: [...shifted(a, (width-a.width)/2, top), ...shifted(b, (width-b.width)/2, bottom),
          { kind: 'line', x: font*.05, y: bar, x2: width-font*.05, y2: bar, weight: Math.max(.6,font*.045) }] };
    }
    if (command === 'sqrt') {
      const a = group(font, depth);
      // Draw one connected radical rather than scaling a font glyph:
      // the overbar must meet the hook even for nested fractions.
      const weight = Math.max(.7, font * .055);
      const top = -a.ascent - font * .13;
      const bottom = Math.max(font * .14, a.descent + font * .05);
      const x = font * .8;
      const end = x + a.width + font * .12;
      const points = [
        [font * .06, bottom - font * .35],
        [font * .20, bottom - font * .45],
        [font * .39, bottom],
        [font * .68, top],
        [end, top]
      ];
      const rules: Glyph[] = points.slice(1).map(([x2,y2],i) => ({
        kind:'line', x:points[i][0], y:points[i][1], x2, y2, weight
      }));
      return { width:end + weight, ascent:-top + weight, descent:bottom + weight,
        glyphs:[...rules,...shifted(a,x,0)] };

    }
    if (command === 'left' || command === 'right') {
      skip();
      const delimiter = source[at++];
      if (!delimiter || !'()[]|.'.includes(delimiter)) error('unsupported delimiter');
      return delimiter === '.' ? { width: 0, ascent: 0, descent: 0, glyphs: [] } : textBox(delimiter,font);
    }
    if (!Object.hasOwn(symbols,command)) error('unsupported command \\' + command);
    return textBox(symbols[command],font);
  }
  function list(font: number, depth: number): MathBox {
    const boxes: MathBox[] = [];
    skip();
    while (at < source.length && source[at] !== '}') {
      const base = atom(font,depth);
      let upper: MathBox | undefined, lower: MathBox | undefined;
      skip();
      while (source[at] === '^' || source[at] === '_') {
        const mark = source[at++];
        const script = atom(font*.68,depth+1);
        if (mark === '^') { if (upper) error('duplicate superscript'); upper=script; }
        else { if (lower) error('duplicate subscript'); lower=script; }
        skip();
      }
      if (!upper && !lower) boxes.push(base);
      else {
        const x=base.width+font*.04, up=-Math.max(font*.55,base.ascent*.7), down=Math.max(font*.24,base.descent*.8);
        boxes.push({ width:x+Math.max(upper?.width??0,lower?.width??0), ascent:Math.max(base.ascent,upper?upper.ascent-up:0),
          descent:Math.max(base.descent,lower?lower.descent+down:0),glyphs:[...base.glyphs,...(upper?shifted(upper,x,up):[]),...(lower?shifted(lower,x,down):[])] });
      }
    }
    return sequence(boxes);
  }
  const result=list(size,0);
  if (at!==source.length) error('unexpected closing brace');
  return result;
}

export function paintMath(box: MathBox, x: number, baseline: number, fill: string): string {
  return shifted(box,x,baseline).map(glyph => glyph.kind==='text'
    ? '<text x="'+glyph.x+'" y="'+glyph.y+'" font-size="'+glyph.size+'" font-family="STIX Two Math, Cambria Math, serif" fill="'+fill+'">'+escapeXml(glyph.value)+'</text>'
    : '<line x1="'+glyph.x+'" y1="'+glyph.y+'" x2="'+glyph.x2+'" y2="'+glyph.y2+'" stroke="'+fill+'" stroke-width="'+glyph.weight+'" stroke-linecap="round"/>').join('');
}
