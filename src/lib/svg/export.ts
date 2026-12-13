import { type Rect, inset, midX, midY, union } from '#lib/model/geometry';
import { type RGBA, hex } from '#lib/model/color';
import type { GradientFill } from '#lib/model/effects';
import {
  type Layer, bounds, cornerRadii, effectiveBorderPosition, hasVisibleStroke, imageFlip, localBounds, localShape, polygonPoints, textBox,
} from '#lib/model/layer';
import { dataURL } from '#lib/model/images';
import { pathData } from '#lib/model/path-data';
import { layout } from '#lib/model/text';

/** Layer → SVG markup. Gradients, clips and filters are written as <defs> right before the element
 *  that uses them, with ids derived from the layer id. */
export function layerSVG(l: Layer, outlineText = false): string {
  const b = localBounds(l), key = l.id.slice(0, 8);
  const defs: string[] = [];
  let attrs = '';
  const f = (v: number) => v.toFixed(2);

  const paintAttr = (c: RGBA, g: GradientFill | undefined, attr: string) => {
    if (g) {
      const gid = `${attr}-${key}`;
      defs.push(gradientDef(g, gid));
      return `${attr}="url(#${gid})"`;
    }
    return c.a === 0 ? `${attr}="none"` : `${attr}="${hex(c)}" ${attr}-opacity="${c.a}"`;
  };

  // Effects (apply to groups too)
  if (l.hidden) attrs += ' display="none"';
  if (l.opacity < 1) attrs += ` opacity="${l.opacity}"`;
  if (l.clip.length) {
    defs.push(`<clipPath id="clip-${key}"><path d="${pathData(l.clip)}"/></clipPath>`);
    attrs += ` clip-path="url(#clip-${key})"`;
  }
  if (l.blur > 0 || l.shadow) {
    let prims = '';
    if (l.blur > 0) prims += `<feGaussianBlur stdDeviation="${l.blur}" result="blur"/>`;
    const s = l.shadow;
    if (s) {
      prims += `<feDropShadow${l.blur > 0 ? ' in="blur"' : ''} dx="${s.x}" dy="${s.y}" stdDeviation="${s.blur}" flood-color="${hex(s.color)}" flood-opacity="${s.color.a}"/>`;
    }
    defs.push(`<filter id="fx-${key}" x="-50%" y="-50%" width="200%" height="200%">${prims}</filter>`);
    attrs += ` filter="url(#fx-${key})"`;
  }
  if (l.kind === 'group') return defs.join('') + `<g${attrs}>${l.children.map((c) => layerSVG(c, outlineText)).join('')}</g>`;
  if (l.kind === 'artboard') { // background + content clipped to the frame; import recognizes data-artboard (and its grid settings, never drawn)
    const box = `x="${f(b.x)}" y="${f(b.y)}" width="${f(b.width)}" height="${f(b.height)}"`;
    return defs.join('') + `<g${attrs} data-artboard="${escapeXML(l.name)}"${l.grid ? ` data-grid="${escapeXML(JSON.stringify(l.grid))}"` : ''}${l.columns ? ` data-columns="${escapeXML(JSON.stringify(l.columns))}"` : ''}><clipPath id="ab-${key}"><rect ${box}/></clipPath>` +
      `<rect ${box} ${paintAttr(l.fill, l.fillGradient, 'fill')}/><g clip-path="url(#ab-${key})">${l.children.map((c) => layerSVG(c, outlineText)).join('')}</g></g>`;
  }

  if (l.image) { // embedded, so the SVG stands alone; mirrored about its center, inside the rotation
    const fl = imageFlip(l), cx = midX(b), cy = midY(b), href = dataURL(l.image.src);
    const rotate = l.rotation ? `rotate(${f((l.rotation * 180) / Math.PI)} ${f(cx)} ${f(cy)})` : '';
    const flip = fl.x < 0 || fl.y < 0 ? `matrix(${fl.x} 0 0 ${fl.y} ${f((1 - fl.x) * cx)} ${f((1 - fl.y) * cy)})` : '';
    const img = (t: string) => `<image x="${f(b.x)}" y="${f(b.y)}" width="${f(b.width)}" height="${f(b.height)}" preserveAspectRatio="none"` +
      `${t ? ` transform="${t}"` : ''} href="${href}"`;
    // a clip is in the unmirrored frame: a mirrored, clipped image keeps the clip on a <g> around it
    if (flip && l.clip.length) return defs.join('') + `<g${attrs}${rotate ? ` transform="${rotate}"` : ''}>${img(flip)}/></g>`;
    return defs.join('') + `${img([rotate, flip].filter(Boolean).join(' '))}${attrs}/>`;
  }

  const fx = attrs; // a text block puts them on the <g> holding its box and its text
  const fill = ` ${paintAttr(l.fill, l.fillGradient, 'fill')}`;
  const rotate = l.rotation !== 0 ? ` transform="rotate(${f((l.rotation * 180) / Math.PI)} ${f(midX(b))} ${f(midY(b))})"` : '';

  const glyphs = l.text && outlineText ? localShape(l) : []; // empty before the fonts are loaded: stays text
  if (glyphs.length) { // the glyphs as one path, as drawn: no font needed to show it
    const box = textBox(l), path = (a: string) => `<path${a} d="${pathData(glyphs)}"${fill}${rotate}/>`;
    return defs.join('') + (box ? `<g${fx}>${layerSVG(box)}${path('')}</g>` : path(fx));
  }
  if (l.text) { // one <tspan> per line as laid out here (per word when justified), so wrapping looks the same in any viewer
    const t = l.text, anchor = { left: 'start', center: 'middle', right: 'end', justify: 'start' }[t.align];
    const box = textBox(l); // a text's border is its box's
    let text = `${fill}${rotate} font-family="${escapeXML(t.font)}" font-size="${f(t.size)}" font-weight="${t.weight}" text-anchor="${anchor}" xml:space="preserve"`;
    if (t.letterSpacing) text += ` letter-spacing="${f(t.letterSpacing)}"`;
    const spans = layout(l).flatMap((s) => s.words?.map((w) => ({ ...w, y: s.y })) ?? [s])
      .map((s) => `<tspan x="${f(s.x)}" y="${f(s.y)}">${escapeXML(s.text)}</tspan>`).join('');
    if (!box) return defs.join('') + `<text${fx}${text}>${spans}</text>`;
    return defs.join('') + `<g${fx}>${layerSVG(box)}<text${text}>${spans}</text></g>`;
  }

  const stroke = (width: number) => {
    let a = ` ${paintAttr(l.stroke, l.strokeGradient, 'stroke')} stroke-width="${width}"`;
    if (l.dash.length) a += ` stroke-dasharray="${l.dash.map(f).join(' ')}"`;
    if (l.lineCap !== 'butt') a += ` stroke-linecap="${l.lineCap}"`;
    if (l.lineJoin !== 'miter') a += ` stroke-linejoin="${l.lineJoin}"`;
    return a;
  };
  const radii = l.kind === 'rect' ? cornerRadii(l) : [];
  const shape = (a: string) =>
    l.kind === 'rect' && radii.some((r) => r !== radii[0]) ? `<path d="${pathData(localShape(l))}"${a}/>` // corners SVG's rx can't say
    : l.kind === 'rect' ? `<rect x="${f(b.x)}" y="${f(b.y)}" width="${f(b.width)}" height="${f(b.height)}"${radii[0] > 0 ? ` rx="${f(radii[0])}"` : ''}${a}/>`
    : l.kind === 'ellipse' ? `<ellipse cx="${f(midX(b))}" cy="${f(midY(b))}" rx="${f(b.width / 2)}" ry="${f(b.height / 2)}"${a}/>`
    : l.kind === 'polygon' ? `<polygon points="${polygonPoints(b, l.sides, l.innerRadius).map((p) => `${f(p.x)},${f(p.y)}`).join(' ')}"${a}/>`
    : `<path d="${pathData(l.subpaths)}"${a}${l.evenOdd ? ' fill-rule="evenodd"' : ''}/>`;

  const border = effectiveBorderPosition(l);
  if (border === 'center' || !hasVisibleStroke(l)) return defs.join('') + shape(`${fx}${fill}${stroke(l.strokeWidth)}${rotate}`);
  // Inside/outside border, as LayerView draws it: the fill, then the border at twice the width clipped to the shape
  // (inside) or to its outside. The outside is a clipPath (a frame around the shape, the shape cut out by evenodd)
  // rather than LayerView's mask, which svg2pdf.js (PDF export) can't draw. Import reads `data-border` back as one layer.
  // ponytail: a nonzero shape whose subpaths overlap gets its overlaps cut out of the outside too; mask it if that shows up
  const d = pathData(localShape(l)), cid = `${border}-${key}`;
  if (border === 'inside') defs.push(`<clipPath id="${cid}"><path d="${d}"${l.evenOdd ? ' clip-rule="evenodd"' : ''}/></clipPath>`);
  else {
    const m = inset(b, -l.strokeWidth * 10 - 1); // as LayerView: room for miter joins
    defs.push(`<clipPath id="${cid}"><path d="M${f(m.x)},${f(m.y)}H${f(m.x + m.width)}V${f(m.y + m.height)}H${f(m.x)}Z${d}" clip-rule="evenodd"/></clipPath>`);
  }
  return defs.join('') + `<g${fx}${rotate} data-border="${border}">${shape(`${fill} stroke="none"`)}${shape(` fill="none"${stroke(l.strokeWidth * 2)} clip-path="url(#${cid})"`)}</g>`;
}

