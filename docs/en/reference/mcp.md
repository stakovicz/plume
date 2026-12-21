# MCP server

The tools Plume offers an AI agent over the MCP protocol. Getting started: [Drive Plume from an AI
agent](../guides/mcp.md).

| Item | Value |
|---|---|
| Transport | stdio: the agent starts `plume --mcp`, which relays to the open window |
| Protocol versions | 2025-06-18 (default), 2025-11-25, 2025-03-26, 2024-11-05 |
| Capabilities | tools (`tools`); no resources or prompts |
| Access | reads and edits the open document; the read tools (and `export`) carry the `readOnlyHint` annotation, `delete_layers` and `save` the `destructiveHint` annotation |
| Timeout | 30 s per request |

## Conventions

- Coordinates in document pixels, x to the right, y down.
- `bounds`: `[x, y, width, height]` of the shape as displayed (rotation included), rounded to a tenth.
- Layer ids are stable from one call to the next (and in the `.plm` file).
- Hidden layers are listed (`hidden: true`) but left out of `get_svg` and `screenshot`.
- An error is a readable answer (`isError: true`), for example an unknown id.
- Each call that changes the document is **one** undo step (Edit › Undo), and nothing changes if part of the request
  is invalid.
- Locked layers (or layers in a locked group) are refused, by name.
- Changes are refused while the user is typing a text, editing points, drawing with the pen, dragging or renaming a
  layer; reading still works.
- The `instructions` ask the agent to change the document only through these tools, never by writing the `.plm` or
  `.svg` file itself: the window would not see it, and the next save would overwrite it. To really prevent it:
  [Forbid the assistant to write the files](../guides/mcp.md#forbid-the-assistant-to-write-the-files-claude-code).

## Tools

### get_document

The open document. No parameters.

| Field | Content |
|---|---|
| `file` | the file's path, or `null` for a document never saved |
| `edited` | unsaved changes |
| `layers` | the top-level layers, bottom to top (see Layer summary) |
| `palette` | document colors, as hex |
| `selection` | ids of the selected layers |

**Layer summary**: `id`, `name`, `kind` (`artboard`, `group`, `rect`, `ellipse`, `polygon`, `path`, `text`,
`image`), `bounds`, and depending on the layer: `fill` (`#RRGGBB`, followed by the opacity when < 100 %, or
`gradient`), `stroke` (color and width), `opacity`, `rotation` (degrees), `sides` and `innerRadius` (polygon), `text`
(content), `hidden`, `locked`, `children` (artboards and groups). No points: see `get_svg`.

```json
{"id":"…","name":"Sun","kind":"ellipse","bounds":[1150,450,380,380],"fill":"#FF6F00"}
```

### get_selection

The selected layers, summarized as in `get_document`; an empty list when nothing is selected. No parameters.

### get_svg

An SVG document of the layers, with their exact geometry and style.

| Parameter | Type | Default |
|---|---|---|
| `ids` | list of ids | the selection, else the whole document |

A single artboard: its frame becomes the `viewBox`. Otherwise, the `viewBox` surrounds the layers.

### screenshot

A PNG image, as displayed.

| Parameter | Type | Default |
|---|---|---|
| `id` | id of an artboard or a layer | the selection, else the whole document |
| `scale` | number from 0.1 to 2 (image pixels per document pixel) | 1 |

The scale is reduced if needed so that the image is no more than 2048 pixels on a side.

## File tools

Plume only writes to disk in the `.plm` file the user already saved, or where they choose in a save dialog.

### export

An SVG, PNG, JPG or PDF file, like File › Export. It is sent back to the agent, which writes it with its own tools:
SVG as text, PNG and JPG as an image, PDF as an embedded resource (`resource`, base64). With `ask: true`, Plume opens
its save dialog instead and answers right away, without waiting for the user's choice.

| Parameter | Type | Default |
|---|---|---|
| `format` | `svg`, `png`, `jpg` or `pdf` | required |
| `ids` | list of ids (an artboard: its frame) | the selection, else the whole document |
| `scale` | PNG and JPG: number from 0.1 to 4 | 1 |
| `ask` | boolean: open Plume's save dialog | `false` |

An image sent back is no more than 2048 pixels on a side; for a larger one, `ask: true`.

### save

Saves the document to its `.plm` file, like File › Save. No parameters. Refused for a document never saved (new, or
opened from an SVG): the agent then asks the user to choose File › Save. Also refused while the user is busy, like
changes.

## Editing tools

### add_svg

Adds shapes written in SVG: each element (`path`, `rect`, `circle`, `ellipse`, `polygon`, `line`, `text`, `g`,
gradients) becomes an editable layer, at the SVG's coordinates, which are the document's. Shapes become paths, as when
importing an SVG file. The new layers are selected and returned.

| Parameter | Type | Default |
|---|---|---|
| `svg` | SVG text, wrapped in `<svg>` (without `width`, `height` or `viewBox`) | required |
| `parent` | id of an artboard or a group | the artboard under each shape, else the top level |

```xml
<svg><circle cx="200" cy="150" r="40" fill="#F5B700"/></svg>
```

### update_layers

Changes layers in a single undo step; only the properties given change.

| Parameter | Type |
|---|---|
| `updates` | list of objects, one per layer, with `id` and the properties below |

| Property | Effect |
|---|---|
| `name` | name in the layer list |
| `x`, `y` | left edge, top edge of the `bounds` |
| `width`, `height` | size of the unrotated frame; the left or top edge stays in place |
| `rotation` | angle in degrees, around the center (neither group nor artboard) |
| `fill`, `stroke` | `#RRGGBB`, `#RRGGBBAA` or `none`; replace a gradient |
| `strokeWidth` | border width; 0: none |
| `opacity` | from 0 to 1 |
| `hidden` | hide or show |
| `text`, `fontSize` | texts: content, size in pixels |
| `cornerRadius` | rectangles and text boxes: radius of the four corners |
| `sides`, `innerRadius` | polygons: number of sides (3 to 64), inner radius (0 to 1; less than 1: star) |

### delete_layers

Deletes layers (a group or an artboard with its content). Parameter: `ids`.

### arrange

Applies a menu command to the given layers, in one undo step, and returns the resulting layers.

| Parameter | Values |
|---|---|
| `op` | `group`, `ungroup`, `union`, `subtract`, `intersect`, `difference`, `align-left`, `align-center`, `align-right`, `align-top`, `align-middle`, `align-bottom`, `distribute-horizontal`, `distribute-vertical`, `bring-forward`, `send-backward`, `bring-to-front`, `send-to-back` |
| `ids` | the layers concerned |

Several layers align on their common bounds, a single one on its artboard. If the command changes nothing (grouping a
single layer, distributing fewer than three layers…), the answer is an error that says why.

### select

Selects layers in the window, to show the user what is meant. Parameter: `ids`; an empty list deselects.

### undo, redo

Undoes or redoes the document's last change, like Edit › Undo and Redo, whether it came from the agent or the user.
No parameters.
