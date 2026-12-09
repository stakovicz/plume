// `npm run site`: the presentation site, in _site/ (what GitHub Pages serves, see .github/workflows/pages.yml).
// site/index.html (French, the site's root) and site/en/index.html (English, under en/) get the latest release's download links;
// docs/ and CHANGELOG.md become HTML pages in the site/page.html template (docs/en/, the pages translated into English,
// in site/en/page.html); the web editor, already built under BASE_PATH=/plume/app, is copied to app/.
// Every link between pages is relative, so the site works wherever it is served.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { Marked } from 'marked';

const OUT = '_site';
const REPO = 'stakovicz/plume';
const RELEASES = `https://github.com/${REPO}/releases/latest`;
const SITE = 'https://stakovicz.github.io/plume/';
/** Audience measurement (goatcounter.com): no cookie, no personal data, so no consent banner; its dashboard is public.
 *  The script counts a view per page load and the clicks on elements marked `data-goatcounter-click`; it never counts
 *  on localhost. Only the published site carries it: not `npm run dev`, not the desktop app. */
const GOATCOUNTER = 'https://plume-vector.goatcounter.com';
const ANALYTICS = `  <script data-goatcounter="${GOATCOUNTER}/count" async src="https://gc.zgo.at/count.js"></script>\n`;
const DESCRIPTION = 'Éditeur vectoriel simple, léger, libre et gratuit, pour macOS, Windows, Linux et le navigateur. Sans compte, sans abonnement.';

/** The home page in each language: its source, where it goes in _site, and its words that scripts/site.js writes.
 *  The docs are in French; docs/en/ holds a few of them in English (same paths below it). The changelog is French only. */
const HOMES = {
  fr: {
    lang: 'fr', source: 'site/index.html', out: 'index.html', description: DESCRIPTION, screenshot: 'img/editeur.webp', newTab: 'nouvel onglet',
    download: (version, platform, label) => `Télécharger Plume ${version} pour ${platform}, ${label}`, allFiles: 'Voir les fichiers',
    installer: 'Installateur (.exe)',
  },
  en: {
    lang: 'en', source: 'site/en/index.html', out: 'en/index.html', screenshot: 'img/en/editeur.webp', newTab: 'new tab',
    description: 'Simple, lightweight, free and open-source vector editor for macOS, Windows, Linux and the browser. No account, no subscription.',
    download: (version, platform, label) => `Download Plume ${version} for ${platform}, ${label}`, allFiles: 'See the files',
    installer: 'Installer (.exe)',
  },
};

/** schema.org description of the app for search engines (JSON-LD), the release's version and date when known.
 *  `<` escaped so nothing in it can close the <script> element. */
function softwareJSON(release, lang) {
  const home = HOMES[lang];
  const data = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Plume',
    description: home.description,
    url: SITE + home.out.replace(/index\.html$/, ''),
    applicationCategory: 'DesignApplication',
    operatingSystem: 'macOS, Windows, Linux, Web',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    license: 'https://opensource.org/licenses/MIT',
    author: { '@type': 'Person', name: 'Stakovicz', url: `https://github.com/${REPO.split('/')[0]}` },
    inLanguage: lang,
    image: `${SITE}img/icon.svg`,
    screenshot: SITE + home.screenshot,
    softwareHelp: { '@type': 'CreativeWork', url: `${SITE}docs/` },
    releaseNotes: `${SITE}changelog.html`,
    ...(release && { softwareVersion: release.tag_name.replace(/^v/, ''), datePublished: release.published_at.slice(0, 10), downloadUrl: release.html_url }),
  };
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** GitHub's heading anchors (`## Import SVG` → `#import-svg`), so links written for GitHub keep working. */
const slug = (html) => html.replace(/<[^>]+>/g, '').replace(/&#?\w+;/g, '').toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-');
const marked = new Marked({
  renderer: {
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens);
      return `<h${depth} id="${slug(text)}">${text}</h${depth}>\n`;
    },
  },
});

