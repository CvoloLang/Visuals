import { paintCodeBlock } from '../code-block.ts';
import { paintIcon } from '../icons.ts';
import type { InspectorDetails } from '../inspector-model.ts';
import type { Align, Layout, Palette, TextLine, Theme, Tone } from './types.ts';
import { elementPadding, linesHeight, textWidth } from './layout.ts';

const light: Palette = {
  foreground: '#27272a', muted: '#52525b', background: '#ffffff', frame: '#d4d4d8',
  neutral: '#71717a', owner: '#7c3aed', read: '#2563eb', write: '#b45309',
  success: '#15803d', error: '#b91c1c'
};
const dark: Palette = {
  foreground: '#e4e4e7', muted: '#a1a1aa', background: '#09090b', frame: '#3f3f46',
  neutral: '#71717a', owner: '#8b5cf6', read: '#60a5fa', write: '#f59e0b',
  success: '#4ade80', error: '#f87171'
};

export function escape(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);
}

export function color(theme: Theme, name: keyof Palette) {
  return theme === 'book' ? 'var(--book-diagram-' + name + ',' + light[name] + ')' :
    (theme === 'dark' ? dark : light)[name];
}

export function paintText(lines: TextLine[], x: number, y: number, centered: boolean, theme: Theme, tone: Tone = 'neutral', textColor?: string, align?: Align) {
  return lines.map((line) => {
    y += line.size;
    const fill = textColor ?? (line.strike ? color(theme, 'muted') :
      line.muted ? color(theme, tone === 'error' ? 'error' : 'muted') : color(theme, 'foreground'));
    const result = '<text x="' + x + '" y="' + y + '" font-size="' + line.size +
      '" font-weight="' + (line.strong ? '600' : '400') + '" text-anchor="' + (align === 'end' ? 'end' : align === 'start' ? 'start' : centered ? 'middle' : 'start') +
      '" fill="' + fill + '"' +
      (line.mono ? ' font-family="ui-monospace, SFMono-Regular, Consolas, Liberation Mono, monospace" xml:space="preserve"' : '') +
      (line.strike ? ' text-decoration="line-through"' : '') + '>' + escape(line.value) + '</text>';
    y += 6;
    return result;
  }).join('');
}

// Groups wrap only an element's own shapes, never its descendants. This
// keeps independent animation transforms from being applied twice.
function visualGroup(content: string, theme: Theme, key: string | undefined,
  info: { link?: string; description?: string; inspector?: InspectorDetails }, label: string): string {
  if (!content) return content;
  const inspect = Boolean(info.link || info.description || info.inspector);
  const title = inspect ? '<title>' + escape(label + (info.description ? ': ' + info.description : '')) + '</title>' : '';
  if (theme !== 'book') return inspect ? '<g>' + title + content + '</g>' : content;
  if (!key && !inspect) return content;
  return '<g' + (key ? ' data-visual-key="' + escape(key) + '"' : '') +
    (inspect ? ' data-visual-inspect="" data-visual-label="' + escape(label) + '" data-visual-description="' +
      escape(info.description ?? '') + '"' + (info.link ? ' data-visual-link="' + escape(info.link) + '"' : '') +
      (info.inspector ? ' data-visual-details="' + escape(JSON.stringify(info.inspector)) + '"' : '') +
      ' tabindex="0" role="button" aria-pressed="false" aria-label="' + escape(label) + '"' : '') +
    '>' + title + content + '</g>';
}

export function paint(layout: Layout, theme: Theme, cell = false): string {
  const { element, bounds: r, lines, children } = layout;
  const { kind, tone, moved } = element;
  const framed = kind === 'node' || kind === 'group' || kind === 'ellipse';
  const style = element.style;
  const accent = style.color ?? color(theme, tone);
  const stroke = style.stroke ?? accent;
  const parts: string[] = [];
  if (element.codeBlock) {
    const fontSize = style.fontSize ?? 14;
    const background = '<rect x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h +
      '" rx="' + (style.radius ?? 8) + '" fill="' + (style.fill ?? color(theme, 'background')) +
      '" fill-opacity="' + (style.fillOpacity ?? 1) + '" stroke="' + (style.stroke ?? color(theme, 'frame')) +
      '" stroke-opacity="' + (style.strokeOpacity ?? 1) + '" stroke-width="' + (style.strokeWidth ?? 1) + '"' +
      (style.dashed ? ' stroke-dasharray="6 4"' : '') + '/>';
    const content = paintCodeBlock(element.codeBlock, {
      x: r.x, y: r.y, width: r.w, fontSize, theme,
      foreground: style.textColor ?? color(theme, 'foreground'), muted: color(theme, 'muted'), accent
    });
    const markup = background + '<g font-size="' + fontSize +
      '" font-family="ui-monospace, SFMono-Regular, Consolas, Liberation Mono, monospace">' + content + '</g>';
    return visualGroup(markup, theme, element.id ? 'element:' + element.id : undefined,
      element, element.title ?? 'Code');
  }
  if (kind === 'icon') return visualGroup(
    paintIcon(element.icon!, r.x, r.y, r.w, r.h, accent), theme,
    element.id ? 'element:' + element.id : undefined, element, element.title ?? element.icon!
  );
  if (kind === 'divider') return '<path d="M' + r.x + ' ' + (r.y+r.h/2) + ' H' + (r.x+r.w) + '" stroke="' + (style.stroke ?? color(theme,'frame')) + '" stroke-width="' + (style.strokeWidth ?? 1) + '"/>';
  if (kind === 'memory-layout' || kind === 'bar') return paintPlot(layout, theme);
  if (kind === 'ellipse') {
    parts.push('<ellipse cx="' + (r.x+r.w/2) + '" cy="' + (r.y+r.h/2) + '" rx="' + r.w/2 + '" ry="' + r.h/2 + '" fill="' + (style.fill ?? accent) + '" fill-opacity="' + (style.fillOpacity ?? .06) + '" stroke="' + stroke + '" stroke-width="' + (style.strokeWidth ?? 1.5) + '" stroke-opacity="' + (style.strokeOpacity ?? 1) + '"' + (style.dashed ? ' stroke-dasharray="6 4"' : '') + '/>');
  } else if (framed) {
    parts.push('<rect x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h +
      '" rx="' + (style.radius ?? (cell ? 0 : 8)) + '" fill="' + (style.fill ?? accent) + '" fill-opacity="' + (style.fillOpacity ?? (kind === 'group' ? .035 : .085)) +
      '" stroke="' + stroke + '" stroke-opacity="' + (style.strokeOpacity ?? 1) + '" stroke-width="' + (style.strokeWidth ?? 1.5) + '"' + (moved || style.dashed ? ' stroke-dasharray="6 4"' : '') + '/>');
  }
  if (lines.length) {
    const align = style.textAlign ?? (kind === 'group' ? 'start' : 'center');
    const y = children.length ? r.y + elementPadding(element) : r.y + (r.h - linesHeight(lines)) / 2;
    const inset = elementPadding(element);
    const x = align === 'end' ? r.x + r.w - inset : align === 'start' ? r.x + inset : r.x + r.w / 2;
    parts.push(paintText(lines, x, y, align === 'center', theme, moved ? 'error' : tone, style.textColor, align));
  }
  const own = visualGroup(parts.join(''), theme, element.id ? 'element:' + element.id : undefined,
    element, element.title ?? element.code ?? element.text ?? element.id ?? kind);
  return own + children.map(child => paint(child, theme, kind === 'cells')).join('');
}

