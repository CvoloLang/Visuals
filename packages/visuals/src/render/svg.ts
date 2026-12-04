import { escapeXml } from '../markup.ts';
import { paintCodeBlock } from '../code-block.ts';
import { paintIcon } from '../icons.ts';
import { vectorPath } from './vectors.ts';
import { paintMath } from './math.ts';
import type { InspectorDetails } from '../inspector-model.ts';
import type { Align, Layout, Palette, TextLine, Theme, Tone } from './types.ts';
import { elementPadding, linesHeight, textWidth, verticalMemoryGeometry } from './layout.ts';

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
      (line.strike ? ' text-decoration="line-through"' : '') + '>' + escapeXml(line.value) + '</text>';
    y += 6;
    return result;
  }).join('');
}

// Groups wrap only an element's own shapes, never its descendants. This
// keeps independent animation transforms from being applied twice.
function visualGroup(content: string, theme: Theme, key: string | undefined,
  info: { link?: string; description?: string; inspector?: InspectorDetails; action?: string; pressed?: boolean; actionEnabled?: boolean }, label: string): string {
  if (!content) return content;
  const inspect = Boolean(info.link || info.description || info.inspector);
  const title = inspect ? '<title>' + escapeXml(label + (info.description ? ': ' + info.description : '')) + '</title>' : '';
  if (theme !== 'book') return inspect ? '<g>' + title + content + '</g>' : content;
  if (!key && !inspect) return content;
  const action = info.action ? ' data-visual-action="' + escapeXml(info.action) + '" role="button" tabindex="' +
    (info.actionEnabled ? '0' : '-1') + '" aria-disabled="' + String(!info.actionEnabled) + '" aria-label="' + escapeXml(label) + '"' +
    (info.pressed === undefined ? '' : ' aria-pressed="' + String(info.pressed) + '"') : '';
  return '<g' + (key ? ' data-visual-key="' + escapeXml(key) + '"' : '') +
    (inspect ? ' data-visual-inspect="" data-visual-label="' + escapeXml(label) + '" data-visual-description="' +
      escapeXml(info.description ?? '') + '"' + (info.link ? ' data-visual-link="' + escapeXml(info.link) + '"' : '') +
      (info.inspector ? ' data-visual-details="' + escapeXml(JSON.stringify(info.inspector)) + '"' : '') +
      ' tabindex="0" role="button" aria-pressed="false" aria-label="' + escapeXml(label) + '"' : '') + action +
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
  if (element.math) {
    const box = element.math, padding = style.padding ?? 4;
    const x = r.x + (style.textAlign === 'start' ? padding : style.textAlign === 'end' ? r.w - box.width - padding : (r.w - box.width) / 2);
    const baseline = r.y + (r.h - box.ascent - box.descent) / 2 + box.ascent;
    const label = element.title ?? element.latex!;
    const markup = '<g role="img" aria-label="' + escapeXml(label) + '">' +
      paintMath(box, x, baseline, style.textColor ?? color(theme, 'foreground')) + '</g>';
    return visualGroup(markup, theme, element.id ? 'element:' + element.id : undefined, element, label);
  }
  if (element.raster) {
    const { src, alt, fit } = element.raster;
    const aspect = fit === 'stretch' ? 'none' : fit === 'cover' ? 'xMidYMid slice' : 'xMidYMid meet';
    const geometry = ' x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h + '"';
    const image = '<image' + geometry + ' href="' + escapeXml(src) + '" preserveAspectRatio="' + aspect +
      '" overflow="hidden" role="img" aria-label="' + escapeXml(alt) + '"/>';
    const frame = '<rect' + geometry + ' fill="none" pointer-events="none" stroke="' +
      (style.stroke ?? style.color ?? color(theme, 'frame')) + '" stroke-width="' + (style.strokeWidth ?? 1) +
      '" stroke-opacity="' + (style.strokeOpacity ?? 1) + '"' + (style.dashed ? ' stroke-dasharray="6 4"' : '') + '/>';
    return visualGroup(image + frame, theme, element.id ? 'element:' + element.id : undefined, element, element.title ?? alt);
  }
  if (element.vector) {
    const fill = kind === 'polygon' ? style.fill ?? accent : kind === 'path' ? style.fill ?? 'none' : 'none';
    const markup = '<path data-vector-shape="" d="' + vectorPath(element.vector, r) + '" fill="' + fill + '" fill-opacity="' +
      (style.fillOpacity ?? (kind === 'polygon' ? .12 : 1)) + '" stroke="' + stroke + '" stroke-width="' +
      (style.strokeWidth ?? 1.5) + '" stroke-opacity="' + (style.strokeOpacity ?? 1) +
      '" stroke-linecap="round" stroke-linejoin="round"' + (style.dashed ? ' stroke-dasharray="6 4"' : '') + '/>';
    return visualGroup(markup, theme, element.id ? 'element:' + element.id : undefined, element, element.title ?? element.id ?? kind);
  }
  if (kind === 'rect' || kind === 'circle') {
    const geometry = kind === 'rect'
      ? '<rect x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h + '" rx="' + (style.radius ?? 0) + '"'
      : '<ellipse cx="' + (r.x + r.w / 2) + '" cy="' + (r.y + r.h / 2) + '" rx="' + r.w / 2 + '" ry="' + r.h / 2 + '"';
    const markup = geometry + ' fill="' + (style.fill ?? accent) + '" fill-opacity="' + (style.fillOpacity ?? .12) +
      '" stroke="' + stroke + '" stroke-width="' + (style.strokeWidth ?? 1.5) + '" stroke-opacity="' + (style.strokeOpacity ?? 1) +
      '"' + (style.dashed ? ' stroke-dasharray="6 4"' : '') + '/>';
    return visualGroup(markup, theme, element.id ? 'element:' + element.id : undefined, element, element.title ?? element.id ?? kind);
  }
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
    element, element.action ? [element.title, element.text].filter(Boolean).join(' ') || element.id! :
      element.title ?? element.code ?? element.text ?? element.id ?? kind);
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
  if (element.orientation === 'vertical' && element.kind === 'memory-layout') {
    return result + paintVerticalMemory(layout, theme, y);
  }
  if (element.kind === 'bar') {
    if (element.orientation === 'vertical') {
      const w = 24;
      const h = r.h - linesHeight(lines) - 24;
      const bx = r.x + (r.w - w) / 2;
      const fill = h * element.value! / element.max!;
      result += '<rect x="' + bx + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5" fill="' + color(theme, 'neutral') + '" fill-opacity=".12"/>';
      result += '<rect x="' + bx + '" y="' + (y + h - fill) + '" width="' + w + '" height="' + fill + '" rx="5" fill="' + (style.fill ?? accent) + '" fill-opacity="' + (style.fillOpacity ?? 1) + '"/>';
      return visualGroup(result, theme, element.id ? 'element:' + element.id : undefined, element, element.title ?? element.id ?? 'Bar');
    }
    const w = r.w - 24;
    result += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="16" rx="5" fill="' + color(theme,'neutral') + '" fill-opacity=".12"/>';
    result += '<rect x="' + x + '" y="' + y + '" width="' + (w * element.value! / element.max!) + '" height="16" rx="5" fill="' + (style.fill ?? accent) + '" fill-opacity="' + (style.fillOpacity ?? 1) + '"/>';
    return visualGroup(result, theme, element.id ? 'element:' + element.id : undefined, element, element.title ?? element.id ?? 'Bar');
  }
  const total = element.segments.reduce((sum, segment) => sum + segment.bytes, 0);
  const scale = element.scale ?? Math.min(64, 600 / total);
  const label = (value: string, cx: number, cy: number, size: number, fill: string, anchor = 'middle') =>
    '<text x="' + cx + '" y="' + cy + '" font-size="' + size + '" text-anchor="' + anchor + '" fill="' + fill + '">' + escapeXml(value) + '</text>';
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
      '" style="clip-path:inset(0) fill-box"' + (segment.padding || segment.style.dashed ? ' stroke-dasharray="5 3"' : '') + '/>';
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

