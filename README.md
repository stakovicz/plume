<p align="center">
  <img src="site/img/icon.svg" width="96" height="96" alt="">
</p>

<h1 align="center">Plume</h1>

<p align="center">
  <strong>A simple, lightweight, free vector editor — that your AI agent can draw in.</strong><br>
  Native app for macOS, Windows and Linux. Also runs in the browser.
</p>

<p align="center">
  <a href="https://stakovicz.github.io/plume/app/"><strong>▶ Try it in your browser</strong></a> ·
  <a href="https://github.com/stakovicz/plume/releases/latest">Download</a> ·
  <a href="https://stakovicz.github.io/plume/">Website</a> ·
  <a href="README.fr.md">Français</a>
</p>

<p align="center">
  <img src="docs/img/demo.webp" width="900" alt="Plume demo: an oval becomes a sun with a radial gradient, moves behind the mountains in the layer list, then a text is placed and rotated.">
</p>

No account, no subscription, no telemetry. Draw, edit your SVGs, export to PDF, SVG, PNG or JPG. MIT licensed.

## Why Plume?

- **Simple.** The tools of a vector editor, without the hundreds of panels, designed to be understood right away.
- **Native and light.** A small Tauri app on macOS, Windows and Linux, and the same editor in a browser tab.
- **SVG in, SVG out.** Opens real-world SVGs (gradients, masks, filters) and exports clean SVG and vector PDF.
- **AI-ready.** A built-in [MCP](https://modelcontextprotocol.io) server lets Claude, Cursor or any MCP client read and edit
  the document open in the window, live, while you watch. Every change is one undo step; locked layers stay untouched.

## Features

- **Drawing**: rectangle (rounded corners), oval, polygon and star, pen, pencil (smoothed into Bézier curves), text, artboards, images.
- **Point editing**: mirrored or independent Bézier handles.
- **Layers**: groups, artboards, hide / lock, rename, drag and drop, stacking order.
- **Align and distribute**, with **smart guides** that snap to the edges and centers of other layers.
- **Boolean operations**: union, subtract, intersect, difference — curves preserved.
- **Outline stroke**: turn a border into a filled shape. **Free distort**: drag a corner for perspective.
- **Style**: fill and border (solid color, linear or radial gradient), centered / inside / outside borders, dashes,
  caps and joins, opacity, blur, shadow, document color palette.
- **Clipboard**: copy, cut, paste, duplicate; paste SVG copied from another app.
- **Files**: `.plm` documents, SVG import, export to vector PDF, SVG, PNG and JPG (1×, 2×, 3×) of the document, artboards or selection.
- **AI agents (MCP)**: layer tree, SVG and PNG snapshots; add shapes, recolor, move, resize, group, combine, align, export, save.
  Off by default, local only, token-protected. See [Drive Plume from an AI agent](docs/guides/mcp.md) (in French).
- **Interface** in English and French.

## Install

| Platform | Command |
|---|---|
| macOS, Linux (Homebrew) | `brew install --cask stakovicz/tap/plume-editor` |
| Windows (winget) | `winget install Stakovicz.Plume` |
| Windows (Scoop) | `scoop bucket add stakovicz https://github.com/stakovicz/scoop-bucket` then `scoop install stakovicz/plume-editor` |
| Linux (Snap) | `sudo snap install plume-editor` |
| Debian, Ubuntu, Fedora | signed APT and DNF repositories: see [Install Plume](docs/guides/installer.md) |

Or grab a `.dmg`, `.exe`, `.deb`, `.rpm` or `.AppImage` from the [releases page](https://github.com/stakovicz/plume/releases).

## Documentation

The [user documentation](docs/README.md) (in French) has tutorials, how-to guides, reference and explanations.
Start with [Your first illustration](docs/tutoriels/01-premiere-illustration.md); all shortcuts are in
[docs/reference/raccourcis.md](docs/reference/raccourcis.md).

## Development

Plume is a Tauri 2 shell around a SvelteKit app (Svelte 5, TypeScript), rendered as SVG. All editor logic is
TypeScript, so the same code runs in the browser; Rust only reads and writes files.

Requirements: Node.js 22+, Rust and the [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/).

```bash
npm install
npm run tauri dev
```

Without Rust, the editor runs in a browser (no native file dialogs: open with a file picker, save and export as downloads):

```bash
npm run dev
```

Then open http://localhost:1420; `/kit` shows the UI component gallery.

| Command | Purpose |
|---|---|
| `npm test` | tests (vitest) |
| `npm run check` | type check |
| `npm run lint` | style rules (colors and sizes only through `src/lib/ui/tokens.css`) |
| `npm run tauri build` | packaged app |

Architecture and code conventions are described in [AGENTS.md](AGENTS.md). Issues and pull requests are welcome.

## File format

A `.plm` document is a zip archive holding `document.json`: `{ "layers": [...], "palette": [...] }`, points written as `[x, y]`.

## License

MIT
