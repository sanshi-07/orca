# orca-video MCP server

`orca-video-mcp` exposes the HyperFrames/video tools over stdio MCP:

| Tool | Purpose |
|---|---|
| `hf_media` | TTS, images, BGM, probe, import |
| `hf_verify` | Read-only lint / check / frames |
| `hf_draft` | Verified composition draft lifecycle |
| `hf_render` | Render `composition/index.html` to MP4 |
| `hf_preview` | Studio preview lifecycle and selection |
| `orca_projects` | List, inspect, create episode projects |

Every tool also accepts `projectDir` (optional). Without it the server uses its
own working directory.

## Run

```bash
# From an episode workspace
orca-video-mcp

# Or point a client at the built pack directly
node out/agents/video-mcp/mcp.mjs
```

It speaks JSON-RPC 2.0 over stdin/stdout. stdout carries protocol lines only;
diagnostics go to stderr.

## Orca

Settings → MCP servers → add a stdio server:

```json
{
  "command": "node",
  "args": ["D:/path/to/orca/out/agents/video-mcp/mcp.mjs"]
}
```

A bot created in a folder workspace gets the episode directory as its cwd, so
`projectDir` can usually be omitted. For calls from another directory, pass an
absolute `projectDir`.

## Projects CLI

`projects create` keeps the same flags as the old orca-agent entry:

```bash
node out/agents/video-mcp/mcp.mjs projects create --id <episode> --theme <title> \
  [--duration <seconds>] [--account <name|dir>] [--json]
```

## Smoke test

```bash
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"smoke","version":"0"}}}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  | orca-video-mcp
```

Expected: two JSON lines (`initialize` result, then six tools).

## Notes

- `hf_media` TTS uses free Edge TTS by default and needs no configuration; `image` and
  `music` need media configuration (`~/.orca-agent/config.json`). `probe` and `hf_verify`
  work without it.
- `hf_render` writes under `renders/` and can run for minutes; MCP has no
  server-side timeout.
- Tool failures are returned as `isError: true` results, not protocol errors.
- Unknown tools return JSON-RPC `-32602`.
