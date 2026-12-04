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

function domain(values: number[], explicit: unknown, includeZero: boolean, name = 'yDomain'): Domain {
  const data = includeZero ? [...values, 0] : values;
  const min = Math.min(...data), max = Math.max(...data);
  if (explicit !== undefined) {
    if (!Array.isArray(explicit) || explicit.length !== 2) fail(name + ' requires two numbers');
    const lo = numeric(explicit[0], name + ' minimum'), hi = numeric(explicit[1], name + ' maximum');
    if (hi <= lo || lo > min || hi < max) fail(name + ' must increase and contain all values' + (includeZero ? ' and zero' : ''));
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

type ChartPoint = { x: number; y: number };

/** Sample a monotone cubic Hermite interpolant. Slopes vanish at extrema
 * and are limited between adjacent secants; no segment invents a value
 * outside its two endpoints. Preserve every authored sample exactly and
 * keep room for the two closing vertices of an area polygon. */
function smoothSamples(points: ChartPoint[]): ChartPoint[] {
  const widths = points.slice(1).map((point, i) => point.x - points[i].x);
  const slopes = widths.map((width, i) => width > 0 ? (points[i + 1].y - points[i].y) / width : 0);
  const tangents = points.map((_, i) => {
    if (i === 0) return slopes[0];
    if (i === points.length - 1) return slopes[i - 1];
    const left = slopes[i - 1], right = slopes[i];
    if (left * right <= 0) return 0;
    const w1 = 2 * widths[i] + widths[i - 1], w2 = widths[i] + 2 * widths[i - 1];
    return (w1 + w2) / (w1 / left + w2 / right);
  });
  const result = [points[0]];
  const budget = Math.min(125, widths.length * 32);
  for (let i = 0; i < widths.length; i++) {
    const a = points[i], b = points[i + 1], h = widths[i];
    const count = Math.floor((i + 1) * budget / widths.length) - Math.floor(i * budget / widths.length);
    // Clamp the cubic control ordinates to the interval and keep them
    // ordered. This also handles highly uneven numerical sample spacing.
    const low = Math.min(a.y, b.y), high = Math.max(a.y, b.y);
    let c1 = Math.max(low, Math.min(high, a.y + h * tangents[i] / 3));
    let c2 = Math.max(low, Math.min(high, b.y - h * tangents[i + 1] / 3));
    if ((b.y - a.y) * (c2 - c1) < 0) c1 = c2 = (c1 + c2) / 2;
    for (let step = 1; step < count; step++) {
      const t = step / count, u = 1 - t;
      result.push({ x: rounded(a.x + h * t), y: rounded(u ** 3 * a.y + 3 * u ** 2 * t * c1 + 3 * u * t ** 2 * c2 + t ** 3 * b.y) });
    }
    result.push(b);
  }
  return result;
}

/** Charts are compiled to the same bounded coordinate tree as authored
 * geometry. They use ordinary keyed marks, inspection and SVG export. */
function lowerCartesianChart(item: ObjectValue): ObjectValue {
  keys(item, ['kind', 'id', 'chartType', 'width', 'height', 'xValues', 'series', 'yDomain', 'showPoints', 'interpolation'], 'chart');
  const id = identifier(item.id, 'chart id', 32);
  const kind = item.chartType as ChartType;
  if (!['line', 'area', 'bar', 'scatter'].includes(kind)) fail('chartType requires line, area, bar or scatter');
  const width = numeric(item.width ?? 600, 'chart width', 360, 1000);
  const height = numeric(item.height ?? 320, 'chart height', 260, 600);
  const xs = item.xValues;
  const continuous = kind === 'line' || kind === 'area';
  const limit = continuous && Array.isArray(xs) && typeof xs[0] === 'number' ? 64 : 24;
  if (!Array.isArray(xs) || xs.length < (continuous ? 2 : 1) || xs.length > limit) fail('chart requires ' + (continuous ? 2 : 1) + '–' + limit + ' xValues');
  const categorical = typeof xs[0] === 'string';
  if (kind === 'scatter' && categorical) fail('scatter requires numeric xValues');
  if (kind === 'bar' && !categorical) fail('bar requires categorical xValues');
  const values: (string | number)[] = xs.map(value => categorical ? label(value, 'category') : numeric(value, 'xValue'));
  if (categorical && new Set(values).size !== values.length) fail('chart categories must be unique');
  if (!categorical && kind !== 'scatter' && values.some((value, index) => index > 0 && Number(value) <= Number(values[index - 1]))) fail('line and area xValues must strictly increase');
  if (!Array.isArray(item.series) || item.series.length < 1 || item.series.length > 4) fail('chart requires 1–4 series');
  if ((kind === 'bar' || kind === 'scatter') && item.series.length * values.length > 24) fail('bar and scatter charts support at most 24 marks');
  if (item.showPoints !== undefined && (!continuous || typeof item.showPoints !== 'boolean')) fail('showPoints requires a boolean on line or area charts');
  if (item.interpolation !== undefined && (!continuous || !['linear', 'smooth'].includes(String(item.interpolation)) ||
    typeof item.interpolation !== 'string')) fail('interpolation requires linear or smooth on line or area charts');
  const smooth = item.interpolation === 'smooth';
  const pointCount = item.series.length * values.length;
  const showPoints = continuous && (item.showPoints ?? pointCount <= 24);
  if (showPoints && pointCount > 24) fail('line and area charts support at most 24 visible point markers');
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
  // Dense numerical plots use regular axis ticks, not one long decimal
  // label for each sample. Inspection still reports the actual sample.
  const numericTicks = xr && values.length > 24
    ? Array.from({ length: 5 }, (_, i) => i === 4 ? xr[1] : xr[0] + (xr[1] - xr[0]) * i / 4)
    : undefined;
  const axisLabels = numericTicks ? numericTicks.map(format) : xLabels;
  const maxXLabel = Math.ceil(Math.max(12, ...axisLabels.map(value => textWidth(value, 12, false) + 4)));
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
  const ticks = axisLabels.map((value, index) => ({ value, x: numericTicks ? scale(numericTicks[index], xr!, plotWidth) : x(index) })).sort((a,b) => a.x - b.x);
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
      const contour = smooth ? smoothSamples(points) : points;
      children.push({ kind: area ? 'polygon' : 'polyline', id: key, x: left, y: top, tone: entry.tone,
        title: entry.label, description: entry.values.map((value, i) => xLabels[i] + ': ' + format(value)).join('; ').slice(0, 400),
        points: area ? [{ x: contour[0].x, y: y(0) }, ...contour, { x: contour.at(-1)!.x, y: y(0) }] : contour,
        style: { strokeWidth: 2, fillOpacity: .18, ...style } });
      if (showPoints) {
        for (const [i, point] of points.entries()) {
          children.push({ kind: 'circle', id: key + '-' + i, x: left + point.x - 4, y: top + point.y - 4,
            width: 8, tone: entry.tone, title: entry.label, description: xLabels[i] + ': ' + format(entry.values[i]),
            style: { fill: style.stroke ?? style.color ?? style.fill, fillOpacity: 1, strokeWidth: 0 } });
        }
      }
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

const sliceColors = ['#2563EB', '#8B5CF6', '#16A34A', '#D97706', '#0891B2', '#DB2777', '#64748B', '#B45309'];

function markStyle(value: unknown, name: string): ObjectValue {
  if (value === undefined) return {};
  const style = validateStyle(value, name);
  keys(style, ['color', 'fill', 'stroke', 'fillOpacity', 'strokeOpacity', 'strokeWidth', 'dashed'], name);
  return style;
}

type PolarPoint = { x: number; y: number };

/** Split at cardinal angles so each cubic control hull stays within the
 * circle's bounding square. A full circle needs four cubic segments.
 * The conventional cubic approximation has radial error below 0.03%. */
function circularCommands(center: number, radius: number, start: number, end: number): ObjectValue[] {
  const at = (angle: number): PolarPoint => ({
    x: rounded(center + radius * Math.cos(angle)), y: rounded(center + radius * Math.sin(angle))
  });
  const commands: ObjectValue[] = [];
  let angle = start;
  const direction = end >= start ? 1 : -1;
  while (direction * (end - angle) > 1e-12) {
    const quadrant = Math.PI / 2;
    const boundary = direction > 0 ? (Math.floor(angle / quadrant + 1e-10) + 1) * quadrant :
      (Math.ceil(angle / quadrant - 1e-10) - 1) * quadrant;
    const next = direction > 0 ? Math.min(boundary, end) : Math.max(boundary, end);
    const a = at(angle), b = at(next);
    const k = 4 / 3 * Math.tan((next - angle) / 4) * radius;
    const limit = (value: number) => rounded(Math.max(0, Math.min(center * 2, value)));
    commands.push({ op: 'C', x1: limit(a.x - k * Math.sin(angle)), y1: limit(a.y + k * Math.cos(angle)),
      x2: limit(b.x + k * Math.sin(next)), y2: limit(b.y - k * Math.cos(next)), ...b });
    angle = next;
  }
  return commands;
}

function sector(center: number, inner: number, start: number, end: number): ObjectValue[] {
  const at = (radius: number, angle: number) => ({
    x: rounded(center + radius * Math.cos(angle)), y: rounded(center + radius * Math.sin(angle))
  });
  const commands: ObjectValue[] = [{ op: 'M', ...at(center, start) }, ...circularCommands(center, center, start, end)];
  if (inner) {
    commands.push({ op: 'L', ...at(inner, end) }, ...circularCommands(center, inner, end, start));
  } else {
    commands.push({ op: 'L', x: center, y: center });
  }
  commands.push({ op: 'Z' });
  return commands;
}

function lowerRadialChart(item: ObjectValue): ObjectValue {
  keys(item, ['kind', 'id', 'chartType', 'width', 'height', 'slices', 'holeRatio'], 'radial chart');
  const id = identifier(item.id, 'chart id', 32);
  const width = numeric(item.width ?? 600, 'chart width', 360, 1000);
  const height = numeric(item.height ?? 320, 'chart height', 260, 600);
  const donut = item.chartType === 'donut';
  if (!donut && item.holeRatio !== undefined) fail('holeRatio requires donut');
  const ratio = donut ? numeric(item.holeRatio ?? .55, 'holeRatio', .2, .85) : 0;
  if (!Array.isArray(item.slices) || item.slices.length < 1 || item.slices.length > 8) fail('radial chart requires 1–8 slices');
  const identifiers = new Set<string>();
  const slices = item.slices.map((raw, index) => {
    const entry = object(raw, 'chart slice');
    keys(entry, ['id', 'label', 'value', 'style'], 'chart slice');
    const key = identifier(entry.id, 'slice id', 16);
    if (identifiers.has(key)) fail('duplicate slice id ' + key);
    identifiers.add(key);
    const style = markStyle(entry.style, 'slice style');
    return { key, label: label(entry.label, 'slice label'), value: numeric(entry.value, 'slice value', 0, 1e9),
      style, fill: style.fill ?? style.color ?? sliceColors[index] };
  });
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  if (!(total > 0)) fail('radial chart requires a positive total');
  const labels = slices.map(slice => slice.label + ' · ' + format(slice.value) + ' (' + format(Math.round(slice.value / total * 1000) / 10) + '%)');
  const legendWidth = Math.ceil(Math.max(...labels.map(value => textWidth(value, 12, false) + 4))) + 28;
  const diameter = Math.floor(Math.min(height - 24, width - legendWidth - 36));
  if (diameter < 100) fail('radial chart labels leave insufficient room; increase chart width');
  const center = diameter / 2, x = 12, y = (height - diameter) / 2;
  const legendX = x + diameter + 16, legendY = (height - slices.length * 26) / 2;
  const children: ObjectValue[] = [];
  let sum = 0;
  for (const [index, slice] of slices.entries()) {
    const start = -Math.PI / 2 + sum / total * 2 * Math.PI;
    sum += slice.value;
    const end = -Math.PI / 2 + sum / total * 2 * Math.PI;
    const key = id + '-' + slice.key;
    const details = labels[index];
    // Zero slices retain a visible legend entry, never a fictitious sector.
    if (end - start > 1e-12) {
      children.push({ kind: 'path', id: key, x, y, title: slice.label, description: details,
        commands: sector(center, center * ratio, start, end),
        style: { strokeWidth: 0, ...slice.style, fill: slice.fill, fillOpacity: slice.style.fillOpacity ?? 1 } });
    }
    children.push({ kind: 'rect', x: legendX, y: legendY + index * 26 + 3, width: 16, height: 16,
      style: { fill: slice.fill, fillOpacity: slice.style.fillOpacity ?? 1, strokeWidth: 0 } },
      text(legendX + 24, legendY + index * 26, details, legendWidth - 24, 'start'));
  }
  if (donut) {
    const value = format(total);
    const size = Math.ceil(textWidth(value, 12, false) + 4);
    if (size <= diameter * ratio - 8) children.push(text(x + center - size / 2, y + center - 9, value, size));
  }
  return { kind: 'canvas', width, height, children };
}

function lowerIntervalChart(item: ObjectValue): ObjectValue {
  keys(item, ['kind', 'id', 'chartType', 'width', 'height', 'intervals', 'xDomain'], 'interval chart');
  const id = identifier(item.id, 'chart id', 32);
  const width = numeric(item.width ?? 600, 'chart width', 360, 1000);
  if (!Array.isArray(item.intervals) || item.intervals.length < 1 || item.intervals.length > 12) fail('interval chart requires 1–12 intervals');
  const gantt = item.chartType === 'gantt';
  const ids = new Set<string>();
  const intervals = item.intervals.map((raw, index) => {
    const entry = object(raw, 'chart interval');
    keys(entry, ['id', 'label', 'start', 'end', 'style'], 'chart interval');
    const key = identifier(entry.id, 'interval id', 16);
    if (ids.has(key)) fail('duplicate interval id ' + key);
    ids.add(key);
    const start = numeric(entry.start, 'interval start');
    const end = entry.end === undefined && !gantt ? start : numeric(entry.end, 'interval end');
    if (end < start || (gantt && end === start)) fail('interval end must follow start for gantt and must not precede start for timeline');
    return { key, label: label(entry.label, 'interval label'), start, end, style: markStyle(entry.style, 'interval style'), tone: tones[index % tones.length] };
  });
  const xr = domain(intervals.flatMap(entry => [entry.start, entry.end]), item.xDomain, false, 'xDomain');
  const ticks = Array.from({ length: 5 }, (_, i) => i === 4 ? xr[1] : xr[0] + (xr[1] - xr[0]) * i / 4);
  const tickLabels = ticks.map(format);
  const tickWidths = tickLabels.map(value => Math.ceil(textWidth(value, 12, false) + 4));
  const labelWidth = Math.ceil(Math.max(...intervals.map(entry => textWidth(entry.label, 12, false) + 4)));
  const halfTick = Math.ceil(Math.max(...tickWidths) / 2);
  const left = Math.max(labelWidth + 20, halfTick + 8), right = halfTick + 8;
  const plotWidth = width - left - right;
  if (plotWidth < 100) fail('interval labels leave insufficient plot area; increase chart width');
  const height = numeric(item.height ?? Math.max(260, intervals.length * 32 + 56), 'chart height', 260, 600);
  const top = 16, bottom = height - 36, rowHeight = (bottom - top) / intervals.length;
  if (rowHeight < 24) fail('interval chart requires at least 24 units per row; increase chart height');
  const x = (value: number) => left + scale(value, xr, plotWidth);
  const children: ObjectValue[] = [];
  let previousEnd = -Infinity;
  for (const [index, tick] of ticks.entries()) {
    const offset = x(tick), start = offset - tickWidths[index] / 2;
    children.push(line(offset, top, 0, bottom - top, { strokeWidth: 1, strokeOpacity: .25 }));
    if (start >= previousEnd + 8) {
      children.push(text(start, bottom + 8, tickLabels[index], tickWidths[index]));
      previousEnd = start + tickWidths[index];
    }
  }
  children.push(line(left, bottom, plotWidth, 0, { strokeWidth: 1 }));
  for (const [index, entry] of intervals.entries()) {
    const center = top + (index + .5) * rowHeight;
    children.push(text(left - labelWidth - 12, center - 9, entry.label, labelWidth, 'end'));
    const common = { id: id + '-' + entry.key, title: entry.label,
      description: entry.start === entry.end ? format(entry.start) : format(entry.start) + ' – ' + format(entry.end),
      tone: entry.tone, style: { fillOpacity: .85, strokeWidth: 0, ...entry.style } };
    if (entry.start === entry.end) {
      children.push({ ...common, kind: 'polygon', x: x(entry.start) - 6, y: center - 6,
        points: [{x:6,y:0},{x:12,y:6},{x:6,y:12},{x:0,y:6}] });
    } else {
      const w = Math.max(0, x(entry.end) - x(entry.start));
      children.push({ ...common, kind: 'polygon', x: x(entry.start), y: center - 8,
        points: [{x:0,y:0},{x:w,y:0},{x:w,y:16},{x:0,y:16}] });
    }
  }
  return { kind: 'canvas', width, height, children };
}

/** All chart families lower to the existing coordinate renderer. */
export function lowerChart(item: ObjectValue): ObjectValue {
  if (item.chartType === 'pie' || item.chartType === 'donut') return lowerRadialChart(item);
  if (item.chartType === 'timeline' || item.chartType === 'gantt') return lowerIntervalChart(item);
  return lowerCartesianChart(item);
}
