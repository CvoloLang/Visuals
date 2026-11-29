/** A deliberately small, fixed set of SVG paths. No author-supplied SVG. */
export const iconNames = ['check', 'cross', 'warning', 'info', 'lock', 'unlock', 'box', 'square', 'circle', 'arrow-right'] as const;
export type VisualIcon = typeof iconNames[number];

const paths: Record<VisualIcon, string> = {
  check: 'M5 12l4 4L19 6',
  cross: 'M6 6l12 12M18 6L6 18',
  warning: 'M12 3L2 21h20L12 3zM12 9v5M12 17h.01',
  info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 11v6M12 7h.01',
  lock: 'M6 10V7a6 6 0 0 1 12 0v3M4 10h16v12H4z',
  unlock: 'M6 10V7a6 6 0 0 1 11-3M4 10h16v12H4z',
  box: 'M12 2l10 5v10l-10 5-10-5V7l10-5zM2 7l10 5 10-5M12 12v10',
  square: 'M4 4h16v16H4z',
  circle: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  'arrow-right': 'M3 12h18m-7-7 7 7-7 7'
};

export function paintIcon(icon: VisualIcon, x: number, y: number, width: number, height: number, color: string): string {
  const size = Math.min(width, height);
  const filled = icon === 'square' || icon === 'circle';
  return '<g transform="translate(' + (x + (width - size) / 2) + ' ' + (y + (height - size) / 2) +
    ') scale(' + size / 24 + ')"><path d="' + paths[icon] + '" fill="' + (filled ? color : 'none') +
    '" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>';
}
