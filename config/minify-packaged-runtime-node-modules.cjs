const { existsSync, readFileSync, readdirSync } = require('node:fs')
const { readFile, writeFile } = require('node:fs/promises')
const { availableParallelism } = require('node:os')
const { join, relative, sep } = require('node:path')
const esbuild = require('esbuild')
const { JS_MODULE_FILE_RE } = require('./packaged-runtime-module-references.cjs')
const {
  ORCAD_TEMPLATE_MANIFEST_FILENAME
} = require('../src/shared/remote-runtime/orcad-distribution/orcad-artifacts.ts')

function readProtectedOrcadNodeModulePaths(resourcesDir) {
  const manifestPath = join(resourcesDir, 'orcad-template', ORCAD_TEMPLATE_MANIFEST_FILENAME)
  if (!existsSync(manifestPath)) {
    return new Set()
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const protectedPaths = new Set()
  // Keep any node_modules file that orcad-template can deduplicate against or already references by SHA-256.
  for (const filename of Object.keys(manifest.commonSha256 ?? {})) {
    if (filename.startsWith('node_modules/')) {
      protectedPaths.add(filename)
    }
  }
  for (const sharedRel of Object.values(manifest.packagedCommonPaths ?? {})) {
    if (sharedRel.startsWith('node_modules/')) {
      protectedPaths.add(sharedRel)
    }
  }
  return protectedPaths
}

function walkJsFiles(directory, acc = []) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) {
      continue
    }
    const entryPath = join(directory, entry.name)
    if (entry.isDirectory()) {
      walkJsFiles(entryPath, acc)
    } else if (entry.isFile() && JS_MODULE_FILE_RE.test(entry.name)) {
      acc.push(entryPath)
    }
  }
  return acc
}

/**
 * Minifies unpacked JS modules in `Resources/node_modules` with esbuild (whitespace + syntax only,
 * preserving identifiers for stack traces and reflection), skipping files referenced by orcad-template.
 */
async function minifyPackagedRuntimeNodeModules(resourcesDir) {
  if (process.env.ORCA_LOCAL_BUILD === '1') {
    console.log('[minify-packaged-runtime-node-modules] skipped (ORCA_LOCAL_BUILD=1)')
    return { minifiedFiles: 0, savedBytes: 0 }
  }
  const nodeModulesDir = join(resourcesDir, 'node_modules')
  if (!existsSync(nodeModulesDir)) {
    return { minifiedFiles: 0, savedBytes: 0 }
  }
  const protectedPaths = readProtectedOrcadNodeModulePaths(resourcesDir)
  const files = walkJsFiles(nodeModulesDir).filter(
    (filePath) => !protectedPaths.has(relative(resourcesDir, filePath).split(sep).join('/'))
  )
  let minifiedFiles = 0
  let savedBytes = 0
  let nextFile = 0
  const workers = Math.min(8, Math.max(1, availableParallelism()))

  async function minifyNext() {
    while (nextFile < files.length) {
      const filePath = files[nextFile++]
      const relPath = relative(resourcesDir, filePath).split(sep).join('/')
      const source = await readFile(filePath, 'utf8')
      const sourceBytes = Buffer.byteLength(source, 'utf8')
      let code
      try {
        ;({ code } = await esbuild.transform(source, {
          loader: 'js',
          target: 'node20',
          minifyWhitespace: true,
          minifySyntax: true,
          minifyIdentifiers: false
        }))
      } catch (error) {
        console.warn(
          `[minify-packaged-runtime-node-modules] skipped ${relPath}: ${error instanceof Error ? error.message : String(error)}`
        )
        continue
      }
      const minifiedBytes = Buffer.byteLength(code, 'utf8')
      if (minifiedBytes < sourceBytes) {
        await writeFile(filePath, code, 'utf8')
        minifiedFiles += 1
        savedBytes += sourceBytes - minifiedBytes
      }
    }
  }

  await Promise.all(Array.from({ length: workers }, () => minifyNext()))

  if (minifiedFiles > 0) {
    console.log(
      `[minify-packaged-runtime-node-modules] OK — minified ${minifiedFiles} file(s) (-${(savedBytes / (1024 * 1024)).toFixed(2)} MiB)`
    )
  }
  return { minifiedFiles, savedBytes }
}

module.exports = {
  minifyPackagedRuntimeNodeModules
}
