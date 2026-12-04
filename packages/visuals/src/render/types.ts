import type { InspectorDetails } from '../inspector-model.ts';
import type { parseCodeBlock } from '../code-block.ts';
import type { VisualIcon } from '../icons.ts';
import type { VectorGeometry } from './vectors.ts';
import type { Raster } from './raster.ts';
import type { MathBox } from './math.ts';

/** Validated render tree and its measured geometry. No authored expressions remain here. */
export type Kind = 'row' | 'column' | 'group' | 'node' | 'cells' | 'text' | 'space' | 'memory-layout' | 'bar' | 'divider' | 'metric' | 'ellipse' | 'icon' | 'code' | 'grid' | 'canvas' | 'rect' | 'circle' | 'line' | 'polyline' | 'polygon' | 'path' | 'arc' | 'image' | 'math';
export type Tone = 'neutral' | 'owner' | 'read' | 'write' | 'success' | 'error';
export type Side = 'top' | 'right' | 'bottom' | 'left';
export type Align = 'start' | 'center' | 'end';
export type Theme = 'book' | 'light' | 'dark';

export type Style = {
  color?: string; fill?: string; stroke?: string; textColor?: string;
  fillOpacity?: number; strokeOpacity?: number; strokeWidth?: number;
  radius?: number; fontSize?: number; valueSize?: number; padding?: number; dashed?: boolean; textAlign?: Align;
};
export type Segment = { inspector?: InspectorDetails; id?: string; link?: string; description?: string; name: string; bytes: number; tone: Tone; style: Style; padding: boolean };
export type Element = {
  kind: Kind;
  icon?: VisualIcon;
  codeBlock?: ReturnType<typeof parseCodeBlock>;
  inspector?: InspectorDetails;
  /** An action node invokes a validated state action, independently of inspection. */
  action?: string;
  pressed?: boolean;
  actionEnabled?: boolean;
  id?: string;
  link?: string;
  description?: string;
  title?: string;
  code?: string;
  text?: string;
  tone: Tone;
  style: Style;
  segments: Segment[];
  scale?: number;
  orientation?: 'horizontal' | 'vertical';
  value?: number;
  max?: number;
  moved: boolean;
  width?: number;
  height?: number;
  gap: number;
  align: Align;
  stretch: boolean;
  columns?: number;
  /** Local placement is defined only by a direct canvas parent. */
  position?: Point;
  vector?: VectorGeometry;
  raster?: Raster;
  math?: MathBox;
  latex?: string;
  children: Element[];
};
export type EdgeMode = 'orthogonal' | 'straight' | 'rounded' | 'bezier';
export type Edge = { mode?: EdgeMode; from: string; to: string; tone: Tone; style: Style; label?: string; arrow: boolean; gap: number; fromSide?: Side; toSide?: Side };
export type MotionEffect = { kind: 'move' | 'copy' | 'swap' | 'reveal' | 'flow'; from: string; to: string; delay?: number };
export type Diagram = { title: string; caption: string; align?: 'left' | 'center' | 'right'; width?: number; style: Style; body: Element; edges: Edge[]; motion: MotionEffect[] };
export type Point = { x: number; y: number };
export type Rect = Point & { w: number; h: number };
export type TextLine = { value: string; size: number; mono: boolean; strong: boolean; muted: boolean; strike: boolean };
export type Layout = { element: Element; bounds: Rect; lines: TextLine[]; children: Layout[] };
export type Palette = Record<Tone | 'foreground' | 'muted' | 'background' | 'frame', string>;