// A byte strip is deliberately independent of ordinary node minimum widths.
// A one-byte segment is always exactly half as wide as a two-byte segment.
function paintPlot(layout: Layout, theme: Theme) {
  const { element, bounds: r, lines } = layout;
  const style = element.style;
  const accent = style.color ?? color(theme, element.tone);
  const x = r.x + 12;
  const y = r.y + linesHeight(lines) + 12;
  let result = paintText(lines, x, r.y, false, theme, element.tone, style.textColor);
  if (element.kind === 'bar') {
    const w = r.w - 24;
    result += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="16" rx="5" fill="' + color(theme,'neutral') + '" fill-opacity=".12"/>';
    result += '<rect x="' + x + '" y="' + y + '" width="' + (w * element.value! / element.max!) + '" height="16" rx="5" fill="' + (style.fill ?? accent) + '" fill-opacity="' + (style.fillOpacity ?? 1) + '"/>';
    return visualGroup(result, theme, element.id ? 'element:' + element.id : undefined, element, element.title ?? element.id ?? 'Bar');
  }
  const total = element.segments.reduce((sum, segment) => sum + segment.bytes, 0);
  const scale = element.scale ?? Math.min(64, 600 / total);
  const label = (value: string, cx: number, cy: number, size: number, fill: string, anchor = 'middle') =>
    '<text x="' + cx + '" y="' + cy + '" font-size="' + size + '" text-anchor="' + anchor + '" fill="' + fill + '">' + escape(value) + '</text>';
  let offset = 0;
  let lastLabelEnd = -Infinity;
  const finalLabelStart = x + total * scale - textWidth(String(total),12,false);
  for (const segment of element.segments) {
    const sx = x + offset * scale;
    const w = segment.bytes * scale;
    const colorValue = segment.style.color ?? color(theme, segment.tone);
    const labelWidth = textWidth(String(offset),12,false);
    if (offset === 0 || (sx >= lastLabelEnd + 5 && sx + labelWidth + 5 <= finalLabelStart)) {
      result += label(String(offset), sx, y + 8, 12, color(theme,'muted'), 'start');
      lastLabelEnd = sx + labelWidth;
    }
    let segmentMarkup = '<rect x="' + sx + '" y="' + (y+18) + '" width="' + w + '" height="54" rx="' + (segment.style.radius ?? 3) +
      '" fill="' + (segment.style.fill ?? colorValue) + '" fill-opacity="' + (segment.style.fillOpacity ?? .16) + '" stroke="' +
      (segment.style.stroke ?? colorValue) + '" stroke-opacity="' + (segment.style.strokeOpacity ?? 1) + '" stroke-width="' + (segment.style.strokeWidth ?? 1.2) +
      '"' + (segment.padding || segment.style.dashed ? ' stroke-dasharray="5 3"' : '') + '/>';
    const name = textWidth(segment.name, 14, false) <= w - 6 ? segment.name :
      textWidth(segment.name, 11, false) <= w - 6 ? segment.name : segment.name.slice(0,1);
    const textColor = segment.style.textColor ?? color(theme,'foreground');
    if (w >= 14) segmentMarkup += label(name, sx+w/2, y+40, textWidth(name,14,false) <= w-6 ? 14 : 11, textColor);
    if (w >= 28) segmentMarkup += label(segment.bytes + ' B', sx+w/2, y+59, 11, textColor);
    const key = element.id && segment.id ? 'segment:' + element.id + ':' + segment.id : undefined;
    const details = { link: segment.link, description: segment.description, inspector: segment.inspector };
    result += visualGroup(segmentMarkup, theme, key, details, segment.name + ' · ' + offset + ' B · ' + segment.bytes + ' B');
    offset += segment.bytes;
  }
  result += label(String(total), x+total*scale, y+8, 12, color(theme,'muted'), 'end');
  return result;
}
