// Shared diagram helpers: slides describe items; canvas() lays them out on a 1440-wide stage.
import { Highlight } from './highlight.ts';

type Point = [number, number];
type Attr = string | number | null;
type Variant = { src: string; lang?: string; file?: string; show?: string };

export interface Props {
  id?: string;
  x?: number; y?: number; w?: number; h?: number; d?: number;
  cls?: string;
  step?: Attr; until?: Attr; cur?: Attr; dim?: Attr; show?: string; lit?: string;
  tag?: Attr; title?: Attr; sub?: Attr; html?: string;
  center?: boolean;
  label?: string; set?: string;
  src?: string; lang?: string; file?: string; badge?: string; variants?: Variant[];
  from?: string | Point; to?: string | Point; via?: Point[]; head?: boolean; lx?: number; ly?: number;
  edge?: string;
}
type Item = Props & { t: string };
type Part = { html?: string; svg?: string };
type Geo = Record<string, Required<Pick<Props, 'x' | 'y' | 'w' | 'h'>>>;
const esc = (s: unknown) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const kind = (t: string) => (o: Props): Item => ({ ...o, t });

function attrs(o: Props) {
  let a = '';
  if (o.step != null) a += ` data-step="${o.step}"`;
  if (o.until != null) a += ` data-until="${o.until}"`;
  if (o.cur != null) a += ` data-cur="${o.cur}"`;
  if (o.dim != null) a += ` data-dim="${o.dim}"`;
  if (o.show) a += ` data-show="${o.show}"`;
  if (o.lit) a += ` data-lit="${o.lit}"`;
  return a;
}

const box = (o: Props) => `left:${o.x}px;top:${o.y}px;`
  + (o.w != null ? `width:${o.w}px;` : '')
  + (o.h != null ? `height:${o.h}px;` : '')
  + (o.d ? `--d:${o.d}ms;` : '');

const inner = (o: Props) => (o.tag ? `<span class="tag">${esc(o.tag)}</span>` : '')
  + (o.title ? `<b>${esc(o.title)}</b>` : '')
  + (o.sub ? `<span class="sub">${esc(o.sub)}</span>` : '');

function anchor(geo: Geo, ref: string | Point): Point {
  if (Array.isArray(ref)) return ref;
  const [id, side] = ref.split('.');
  const n = geo[id];
  if (!n) throw new Error(`diagram: unknown node "${id}"`);
  const sides: Record<string, Point> = { l: [n.x, n.y + n.h / 2], r: [n.x + n.w, n.y + n.h / 2], t: [n.x + n.w / 2, n.y], b: [n.x + n.w / 2, n.y + n.h] };
  return sides[side];
}

function midpoint(pts: Point[]): Point {
  const len = (i: number) => Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  let half = pts.slice(1).reduce((sum, _, i) => sum + len(i), 0) / 2;
  for (let i = 0; i < pts.length - 1; i++) {
    const l = len(i);
    if (half <= l) {
      const t = l ? half / l : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
    }
    half -= l;
  }
  return pts[0];
}

function head([x0, y0]: Point, [x1, y1]: Point) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = 11, W = 6;
  const p = (da: number, r: number): Point => [x1 - r * Math.cos(a) + da * Math.sin(a), y1 - r * Math.sin(a) - da * Math.cos(a)];
  const [b, c] = [p(W, L), p(-W, L)].map((q) => q.map((n) => n.toFixed(1)).join(' '));
  return `M${x1} ${y1} L${b} L${c} Z`;
}

const chip = '<svg class="chip" viewBox="0 0 120 120" aria-hidden="true"><rect x="30" y="30" width="60" height="60" rx="6"/><rect x="48" y="48" width="24" height="24" rx="3"/>'
  + [42, 60, 78].map((i) => `<path d="M${i} 12V30M${i} 90V108M12 ${i}H30M90 ${i}H108"/>`).join('') + '</svg>';