/** userSpaceOnUse gradient in the element's own coordinates (the layer's local space). */
export function gradientDef(g: GradientFill, id: string): string {
  const t = g.transform;
  const m = `matrix(${t.a} ${t.b} ${t.c} ${t.d} ${t.tx} ${t.ty})`;
  const stops = g.stops.map((s) => `<stop offset="${s.offset}" stop-color="${hex(s.color)}" stop-opacity="${s.color.a}"/>`).join('');
  return g.kind === 'linear'
    ? `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" gradientTransform="${m}" x1="${g.start.x}" y1="${g.start.y}" x2="${g.end.x}" y2="${g.end.y}">${stops}</linearGradient>`
    : `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" gradientTransform="${m}" cx="${g.start.x}" cy="${g.start.y}" r="${g.radius}">${stops}</radialGradient>`;
}

const escapeXML = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** A standalone SVG whose canvas is `frame` (document units, 1 unit = 1 px), with its size: what PNG/JPG/PDF rasterize or lay out.
 *  `outlined`: the same SVG with text as glyph outlines (what PDF lays out: exact type, no font to embed). */
export type Framed = { svg: string; width: number; height: number; outlined?: () => string };

function framed(body: (outlineText: boolean) => string, b: Rect): Framed {
  const n = (v: number) => +v.toFixed(2);
  const svg = (outlineText: boolean) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(b.x)} ${n(b.y)} ${n(b.width)} ${n(b.height)}" width="${n(b.width)}" height="${n(b.height)}">\n${body(outlineText)}\n</svg>\n`;
  return { svg: svg(false), width: b.width, height: b.height, outlined: () => svg(true) };
}

