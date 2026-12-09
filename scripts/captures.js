// `npm run captures`: redoes the doc and site screenshots, with `npm run dev` running (the tutorial layers are built
// from the app's own modules, which only the dev server serves). `npm run captures -- tuto1` redoes only those whose
// path contains `tuto1`. Chrome must be installed (playwright-core drives it, no browser download). Dark theme, in
// French and in English (…/en/: the browser's language picks the app's, and the sample illustration's names are
// translated on the way). Each capture is written as WebP at the size the pages declare. Still taken by hand: the
// captures of the docs that exist in French only (tuto2-*, bouton-*, icone-*).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const URL = process.env.URL ?? 'http://localhost:1420/';
const ONLY = process.argv[2] ?? '';
const browser = await chromium.launch({ channel: 'chrome' });
const FR = JSON.parse(readFileSync('src/lib/i18n/fr.json', 'utf8'));

/** The app's words in `lang`: the English text is the key of the French table, as in `L()`. */
const say = (lang, en) => (lang === 'fr' ? FR[en] ?? en : en);

/** Each interface language: the browser's locale, the navigator's title (shown once the app is up) and, for English,
 *  the sample illustration's French layer names and subtitle, in order (« Montagne lointaine » before « Montagne »). */
const LANGS = {
  fr: { locale: 'fr-FR', navigator: 'Navigateur', example: [] },
  en: {
    locale: 'en-US', navigator: 'Navigator', example: [
      ['Montagne lointaine', 'Distant Mountain'], ['Montagne', 'Mountain'], ['Ciel', 'Sky'], ['Soleil', 'Sun'], ['Lac', 'Lake'],
      ['Oiseau', 'Bird'], ['Sous-titre', 'Subtitle'], ['Titre', 'Title'], ['>Dessiner, simplement.<', '>Drawing, made simple.<'],
    ],
  },
};

/** A fresh window `width` × `height` (CSS px), rendered at `out` pixels wide, in `lang`; the web version opens the
 *  first example. */
async function open(width, height, out, lang = 'fr') {
  const { locale, navigator, example } = LANGS[lang];
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: out / width, colorScheme: 'dark', locale });
  if (example.length) {
    await ctx.route('**/exemples/illustration.svg', async (route) => {
      let svg = await (await route.fetch()).text();
      for (const [fr, en] of example) svg = svg.replaceAll(fr.startsWith('>') ? fr : `id="${fr}`, fr.startsWith('>') ? en : `id="${en}`);
      await route.fulfill({ body: svg, contentType: 'image/svg+xml' });
    });
  }
  const page = await ctx.newPage();
  await page.goto(URL);
  await page.getByText(navigator, { exact: true }).waitFor();
  await page.waitForTimeout(1500); // example and fonts loaded
  return page;
}

/** `png` (bytes) written to `path` as WebP, encoded by the browser of `page`, `width` pixels wide if given. */
async function writeWebP(page, path, png, width) {
  const webp = await page.evaluate(async ([data, width]) => {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
    const w = width ?? img.width, h = Math.round((img.height * w) / img.width);
    const c = new OffscreenCanvas(w, h);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await c.convertToBlob({ type: 'image/webp', quality: 0.82 });
    return [...new Uint8Array(await blob.arrayBuffer())];
  }, [Buffer.from(png).toString('base64'), width]);
  writeFileSync(path, Uint8Array.from(webp));
  console.log(path);
}

/** Screenshot of `page` (or of its region `clip`, CSS px) as WebP; the window is closed after, unless `keep`. */
async function capture(page, path, clip, keep = false) {
  await page.waitForTimeout(500);
  await writeWebP(page, path, await page.screenshot({ clip }));
  if (!keep) await page.context().close();
}

/** Runs `steps` unless a filter was given that `path` doesn't match. */
const wanted = (...paths) => paths.some((p) => p.includes(ONLY));

/** Tutorial 1 in `lang` up to step `step` (4: artboard, sun, ground; 5: and the title, selected, size 120), pasted as
 *  Plume layers into a new Full HD artboard. The title is centered under the sun, as the tutorial's guides place it. */
