# Drive Plume from an AI agent

Ask an AI assistant (Claude, Cursor, Copilot…) to work with you in Plume: describe the drawing, check an alignment,
add shapes, change colors, align, group, export. The assistant sees the document open in the window, as you see it,
and its changes show up live.

Each of its changes undoes like yours, with **Edit › Undo** (⌘Z). It leaves locked layers alone, and waits until you
have finished typing a text or editing points. This feature only exists in the desktop app (macOS, Windows, Linux),
not in the web version.

It relies on MCP (Model Context Protocol), the standard for plugging tools into an AI assistant.

## In short

1. In Plume, menu **Plume › Turn On MCP Server**.
2. In your assistant, add Plume as an MCP server (see below for yours).
3. Ask it, for example: “Describe the document open in Plume.”

## 1. Turn on the server in Plume

To start: menu **Plume › Turn On MCP Server**. An **MCP** label shows next to the “Navigator” title: as long as it is
there, an assistant can read and edit the open document.

To stop: menu **Plume › Turn Off MCP Server**.
Plume remembers your choice the next time it starts.

## 2. Add Plume to your AI assistant

Your assistant needs to know where Plume is on your computer. It starts it itself, without a window, with the
`--mcp` option.

### Where Plume is

| You installed Plume… | Path to give |
|---|---|
| on macOS | `/Applications/Plume.app/Contents/MacOS/plume` |
| on Windows, with the `.exe` installer | `C:\Users\YOU\AppData\Local\Plume\plume.exe` |
| on Windows, with the `.msi` installer | `C:\Program Files\Plume\plume.exe` |
| on Windows, with Scoop | `C:\Users\YOU\scoop\apps\plume-editor\current\plume.exe` |
| on Linux, with APT, DNF or AUR | `plume` |
| on Linux, with Snap | `plume-editor.plume` |

Replace `YOU` with your Windows user name.

The examples below use the macOS path: replace it with yours.

### Claude Code

In a terminal:

```sh
claude mcp add --scope user plume -- /Applications/Plume.app/Contents/MacOS/plume --mcp
```

`--scope user` makes Plume available in all your projects. Without it, Plume is only available in the folder where
you typed the command.

### Claude Desktop

1. Open **Claude › Settings… › Developer**, then click **Edit Config**.
2. In the `claude_desktop_config.json` file that opens, paste:

   ```json
   {
     "mcpServers": {
       "plume": {
         "command": "/Applications/Plume.app/Contents/MacOS/plume",
         "args": ["--mcp"]
       }
     }
   }
   ```

3. Save, then **quit** Claude Desktop **completely** (menu Claude › Quit, not just the window) and open it again.

If the file already holds other servers, only add the `"plume": { … }` block next to them, in `mcpServers`,
separated by a comma.

### Cursor

Open `~/.cursor/mcp.json` (create it if it does not exist) and paste the same block as for Claude Desktop.

### VS Code (GitHub Copilot)

Open the command palette, choose **MCP: Open User Configuration**, and paste:

```json
{
  "servers": {
    "plume": {
      "type": "stdio",
      "command": "/Applications/Plume.app/Contents/MacOS/plume",
      "args": ["--mcp"]
    }
  }
}
```

Note: VS Code uses `servers` where the others write `mcpServers`, and needs the `"type": "stdio"` line.

### Other assistants

- **Windsurf**: in the Cascade panel, MCP menu › **Open MCP config file**, then paste the same block as for
  Claude Desktop.
- **Zed**: in `settings.json`, the same block but named `context_servers` instead of `mcpServers`.
- **Codex CLI**: in a terminal,
  `codex mcp add plume -- /Applications/Plume.app/Contents/MacOS/plume --mcp`.

### Check that it works

Restart your assistant, then ask it: “Which Plume tools do you have?”. It should name, among others,
`get_document`, `screenshot`, `add_svg` and `update_layers`. In Claude Code, the `claude mcp list` command shows
`plume … ✔ Connected`.

If the assistant was started **before** you turned on the server in Plume, it does not see its tools yet:
restart it (in Claude Code, type `/mcp` and reconnect Plume).

## 3. Ask

Plume must be open, with the server on. A few ideas:

