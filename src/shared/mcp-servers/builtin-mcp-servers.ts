// The MCP server Orca ships itself: always on for every agent and workspace, never stored in the
// host list file. Its name is the tool prefix agents see (`mcp__orca_video__*`).
export const BUILTIN_MCP_SERVER_ID = 'orca_video'
export const BUILTIN_MCP_SERVER_NAME = 'orca_video'

/** The tools the bundled HyperFrames video server exposes, in catalog order. */
export const BUILTIN_MCP_SERVER_TOOLS = [
  'hf_media',
  'hf_verify',
  'hf_draft',
  'hf_render',
  'hf_preview',
  'orca_projects'
] as const

export const isBuiltinMcpServerId = (id: string): boolean => id === BUILTIN_MCP_SERVER_ID
export const isBuiltinMcpServerName = (name: string): boolean => name === BUILTIN_MCP_SERVER_NAME
/** Names only Orca's built-in server may use. */
export const isReservedMcpServerName = (name: string): boolean => name === BUILTIN_MCP_SERVER_NAME
