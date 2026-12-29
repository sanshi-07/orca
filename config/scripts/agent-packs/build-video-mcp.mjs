// Builds the standalone orca-video MCP pack: precompiled JS, runtime assets, and node_modules only for packages esbuild cannot bundle.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '../../..')
const source = join(root, 'src', 'packages', 'video-mcp')
const output = join(root, 'out', 'agents', 'video-mcp')
const stamp = join(root, 'out', 'agents', '.video-mcp-build-stamp.json')

// esbuild cannot bundle photon-node: it reads photon_rs_bg.wasm next to its CJS entry.
const RUNTIME_NODE_MODULES = ['@silvia-odwyer/photon-node']
const RUNTIME_PACKAGE_DEPS = ['@silvia-odwyer/photon-node']
const COPY_ENTRIES = [
  'dist',
  'skills',
  'assets',
  'scripts/hfx.mjs',
  'mcp.mjs',
  'cli.mjs'
]
const INPUT_DIRS = ['src', 'skills', 'assets', 'scripts']
const INPUT_FILES = [
  'mcp.mjs',
  'cli.mjs',
  'package.json',
  'tsconfig.json'
]
const REQUIRED_OUTPUTS = [
  'dist/server.js',
  'dist/cli.js',
  'dist/image-resize-worker.js',
  'skills',
  'assets',
  'scripts/hfx.mjs',
  'mcp.mjs',
  'cli.mjs',
  'package.json',
  ...RUNTIME_NODE_MODULES.map((name) => `node_modules/${name}/package.json`)
]

function listFiles(directory, base = directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    return entry.isDirectory()
      ? listFiles(path, base)
      : [relative(base, path).replaceAll('\\', '/')]
  })
}

export function hashBuildInputs() {
  const hash = createHash('sha256')
  for (const file of INPUT_FILES.sort()) {
    hash
      .update(`file:${file}\0`)
      .update(readFileSync(join(source, file)))
      .update('\0')
  }
  for (const dir of INPUT_DIRS) {
    for (const file of listFiles(join(source, dir)).sort()) {
      hash
        .update(`${dir}/${file}\0`)
        .update(readFileSync(join(source, dir, file)))
        .update('\0')
    }
  }
  for (const file of [
    join(import.meta.dirname, 'build-video-mcp.mjs'),
    join(root, 'pnpm-lock.yaml')
  ]) {
    if (existsSync(file)) {
      hash.update(`build:${file}\0`).update(readFileSync(file)).update('\0')
    }
  }
  return hash.digest('hex')
}

/** Size and mtime of every output file, so a deleted or edited output forces a rebuild. */
export function describeOutputs() {
  return listFiles(output)
    .sort()
    .map((file) => {
      const { size, mtimeMs } = statSync(join(output, file))
      return `${file}:${size}:${mtimeMs}`
    })
}

export function isOutputCurrent(inputs) {
  try {
    const saved = JSON.parse(readFileSync(stamp, 'utf8'))
    const outputs = describeOutputs()
    return (
      saved.inputs === inputs &&
      outputs.length > 0 &&
      JSON.stringify(saved.outputs) === JSON.stringify(outputs)
    )
  } catch {
    return false
  }
}

function resolveRuntimePackageDir(name) {
  const direct = join(source, 'node_modules', name)
  if (existsSync(direct)) return realpathSync(direct)
  const require = createRequire(join(source, 'package.json'))
  return dirname(require.resolve(`${name}/package.json`))
}

function isDirectRun() {
  if (!process.argv[1]) {
    return false
  }
  try {
    const current = realpathSync(process.argv[1])
    const self = realpathSync(import.meta.filename)
    return process.platform === 'win32'
      ? current.toLowerCase() === self.toLowerCase()
      : current === self
  } catch {
    return false
  }
}

if (isDirectRun()) {
  const inputs = hashBuildInputs()
  if (isOutputCurrent(inputs)) {
    console.log(`video-mcp agent up to date at ${output}`)
  } else {
    rmSync(stamp, { force: true })
    rmSync(output, { recursive: true, force: true })
    mkdirSync(output, { recursive: true })

    const build = spawnSync(process.execPath, [join(source, 'scripts', 'build-dist.mjs')], {
      cwd: source,
      stdio: 'inherit'
    })
    if (build.error) {
      throw build.error
    }
    if (build.status !== 0) {
      process.exit(build.status ?? 1)
    }

    for (const entry of COPY_ENTRIES) {
      cpSync(join(source, entry), join(output, entry), { recursive: true })
    }

    const sourcePackage = JSON.parse(readFileSync(join(source, 'package.json'), 'utf8'))
    const runtimePackage = {
      name: sourcePackage.name,
      version: sourcePackage.version,
      private: true,
      type: 'module',
      dependencies: Object.fromEntries(
        RUNTIME_PACKAGE_DEPS.map((name) => [name, sourcePackage.dependencies[name]])
      )
    }
    writeFileSync(join(output, 'package.json'), `${JSON.stringify(runtimePackage, null, 2)}\n`)

    for (const name of RUNTIME_NODE_MODULES) {
      const from = resolveRuntimePackageDir(name)
      const to = join(output, 'node_modules', name)
      mkdirSync(dirname(to), { recursive: true })
      cpSync(from, to, { recursive: true })
    }

    for (const entry of REQUIRED_OUTPUTS) {
      if (!existsSync(join(output, entry))) {
        throw new Error(`video-mcp build did not emit ${entry}`)
      }
    }
    mkdirSync(dirname(stamp), { recursive: true })
    writeFileSync(stamp, JSON.stringify({ inputs, outputs: describeOutputs() }))
    console.log(`video-mcp agent built at ${output}`)
  }
}
