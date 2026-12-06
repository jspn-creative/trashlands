/** The grass that grows over the left edge of the Boardwalk planks. The shapes are the user's own SVG exports, used exactly. Each shape has a straight left side, which lies on the edge of the boards, and blades that reach to the right, onto the wood. */

/** A long strip of grass, 63 by 825 units. It is stacked down the whole edge. */
export const GRASS_LINE = "M35.25 824.702c11.778-9.967 23.114-44.13 10.752-33.446.1-5.518 3.042-9.732 3.694-15.025-3.23.026-4.32 3.738-7.629 4.582l7.297-29.72c-5.376.799-7.638 4.992-12.116 6.752-.238-12.439 6.476-20.513 14.697-29.788-8.882.188-10.662.68-13.988-4.521-9.969-10.267 24.878-29.988 4.124-32.015 4.536-6.666 20.759-31.695 1.129-22.64.037-6.807 21.349-34.583 2.736-26.25-.774-4.93 5.564-7.635 6.046-12.334.204-1.995-4.874-3.436-4.239-5.197 1.755-4.869 5.682-10.15 4.81-11.146-1.139-1.301-4.146-.386-5.89-1.044-.304-3.212 4.584-4.856 7.252-6.802-1.163-2.432-3.809-4.284-3.652-6.391 2.274-7.64 12.384-10.749-.403-12.099l13.585-13.081-8.629-2.03c4.606-7.373-.098-5.411-5.901-3.148.78-5.137-.076-9.938-3.771-13.995l10.589-20.132c-4.264.307-7.025 3.147-10.6 4.301 9.667-33.297-7.317 1.364 8.129-37.545-3.459-1.943-7.059 2.279-11.052 3.563 1.98-9.313 6.657-16.694 11.191-24.763-3.39-.632-4.917 1.977-6.543 1.996-7.594-18.986 6.081-26.278 5.799-32.963-.251-5.931-10.785 4.563-8.605-.3-.583-.574 15.569-22.518 16.107-23.423-3.618-.215-7.082 1.53-10.564 1.908-.749-4.508 7.168-16.135.034-16.226.38-4.032 4.374-8.994-2.851-5.456 11.18-34.116 1.008-12.503 5.559-43.418.358-1.928-5.618-3.204-3.335-5.394 1.511-1.449 2.162-3.799 3.592-6.462-3.556-1.419-3.757 2.371-8.187 2.763 4.652-5.647 4.187-10.72 3.715-13.822-.977-6.416 4.794-16.003 1.931-24.877l-6.389 3.309c3.537-7.27 1.975-14.698 2.851-21.848.953-7.771 4.57-14.972 4.271-22.864-1.579-.361-2.76 1.412-5.01 1.675.158-5.93 3.685-10.242 6.198-15.383-1.853-1.254-3.962-.366-6.509-.903 4.719-6.131 6.407-13.182 5.626-20.867-3.682.008-3.785 3.378-7.659 4.844.458-9.324 14.489-35.188 3.869-27.989-2.627-5.343 16.278-22.459 1.355-17.498-4.378-8.621 8.888-38.77-.245-31.868l2.45-11.603-7.418 5.347c-1.652-9.189 8.024-15.626 5.926-23.003-1.735-6.102 4.186-9.162 8.365-14.311-1.52-3.759-6.747-3.57-7.646-7.435 1.143-3.126 2.586-7.794-2.732-5.19l2.722-17.002c-3.373-7.15-.415-12.913 3.128-18.271-3.413-1.684-3.381-6.731-3.093-10.928-16.218 10.776 2.196-4.72.12-22.699-.113-.978 2.537-3.69 1.523-4.893-.935-1.11-3.636 3.361-1.466-6.871-.164-3.624-3.012.119-5.638.557 1.386-10.048 3.94-19.735 7.056-29.423C22.04 11.308-2.571 10.489.216 9.65v805.102s30.736 13.587 35.035 9.95Z";

