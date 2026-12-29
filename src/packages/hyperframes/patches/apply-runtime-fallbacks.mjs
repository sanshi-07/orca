// Keep optional runtime imports inside their fallback guards.
//
// `stripJsCommentsParserSafe` lazily imports esbuild to strip JS comments and
// already falls back to the original source when that fails, but the import sat
// before the try block. The standalone pack does not ship esbuild, so any
// composition with a body <script> hit ERR_MODULE_NOT_FOUND before the
// fallback could run. Move the import inside the try.
//
// Re-run after replacing `dist/` from a new upstream build, before the Studio
// patches:
//
//   node patches/apply-runtime-fallbacks.mjs
//
// Every edit is idempotent; a missing anchor or an unguarded esbuild import
// fails loudly.

import fs from 'node:fs'
import path from 'node:path'

const distDir = path.resolve(import.meta.dirname, '..', 'dist')

const BROKEN_LINES = [
  `  const { transform } = await import("esbuild");`,
  `  try {`,
  `    const result = await transform(source, {`
]
const FIXED_LINES = [
  `  try {`,
  `    const { transform } = await import("esbuild");`,
  `    const result = await transform(source, {`
]

function anchored(text, lines) {
  return text.includes(lines.join(text.includes('\r\n') ? '\r\n' : '\n'))
}

function listJsFiles(directory) {
  const files = []
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...listJsFiles(full))
    } else if (/\.m?js$/.test(entry.name)) {
      files.push(full)
    }
  }
  return files
}

function patchEsbuildImport() {
  const brokenFiles = []
  const fixedFiles = []
  for (const file of listJsFiles(distDir)) {
    const text = fs.readFileSync(file, 'utf8')
    if (anchored(text, BROKEN_LINES)) {
      brokenFiles.push(file)
    }
    if (anchored(text, FIXED_LINES)) {
      fixedFiles.push(file)
    }
  }
  if (brokenFiles.length === 0 && fixedFiles.length === 0) {
    throw new Error(
      '[runtime-fallbacks] stripJsCommentsParserSafe anchor not found; re-derive the patch'
    )
  }
  if (
    brokenFiles.length > 1 ||
    fixedFiles.length > 1 ||
    (brokenFiles.length > 0 && fixedFiles.length > 0)
  ) {
    throw new Error('[runtime-fallbacks] ambiguous esbuild fallback anchors in dist')
  }
  if (fixedFiles.length === 1) {
    return false
  }

  const [file] = brokenFiles
  const text = fs.readFileSync(file, 'utf8')
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  fs.writeFileSync(file, text.replace(BROKEN_LINES.join(eol), FIXED_LINES.join(eol)))
  return true
}

function assertEsbuildImportsGuarded() {
  const pattern = /(?:import\s*\(\s*|require\s*\(\s*|from\s+)["']esbuild["']/
  for (const file of listJsFiles(distDir)) {
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/)
    for (let index = 0; index < lines.length; index += 1) {
      if (!pattern.test(lines[index])) {
        continue
      }
      const previous = lines[index - 1]?.trim()
      if (previous !== 'try {') {
        throw new Error(
          `[runtime-fallbacks] unguarded esbuild import at ${path.relative(distDir, file)}:${index + 1}; ` +
            'move it inside the existing try/catch and update the patch'
        )
      }
    }
  }
}

const patched = patchEsbuildImport()
assertEsbuildImportsGuarded()
console.log(
  `[runtime-fallbacks] ${patched ? 'moved esbuild import inside try/catch' : 'esbuild import already guarded'} -> ${path.relative(process.cwd(), distDir)}`
)
