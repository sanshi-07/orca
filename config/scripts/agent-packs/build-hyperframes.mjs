// Builds the standalone HyperFrames CLI pack: vendored bin/dist plus the full runtime dependency closure.
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs'
import { copyFile, link, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import semver from 'semver'

const root = resolve(import.meta.dirname, '../../..')
const source = join(root, 'src', 'packages', 'hyperframes')
const output = join(root, 'out', 'agents', 'hyperframes')
const stamp = join(root, 'out', 'agents', '.hyperframes-build-stamp.json')
const COPY_ENTRIES = ['bin', 'dist', 'README.md']
const INPUT_DIRS = ['bin', 'dist', 'patches']
const INPUT_FILES = ['package.json', 'VENDOR.md', 'README.md']
const COPY_CONCURRENCY = 32
const MINIFY_CONCURRENCY = 8

const PRUNE_DIRS = new Set(['test', 'tests', '__tests__', 'docs', 'doc', 'examples', 'example'])
const PRUNE_SUFFIXES = ['.map', '.d.ts', '.d.mts', '.d.cts', '.tsbuildinfo']
const PRUNE_FILE_NAME = /^(readme|changelog|history)(\.|$)/i

function isPrunedName(name) {
  return (
    PRUNE_DIRS.has(name) ||
    PRUNE_FILE_NAME.test(name) ||
    PRUNE_SUFFIXES.some((suffix) => name.endsWith(suffix))
  )
}

function pruneFilter(relativePath) {
  return !isPrunedName(basename(relativePath))
}

// Only a top-level `src/` directory is pruned, and only when no runtime entry
// (main/module/bin or node/import/require/default exports) points into it.
function manifestUsesSourceDir(manifest) {
  const usesSource = (value) => {
    if (typeof value === 'string') {
      return /(^|\/)src(\/|$)/.test(value.replace(/\\/g, '/'))
    }
    if (Array.isArray(value)) {
      return value.some(usesSource)
    }
    if (value && typeof value === 'object') {
      return Object.entries(value).some(([key, child]) => {
        if (key.startsWith('.') || key === 'node' || key === 'import' || key === 'require' || key === 'default') {
          return usesSource(child)
        }
        return false
      })
    }
    return false
  }
  return usesSource({
    main: manifest.main,
    module: manifest.module,
    bin: manifest.bin,
    exports: manifest.exports
  })
}

async function mapLimit(items, limit, worker) {
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++
      await worker(items[index])
    }
  })
  await Promise.all(workers)
}

