import type { Edge, Point, Rect, Side } from './types.ts';
import { crosses } from './routing.ts';
import { fail } from './validation.ts';

const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const pair = (p: Point) => p.x + ' ' + p.y;

function toward(a: Point, b: Point, amount: number): Point {
  const length = distance(a, b);
  return length ? { x: a.x + (b.x - a.x) * amount / length, y: a.y + (b.y - a.y) * amount / length } : a;
}

function outward(p: Point, side: Side, amount: number): Point {
  return { x: p.x + (side === 'right' ? amount : side === 'left' ? -amount : 0),
    y: p.y + (side === 'bottom' ? amount : side === 'top' ? -amount : 0) };
}

function room(p: Point, side: Side, canvas: Rect) {
  switch (side) {
    case 'left': return p.x - canvas.x;
    case 'right': return canvas.x + canvas.w - p.x;
    case 'top': return p.y - canvas.y;
    case 'bottom': return canvas.y + canvas.h - p.y;
  }
}

/** Straight/cubic links honor explicit ports but do not run the obstacle
 * router. Keep handles inside the viewport and cap gaps for short links. */
export function directRoute(edge: Edge, a: Point, b: Point, from: Side, to: Side, canvas: Rect): Point[] {
  const length = distance(a, b);
  if (length < .001) fail('coincident edge ports: ' + edge.from + ' → ' + edge.to);
  const gap = Math.min(edge.gap, length / 3);
  if (edge.mode === 'straight') return [toward(a, b, gap), toward(b, a, gap)];
  const start = outward(a, from, Math.min(gap, Math.max(0, room(a, from, canvas) - 4)));
  const end = outward(b, to, Math.min(gap, Math.max(0, room(b, to, canvas) - 4)));
  const handle = Math.min(120, length / 2);
  return [start, outward(start, from, Math.min(handle, Math.max(0, room(start, from, canvas) - 4))),
    outward(end, to, Math.min(handle, Math.max(0, room(end, to, canvas) - 4))), end];
}

function mix(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function quadratic(a: Point, b: Point, c: Point, t: number) {
  return mix(mix(a,b,t), mix(b,c,t), t);
}

function cubic(a: Point, b: Point, c: Point, d: Point, t: number) {
  return mix(quadratic(a,b,c,t), quadratic(b,c,d,t), t);
}

/** Round only the corners of the existing orthogonal route. The radius
 * is capped to half each adjoining leg; 8 units stays inside router clearance. */
export function roundedPath(points: Point[]): { d: string; samples: Point[] } {
  const samples = [points[0]];
  let d = 'M ' + pair(points[0]);
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1], b = points[i], c = points[i + 1];
    const radius = Math.min(8, distance(a,b) / 2, distance(b,c) / 2);
    const enter = toward(b,a,radius), exit = toward(b,c,radius);
    d += ' L ' + pair(enter) + ' Q ' + pair(b) + ' ' + pair(exit);
    samples.push(enter);
    for (let j = 1; j <= 8; j++) samples.push(quadratic(enter,b,exit,j / 8));
  }
  const end = points[points.length - 1];
  samples.push(end);
  return { d: d + ' L ' + pair(end), samples };
}

/** Use the terminal tangent for an arrow, including non-axis-aligned links.
 * Shaft ends at the tip with a butt cap; the head covers the final segment. */
export function curvedPath(points: Point[], edge: Edge) {
  const a = points[0], end = points[points.length - 1];
  const bezier = edge.mode === 'bezier';
  const d = bezier ? 'M ' + pair(a) + ' C ' + points.slice(1).map(pair).join(' ') :
    'M ' + pair(a) + ' L ' + pair(end);
  const label = bezier ? cubic(a,points[1],points[2],end,.5) : mix(a,end,.5);
  const previous = points.slice(0,-1).reverse().find(p => distance(p,end) > .001);
  let head: Point[] | undefined;
  if (edge.arrow && previous) {
    const length = distance(previous,end);
    const size = Math.min(9,length);
    const base = toward(end,previous,size);
    const half = size * 4 / 9;
    const nx = -(end.y - previous.y) / length * half, ny = (end.x - previous.x) / length * half;
    head = [end,{x:base.x+nx,y:base.y+ny},{x:base.x-nx,y:base.y-ny}];
  }
  return { d, label, head };
}

/** Bounded samples approximate arc length for the existing flow runtime. */
export function flowPoints(points: Point[], edge: Edge, annotations: Rect[]): Point[] {
  if (edge.mode === 'bezier') return Array.from({length:33}, (_,i) => cubic(points[0],points[1],points[2],points[3],i / 32));
  if (edge.mode === 'rounded' && !annotations.some(rect => points.slice(1).some((point,i) => crosses(points[i],point,rect)))) {
    return roundedPath(points).samples;
  }
  return points;
}