/** Tufts, placed at random along the edge, over the strip. */
export const GRASS_TUFTS = [
  "M19.716 177.26c8.417 4.962 16.733 8.449 24.672 10.855 1.064-1.341 3.38-1.884 4.95-2.715l3.486-1.845c1.1-.582.727-1.837-.218-2.401-1.218-.727-2.101-1.109-3.713-2.287.839-1.215 3.131-.368 3.625-1.704l-8.395-6.519c2.743-4.675-5.734-6.85-7.268-10.67 5.068-3.909 1.071-5.474 2.184-6.532l12.957-12.328c-2.137-1.482-4.838-1.128-6.534-2.842l12.718-7.09c-1.697-1.567-3.989-.659-6.135-.974l16.315-12.753c-9.251-1.064-16.937 2.012-25.78 4.094 2.239-6.794 7.289-11.114 11.536-16.121-2.948-.436-6.507-.201-8.009-2.057 6.731-6.74 14.825-8.605 22.138-14.05-1.61-1.678-4.023-.629-5.962-1.741 7.76-5.8 18.019-8.981 25.102-18.294-13.058-4.681-27.133 3.607-37.326 10.754 4.461-13.224 16.449-19.543 29.259-26.054-10.28-3.919-19.637 1.278-30.229 4.322l27.992-36.166c-7.83.085-13.317 6.199-20.952 8.059L73.644 0C63.023.626 0 46.16 0 46.16v120.12c5.284 2.716 11.762 6.29 19.716 10.979Z",
  "M60.186 179.973v.164c.045-.028.086-.057.131-.084-.044-.029-.087-.052-.131-.08M41.617 121.905c1.025-4.441.683-6.662 5.689-6.716-1.797-4.168-4.323-7.068-6.469-10.453 6.403.685 10.729 4.754 17.614 6.652-1.446-7.371-5.815-13.373-8.859-19.73 6.796-.059 12.379 4.895 19.991 3.436-5.293-8.633-14.969-10.382-24.978-14.38 10.337-4.352 18.736-1.133 31.587 3.267.543-4.69-3.773-5.567-6.299-7.671 2.561-.686 5.461-.144 6.409-2.999-5.276-3.711-11.005-4.542-16.648-7.479 8.18-2.591 16.997-1.08 23.673-7.091-3.805-3.011-8.628-.942-12.42-2.329.896-6.627 7.156-8.369 11.378-12.877-10.674-3.91-20.304 1.068-31.732 2.521 8.097-7.35 16.657-13.316 23.366-22.003-5.967-2.345-10.334 2.08-16.561 3.749L70.829 9.944c-9.312 1.028-16.008 6.942-24.064 11.897 1.885-8.278 5.186-14.553 1.877-21.842C31.539 15.147 0 28.641 0 28.641v70.717s32.746 6.25 41.617 22.547",
];

/** The scale of the grass shapes against their drawings, and how far they move right onto the boards, in world units. In dev, `edgeScale=<n>` and `edgeX=<n>` in the address set them, so the user can fit the grass by eye. */
export function grassEdgeFit(): { scale: number; x: number } {
  const q = import.meta.env.DEV ? new URLSearchParams(location.search) : null;
  const num = (name: string, fallback: number) => {
    const v = parseFloat(q?.get(name) ?? "");
    return Number.isFinite(v) ? v : fallback;
  };
  return { scale: Math.max(0.05, num("edgeScale", 0.35)), x: num("edgeX", -21) };
}

/** Turns an SVG path into closed polygons, one per subpath, as flat [x, y, x, y, ...] lists. Curves become short straight pieces. */
export function flattenPath(d: string, steps = 10): number[][] {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  const out: number[][] = [];
  let poly: number[] = [];
  let i = 0;
  let cmd = "";
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  // The second control point of the last cubic, for the smooth form `s`.
  let cx = 0;
  let cy = 0;
  const num = () => parseFloat(tokens[i++]);
  const close = () => {
    if (poly.length >= 6) out.push(poly);
    poly = [];
  };
  const cubic = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const u = 1 - t;
      poly.push(u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3);
    }
    cx = x2;
    cy = y2;
    x = x3;
    y = y3;
  };
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    const rel = cmd === cmd.toLowerCase();
    const ox = rel ? x : 0;
    const oy = rel ? y : 0;
    switch (cmd.toLowerCase()) {
      case "m":
        close();
        x = ox + num();
        y = oy + num();
        sx = x;
        sy = y;
        poly.push(x, y);
        // Further pairs after a move are lines.
        cmd = rel ? "l" : "L";
        cx = x;
        cy = y;
        break;
      case "l":
        x = ox + num();
        y = oy + num();
        poly.push(x, y);
        cx = x;
        cy = y;
        break;
      case "h":
        x = ox + num();
        poly.push(x, y);
        cx = x;
        cy = y;
        break;
      case "v":
        y = oy + num();
        poly.push(x, y);
        cx = x;
        cy = y;
        break;
      case "c": {
        const a = [num(), num(), num(), num(), num(), num()];
        cubic(ox + a[0], oy + a[1], ox + a[2], oy + a[3], ox + a[4], oy + a[5]);
        break;
      }
      case "s": {
        const a = [num(), num(), num(), num()];
        cubic(2 * x - cx, 2 * y - cy, ox + a[0], oy + a[1], ox + a[2], oy + a[3]);
        break;
      }
      case "z":
        x = sx;
        y = sy;
        close();
        break;
      default:
        throw new Error(`grassEdge: path command ${cmd} is not supported`);
    }
  }
  close();
  return out;
}

