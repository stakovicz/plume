/** CSS from an SVG's `<style>` elements: rules and inline declarations, and which rules apply to an element.
 *  Selectors are matched by the DOM (`Element.matches`), so any selector the browser knows works. */

export type Declarations = Record<string, string>;
/** What the style sheet gives an element: normal and `!important` declarations, already in cascade order. */
export type Sheet = { normal: Declarations; important: Declarations };
type Rule = { selector: string; specificity: number; order: number; normal: Declarations; important: Declarations };

/** `fill: red; stroke: blue !important` → declarations, `!important` ones apart. Later ones win. */
export function declarations(text: string): Sheet {
  const out: Sheet = { normal: {}, important: {} };
  for (const decl of text.split(';')) {
    const i = decl.indexOf(':');
    if (i <= 0) continue;
    const name = decl.slice(0, i).trim().toLowerCase(), raw = decl.slice(i + 1).trim();
    const value = raw.replace(/!\s*important$/i, '').trim();
    if (!name || !value) continue;
    (value !== raw ? out.important : out.normal)[name] = value;
  }
  return out;
}

/** Rules of a style sheet, one per selector of a list. At-rules (`@media`, `@font-face`, `@import`…) are skipped.
 *  ponytail: rules inside `@media` are ignored even when the media would match; add if real files need them. */
export function parseCSS(text: string): Rule[] {
  const css = text.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules: Rule[] = [];
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i), semi = css.indexOf(';', i);
    const head = css.slice(i, open < 0 ? css.length : open).trim();
    if (head.startsWith('@') && semi >= 0 && (open < 0 || semi < open)) { i = semi + 1; continue; } // @import …;
    if (open < 0) break;
    const close = blockEnd(css, open);
    if (!head.startsWith('@')) {
      const { normal, important } = declarations(css.slice(open + 1, close));
      for (const selector of splitList(head)) {
        rules.push({ selector, specificity: specificity(selector), order: rules.length, normal, important });
      }
    }
    i = close + 1;
  }
  return rules;
}

/** What `rules` give `e`, by specificity then source order (a later rule of the same weight wins). */
export function sheetFor(e: Element, rules: Rule[]): Sheet {
  const out: Sheet = { normal: {}, important: {} };
  const matching = rules.filter((r) => {
    try {
      return e.matches(r.selector);
    } catch {
      return false; // a selector the DOM doesn't know: the rule is skipped, as a browser would
    }
  }).sort((a, b) => a.specificity - b.specificity || a.order - b.order);
  for (const r of matching) {
    Object.assign(out.normal, r.normal);
    Object.assign(out.important, r.important);
  }
  return out;
}

/** Index of the `}` closing the block opened at `open` (nested blocks of at-rules included). */
function blockEnd(css: string, open: number): number {
  let depth = 0;
  for (let k = open; k < css.length; k++) {
    if (css[k] === '{') depth++;
    else if (css[k] === '}' && --depth === 0) return k;
  }
  return css.length;
}

/** `a, b:is(c, d)` → ["a", "b:is(c, d)"]: commas inside parentheses don't split. */
function splitList(s: string): string[] {
  const out: string[] = [];
  let depth = 0, start = 0;
  for (let k = 0; k < s.length; k++) {
    if (s[k] === '(') depth++;
    else if (s[k] === ')') depth--;
    else if (s[k] === ',' && depth === 0) { out.push(s.slice(start, k)); start = k + 1; }
  }
  out.push(s.slice(start));
  return out.map((x) => x.trim()).filter(Boolean);
}

/** Specificity as one number (ids, then classes/attributes/pseudo-classes, then types), each count below 1000.
 *  ponytail: :not()/:is() count as a pseudo-class plus their contents, not CSS's exact rule; fine for SVG exports. */
export function specificity(selector: string): number {
  const s = selector.replace(/\[[^\]]*\]/g, '[]').replace(/"[^"]*"|'[^']*'/g, '');
  const ids = (s.match(/#[\w-]+/g) ?? []).length;
  const classes = (s.match(/\.[\w-]+|\[\]|(^|[^:]):[\w-]+/g) ?? []).length;
  const types = (s.match(/(^|[\s>+~(,])[a-zA-Z][\w-]*|::[\w-]+/g) ?? []).length;
  return ids * 1e6 + classes * 1e3 + types;
}
