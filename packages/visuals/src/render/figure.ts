import { type DiagramLocale, diagramMessages } from '../localization.ts';
import { escapeXml } from '../markup.ts';
import { getSharedScope } from '../shared-state.ts';
import { getActions, isActionEnabled } from '../state-actions.ts';
import { getControls, getState, getVariants, getControlAvailability } from '../model.ts';
import { buildDiagram, buildDiagramViews } from './document.ts';
import { renderControls } from './controls.ts';

// The toolbar is HTML, not part of the exported SVG. Keep its actions
// accessible without introducing an additional UI dependency.
function toolbarIcon(name: 'more' | 'download' | 'expand' | 'copy' | 'source') {
  const content = name === 'more'
    ? '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'
    : name === 'download'
      ? '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>'
      : name === 'copy'
        ? '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'
        : name === 'source' ? '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>'
        : '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>';
  return '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="' +
    (name === 'more' ? 'currentColor' : 'none') + '" stroke="' +
    (name === 'more' ? 'none' : 'currentColor') + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + content + '</svg>';
}

export function renderDiagramFigure(source: string, locale: DiagramLocale, id: string, originalSource = source, format: 'json' | 'toml' | 'cvis' = 'json'): string {
  const controls = getControls(source);
  const state = getState(controls);
  const actions = getActions(source);
  getSharedScope(source);
  const { embedded, portable: diagram } = buildDiagramViews(source, state);
  const initialKey = JSON.stringify(state);
  // Validate every finite option combination (slider uses its default).
  let preferredWidth = diagram.width;
  for (const variant of getVariants(source)) {
    for (const control of controls) getControlAvailability(source, variant, control);
    if (JSON.stringify(variant) !== initialKey) {
      preferredWidth = Math.max(preferredWidth, buildDiagram(source, variant).width);
    }
  }
  const messages = diagramMessages(locale);
  const filename = 'diagram-' + id.replace(/[^a-zA-Z0-9_-]/g, '-');
  function link(theme: 'light' | 'dark', label: string) {
    return '<a data-diagram-export="' + theme + '" download="' + filename + '-' + theme + '.svg" href="data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(diagram.svg(theme)) + '">' + toolbarIcon('download') + '<span>' + label + '</span></a>';
  }
  const interactive = controls.length ? ' data-diagram-source="' + escapeXml(source) + '"' : '';
  const actionsLabel = escapeXml(messages.diagramActions);
  const fallbackTitle = escapeXml(messages.diagram);
  const toolbar = '<div class="book-diagram-toolbar"><div class="book-diagram-heading" data-diagram-title data-fallback-title="' + fallbackTitle + '">' + escapeXml(diagram.title || messages.diagram) + '</div><details class="book-diagram-menu">' +
    '<summary aria-label="' + actionsLabel + '" title="' + actionsLabel + '">' + toolbarIcon('more') + '</summary>' +
    '<div class="book-diagram-menu-panel">' +
    '<button type="button" data-diagram-open-source>' + toolbarIcon('source') + '<span>' + (escapeXml(messages.viewSource)) + '</span></button>' +
    link('light', escapeXml(messages.downloadSVGLight)) + link('dark', escapeXml(messages.downloadSVGDark)) +
    '<button type="button" data-diagram-copy data-copy-success="' + (escapeXml(messages.sourceCopied)) + '" data-copy-failure="' + (escapeXml(messages.copyFailedSelectTheSourceManually)) + '">' + toolbarIcon('copy') + '<span>' + (escapeXml(messages.copyMarkdown)) + '</span></button>' +
    '<button type="button" data-diagram-viewport-action="open">' + toolbarIcon('expand') + '<span>' + (escapeXml(messages.zoomAndPan)) + '</span></button>' +
    '<button type="button" data-diagram-size>' + toolbarIcon('expand') +
    '<span class="book-diagram-show-native">' + (escapeXml(messages.originalSize)) + '</span>' +
    '<span class="book-diagram-show-fit">' + (escapeXml(messages.fitToWidth)) + '</span></button></div></details></div>';
  const toolbarActions = actions.filter(action => action.toolbar !== false);
  const actionMarkup = toolbarActions.length ? '<div class="book-diagram-actions">' + toolbarActions.map(action =>
    '<button type="button" data-diagram-action="' + action.id + '"' + (isActionEnabled(source, state, action) ? '' : ' disabled') +
    '>' + escapeXml(action.label) + '</button>').join('') + '</div>' : '';
  const controlMarkup = renderControls(controls, filename, messages, source, state) + actionMarkup;
  const markdown = '\x60\x60\x60diagram' + (format === 'json' ? '' : ' ' + format) + '\n' + originalSource + '\n\x60\x60\x60';
  const sourceLabel = escapeXml(messages.diagramSource);
  const sourcePanel = '<dialog class="book-diagram-source-dialog" aria-label="' + sourceLabel + '">' +
    '<header><strong>' + sourceLabel + '</strong><div class="book-diagram-source-actions">' +
    '<button type="button" data-diagram-copy data-copy-success="' + (escapeXml(messages.sourceCopied)) +
    '" data-copy-failure="' + (escapeXml(messages.selectTheSourceManually)) + '">' + toolbarIcon('copy') +
    '<span>' + (escapeXml(messages.copy)) + '</span></button>' +
    '<button type="button" data-diagram-close-source aria-label="' + (escapeXml(messages.close)) + '">×</button></div></header>' +
    '<pre tabindex="0" data-diagram-markdown>' + escapeXml(markdown) + '</pre><div data-diagram-copy-status role="status"></div></dialog>';
  const viewButton = (action: string, label: string, content: string) =>
    '<button type="button" data-diagram-viewport-action="' + action + '" aria-label="' + label + '" title="' + label + '">' + content + '</button>';
  const viewControls = '<div class="book-diagram-view-controls" role="group" aria-label="' + (escapeXml(messages.viewControls)) + '" hidden>' +
    viewButton('out', escapeXml(messages.zoomOut), '−') +
    '<output data-diagram-zoom aria-live="polite">100%</output>' +
    viewButton('in', escapeXml(messages.zoomIn), '+') +
    viewButton('reset', escapeXml(messages.fitToWidth), escapeXml(messages.fit)) +
    viewButton('fullscreen', escapeXml(messages.fullscreen), toolbarIcon('expand')) +
    viewButton('close', escapeXml(messages.closeViewer), '×') +
    '<span data-diagram-view-status role="status" data-failure="' + (escapeXml(messages.fullscreenUnavailable)) + '"></span></div>';
  return '<figure class="book-diagram' + (controls.length ? ' book-diagram-interactive' : '') + '" style="--book-diagram-width:' + preferredWidth + 'px"' + (diagram.align ? ' data-diagram-align="' + diagram.align + '"' : '') + interactive + '>' + toolbar +
    (controlMarkup ? '<div class="book-diagram-controls" data-diagram-pending inert>' + controlMarkup + '</div>' : '') +
    viewControls + '<div class="book-diagram-scroll" role="region" tabindex="0" aria-label="' + (escapeXml(messages.diagram)) + '">' +
    embedded.svg('book') + '</div><div class="book-visual-inspector" data-visual-inspector hidden><div data-visual-inspector-label></div><div data-visual-inspector-description></div><div data-visual-inspector-details></div><button type="button" data-visual-clear aria-label="' + (escapeXml(messages.clearSelection)) + '">×</button></div><div data-diagram-error role="status" hidden></div>' + sourcePanel + '<div class="book-diagram-copy-status" data-diagram-copy-status role="status"></div></figure>';
}