/** Links to Markdown pages point to their HTML (a folder's README.md is its index.html). */
const htmlLinks = (html) => html.replace(/href="([^":#]*?)(README)?\.md(#[^"]*)?"/g, (_, path, readme, hash = '') => `href="${path}${readme ? 'index' : ''}.html${hash}"`);

/** Links to GitHub open in a new tab (the site stays open), except file downloads, which would leave an empty one. */
const githubInNewTab = (html, newTab = HOMES.fr.newTab) => html.replace(/<a ([^>]*?)href="(https:\/\/github\.com\/[^"]*)"([^>]*)>(.*?)<\/a>/gs,
  (a, before, url, after, text) => (url.includes('/releases/download/') ? a
    : `<a ${before}href="${url}"${after} target="_blank" rel="noopener">${text}<span class="visually-hidden"> (${newTab})</span></a>`));

const templates = { fr: readFileSync('site/page.html', 'utf8'), en: readFileSync('site/en/page.html', 'utf8') };
const fill = (s, values) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => {
  if (!(k in values)) throw new Error(`no value for {{${k}}}`);
  return values[k];
});

const escapeAttr = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** A page's summary for search engines, link previews and llms.txt: the paragraph right after its title, as plain
 *  text of ~160 characters ('' when the page starts with something else). */
