import { cancelVisualMotion } from '../motion.ts';

const levels = [.5, .75, 1, 1.25, 1.5, 2, 2.5, 3, 4];
const defaultLevel = 2;

type Drag = {
  host: HTMLElement;
  pointer: number;
  x: number;
  y: number;
  left: number;
  top: number;
  moving: boolean;
};

/** View state belongs to the HTML figure, never the simulation or export.
 * Native scroll coordinates keep SVG hit testing and motion transforms valid. */
export function enhanceDiagramViewport(article: HTMLElement) {
  const owner = article.ownerDocument;
  const zoom = new WeakMap<HTMLElement, number>();
  let drag: Drag | undefined;
  let suppressClick: HTMLElement | undefined;
  let fullscreenFocus: HTMLElement | undefined;
  let destroyed = false;
  const openFigures = new Set<HTMLElement>();

  function hostOf(figure: HTMLElement) {
    return figure.querySelector<HTMLElement>('.book-diagram-scroll');
  }

  function sync(figure: HTMLElement, level: number) {
    const output = figure.querySelector<HTMLOutputElement>('[data-diagram-zoom]');
    if (output) output.value = Math.round(levels[level] * 100) + '%';
    const out = figure.querySelector<HTMLButtonElement>('[data-diagram-viewport-action="out"]');
    const into = figure.querySelector<HTMLButtonElement>('[data-diagram-viewport-action="in"]');
    const full = figure.querySelector<HTMLButtonElement>('[data-diagram-viewport-action="fullscreen"]');
    if (out) out.disabled = level === 0;
    if (into) into.disabled = level === levels.length - 1;
    if (full) {
      full.disabled = !owner.fullscreenEnabled;
      full.setAttribute('aria-pressed', String(owner.fullscreenElement === figure));
    }
  }

  function setZoom(figure: HTMLElement, level: number, reset = false) {
    const host = hostOf(figure);
    const svg = host?.querySelector('svg');
    if (!host || !svg) return;
    const next = Math.max(0, Math.min(levels.length - 1, level));
    const old = svg.getBoundingClientRect();
    const bounds = host.getBoundingClientRect();
    const x = (bounds.left + host.clientWidth / 2 - old.left) / old.width;
    const y = (bounds.top + host.clientHeight / 2 - old.top) / old.height;
    cancelVisualMotion(host);
    zoom.set(figure, next);
    host.style.setProperty('--diagram-zoom', String(levels[next]));
    const current = svg.getBoundingClientRect();
    if (reset || !old.width || !old.height) {
      host.scrollLeft = 0;
      host.scrollTop = 0;
    } else {
      host.scrollLeft += current.left + x * current.width - bounds.left - host.clientWidth / 2;
      host.scrollTop += current.top + y * current.height - bounds.top - host.clientHeight / 2;
    }
    sync(figure, next);
  }

  function open(figure: HTMLElement) {
    openFigures.add(figure);
    figure.setAttribute('data-diagram-explore', '');
    const controls = figure.querySelector<HTMLElement>('.book-diagram-view-controls');
    if (controls) controls.hidden = false;
    setZoom(figure, zoom.get(figure) ?? defaultLevel, true);
  }

  function endDrag() {
    if (!drag) return;
    const { host, pointer } = drag;
    drag = undefined;
    host.removeAttribute('data-diagram-dragging');
    if (host.hasPointerCapture(pointer)) host.releasePointerCapture(pointer);
  }

  function close(figure: HTMLElement) {
    openFigures.delete(figure);
    if (!figure.hasAttribute('data-diagram-explore')) return;
    const host = hostOf(figure);
    if (drag?.host === host) endDrag();
    figure.removeAttribute('data-diagram-explore');
    const controls = figure.querySelector<HTMLElement>('.book-diagram-view-controls');
    if (controls) controls.hidden = true;
    zoom.delete(figure);
    if (host) {
      cancelVisualMotion(host);
      host.style.removeProperty('--diagram-zoom');
      host.scrollTop = 0;
      host.scrollLeft = 0;
    }
    if (owner.fullscreenElement === figure) void owner.exitFullscreen().catch(() => {});
  }

  async function fullscreen(figure: HTMLElement, button: HTMLButtonElement) {
    const status = figure.querySelector<HTMLElement>('[data-diagram-view-status]');
    if (status) status.textContent = '';
    try {
      if (owner.fullscreenElement === figure) {
        await owner.exitFullscreen();
      } else {
        fullscreenFocus = button;
        await figure.requestFullscreen();
        if ((destroyed || !article.contains(figure) || !openFigures.has(figure)) && owner.fullscreenElement === figure) {
          await owner.exitFullscreen();
        }
      }
    } catch {
      fullscreenFocus = undefined;
      if (status) status.textContent = status.dataset.failure ?? '';
    }
  }

  function onFullscreenChange() {
    for (const figure of article.querySelectorAll<HTMLElement>('[data-diagram-explore]')) {
      sync(figure, zoom.get(figure) ?? defaultLevel);
    }
    if (!owner.fullscreenElement && fullscreenFocus) {
      if (fullscreenFocus.isConnected && fullscreenFocus.closest('[data-diagram-explore]')) {
        fullscreenFocus.focus({ preventScroll: true });
      }
      fullscreenFocus = undefined;
    }
  }

  function onClick(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('[data-diagram-viewport-action]');
    const figure = button?.closest<HTMLElement>('.book-diagram');
    if (!button || !figure || button.disabled || !article.contains(figure)) return;
    const level = zoom.get(figure) ?? defaultLevel;
    switch (button.dataset.diagramViewportAction) {
      case 'open':
        open(figure);
        button.closest('details')?.removeAttribute('open');
        figure.querySelector<HTMLButtonElement>('[data-diagram-viewport-action="in"]')?.focus();
        break;
      case 'close':
        close(figure);
        figure.querySelector<HTMLElement>('.book-diagram-menu > summary')?.focus();
        break;
      case 'in': setZoom(figure, level + 1); break;
      case 'out': setZoom(figure, level - 1); break;
      case 'reset': setZoom(figure, defaultLevel, true); break;
      case 'fullscreen': void fullscreen(figure, button); break;
    }
  }

  function onKeydown(event: KeyboardEvent) {
    if (!(event.target instanceof HTMLElement) || !event.target.matches('.book-diagram-scroll')) return;
    const host = event.target;
    const figure = host.closest<HTMLElement>('[data-diagram-explore]');
    if (!figure || event.ctrlKey || event.metaKey || event.altKey) return;
    const level = zoom.get(figure) ?? defaultLevel;
    switch (event.key) {
      case '+': case '=': setZoom(figure, level + 1); break;
      case '-': setZoom(figure, level - 1); break;
      case '0': setZoom(figure, defaultLevel, true); break;
      case 'ArrowLeft': host.scrollLeft -= 60; break;
      case 'ArrowRight': host.scrollLeft += 60; break;
      case 'ArrowUp': host.scrollTop -= 60; break;
      case 'ArrowDown': host.scrollTop += 60; break;
      default: return;
    }
    event.preventDefault();
  }

  function onPointerDown(event: PointerEvent) {
    suppressClick = undefined;
    if (event.pointerType !== 'mouse' || event.button !== 0 || !(event.target instanceof Element)) return;
    const host = event.target.closest<HTMLElement>('.book-diagram-scroll');
    if (!host || !host.closest('[data-diagram-explore]') || !article.contains(host)) return;
    if (host.scrollWidth <= host.clientWidth && host.scrollHeight <= host.clientHeight) return;
    endDrag();
    drag = { host, pointer: event.pointerId, x: event.clientX, y: event.clientY,
      left: host.scrollLeft, top: host.scrollTop, moving: false };
  }

  function onPointerMove(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointer) return;
    if (!drag.host.isConnected || !(event.buttons & 1)) { endDrag(); return; }
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moving) {
      if (Math.hypot(dx, dy) < 5) return;
      drag.moving = true;
      drag.host.setPointerCapture(event.pointerId);
      drag.host.setAttribute('data-diagram-dragging', '');
    }
    drag.host.scrollLeft = drag.left - dx;
    drag.host.scrollTop = drag.top - dy;
    event.preventDefault();
  }

  function onPointerEnd(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointer) return;
    if (drag.moving && event.type === 'pointerup') suppressClick = drag.host;
    endDrag();
  }

  function onCapturedClick(event: MouseEvent) {
    if (suppressClick && event.target instanceof Node && suppressClick.contains(event.target)) {
      suppressClick = undefined;
      event.preventDefault();
      event.stopPropagation();
    }
  }

  article.addEventListener('click', onCapturedClick, true);
  article.addEventListener('click', onClick);
  article.addEventListener('keydown', onKeydown);
  article.addEventListener('pointerdown', onPointerDown);
  owner.addEventListener('pointermove', onPointerMove);
  owner.addEventListener('pointerup', onPointerEnd);
  owner.addEventListener('pointercancel', onPointerEnd);
  owner.addEventListener('fullscreenchange', onFullscreenChange);
  return {
    close,
    prune() {
      for (const figure of openFigures) if (!article.contains(figure)) close(figure);
      if (drag && !article.contains(drag.host)) endDrag();
      if (suppressClick && !article.contains(suppressClick)) suppressClick = undefined;
      if (fullscreenFocus && !article.contains(fullscreenFocus)) fullscreenFocus = undefined;
    },
    destroy() {
      destroyed = true;
      endDrag();
      for (const figure of openFigures) close(figure);
      suppressClick = undefined;
      fullscreenFocus = undefined;
      article.removeEventListener('click', onCapturedClick, true);
      article.removeEventListener('click', onClick);
      article.removeEventListener('keydown', onKeydown);
      article.removeEventListener('pointerdown', onPointerDown);
      owner.removeEventListener('pointermove', onPointerMove);
      owner.removeEventListener('pointerup', onPointerEnd);
      owner.removeEventListener('pointercancel', onPointerEnd);
      owner.removeEventListener('fullscreenchange', onFullscreenChange);
    }
  };
}
