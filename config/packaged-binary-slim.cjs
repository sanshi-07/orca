const { existsSync, lstatSync, readdirSync, rmSync } = require('node:fs')
const { join } = require('node:path')

const KEPT_ELECTRON_LOCALES = new Set(['en-US.pak', 'zh-CN.pak'])
const DEBUG_SYMBOL_RE = /\.pdb$/i

function removePath(targetPath) {
  const stats = lstatSync(targetPath)
  if (stats.isSymbolicLink()) {
    return 0
  }
  rmSync(targetPath, { recursive: stats.isDirectory(), force: true })
  return stats.isDirectory() ? 0 : stats.size
}

function pruneElectronLocales(appOutDir) {
  const localesDir = join(appOutDir, 'locales')
  if (!existsSync(localesDir)) {
    return { files: 0, bytes: 0 }
  }
  let files = 0
  let bytes = 0
  for (const entry of readdirSync(localesDir)) {
    if (!entry.toLowerCase().endsWith('.pak') || KEPT_ELECTRON_LOCALES.has(entry)) {
      continue
    }
    bytes += removePath(join(localesDir, entry))
    files += 1
  }
  return { files, bytes }
}

function pruneForeignArchRipgrep(resourcesDir, platform, arch) {
  if (platform !== 'win32') {
    return { dirs: 0, bytes: 0 }
  }
  const archSuffix = arch === 'arm64' ? 'arm64' : arch === 'x64' ? 'x64' : null
  const ripgrepDir = join(resourcesDir, 'ripgrep')
  if (!archSuffix || !existsSync(ripgrepDir)) {
    return { dirs: 0, bytes: 0 }
  }
  let dirs = 0
  let bytes = 0
  for (const entry of readdirSync(ripgrepDir)) {
    if (!/^(linux|darwin|win32)-(x64|arm64)$/.test(entry) || entry.endsWith(`-${archSuffix}`)) {
      continue
    }
    bytes += directorySize(join(ripgrepDir, entry))
    rmSync(join(ripgrepDir, entry), { recursive: true, force: true })
    dirs += 1
  }
  return { dirs, bytes }
}

function pruneDebugSymbols(rootDir) {
  let files = 0
  let bytes = 0
  const stack = [rootDir]
  while (stack.length > 0) {
    const current = stack.pop()
    for (const entry of readdirSync(current)) {
      const entryPath = join(current, entry)
      const stats = lstatSync(entryPath)
      if (stats.isSymbolicLink()) {
        continue
      }
      if (stats.isDirectory()) {
        stack.push(entryPath)
      } else if (DEBUG_SYMBOL_RE.test(entry)) {
        bytes += stats.size
        rmSync(entryPath, { force: true })
        files += 1
      }
    }
  }
  return { files, bytes }
}

function directorySize(rootDir) {
  let bytes = 0
  const stack = [rootDir]
  while (stack.length > 0) {
    const current = stack.pop()
    const stats = lstatSync(current)
    if (stats.isSymbolicLink()) {
      continue
    }
    if (stats.isDirectory()) {
      for (const entry of readdirSync(current)) {
        stack.push(join(current, entry))
      }
    } else {
      bytes += stats.size
    }
  }
  return bytes
}

function toMegabytes(bytes) {
  return (bytes / 1048576).toFixed(1)
}

function prunePackagedBinarySlim({ appOutDir, resourcesDir, platform, arch }) {
  const locales = pruneElectronLocales(appOutDir)
  const ripgrep = pruneForeignArchRipgrep(resourcesDir, platform, arch)
  const debugSymbols = pruneDebugSymbols(appOutDir)
  console.log(
    `[packaged-binary-slim] locales: -${locales.files} files (-${toMegabytes(locales.bytes)}MB), ` +
      `ripgrep: -${ripgrep.dirs} dirs (-${toMegabytes(ripgrep.bytes)}MB), ` +
      `pdb: -${debugSymbols.files} files (-${toMegabytes(debugSymbols.bytes)}MB)`
  )
  return { locales, ripgrep, debugSymbols }
}

module.exports = {
  KEPT_ELECTRON_LOCALES,
  pruneElectronLocales,
  pruneForeignArchRipgrep,
  pruneDebugSymbols,
  prunePackagedBinarySlim
}
