import { fail } from './render/validation.ts';
import { textWidth } from './render/layout.ts';
import { validateStyle } from './styles.ts';

type ObjectValue = Record<string, unknown>;
type ChartType = 'line' | 'area' | 'bar' | 'scatter';
type Domain = [number, number];
type Series = { id: string; label: string; values: number[]; style: ObjectValue; tone: string };
const tones = ['read', 'owner', 'success', 'write'];

function object(value: unknown, name: string): ObjectValue {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(name + ' must be an object');
  return value as ObjectValue;
}

function keys(value: ObjectValue, allowed: string[], name: string) {
  for (const key of Object.keys(value)) if (!allowed.includes(key)) fail(name + ': unknown property ' + key);
}

function numeric(value: unknown, name: string, min = -1e9, max = 1e9): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) fail(name + ' requires a finite number between ' + min + ' and ' + max);
  return value;
}

function label(value: unknown, name: string, max = 24): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max || /[\u0000-\u001f]/.test(value)) fail(name + ' requires 1–' + max + ' characters');
  return value;
}

function identifier(value: unknown, name: string, max: number) {
  if (typeof value !== 'string' || value.length > max || !/^[A-Za-z][A-Za-z0-9_-]*$/.test(value)) fail(name + ': invalid identifier');
  return value;
}

function domain(values: number[], explicit: unknown, includeZero: boolean): Domain {
  const data = includeZero ? [...values, 0] : values;
  const min = Math.min(...data), max = Math.max(...data);
  if (explicit !== undefined) {
    if (!Array.isArray(explicit) || explicit.length !== 2) fail('yDomain requires two numbers');
    const lo = numeric(explicit[0], 'yDomain minimum'), hi = numeric(explicit[1], 'yDomain maximum');
    if (hi <= lo || lo > min || hi < max) fail('yDomain must increase and contain all values' + (includeZero ? ' and zero' : ''));
    return [lo, hi];
  }
  if (min !== max) return [min, max];
  if (includeZero) return [0, 1];
  const padding = Math.max(1, Math.abs(min) * .1);
  return [min - padding, max + padding];
}

function format(value: number) {
  return String(Number(value.toPrecision(12)));
}

function rounded(value: number) {
  return Math.round(value * 1e6) / 1e6;
}

function scale(value: number, range: Domain, length: number) {
  return rounded(Math.max(0, Math.min(length, (value - range[0]) / (range[1] - range[0]) * length)));
}

function text(x: number, y: number, value: string, width: number, align = 'center'): ObjectValue {
  return { kind: 'text', x, y, text: value, width, style: { fontSize: 12, textAlign: align } };
}

function line(x: number, y: number, width: number, height: number, style: ObjectValue): ObjectValue {
  return { kind: 'line', x, y, points: [{ x: 0, y: 0 }, { x: width, y: height }], style };
}

/** Charts are compiled to the same bounded coordinate tree as authored
 * geometry. They use ordinary keyed marks, inspection and SVG export. */