function collectFiles(rootDir, filter) {
  const files = []
  const walk = (directory, relativePath) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const childRelative = relativePath ? `${relativePath}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        if (!filter || filter(childRelative)) {
          walk(join(directory, entry.name), childRelative)
        }
      } else if (!filter || filter(childRelative)) {
        files.push(childRelative)
      }
    }
  }
  walk(rootDir, '')
  return files
}

async function copyTree(sourceDir, destDir, { hardlink = false, filter } = {}) {
  const files = collectFiles(sourceDir, filter)
  const directories = new Set([destDir])
  for (const file of files) {
    directories.add(dirname(join(destDir, ...file.split('/'))))
  }
  for (const directory of directories) {
    mkdirSync(directory, { recursive: true })
  }
  await mapLimit(files, COPY_CONCURRENCY, async (file) => {
    const from = join(sourceDir, ...file.split('/'))
    const to = join(destDir, ...file.split('/'))
    if (hardlink) {
      try {
        await link(from, to)
        return
      } catch {
        // Cross-volume or filesystem without hardlinks: fall back to copy.
      }
    }
    await copyFile(from, to)
  })
}

function packagePruneFilter(packageDir) {
  let manifest
  try {
    manifest = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8'))
  } catch {
    return pruneFilter
  }
  const keepSource = manifestUsesSourceDir(manifest)
  return (relativePath) => {
    if (isPrunedName(basename(relativePath))) {
      return false
    }
    return keepSource || relativePath !== 'src'
  }
}

let esbuildPromise
function getEsbuild() {
  esbuildPromise ??= import(
    pathToFileURL(createRequire(join(root, 'package.json')).resolve('esbuild')).href
  )
  return esbuildPromise
}

function manifestArtifactNames(distDir) {
  const manifestPath = join(distDir, 'hyperframe.manifest.json')
  if (!existsSync(manifestPath)) {
    return new Set()
  }
  const artifacts = JSON.parse(readFileSync(manifestPath, 'utf8')).artifacts ?? {}
  return new Set(Object.values(artifacts))
}

async function minifyDistJs(distDir) {
  const esbuild = await getEsbuild()
  // Manifest artifacts are sha256-checked by the runtime loader; minifying them breaks verification.
  const artifacts = manifestArtifactNames(distDir)
  const files = collectFiles(distDir, null).filter(
    (file) => file.endsWith('.js') && !file.startsWith('studio/') && !artifacts.has(file)
  )
  await mapLimit(files, MINIFY_CONCURRENCY, async (file) => {
    const path = join(distDir, ...file.split('/'))
    const code = await readFile(path, 'utf8')
    const result = await esbuild.transform(code, {
      loader: 'js',
      minify: true,
      legalComments: 'none',
      target: 'node22',
      sourcefile: path
    })
    await writeFile(path, result.code)
  })
  return files.length
}

function matchesPlatformList(list, value) {
  if (!Array.isArray(list) || list.length === 0) {
    return true
  }
  const positives = list.filter((entry) => !entry.startsWith('!'))
  const negatives = list.filter((entry) => entry.startsWith('!')).map((entry) => entry.slice(1))
  if (negatives.includes(value)) {
    return false
  }
  return positives.length === 0 || positives.includes(value)
}

function isRuntimePlatformCompatible(manifest) {
  return (
    matchesPlatformList(manifest.os, process.platform) &&
    matchesPlatformList(manifest.cpu, process.arch)
  )
}

function listDependencySpecs(manifest) {
  const peerMeta = manifest.peerDependenciesMeta ?? {}
  const specs = []
  const seen = new Set()
  for (const [name, range] of Object.entries(manifest.dependencies ?? {})) {
    seen.add(name)
    specs.push({ name, range, optional: false, kind: 'dependency' })
  }
  for (const [name, range] of Object.entries(manifest.optionalDependencies ?? {})) {
    if (seen.has(name)) {
      continue
    }
    seen.add(name)
    specs.push({ name, range, optional: true, kind: 'optional dependency' })
  }
  for (const [name, range] of Object.entries(manifest.peerDependencies ?? {})) {
    if (seen.has(name)) {
      continue
    }
    seen.add(name)
    specs.push({
      name,
      range,
      optional: peerMeta[name]?.optional === true,
      kind: 'peer dependency'
    })
  }
  return specs
}

function assertVersionSatisfies(name, range, version, requiredBy) {
  if (!range || !semver.validRange(range)) {
    return
  }
  if (!semver.satisfies(version, range)) {
    throw new Error(`${requiredBy} declares ${name}@${range} but resolved ${version}`)
  }
}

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
    join(import.meta.dirname, 'build-hyperframes.mjs'),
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

function resolvePackageDir(fromDir, name) {
  const req = createRequire(join(fromDir, 'package.json'))
  for (const spec of [name, `${name}/package.json`]) {
    try {
      let dir = dirname(req.resolve(spec))
      while (dir !== dirname(dir)) {
        const manifest = join(dir, 'package.json')
        if (existsSync(manifest)) {
          try {
            if (JSON.parse(readFileSync(manifest, 'utf8')).name === name) {
              return realpathSync(dir)
            }
          } catch {
            // Keep walking to the package root.
          }
        }
        dir = dirname(dir)
      }
    } catch {
      // Exports may hide the entry; fall back to node_modules lookup.
    }
  }
  for (let dir = fromDir; dir !== dirname(dir); dir = dirname(dir)) {
    if (basename(dir) === 'node_modules') {
      continue
    }
    const candidate = join(dir, 'node_modules', ...name.split('/'))
    if (existsSync(candidate)) {
      return realpathSync(candidate)
    }
  }
  return undefined
}

function collectRuntimeClosure(sourcePackage) {
  const packages = new Map()
  const manifests = new Map()
  const readManifest = (dir) => {
    if (!manifests.has(dir)) {
      manifests.set(dir, JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')))
    }
    return manifests.get(dir)
  }
  const queue = []
  const enqueueSpecs = (fromDir, manifest, ownerLabel, ownerEntry) => {
    for (const spec of listDependencySpecs(manifest)) {
      const depDir = resolvePackageDir(fromDir, spec.name)
      if (!depDir) {
        if (spec.optional) {
          continue
        }
        throw new Error(`missing ${spec.kind} ${spec.name} required by ${ownerLabel}`)
      }
      const depManifest = readManifest(depDir)
      if (!isRuntimePlatformCompatible(depManifest)) {
        if (spec.optional) {
          continue
        }
        throw new Error(
          `${spec.kind} ${spec.name}@${depManifest.version ?? '0.0.0'} required by ${ownerLabel} ` +
            `does not support ${process.platform}/${process.arch}`
        )
      }
      assertVersionSatisfies(spec.name, spec.range, depManifest.version ?? '0.0.0', ownerLabel)
      if (ownerEntry) {
        ownerEntry.deps.push({
          name: spec.name,
          key: `${spec.name}@${depDir}`,
          version: depManifest.version ?? '0.0.0'
        })
      }
      queue.push({ name: spec.name, dir: depDir })
    }
  }
  enqueueSpecs(source, sourcePackage, 'hyperframes', undefined)
  while (queue.length > 0) {
    const { name, dir } = queue.shift()
    const key = `${name}@${dir}`
    if (packages.has(key)) {
      continue
    }
    const manifest = readManifest(dir)
    const entry = {
      key,
      name: manifest.name ?? name,
      version: manifest.version ?? '0.0.0',
      dir,
      deps: []
    }
    packages.set(key, entry)
    enqueueSpecs(dir, manifest, `${entry.name}@${entry.version}`, entry)
  }
  return packages
}

function chooseTopLevel(packages, sourcePackage) {
  const directNames = new Set([
    ...Object.keys(sourcePackage.dependencies ?? {}),
    ...Object.keys(sourcePackage.optionalDependencies ?? {}),
    ...Object.keys(sourcePackage.peerDependencies ?? {})
  ])
  const keysByName = new Map()
  const parentCounts = new Map()
  for (const pkg of packages.values()) {
    if (!keysByName.has(pkg.name)) {
      keysByName.set(pkg.name, [])
    }
    keysByName.get(pkg.name).push(pkg.key)
  }
  for (const pkg of packages.values()) {
    for (const dep of pkg.deps) {
      parentCounts.set(dep.key, (parentCounts.get(dep.key) ?? 0) + 1)
    }
  }
  const topLevel = new Map()
  for (const [name, keys] of keysByName) {
    if (keys.length === 1) {
      topLevel.set(name, keys[0])
      continue
    }
    const directKey = keys.find((key) => packages.get(key).name === name && directNames.has(name))
    const chosen =
      directKey ??
      keys.reduce((best, key) =>
        (parentCounts.get(key) ?? 0) > (parentCounts.get(best) ?? 0) ? key : best
      )
    topLevel.set(name, chosen)
  }
  return topLevel
}

async function copyRuntimePackages(packages, topLevel) {
  const copiedTopLevel = new Set()
  const copyPackage = async (key, dest, ancestors) => {
    const pkg = packages.get(key)
    mkdirSync(dirname(dest), { recursive: true })
    await copyTree(pkg.dir, dest, {
      hardlink: true,
      filter: packagePruneFilter(pkg.dir)
    })
    const nextAncestors = new Set(ancestors)
    nextAncestors.add(key)
    for (const dep of pkg.deps) {
      if (topLevel.get(dep.name) === dep.key) {
        continue
      }
      if (nextAncestors.has(dep.key)) {
        continue
      }
      await copyPackage(dep.key, join(dest, 'node_modules', ...dep.name.split('/')), nextAncestors)
    }
  }
  for (const pkg of packages.values()) {
    if (topLevel.get(pkg.name) !== pkg.key) {
      continue
    }
    if (copiedTopLevel.has(pkg.key)) {
      continue
    }
    copiedTopLevel.add(pkg.key)
    await copyPackage(pkg.key, join(output, 'node_modules', ...pkg.name.split('/')), new Set())
  }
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
    console.log(`hyperframes pack up to date at ${output}`)
  } else {
    rmSync(stamp, { force: true })
    rmSync(output, { recursive: true, force: true })
    mkdirSync(output, { recursive: true })

    const sourcePackage = JSON.parse(readFileSync(join(source, 'package.json'), 'utf8'))
    for (const entry of COPY_ENTRIES) {
      const entrySource = join(source, entry)
      if (statSync(entrySource).isDirectory()) {
        await copyTree(entrySource, join(output, entry), { filter: pruneFilter })
      } else {
        await copyFile(entrySource, join(output, entry))
      }
    }

    const packages = collectRuntimeClosure(sourcePackage)
    const topLevel = chooseTopLevel(packages, sourcePackage)
    await copyRuntimePackages(packages, topLevel)
    const minified = await minifyDistJs(join(output, 'dist'))

    writeFileSync(
      join(output, 'package.json'),
      `${JSON.stringify(
        {
          name: sourcePackage.name,
          version: sourcePackage.version,
          private: true,
          type: 'module',
          bin: sourcePackage.bin,
          dependencies: sourcePackage.dependencies
        },
        null,
        2
      )}\n`
    )

    const required = [
      'bin/hyperframes.mjs',
      'dist/cli.js',
      'package.json',
      'node_modules/@hono/node-server/package.json',
      'node_modules/@puppeteer/browsers/package.json',
      'node_modules/open/package.json',
      'node_modules/puppeteer-core/package.json',
      ...Object.keys(sourcePackage.dependencies).map((name) => `node_modules/${name}/package.json`)
    ]
    for (const entry of required) {
      if (!existsSync(join(output, entry))) {
        throw new Error(`hyperframes build did not emit ${entry}`)
      }
    }
    mkdirSync(dirname(stamp), { recursive: true })
    writeFileSync(stamp, JSON.stringify({ inputs, outputs: describeOutputs() }))
    console.log(
      `hyperframes pack built at ${output} (${packages.size} runtime packages, top-level ${topLevel.size}, minified ${minified} dist files)`
    )
  }
}
