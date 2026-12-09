import { expect, test, vi } from 'vitest';
import { Doc } from '#lib/document/doc.svelte';

// commands.ts reads, at load, the platform (menus differ on macOS) and the color scheme (menu icons)
vi.stubGlobal('navigator', { language: 'en', platform: 'Linux x86_64' });
vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {} }));

test('no shortcut is used twice (outside macOS, where Ctrl is CmdOrCtrl)', async () => {
  const { menus } = await import('#lib/app/commands');
  type Item = { accelerator?: string; items?: Item[] };
  const accelerators = (items: Item[]): string[] => items.flatMap((i) => (i.items ? accelerators(i.items) : i.accelerator ? [i.accelerator] : []));
  const files = { recents: [] } as never;
  const all = menus(new Doc(), files, { toggle() {}, openExport() {} }).flatMap((m) => accelerators(m.items as Item[]));
  // what each accelerator becomes on Linux: CmdOrCtrl and Ctrl are the same key
  const linux = all.map((a) => [...new Set(a.replace(/CmdOrCtrl/g, 'Ctrl').split('+'))].toSorted().join('+'));
  expect(linux.filter((a, i) => linux.indexOf(a) !== i)).toEqual([]);
});

test('with the window closed, only what brings a document back stays on', async () => {
  const { menus } = await import('#lib/app/commands');
  type Item = { text?: string; submenu?: string; enabled?: boolean; items?: Item[] };
  // a submenu counts when one of its items is on
  const on = (items: Item[]): string[] => items.flatMap((i) => (i.submenu ? (on(i.items!).length ? [i.submenu] : []) : i.text && i.enabled !== false ? [i.text] : []));
  const files = { recents: [], closed: true } as never;
  const specs = menus(new Doc(), files, { toggle() {}, openExport() {} });
  const enabled = Object.fromEntries(specs.map((m) => [m.text, on(m.items as Item[])]));
  expect(enabled.File).toEqual(['New', 'Open…', 'Examples']); // Open Recent: no recents here
  expect(enabled.Plume).toContain('Quit Plume');
  expect(enabled.Help).toEqual(['Plume Documentation']);
  for (const m of ['Edit', 'Tools', 'Arrange', 'View']) expect(enabled[m]).toEqual([]);
  // Save, Export…, Undo: back on with a window
  const open = menus(new Doc(), { recents: [], closed: false } as never, { toggle() {}, openExport() {} });
  expect(on(open[1].items as Item[])).toContain('Save');
});