export function lowerCartesianChart(item: ObjectValue): ObjectValue {
  keys(item, ['kind', 'id', 'chartType', 'width', 'height', 'xValues', 'series', 'yDomain'], 'chart');
  const id = identifier(item.id, 'chart id', 32);
  const kind = item.chartType as ChartType;
  if (!['line', 'area', 'bar', 'scatter'].includes(kind)) fail('chartType requires line, area, bar or scatter');
  const width = numeric(item.width ?? 600, 'chart width', 360, 1000);
  const height = numeric(item.height ?? 320, 'chart height', 260, 600);
  const xs = item.xValues;
  if (!Array.isArray(xs) || xs.length < (kind === 'scatter' || kind === 'bar' ? 1 : 2) || xs.length > 24) fail('chart requires 1–24 xValues (at least two for line and area)');
  const categorical = typeof xs[0] === 'string';
  if (kind === 'scatter' && categorical) fail('scatter requires numeric xValues');
  if (kind === 'bar' && !categorical) fail('bar requires categorical xValues');
  const values: (string | number)[] = xs.map(value => categorical ? label(value, 'category') : numeric(value, 'xValue'));
  if (categorical && new Set(values).size !== values.length) fail('chart categories must be unique');
  if (!categorical && kind !== 'scatter' && values.some((value, index) => index > 0 && Number(value) <= Number(values[index - 1]))) fail('line and area xValues must strictly increase');
  if (!Array.isArray(item.series) || item.series.length < 1 || item.series.length > 4) fail('chart requires 1–4 series');
  if ((kind === 'bar' || kind === 'scatter') && item.series.length * values.length > 24) fail('bar and scatter charts support at most 24 marks');
  const identifiers = new Set<string>();
  const series: Series[] = item.series.map((raw, index) => {
    const entry = object(raw, 'chart series');
    keys(entry, ['id', 'label', 'values', 'style'], 'chart series');
    const key = identifier(entry.id, 'series id', 16);
    if (identifiers.has(key)) fail('duplicate chart series id ' + key);
    identifiers.add(key);
    if (!Array.isArray(entry.values) || entry.values.length !== values.length) fail('series values must match xValues');
    const style = entry.style === undefined ? {} : validateStyle(entry.style, 'chart series style');
    keys(style, ['color', 'fill', 'stroke', 'fillOpacity', 'strokeOpacity', 'strokeWidth', 'dashed'], 'chart series style');
    return { id: key, label: label(entry.label, 'series label'), values: entry.values.map(value => numeric(value, 'series value')), style, tone: tones[index] };
  });
  const yr = domain(series.flatMap(entry => entry.values), item.yDomain, kind === 'area' || kind === 'bar');
  const xr = categorical ? undefined : domain(values as number[], undefined, false);
  const tickValues = Array.from({ length: 5 }, (_, index) => index === 4 ? yr[1] : yr[0] + (yr[1] - yr[0]) * index / 4);
  const yLabels = tickValues.map(format);
  const xLabels = values.map(value => typeof value === 'number' ? format(value) : value);
  const yLabelWidth = Math.ceil(Math.max(24, ...yLabels.map(value => textWidth(value, 12, false) + 4)));
  const maxXLabel = Math.ceil(Math.max(12, ...xLabels.map(value => textWidth(value, 12, false) + 4)));
  const left = Math.max(yLabelWidth + 12, Math.ceil(maxXLabel / 2) + 4);
  const right = Math.ceil(maxXLabel / 2) + 4;
  const top = series.length * 24 + 12;
  const bottom = 32;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  if (plotWidth < 100 || plotHeight < 80) fail('chart labels leave insufficient plot area; increase chart size');
  const y = (value: number) => rounded(plotHeight - scale(value, yr, plotHeight));
  const x = (index: number) => categorical
    ? rounded(plotWidth * (index + .5) / values.length)
    : scale(Number(values[index]), xr!, plotWidth);
  const children: ObjectValue[] = [];
  // One legend row per series avoids depending on browser font metrics.
  for (const [index, entry] of series.entries()) {
    children.push({ kind: 'rect', x: left, y: index * 24 + 5, width: 16, height: 12, tone: entry.tone,
      style: { fill: entry.style.fill ?? entry.style.color ?? entry.style.stroke, fillOpacity: 1, strokeWidth: 0 } },
      text(left + 24, index * 24 + 2, entry.label, Math.ceil(textWidth(entry.label, 12, false) + 4), 'start'));
  }
  const gridStyle = { strokeOpacity: .25, strokeWidth: 1 };
  for (const [index, value] of tickValues.entries()) {
    const offset = top + y(value);
    children.push(line(left, offset, plotWidth, 0, gridStyle),
      text(left - yLabelWidth - 8, offset - 9, yLabels[index], yLabelWidth, 'end'));
  }
  children.push(line(left, top, 0, plotHeight, { strokeWidth: 1 }));
  if (yr[0] < 0 && yr[1] > 0) children.push(line(left, top + y(0), plotWidth, 0, { strokeWidth: 1 }));
  const ticks = xLabels.map((value, index) => ({ value, x: x(index) })).sort((a,b) => a.x - b.x);
  let previousEnd = -Infinity;
  for (const tick of ticks) {
    const size = Math.ceil(textWidth(tick.value, 12, false) + 4);
    const start = left + tick.x - size / 2;
    if (start < previousEnd + 8) continue;
    children.push(text(start, top + plotHeight + 8, tick.value, size));
    previousEnd = start + size;
    if (children.length >= 26) break; // Reserve the remaining element budget for data marks.
  }

  for (const [index, entry] of series.entries()) {
    const key = id + '-' + entry.id;
    const points = entry.values.map((value, i) => ({ x: x(i), y: y(value) }));
    const style = entry.style;
    if (kind === 'line' || kind === 'area') {
      const area = kind === 'area';
      children.push({ kind: area ? 'polygon' : 'polyline', id: key, x: left, y: top, tone: entry.tone,
        title: entry.label, description: entry.values.map((value, i) => xLabels[i] + ': ' + format(value)).join('; ').slice(0, 400),
        points: area ? [{ x: points[0].x, y: y(0) }, ...points, { x: points.at(-1)!.x, y: y(0) }] : points,
        style: { strokeWidth: 2, fillOpacity: .18, ...style } });
      continue;
    }
    for (const [i, point] of points.entries()) {
      const common = { id: key + '-' + i, tone: entry.tone, title: entry.label,
        description: xLabels[i] + ': ' + format(entry.values[i]) };
      if (kind === 'scatter') {
        children.push({ ...common, kind: 'circle', x: left + point.x - 4, y: top + point.y - 4, width: 8,
          style: { fillOpacity: .85, strokeWidth: 1, ...style } });
        continue;
      }
      const slot = plotWidth / values.length;
      const barWidth = slot * .8 / series.length;
      const x0 = left + point.x - slot * .4 + barWidth * index;
      const y0 = Math.min(y(0), point.y), h = Math.abs(y(0) - point.y);
      // Polygons preserve very small and negative values without the
      // ordinary rectangle's minimum dimension. Zero has no filled area.
      children.push({ ...common, kind: 'polygon', x: x0, y: top + y0,
        points: [{x:0,y:0},{x:barWidth,y:0},{x:barWidth,y:h},{x:0,y:h}],
        style: { fillOpacity: .8, strokeWidth: 0, ...style } });
    }
  }
  return { kind: 'canvas', width, height, children };
}