function summary(markdown) {
  const para = markdown.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)[1] ?? '';
  if (/^[#|!>\-*\d`<]/.test(para)) return '';
  const text = para.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
  return text.length <= 160 ? text : `${text.slice(0, 157).replace(/\s+\S*$/, '')}…`;
}

/** Every page written, for sitemap.xml and llms.txt: path in _site, title, summary, its Markdown. */
const pages = [];

/** A doc page's language (docs/en/… is English) and its twin in the other language, as a path in _site, when there is one. */
const langOf = (out) => (out.startsWith('docs/en/') ? 'en' : 'fr');
function twinOf(out) {
  if (langOf(out) === 'en') return out.replace(/^docs\/en\//, 'docs/');
  const source = out.replace(/^docs\//, 'docs/en/').replace(/index\.html$/, 'README.md').replace(/\.html$/, '.md');
  return out.startsWith('docs/') && existsSync(source) ? out.replace(/^docs\//, 'docs/en/') : null;
}
const urlOf = (out) => SITE + out.replace(/index\.html$/, '');
const LANG_SWITCH = { fr: ['FR', 'Version française'], en: ['EN', 'English version'] };

/** One Markdown file → `out` (relative to _site), in the page template, plus a copy of the Markdown next to it
 *  (`<link rel="alternate">`): plain text that AI assistants read better than HTML. */
function page(source, out, back, about) {
  const html = htmlLinks(marked.parse(readFileSync(source, 'utf8')))
    .replace(/<table>/g, '<div class="table" tabindex="0"><table>').replace(/<\/table>/g, '</table></div>') // see .doc .table
    .replace(/<pre>/g, '<pre tabindex="0">'); // wide code and tables scroll: focusable, the keyboard scrolls them too
  const root = relative(dirname(join(OUT, out)), OUT).replace(/\\/g, '/');
  const prefix = root ? `${root}/` : './';
  const markdown = readFileSync(source, 'utf8'), md = out.replace(/\.html$/, '.md');
  const title = markdown.match(/^# (.+)$/m)?.[1].replace(/[*_`]/g, '') ?? 'Plume'; // plain text: escaped where it goes
  const lang = langOf(out), twin = twinOf(out), other = lang === 'en' ? 'fr' : 'en';
  const description = about ?? (summary(markdown) || HOMES[lang].description);
  pages.push({ path: out, title, description, md, lang, twin });
  // a page and its translation name each other (hreflang, English as the default) and offer a switch to the other
  const alternates = twin ? Object.entries({ [lang]: out, [other]: twin, 'x-default': lang === 'en' ? out : twin })
    .map(([l, o]) => `  <link rel="alternate" hreflang="${l}" href="${urlOf(o)}">\n`).join('') : '';
  const [short, long] = LANG_SWITCH[other];
  const langSwitch = twin ? `      <a class="lang" href="${relative(dirname(out), twin).replace(/\\/g, '/')}" hreflang="${other}" lang="${other}" title="${long}"><span aria-hidden="true">${short}</span><span class="visually-hidden">${long}</span></a>\n` : '';
  mkdirSync(dirname(join(OUT, out)), { recursive: true });
  writeFileSync(join(OUT, md), markdown);
  writeFileSync(join(OUT, out), githubInNewTab(fill(templates[lang], {
    title: escapeAttr(title), root: prefix, source, content: html,
    description: escapeAttr(description), shareTitle: escapeAttr(`${title} — Plume`), url: urlOf(out),
    markdown: md.split('/').pop(), alternates, langSwitch, analytics: ANALYTICS, stats: GOATCOUNTER,
    // the menu says where the reader is: the docs home is the page, a doc page lies in that section
    docsCurrent: out === 'docs/index.html' || out === 'docs/en/index.html' ? ' aria-current="page"' : out.startsWith('docs/') ? ' aria-current="true"' : '',
    back: back ? `<a class="back" href="${prefix}${back.href}">← ${back.text}</a>` : '',
  }), HOMES[lang].newTab));
}

/** The latest release, for the download buttons; null offline or rate-limited (they link to the releases page). */
async function latestRelease() {
  try {
    const headers = process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } catch (e) {
    console.warn(`latest release: ${e.message}; download buttons link to ${RELEASES}`);
    return null;
  }
}

/** Buttons for the assets matching each pattern; one to the releases page when none matches. Their accessible name
 *  says what and for which system (the visible label alone, « Intel », says neither). */
function buttons(release, home, platform, kinds) {
  // each click is an event in GoatCounter, by language and file (`id`, the same in every language): download/en/macos-arm64
  const event = (id) => `download/${home.lang}/${platform.toLowerCase()}-${id}`;
  const items = kinds.flatMap(([label, re, id]) => {
    const asset = release?.assets.find((a) => re.test(a.name));
    const name = home.download(release?.tag_name ?? '', platform, label);
    return asset ? [`<li><a class="button download" href="${asset.browser_download_url}" aria-label="${name}" data-goatcounter-click="${event(id)}">${label}</a></li>`] : [];
  });
  return `<ul>${items.length ? items.join('') : `<li><a class="button download" href="${RELEASES}" data-goatcounter-click="${event('releases')}">${home.allFiles}</a></li>`}</ul>`;
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);

const release = await latestRelease();
for (const [lang, home] of Object.entries(HOMES)) {
  mkdirSync(dirname(join(OUT, home.out)), { recursive: true });
  writeFileSync(join(OUT, home.out), githubInNewTab(fill(readFileSync(home.source, 'utf8'), {
    version: release?.tag_name ?? '',
    jsonld: softwareJSON(release, lang), analytics: ANALYTICS, stats: GOATCOUNTER,
    mac: buttons(release, home, 'macOS', [['Apple Silicon', /aarch64\.dmg$/, 'arm64'], ['Intel', /x64\.dmg$/, 'x64']]),
    windows: buttons(release, home, 'Windows', [[home.installer, /x64-setup\.exe$/, 'exe'], ['MSI', /\.msi$/, 'msi'], ['ARM64 (.exe)', /arm64-setup\.exe$/, 'arm64-exe']]),
    linux: buttons(release, home, 'Linux', [['AppImage', /\.AppImage$/, 'appimage'], ['Debian, Ubuntu (.deb)', /\.deb$/, 'deb'], ['Fedora (.rpm)', /\.rpm$/, 'rpm']]),
  }), home.newTab));
}
cpSync('site/style.css', join(OUT, 'style.css'));
cpSync('site/img', join(OUT, 'img'), { recursive: true });
cpSync('docs/img', join(OUT, 'docs/img'), { recursive: true }); // images of the docs pages
cpSync('site/fonts', join(OUT, 'fonts'), { recursive: true }); // Fira Sans Bold for titles, as in the app (Latin subset, WOFF2)

const docs = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? docs(join(dir, e.name)) : e.name.endsWith('.md') ? [join(dir, e.name)] : []));
for (const source of docs('docs')) {
  const out = source.replace(/README\.md$/, 'index.html').replace(/\.md$/, '.html');
  const home = langOf(out) === 'en' ? 'docs/en/' : 'docs/';
  page(source, out, out === `${home}index.html` ? null : { href: home, text: 'Documentation' });
}
page('CHANGELOG.md', 'changelog.html', { href: '', text: 'Plume' }, 'Les nouveautés et corrections de chaque version de Plume.');

const app = readFileSync('build/index.html', 'utf8');
if (!app.includes('/plume/app/')) throw new Error('build/ is not the web editor for the site: run `npm run site`, which builds it with BASE_PATH=/plume/app');
cpSync('build', join(OUT, 'app'), { recursive: true });
// the web editor counts one view when it opens, nothing while it is used (no page changes for count.js to see)
writeFileSync(join(OUT, 'app/index.html'), app.replace('</head>', `${ANALYTICS}</head>`));
writeFileSync(join(OUT, '.nojekyll'), ''); // serve _app/ as is

// For search engines: every page. ponytail: no robots.txt, a project site can't have one (it lives at the
// domain's root, stakovicz.github.io); submit the sitemap in Search Console instead.
// A page and its translation name each other (hreflang), as their <link rel="alternate"> do.
const homeURL = (home) => SITE + home.out.replace(/index\.html$/, '');
const hreflang = (fr, en) => [['fr', fr], ['en', en], ['x-default', en]]
  .map(([lang, href]) => `\n    <xhtml:link rel="alternate" hreflang="${lang}" href="${href}"/>`).join('');
const homes = hreflang(homeURL(HOMES.fr), homeURL(HOMES.en));
const urls = [...Object.values(HOMES).map((home) => [homeURL(home), homes]), [SITE + 'app/'],
  ...pages.map((p) => [urlOf(p.path), p.twin && (p.lang === 'en' ? hreflang(urlOf(p.twin), urlOf(p.path)) : hreflang(urlOf(p.path), urlOf(p.twin)))])];
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map(([u, more]) => `  <url><loc>${u}</loc>${more ? `${more}\n  ` : ''}</url>`).join('\n')}
</urlset>
`);

// For AI assistants (llmstxt.org): llms.txt, what Plume is and where each doc page is, in Markdown;
// llms-full.txt, the whole documentation in one text.
const sections = [['tutoriels', 'Tutoriels'], ['guides', 'Guides pratiques'], ['reference', 'Référence'], ['explications', 'Explications']];
const entry = (p) => `- [${p.title}](${SITE}${p.md}): ${p.description}`;
writeFileSync(join(OUT, 'llms.txt'), `# Plume

> ${DESCRIPTION}

Plume dessine en vectoriel (formes, plume, crayon, texte, plans de travail), combine les formes, applique dégradés et
effets, ouvre et exporte le SVG, et exporte en PDF, PNG et JPG. Licence MIT. Application de bureau pour macOS, Windows et Linux
(Tauri), version web : ${SITE}app/. Code : https://github.com/${REPO}. Documentation en français.
Présentation en anglais (English home page) : ${homeURL(HOMES.en)} ; quelques pages de la documentation en anglais,
listées plus bas (English).
Plume expose un serveur MCP (stdio : plume --mcp) pour qu'un agent lise et modifie le document ouvert dans la fenêtre :
${SITE}docs/guides/mcp.html (outils : ${SITE}docs/reference/mcp.html ; in English: ${SITE}docs/en/guides/mcp.html).

${sections.map(([dir, name]) => `## ${name}\n\n${pages.filter((p) => p.path.startsWith(`docs/${dir}/`)).map(entry).join('\n')}`).join('\n\n')}

## English

${pages.filter((p) => p.lang === 'en' && p.path !== 'docs/en/index.html').map(entry).join('\n')}

## Optional

${pages.filter((p) => ['docs/index.html', 'docs/en/index.html', 'changelog.html'].includes(p.path)).map(entry).join('\n')}
- [Toute la documentation en un fichier](${SITE}llms-full.txt)
`);
const ordered = [...sections.flatMap(([dir]) => pages.filter((p) => p.path.startsWith(`docs/${dir}/`))), ...pages.filter((p) => p.path === 'changelog.html')];
writeFileSync(join(OUT, 'llms-full.txt'), `# Plume — documentation complète\n\n> ${DESCRIPTION}\n\n` +
  ordered.map((p) => `<!-- ${SITE}${p.path} -->\n\n${readFileSync(join(OUT, p.md), 'utf8').trim()}`).join('\n\n---\n\n') + '\n');

console.log(`site written to ${OUT}/`);