- “Describe the document open in Plume.”
- “Take a screenshot of the selection and tell me whether the text is centered.”
- “Give me the logo's SVG so I can put it in my web page.”
- “Add a yellow star at the top right of the artboard.”
- “Make all the titles navy blue and align them left.”
- “Suggest a palette with more contrast and apply it.”
- “Export the artboard as PNG @2x to the project's `img` folder.”

The assistant first reads the list of layers, then acts and checks the result with a screenshot. To draw, it writes
SVG that Plume turns into editable layers. If you don't like the result: ⌘Z, or ask it to undo.

## Is it safe?

- **Nothing is open without you**: the server only runs if you turn it on, and the MCP label shows it.
- **Everything stays on your computer**: the connection between the assistant and Plume never leaves your machine.
- **Nobody else can connect to it**: each connection must give a secret code, drawn at random and saved in a file
  only you can read. You have nothing to copy.
- **The assistant only sees the open document**: it cannot browse your files through Plume. It only saves to the
  `.plm` file you have already saved; an export is sent back to it, or goes through a save dialog where you choose
  the location.
- **You stay in control**: everything it changes undoes with ⌘Z; lock a layer so it leaves it alone.

The document is, however, sent to the assistant, like anything you show it: don't turn on the server for a
confidential document if your assistant runs online.

## Troubleshooting

**The assistant says Plume is not open** (“Plume is not open, or its MCP server is off”): open Plume, turn on the server, then restart or reconnect the assistant.

**The assistant knows no Plume tool**: it connected before the server was turned on. Restart it, or type `/mcp` in Claude Code.

**The assistant says Plume did not answer** (“did not answer within 30 s”): a dialog is probably waiting for your answer in Plume (save, export). Close it and ask again.

**The assistant says it changed the drawing, but nothing changes in Plume**: it probably wrote the file on disk
instead of going through Plume; the window doesn't see it, and your next save will erase its changes. Ask it to make
the change again with the Plume tools, or forbid it to write these files (see
[below](#forbid-the-assistant-to-write-the-files-claude-code)). Also check that only one Plume is open: with two,
the assistant talks to the one that turned on its server last.

**Plume shows “Could not start the MCP server.”**: the message gives the cause, for example a settings folder that cannot be reached.

**Claude Desktop does not show Plume**: check that the configuration file is valid JSON (one comma too many is enough to break everything) and
that Claude Desktop was really quit and opened again. Its logs are in `~/Library/Logs/Claude` (macOS) or
`%APPDATA%\Claude\logs` (Windows).

## Going further

### Windows paths in a JSON file

In a JSON configuration file, double the backslashes, or replace them with forward slashes:

```json
"command": "C:\\Program Files\\Plume\\plume.exe"
"command": "C:/Program Files/Plume/plume.exe"
```

Variables such as `%LOCALAPPDATA%` don't work in these files: write the full path.

### Share the configuration with a team (Claude Code, Cursor)

- Claude Code: `claude mcp add --scope project …` writes the configuration to a `.mcp.json` file at the root of the
  project, to add to the repository. Everyone must approve it the first time.
- Cursor: put the block in `.cursor/mcp.json` at the root of the project.

Plume's path must then be the same for everyone, which is the case on macOS and Linux.

### Forbid the assistant to write the files (Claude Code)

Plume asks the assistant to change the drawing only through its tools, but cannot force it to. In Claude Code, these
rules, in `.claude/settings.json` (the project) or `~/.claude/settings.json` (all your projects), forbid it to change
Plume and SVG files:

```json
{
  "permissions": {
    "deny": ["Edit(**/*.plm)", "Write(**/*.plm)", "Edit(**/*.svg)", "Write(**/*.svg)"]
  }
}
```

They don't cover terminal commands (a script can still write a file): let Claude Code ask for your permission before
each one, as it does by default.

### Where the configuration files are

| Assistant | File |
|---|---|
| Claude Desktop, macOS | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Claude Desktop, Windows | `%APPDATA%\Claude\claude_desktop_config.json` |
| Cursor | `~/.cursor/mcp.json`, or `.cursor/mcp.json` in a project |
| VS Code | `.vscode/mcp.json` in a project, or the user configuration |
| Zed | `settings.json`, `context_servers` key |
| Codex CLI | `~/.codex/config.toml`, `[mcp_servers.plume]` table with `command` and `args = ["--mcp"]` |

What the assistant can read is detailed in the [MCP reference](../reference/mcp.md).