async function tutorialLayers(page, lang, step = 5) {
  await page.keyboard.press('Meta+KeyN');
  await page.keyboard.press('a');
  await page.getByText('1920 × 1080', { exact: true }).click();
  const title = lang === 'fr' ? 'Bonjour' : 'Hello'; // the tutorial's own words, not the app's
  await page.evaluate(async ([oval, title, step]) => {
    const { newLayer } = await import('/src/lib/model/layer.ts');
    const { encodeFile } = await import('/src/lib/model/codable.ts');
    const { IDENTITY } = await import('/src/lib/model/geometry.ts');
    const { DEFAULT_TEXT, fitted } = await import('/src/lib/model/text.ts');
    const rgb = (h) => ({ r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4), 16) / 255, a: 1 });
    const p = (x, y) => ({ x, y });
    const ground = newLayer('Rectangle 1', 'rect', [p(0, 773.3), p(1920, 1080)], {
      fill: rgb('2E7D32'), strokeWidth: 0,
      fillGradient: { kind: 'linear', stops: [{ offset: 0, color: rgb('2E7D32') }, { offset: 1, color: rgb('A5D6A7') }], start: p(960, 773.3), end: p(960, 1080), radius: 0, transform: IDENTITY },
    });
    const sun = newLayer(oval, 'ellipse', [p(1180, 126.6), p(1440, 386.6)], { fill: rgb('F5B700'), strokeWidth: 0 });
    // size 119: set to 120 in the inspector below, which fits the box to the measured text
    const text = newLayer(title, 'text', [p(0, 472.8), p(0, 472.8)], {
      fill: rgb('000000'), strokeWidth: 0, text: { ...DEFAULT_TEXT, content: title, font: 'PT Serif', weight: 700, size: 119 },
    });
    const w = (fitted(text).points[1].x * 120) / 119;
    text.points = [p(1310 - w / 2, 472.8), p(1310 - w / 2, 472.8)];
    const clip = new DataTransfer(); // pasted into the selected artboard
    clip.setData('application/x-plume+json', encodeFile({ layers: step >= 5 ? [ground, sun, text] : [ground, sun], palette: [] }));
    document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: clip, bubbles: true }));
  }, [say(lang, 'Oval') + ' 1', title, step]);
  if (step >= 5) {
    await page.getByText(title, { exact: true }).first().click();
    await page.locator('.inspector').getByLabel(say(lang, 'Size'), { exact: true }).last().fill('120');
    await page.keyboard.press('Enter');
  }
  return title;
}

for (const [lang, dir] of [['fr', 'site/img'], ['en', 'site/img/en']]) {
  mkdirSync(dir, { recursive: true });
  // Site: the example illustration, the sun selected
  if (wanted(`${dir}/editeur.webp`)) {
    const page = await open(1440, 757, 1512, lang);
    await page.mouse.click(868, 375);
    await page.mouse.move(5, 750);
    await capture(page, `${dir}/editeur.webp`);
  }
  // Site: the sun's radial gradient in the color panel, cropped around it (2×)
  if (wanted(`${dir}/degrade.webp`)) {
    const page = await open(1440, 757, 2880, lang);
    await page.mouse.click(868, 375);
    await page.locator('.inspector .swatch').first().click();
    await page.mouse.move(1000, 700);
    await capture(page, `${dir}/degrade.webp`, { x: 706, y: 186, width: 728, height: 413 });
  }
}