/** `ls` without its hidden layers, at any depth (groups left empty go too): exports leave them out. */
const shown = (ls: Layer[]): Layer[] => ls.filter((l) => !l.hidden)
  .map((l) => (l.children.length ? { ...l, children: shown(l.children) } : l))
  .filter((l) => l.kind !== 'group' || l.children.length);

/** One artboard (exported even when hidden itself): its frame is the canvas. */
export const framedArtboard = (a: Layer) => framed((o) => '  ' + layerSVG({ ...a, hidden: false, children: shown(a.children) }, o), localBounds(a));

/** Visible layers on a canvas fitted to their bounds, plus `padding` all round. */
export function framedLayers(layers: Layer[], padding = 0): Framed {
  layers = shown(layers);
  const u = layers.reduce<Rect | null>((r, l) => union(r, bounds(l)), null);
  return framed((o) => layers.map((l) => '  ' + layerSVG(l, o)).join('\n'), u ? inset(u, -padding) : { x: 0, y: 0, width: 100, height: 100 });
}

/** Layers on the canvas `frame`, as they sit there: what the eyedropper reads a pixel of. */
export const framedRegion = (layers: Layer[], frame: Rect) => framed((o) => layers.map((l) => '  ' + layerSVG(l, o)).join('\n'), frame);

export const artboardSVG = (a: Layer) => framedArtboard(a).svg;
export const documentSVG = (layers: Layer[]) => framedLayers(layers, 10).svg;