/** Offsets increase downwards; label positions never change byte geometry. */
function paintVerticalMemory(layout: Layout, theme: Theme, top: number) {
  const { element, bounds: r } = layout;
  const geometry = verticalMemoryGeometry(element);
  const x = r.x + geometry.stripX;
  const labelX = r.x + geometry.labelX;
  const label = (value: string, cx: number, cy: number, size: number, fill: string, anchor = 'start') =>
    '<text x="' + cx + '" y="' + cy + '" font-size="' + size + '" text-anchor="' + anchor + '" fill="' + fill + '">' + escapeXml(value) + '</text>';
  let result = '';
  let lastOffset = -Infinity;
  for (const entry of geometry.segments) {
    const { segment, offset, height } = entry;
    const y = top + entry.y;
    const labelY = top + entry.labelY;
    const accent = segment.style.color ?? color(theme, segment.tone);
    if (offset === 0 || (y - lastOffset >= 16 && geometry.total * geometry.scale - entry.y >= 16)) {
      result += label(String(offset), x - 8, y + 4, 12, color(theme, 'muted'), 'end');
      lastOffset = y;
    }
    const edgeX = x + geometry.stripWidth;
    let markup = '<rect x="' + x + '" y="' + y + '" width="' + geometry.stripWidth + '" height="' + height +
      '" rx="' + (segment.style.radius ?? 3) + '" fill="' + (segment.style.fill ?? accent) + '" fill-opacity="' +
      (segment.style.fillOpacity ?? .16) + '" stroke="' + (segment.style.stroke ?? accent) + '" stroke-opacity="' +
      (segment.style.strokeOpacity ?? 1) + '" stroke-width="' + (segment.style.strokeWidth ?? 1.2) + '" style="clip-path:inset(0) fill-box"' +
      (segment.padding || segment.style.dashed ? ' stroke-dasharray="5 3"' : '') + '/>';
    markup += '<path d="M' + edgeX + ' ' + (y + height / 2) + ' L' + (labelX - 5) + ' ' + labelY +
      '" stroke="' + accent + '" stroke-opacity=".55" fill="none"/>';
    markup += label(entry.label, labelX, labelY + 5, 14, segment.style.textColor ?? color(theme, 'foreground'));
    const key = element.id && segment.id ? 'segment:' + element.id + ':' + segment.id : undefined;
    result += visualGroup(markup, theme, key, segment, segment.name + ' · ' + offset + ' B · ' + segment.bytes + ' B');
  }
  result += label(String(geometry.total), x - 8, top + geometry.total * geometry.scale + 4, 12, color(theme, 'muted'), 'end');
  return result;
}