const RENDER: Record<string, (o: Item, geo: Geo) => Part> = {
  node: (o) => ({ html: `<div class="node ${o.cls || ''}" style="${box(o)}"${attrs(o)}>${o.html ?? inner(o)}</div>` }),

  cpu: (o, geo) => RENDER.node({ ...o, cls: `cpu ${o.cls || ''}`, html: `${chip}<b>CPU</b>${o.sub ? `<span class="sub">${esc(o.sub)}</span>` : ''}` }, geo),

  text: (o) => ({ html: `<div class="txt ${o.cls || ''}${o.center ? ' ctr' : ''}" style="${box(o)}"${attrs(o)}>${o.html}</div>` }),

  button: (o) => ({ html: `<button type="button" class="btn ${o.cls || ''}" style="${box(o)}" data-set="${o.set}"${attrs(o)}>${esc(o.label)}</button>` }),

  raw: (o) => ({ html: o.html }),

  code(o) {
    const variants: Variant[] = o.variants || [{ src: o.src!, lang: o.lang, file: o.file }];
    const panes = variants.map((v) => `<div class="vpane"${v.show ? ` data-show="${v.show}"` : ''}><div class="file"><span>${esc(v.file || '')}</span>${o.badge ? `<span class="badge">${esc(o.badge)}</span>` : ''}</div>${Highlight.block(v.src, v.lang || o.lang!)}</div>`).join('');
    return { html: `<div class="code-panel ${o.cls || ''}" style="${box(o)}"${attrs(o)}><div class="stack">${panes}</div></div>` };
  },

  edge(o, geo) {
    const pts = [anchor(geo, o.from!), ...(o.via || []), anchor(geo, o.to!)];
    const d = 'M' + pts.map((p) => p.join(' ')).join(' L');
    const arrow = o.head === false ? '' : `<path class="head" d="${head(pts[pts.length - 2], pts[pts.length - 1])}"/>`;
    const svg = `<g class="edge ${o.cls || ''}"${o.id ? ` data-edge="${o.id}"` : ''} data-pts="${pts.map((p) => p.join(',')).join(' ')}"${o.d ? ` style="--d:${o.d}ms"` : ''}${attrs(o)}><path class="line"${/\bdashed\b/.test(o.cls || '') ? '' : ' pathLength="1"'} d="${d}"/>${arrow}</g>`;
    if (!o.label) return { svg };
    const [mx, my] = midpoint(pts);
    return { svg, html: `<div class="elabel" style="left:${mx + (o.lx || 0)}px;top:${my + (o.ly ?? -22)}px;${o.d ? `--d:${o.d}ms;` : ''}"${attrs(o)}>${o.label}</div>` };
  },

  packet: (o) => ({ svg: `<circle class="packet" r="6" cx="-20" cy="-20" data-packet="${o.edge}" data-packet-step="${o.step}" data-packet-delay="${o.d || 0}"/>` }),
};

function canvas(items: Item[], opt: { h?: number } = {}) {
  const h = opt.h || 520;
  const geo: Geo = {};
  items.forEach((i) => { if (i.id && i.w != null && i.t !== 'edge') geo[i.id] = i as Geo[string]; });
  let svg = '', html = '';
  items.forEach((i) => {
    const part = RENDER[i.t](i, geo);
    svg += part.svg || '';
    html += part.html || '';
  });
  return `<div class="canvas" style="height:${h}px"><svg class="edges" width="1440" height="${h}" viewBox="0 0 1440 ${h}">${svg}</svg>${html}</div>`;
}

// Each line may carry its own step/until so the footer text can change as the slide advances.
const support = (...lines: (string | Props)[]) => `<div class="support stack">${lines.map((l) => {
  const o = typeof l === 'string' ? { html: l } : l;
  return `<p${attrs(o)}>${o.html}</p>`;
}).join('')}</div>`;

// File tree as text: rows are [prefix, name, note?, cur?]; notes line up in one column.
const tree = (rows: [string, string?, string?, (string | number)?][], col = 34) => rows.map(([pre, name, note, cur]) => {
  if (!name) return pre;
  const line = `${pre}<b>${name}</b>${' '.repeat(Math.max(2, col - pre.length - name.length))}${note}`;
  return cur ? `<span class="ln" data-cur="${cur}">${line}</span>` : line;
}).join('\n');

export const Diagram = {
  node: kind('node'), cpu: kind('cpu'), text: kind('text'), button: kind('button'), raw: kind('raw'),
  code: kind('code'), edge: kind('edge'), packet: kind('packet'), canvas, support, tree, esc,
};
