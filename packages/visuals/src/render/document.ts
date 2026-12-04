import { escapeXml } from '../markup.ts';
import { materializeDiagram, type State, type NumberWindows } from '../model.ts';
import type { Diagram, Edge, Layout, Point, Rect, Theme } from './types.ts';
import { parse } from './parse.ts';
import { collect, measure, shift, textWidth, wrap } from './layout.ts';
import { color, paint, paintText } from './svg.ts';
import { edgeAnnotations, paintEdge, route, edgeFlowPoints } from './edges.ts';
import { fail } from './validation.ts';
import { getActions, isActionEnabled } from '../state-actions.ts';

/** Only bounds are mutable during positioning. Share validated element and
 * text data, but give each viewport its own coordinate tree. */
function copyLayout(layout: Layout): Layout {
  return { ...layout, bounds: { ...layout.bounds }, children: layout.children.map(copyLayout) };
}

function prepare(source: string, state: State, windows: NumberWindows) {
  const diagram = parse(materializeDiagram(source, state, windows));
  // Resolve action references against the authored definitions, not DOM data.
  let actions: ReturnType<typeof getActions> | undefined;
  function bind(element: Diagram['body']) {
    if (element.action) {
      actions ??= getActions(source);
      const action = actions.find(item => item.id === element.action);
      if (!action) fail('unknown node action ' + element.action);
      element.actionEnabled = isActionEnabled(source, state, action);
    }
    element.children.forEach(bind);
  }
  bind(diagram.body);
  return { diagram, layout: measure(diagram.body) };
}

/** Compose geometry for one viewport. Embedded and portable headings have
 * different heights, so each viewport retains its own routing bounds. */
function compose(diagram: Diagram, layout: Layout, embedded: boolean) {
  const width = Math.ceil(Math.max(diagram.width ?? 320, layout.bounds.w + 48,
    Math.min(800, textWidth(diagram.title, 18, false) + 52),
    ...diagram.title.split(/\s+/).map((word) => Math.ceil(textWidth(word, 18, false)) + 52),
    ...diagram.caption.split(/\s+/).map((word) => Math.ceil(textWidth(word, 13, false)) + 52)));
  const titleLines = wrap(diagram.title, width - 48, 18, false);
  const captionLines = wrap(diagram.caption, width - 48, 13, false);
  const headerHeight = !embedded && diagram.title ? titleLines.length * 24 + 12 : 0;
  const footerHeight = diagram.caption ? captionLines.length * 19 + 12 : 0;
  const height = layout.bounds.h + 48 + headerHeight + footerHeight;
  if (width > 1800 || height > 2400) fail('diagram exceeds 1800 × 2400 units; split it into smaller figures');
  shift(layout, (width - layout.bounds.w) / 2, 24 + headerHeight);
  const items = collect(layout);
  const edgeOccurrences = new Map<string, number>();
  const edges: { edge: Edge; key: string; points: Point[]; annotations: Rect[] }[] = [];
  for (const edge of diagram.edges) {
    const pair = edge.from + ':' + edge.to;
    const occurrence = edgeOccurrences.get(pair) ?? 0;
    edgeOccurrences.set(pair, occurrence + 1);
    edges.push({
      edge, key: pair + ':' + occurrence,
      points: route(edge, items, { x: 0, y: 0, w: width, h: height }, edges),
      annotations: edgeAnnotations(edge, items)
    });
  }

  function svg(theme: Theme) {
    const title = diagram.title || 'Diagram';
    const header = !embedded && diagram.title ? paintText(titleLines.map((value) =>
      ({ value, size: 18, mono: false, strong: true, muted: false, strike: false })), 24, 16, false, theme) : '';
    const footer = diagram.caption ? paintText(captionLines.map((value) =>
      ({ value, size: 13, mono: false, strong: false, muted: true, strike: false })), 24, height - 19 * captionLines.length - 12, false, theme) : '';
    const motion = theme === 'book' && embedded && diagram.motion.length
      ? ' data-visual-motion="' + escapeXml(JSON.stringify(diagram.motion)) + '"' : '';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' +
      width + ' ' + height + '" role="' + (embedded ? 'group' : 'img') + '" aria-label="' + escapeXml(title) +
      '" font-family="system-ui, sans-serif"' + motion + '><title>' + escapeXml(title) + '</title><desc>' + escapeXml(diagram.caption) + '</desc>' +
      '<rect x="1" y="1" width="' + (width - 2) + '" height="' + (height - 2) +
      '" rx="' + (diagram.style.radius ?? 12) + '" fill="' + (diagram.style.fill ?? color(theme, 'background')) + '" fill-opacity="' + (diagram.style.fillOpacity ?? 1) + '" stroke="' + (diagram.style.stroke ?? color(theme, 'frame')) + '" stroke-opacity="' + (diagram.style.strokeOpacity ?? 1) + '"/>' +
      header + paint(layout, theme) + edges.map(({ edge, key, points, annotations }) => {
        const markup = paintEdge(points, edge, theme, annotations);
        const flow = theme === 'book' && embedded && diagram.motion.some(effect =>
          effect.kind === 'flow' && effect.from === edge.from && effect.to === edge.to);
        const path = flow ? ' data-visual-flow-path="' + edgeFlowPoints(points, edge, annotations).map(p => p.x + ',' + p.y).join(' ') + '"' : '';
        return theme === 'book' ? '<g data-visual-edge="' + escapeXml(key) + '"' + path + '>' + markup + '</g>' : markup;
      }).join('') +
      footer + '</svg>';
  }
  return { svg, width, height, title: diagram.title, align: diagram.align };
}

/** Compose a single viewport without preparing any unused output. */
export function buildDiagram(source: string, state: State = {}, embedded = false, windows: NumberWindows = {}) {
  const { diagram, layout } = prepare(source, state, windows);
  return compose(diagram, layout, embedded);
}

/** One materialization and measurement for both embedded and portable SVGs. */
export function buildDiagramViews(source: string, state: State = {}, windows: NumberWindows = {}) {
  const { diagram, layout } = prepare(source, state, windows);
  const embedded = compose(diagram, copyLayout(layout), true);
  const portable = compose(diagram, layout, false);
  return { embedded, portable };
}

/** Paint both portable themes from one routed geometry. */
export function renderDiagramExports(source: string, state: State = {}, windows: NumberWindows = {}) {
  const diagram = buildDiagram(source, state, false, windows);
  return { light: diagram.svg('light'), dark: diagram.svg('dark') };
}

/** Portable SVG with explicit colors and dimensions; usable as ![](file.svg). */
export function renderDiagramSvg(source: string, theme: Theme = 'light', state: State = {}, windows: NumberWindows = {}): string {
  return buildDiagram(source,state,false,windows).svg(theme);
}

/** The embedded heading lives in HTML so it stays readable at every width.
 * Portable SVGs retain their own heading and accessible metadata. */
export function renderDiagramView(source: string, state: State = {}, windows: NumberWindows = {}) {
  const view = buildDiagram(source, state, true, windows);
  return { title: view.title, svg: view.svg('book') };
}