// English home page: the result of the docs' button guide (docs/img/bouton-resultat.webp), with English words,
// built from Plume layers and rendered as a PNG export would be.
if (wanted('site/img/en/bouton-resultat.webp')) {
  const page = await open(1000, 600, 1000, 'en');
  const webp = await page.evaluate(async () => {
    const { newLayer } = await import('/src/lib/model/layer.ts');
    const { fitted, DEFAULT_TEXT } = await import('/src/lib/model/text.ts');
    const { IDENTITY } = await import('/src/lib/model/geometry.ts');
    const { framedRegion } = await import('/src/lib/svg/export.ts');
    const { render } = await import('/src/lib/app/render.ts');
    const rgb = (h) => ({ r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4), 16) / 255, a: 1 });
    const p = (x, y) => ({ x, y });
    const blue = rgb('3B5BDB');
    const text = (name, from, to, style, extra) => fitted(newLayer(name, 'text', [from, to], {
      strokeWidth: 0, borderPosition: 'inside', ...extra, text: { ...DEFAULT_TEXT, content: name, ...style },
    }));
    const button = { weight: 700, size: 64, align: 'center', verticalAlign: 'middle', autoWidth: false, autoHeight: false };
    const layers = [
      text('Confirm', p(40, 40), p(520, 168), button, {
        fill: rgb('FFFFFF'), corners: [64, 64, 64, 64], background: blue,
        backgroundGradient: { kind: 'linear', stops: [{ offset: 0, color: blue }, { offset: 1, color: rgb('9C36B5') }], start: p(40, 104), end: p(520, 104), radius: 0, transform: IDENTITY },
      }),
      text('Cancel', p(600, 40), p(1080, 168), button, { fill: blue, corners: [64, 64, 64, 64], background: rgb('FFFFFF'), stroke: blue, strokeWidth: 6 }),
      text('NEW', p(40, 285), p(40, 285), { weight: 700, size: 40, letterSpacing: 4, padding: [12, 28, 12, 28] },
        { fill: rgb('FFFFFF'), corners: [10, 10, 10, 10], background: rgb('E03131') }),
      text('A justified box: the area has a fixed width, the lines fill it and the height follows the text.', p(400, 285), p(1080, 285),
        { size: 36, lineHeight: 1.45, align: 'justify', autoWidth: false, padding: [32, 36, 32, 36] },
        { fill: rgb('5C3D00'), corners: [16, 16, 16, 16], background: rgb('FFF3BF'), stroke: rgb('F08C00'), strokeWidth: 4 }),
    ];
    const png = await render(framedRegion(layers, { x: 0, y: 0, width: 1120, height: 616 }), 'png', 1000 / 1120);
    const img = await createImageBitmap(new Blob([png], { type: 'image/png' }));
    const c = new OffscreenCanvas(img.width, img.height);
    c.getContext('2d').drawImage(img, 0, 0);
    const blob = await c.convertToBlob({ type: 'image/webp', quality: 0.9 });
    return [...new Uint8Array(await blob.arrayBuffer())];
  });
  writeFileSync('site/img/en/bouton-resultat.webp', Uint8Array.from(webp));
  console.log('site/img/en/bouton-resultat.webp');
  await page.context().close();
}

