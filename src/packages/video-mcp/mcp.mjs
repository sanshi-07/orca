#!/usr/bin/env node
/**
 * orca-video MCP entry. Also dispatches `projects create` for bot/CLI callers.
 */
const args = process.argv.slice(2)
if (args[0] === 'projects') {
  const { runCli } = await import('./dist/cli.js')
  process.exitCode = await runCli(args.slice(1))
} else {
  await import('./dist/server.js')
}
