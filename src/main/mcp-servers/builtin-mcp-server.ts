// The built-in `orca_video` MCP server: runs the bundled HyperFrames video server under Electron's
// Node runtime. Packaged builds ship it under resources/agents; dev runs use the repo's out/agents.
import { createHash } from 'node:crypto'
import { access } from 'node:fs/promises'
import { join } from 'node:path'
import { botToolDetail, type BotToolServer, type BotToolDetails } from '#shared/bot-tools'
import {
  BUILTIN_MCP_SERVER_ID,
  BUILTIN_MCP_SERVER_NAME
} from '#shared/mcp-servers/builtin-mcp-servers'
import { ALL_MCP_SERVER_WORKSPACES, type McpServer } from '#shared/mcp-servers/mcp-servers'
import { getAppEnvironment, hasAppEnvironment } from '#shared/app-lifecycle/app-environment'
import { botToolDetailsOf } from '../bots/tools/bot-tool-details'

const ENTRY_SEGMENTS = ['agents', 'video-mcp', 'mcp.mjs'] as const
const exists = (path: string): Promise<boolean> =>
  access(path).then(
    () => true,
    () => false
  )

function appRoot(): string {
  if (!hasAppEnvironment()) {
    return process.cwd()
  }
  try {
    return getAppEnvironment().getAppPath()
  } catch {
    return process.cwd()
  }
}

// Resolved entry locations are kept per app/resources root: packaged builds never change it, and
// dev keeps retrying until out/agents exists.
const resolvedEntries = new Map<string, string>()

async function videoMcpEntryPath(): Promise<string> {
  const resourcesPath = process.resourcesPath
  const root = appRoot()
  const key = `${resourcesPath ?? ''}\0${root}`
  const cached = resolvedEntries.get(key)
  if (cached) {
    return cached
  }
  const candidates = [
    ...(resourcesPath ? [join(resourcesPath, ...ENTRY_SEGMENTS)] : []),
    join(root, 'out', ...ENTRY_SEGMENTS),
    join(root, 'src', 'packages', 'video-mcp', 'mcp.mjs')
  ]
  for (const candidate of candidates) {
    if (await exists(candidate)) {
      resolvedEntries.set(key, candidate)
      return candidate
    }
  }
  // Not built yet: point at the dev output so a launch fails visibly in the agent's log.
  return join(root, 'out', ...ENTRY_SEGMENTS)
}

export async function builtinMcpServer(): Promise<BotToolServer> {
  return {
    name: BUILTIN_MCP_SERVER_NAME,
    command: process.execPath,
    args: [await videoMcpEntryPath()],
    env: { ELECTRON_RUN_AS_NODE: '1' }
  }
}

export async function builtinMcpServerEntry(): Promise<{
  id: string
  server: BotToolServer
  extras: Record<string, unknown>
}> {
  return {
    id: BUILTIN_MCP_SERVER_ID,
    server: await builtinMcpServer(),
    extras: { id: BUILTIN_MCP_SERVER_ID }
  }
}

export async function builtinMcpServerView(): Promise<McpServer> {
  const server = await builtinMcpServer()
  return {
    id: BUILTIN_MCP_SERVER_ID,
    name: server.name,
    detail: botToolDetail(server),
    transport: 'command',
    remote: false,
    agentsOff: [],
    workspaces: ALL_MCP_SERVER_WORKSPACES,
    sharedProcess: false,
    builtin: true
  }
}

export async function builtinMcpServerDetails(): Promise<{ id: string } & BotToolDetails> {
  const server = await builtinMcpServer()
  const version = createHash('sha256').update(JSON.stringify(server)).digest('hex')
  return { id: BUILTIN_MCP_SERVER_ID, ...botToolDetailsOf('', server, version) }
}
