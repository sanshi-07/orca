const { existsSync, readFileSync, statSync } = require('node:fs')
const { join } = require('node:path')

const REQUIRED_PACKAGES = [
  '@hono/node-server',
  '@puppeteer/browsers',
  'acorn',
  'chromium-bidi',
  'compare-versions',
  'devtools-protocol',
  'hono',
  'ignore',
  'open',
  'postcss',
  'puppeteer-core',
  'undici',
  'ws',
  'yargs',
  'zod'
]

function verifyPackagedHyperframes(resourcesDir) {
  const root = join(resourcesDir, 'agents', 'hyperframes')
  for (const relativePath of ['bin/hyperframes.mjs', 'dist/cli.js', 'package.json']) {
    const filePath = join(root, ...relativePath.split('/'))
    if (!existsSync(filePath) || !statSync(filePath).isFile()) {
      throw new Error(`[verify-packaged-hyperframes] missing ${relativePath} at ${filePath}`)
    }
  }
  let manifest
  try {
    manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  } catch (error) {
    throw new Error(
      `[verify-packaged-hyperframes] invalid package.json: ${error instanceof Error ? error.message : String(error)}`
    )
  }
  if (manifest.name !== 'hyperframes') {
    throw new Error(`[verify-packaged-hyperframes] unexpected package name ${manifest.name}`)
  }
  for (const name of REQUIRED_PACKAGES) {
    const depManifest = join(root, 'node_modules', ...name.split('/'), 'package.json')
    if (!existsSync(depManifest)) {
      throw new Error(
        `[verify-packaged-hyperframes] missing runtime package ${name} at ${depManifest}`
      )
    }
  }
  console.log(
    `[verify-packaged-hyperframes] OK — verified hyperframes CLI and ${REQUIRED_PACKAGES.length} runtime packages`
  )
}

module.exports = { verifyPackagedHyperframes }
