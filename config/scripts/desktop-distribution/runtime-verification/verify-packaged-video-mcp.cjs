const { existsSync, readFileSync, statSync } = require('node:fs')
const { join } = require('node:path')

const REQUIRED_FILES = [
  'mcp.mjs',
  'cli.mjs',
  'package.json',
  'dist/server.js',
  'dist/cli.js',
  'dist/image-resize-worker.js',
  'scripts/hfx.mjs',
  'assets/gsap.min.js',
  'skills/README.md',
  'node_modules/@silvia-odwyer/photon-node/package.json',
  'node_modules/@silvia-odwyer/photon-node/photon_rs_bg.wasm'
]

function requireFile(root, relativePath) {
  const filePath = join(root, ...relativePath.split('/'))
  if (!existsSync(filePath) || !statSync(filePath).isFile()) {
    throw new Error(`[verify-packaged-video-mcp] missing ${relativePath} at ${filePath}`)
  }
}

function verifyPackagedVideoMcp(resourcesDir) {
  const root = join(resourcesDir, 'agents', 'video-mcp')
  for (const relativePath of REQUIRED_FILES) {
    requireFile(root, relativePath)
  }
  let manifest
  try {
    manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  } catch (error) {
    throw new Error(
      `[verify-packaged-video-mcp] invalid package.json: ${error instanceof Error ? error.message : String(error)}`
    )
  }
  if (manifest.name !== 'orca-video') {
    throw new Error(`[verify-packaged-video-mcp] unexpected package name ${manifest.name}`)
  }
  console.log(
    '[verify-packaged-video-mcp] OK — verified orca-video MCP entry, assets and photon runtime'
  )
}

module.exports = { verifyPackagedVideoMcp }