/** The intervals [x0, x1, x0, x1, ...] where a horizontal line at `y` is inside the polygons, by the even-odd rule. */
export function rowSpans(polys: number[][], y: number): number[] {
  const xs: number[] = [];
  for (const p of polys) {
    const n = p.length;
    for (let k = 0; k < n; k += 2) {
      const ax = p[k];
      const ay = p[k + 1];
      const bx = p[(k + 2) % n];
      const by = p[(k + 3) % n];
      if (ay <= y === by <= y) continue;
      xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    }
  }
  xs.sort((a, b) => a - b);
  return xs.length % 2 === 0 ? xs : [];
}

/** Joins overlapping intervals of a flat [x0, x1, ...] list. */
export function mergeSpans(spans: number[]): number[] {
  const pairs: [number, number][] = [];
  for (let k = 0; k < spans.length; k += 2) pairs.push([spans[k], spans[k + 1]]);
  pairs.sort((a, b) => a[0] - b[0]);
  const out: number[] = [];
  for (const [a, b] of pairs) {
    if (out.length && a <= out[out.length - 1]) out[out.length - 1] = Math.max(out[out.length - 1], b);
    else out.push(a, b);
  }
  return out;
}

/** The parts of [x0, x1] that the spans do not cover. */
export function outsideSpans(spans: number[], x0: number, x1: number): number[] {
  const out: number[] = [];
  let x = x0;
  for (let k = 0; k < spans.length; k += 2) {
    if (spans[k + 1] <= x) continue;
    if (spans[k] >= x1) break;
    if (spans[k] > x) out.push(x, spans[k]);
    x = Math.max(x, spans[k + 1]);
  }
  if (x < x1) out.push(x, x1);
  return out;
}

/** The parts of both span lists. */
export function intersectSpans(a: number[], b: number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < a.length; i += 2) {
    for (let j = 0; j < b.length; j += 2) {
      const lo = Math.max(a[i], b[j]);
      const hi = Math.min(a[i + 1], b[j + 1]);
      if (hi > lo) out.push(lo, hi);
    }
  }
  return out;
}

/**
 * Turns spans sampled once per row into polygons. Each row is `step` tall, and `spansAt(r)` gives the spans of the row from y = r * step to (r + 1) * step, sampled at its middle. Rows next to each other that have the same number of spans join into one polygon per span, so the edges are smooth. Points on a straight vertical run are left out.
 */
export function spansToPolys(r0: number, r1: number, step: number, spansAt: (r: number) => number[]): number[][] {
  const polys: number[][] = [];
  let run: number[][] = [];
  let start = r0;
  const flush = (end: number) => {
    if (!run.length) return;
    const n = run[0].length;
    for (let s = 0; s < n; s += 2) {
      const left: number[] = [];
      const right: number[] = [];
      for (let k = 0; k < run.length; k++) {
        const ym = (start + k + 0.5) * step;
        const lx = run[k][s];
        const rx = run[k][s + 1];
        // A point in the middle of a straight run adds nothing.
        const keepL = k === 0 || k === run.length - 1 || run[k - 1][s] !== lx || run[k + 1][s] !== lx;
        const keepR = k === 0 || k === run.length - 1 || run[k - 1][s + 1] !== rx || run[k + 1][s + 1] !== rx;
        if (k === 0) {
          left.push(lx, start * step);
          right.push(rx, start * step);
        }
        if (keepL) left.push(lx, ym);
        if (keepR) right.push(rx, ym);
        if (k === run.length - 1) {
          left.push(lx, end * step);
          right.push(rx, end * step);
        }
      }
      const pts = [...left];
      for (let k = right.length - 2; k >= 0; k -= 2) pts.push(right[k], right[k + 1]);
      polys.push(pts);
    }
    run = [];
  };
  for (let r = r0; r < r1; r++) {
    const s = spansAt(r);
    if (run.length && s.length !== run[0].length) flush(r);
    if (!run.length) start = r;
    if (s.length) run.push(s);
    else flush(r);
  }
  flush(r1);
  return polys;
}