for (const [lang, dir] of [['fr', 'docs/img'], ['en', 'docs/img/en']]) {
  mkdirSync(dir, { recursive: true });
  const inspector = (page) => page.locator('.inspector');
  /** Document point → window point, in a 1372 × 816 window showing a new Full HD artboard (zoom 44 %). */
  const view = (x, y) => [237 + (x * 837) / 1920, 185 + (y * 837) / 1920];

  // Step 2: the artboard sizes of the Artboard tool, the pointer on Full HD
  if (wanted(`${dir}/tuto1-formats.webp`)) {
    const page = await open(1372, 816, 2744, lang);
    await page.keyboard.press('Meta+KeyN');
    await page.keyboard.press('a');
    await page.getByText('1920 × 1080', { exact: true }).hover();
    await capture(page, `${dir}/tuto1-formats.webp`, { x: 1092, y: 25, width: 280, height: 450 });
  }

  // Step 2: the new Full HD artboard
  if (wanted(`${dir}/tuto1-plan-de-travail.webp`)) {
    const page = await open(1372, 816, 1412, lang);
    await page.keyboard.press('Meta+KeyN');
    await page.keyboard.press('a');
    await page.getByText('1920 × 1080', { exact: true }).click();
    await page.mouse.move(700, 790);
    await capture(page, `${dir}/tuto1-plan-de-travail.webp`);
  }

  // Step 3: a circle drawn with ⇧, its color panel open, opacity 100 %, F5B700 typed in Hex
  if (wanted(`${dir}/tuto1-couleur.webp`)) {
    const page = await open(1372, 816, 2744, lang);
    await page.keyboard.press('Meta+KeyN');
    await page.keyboard.press('a');
    await page.getByText('1920 × 1080', { exact: true }).click();
    await page.mouse.click(600, 750); // the canvas takes the keys
    await page.keyboard.press('o');
    await page.keyboard.down('Shift');
    await page.mouse.move(...view(1180, 126.6));
    await page.mouse.down();
    await page.mouse.move(...view(1310, 256), { steps: 5 });
    await page.mouse.move(...view(1440, 386.6), { steps: 5 });
    await page.mouse.up();
    await page.keyboard.up('Shift');
    const panel = inspector(page).locator('.panel').first();
    await inspector(page).locator('.swatch').first().click();
    await panel.getByLabel(say(lang, 'Opacity'), { exact: true }).last().fill('100');
    await page.keyboard.press('Enter');
    await inspector(page).locator('.swatch').first().click();
    await panel.getByLabel('Hex').fill('F5B700');
    const at = await panel.boundingBox();
    await capture(page, `${dir}/tuto1-couleur.webp`, { x: view(1180, 0)[0] - 60, y: at.y - 23, width: 666, height: 380 });
  }

  // Step 4: the ground's linear gradient, its right stop selected
  if (wanted(`${dir}/tuto1-degrade.webp`)) {
    const page = await open(1372, 816, 2744, lang);
    await tutorialLayers(page, lang, 4);
    await page.mouse.click(...view(500, 950));
    const panel = inspector(page).locator('.panel').first();
    await inspector(page).locator('.swatch').first().click();
    await panel.getByLabel(`${say(lang, 'Stop')} 100%`).click();
    const at = await panel.boundingBox();
    await capture(page, `${dir}/tuto1-degrade.webp`, { x: at.x - 285, y: at.y - 16, width: 634, height: 476 });
  }

  // Step 5: the title under the sun, the inspector's Geometry and Text sections
  if (wanted(`${dir}/tuto1-texte.webp`)) {
    const page = await open(1372, 816, 2744, lang);
    await tutorialLayers(page, lang);
    // the inspector scrolled so that Geometry lines up with the top of the crop, just above the sun
    const top = view(0, 126.6)[1] - 18;
    await inspector(page).getByText(say(lang, 'Geometry'), { exact: true }).evaluate((e, y) => {
      let box = e.parentElement;
      while (box && !(box.scrollHeight > box.clientHeight && getComputedStyle(box).overflowY !== 'visible')) box = box.parentElement;
      box.scrollTop += e.getBoundingClientRect().top - y;
      document.activeElement.blur(); // no focus ring on the Size field
    }, top + 14);
    await page.mouse.move(1000, 800);
    await capture(page, `${dir}/tuto1-texte.webp`, { x: 1372 - 784, y: top, width: 784, height: 450 });
  }

  /** Step 6: sun and title centered (⌥H), grouped, renamed Motif, shadow on. */
  async function grouped(page) {
    const title = await tutorialLayers(page, lang);
    await page.getByText(say(lang, 'Oval') + ' 1', { exact: true }).click();
    await page.getByText(title, { exact: true }).first().click({ modifiers: ['Meta'] });
    await page.keyboard.press('Alt+KeyH');
    await page.keyboard.press('Meta+KeyG');
    await inspector(page).getByLabel(say(lang, 'Name'), { exact: true }).fill('Motif');
    await page.keyboard.press('Enter');
    await inspector(page).getByLabel(say(lang, 'Shadow'), { exact: true }).first().click();
  }

  // Step 6: the group, unfolded in the navigator
  if (wanted(`${dir}/tuto1-groupe.webp`)) {
    const page = await open(1372, 683, 1568, lang);
    await grouped(page);
    await page.locator('button.disclosure[aria-label="Motif"]').click();
    await page.mouse.move(700, 670);
    await capture(page, `${dir}/tuto1-groupe.webp`);
  }

  // Step 8: the Export dialog (2×), and the PNG it exports (the browser downloads it) as the finished banner
  if (wanted(`${dir}/tuto1-export.webp`, `${dir}/tuto1-resultat.webp`)) {
    const page = await open(1372, 816, 2744, lang);
    await grouped(page);
    await page.mouse.click(700, 790); // nothing selected: every artboard is exported
    await page.keyboard.press('Meta+KeyE');
    const dialog = page.locator('dialog[open]');
    await dialog.getByText(say(lang, 'Artboards'), { exact: true }).click();
    await dialog.getByText('PNG', { exact: true }).click();
    await dialog.getByText('2×', { exact: true }).click();
    await page.mouse.move(5, 5);
    await capture(page, `${dir}/tuto1-export.webp`, await dialog.boundingBox(), true);
    const download = page.waitForEvent('download');
    await dialog.getByRole('button', { name: say(lang, 'Export'), exact: true }).click();
    const png = readFileSync(await (await download).path());
    await writeWebP(page, `${dir}/tuto1-resultat.webp`, png, 1456);
    await page.context().close();
  }
}

await browser.close();
