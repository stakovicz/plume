import { describe, expect, test } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

// docs/en/ holds a few pages of the French docs translated into English, at the same path below it. A translation must
// keep its original's structure: a section or an image added to one side only fails here. docs/en/README.md is the
// English index, a summary of what is translated, not a twin of docs/README.md.
const twins = readdirSync('docs/en', { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.md') && f !== 'README.md')
  .map((f) => ({ en: join('docs/en', f), fr: join('docs', f) }));

const headings = (md: string) => [...md.matchAll(/^(#{2,3}) /gm)].map((m) => m[1]);
/** Images by file name: the English page uses img/en/x.webp where the French one uses img/x.webp. */
const images = (md: string) => [...md.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map((m) => m[1].split('/').pop());
/** Relative links and images (not URLs, not anchors alone), without their anchor. */
const targets = (md: string) => [...md.matchAll(/\]\(([^)#\s]+)(#[^)]*)?\)/g)].map((m) => m[1]).filter((t) => !/^[a-z]+:/.test(t));

test('docs/en has pages', () => expect(twins.length).toBeGreaterThan(0));

describe.each(twins)('$en', ({ en, fr }) => {
  const english = readFileSync(en, 'utf8');

  test('has its French original', () => expect(existsSync(fr)).toBe(true));

  test('same sections as the French page', () => {
    expect(headings(english)).toEqual(headings(readFileSync(fr, 'utf8')));
  });

  test('same images as the French page, English captures', () => {
    expect(images(english)).toEqual(images(readFileSync(fr, 'utf8')));
    for (const m of english.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) expect(m[1]).toMatch(/\/img\/en\//);
  });
});

test('every link and image of docs/en leads to a file', () => {
  const broken: string[] = [];
  for (const f of readdirSync('docs/en', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.md'))) {
    const path = join('docs/en', f);
    for (const t of targets(readFileSync(path, 'utf8'))) {
      if (!existsSync(normalize(join(dirname(path), t)))) broken.push(`${path} → ${t}`);
    }
  }
  expect(broken).toEqual([]);
});
