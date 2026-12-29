// Bundles src/ TypeScript with esbuild into Node-runnable ESM under dist/.
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const distRoot = join(packageRoot, 'dist')
const nextRoot = join(packageRoot, 'dist.next')

const require = createRequire(import.meta.url)
const esbuild = await import(pathToFileURL(require.resolve('esbuild')).href)

// photon-node reads photon_rs_bg.wasm next to its CJS entry; build-video-mcp copies it.
const EXTERNAL_PACKAGES = new Set(['@silvia-odwyer/photon-node'])
const packageName = (specifier) =>
  specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0]
const externalizer = {
  name: 'external-runtime-deps',
  setup(build) {
    build.onResolve({ filter: /.*/ }, (args) => {
      if (args.kind === 'entry-point') return null
      if (
        args.path.startsWith('.') ||
        args.path.startsWith('/') ||
        args.path.startsWith('#') ||
        /^[A-Za-z]:[\\/]/.test(args.path)
      ) {
        return null
      }
      if (EXTERNAL_PACKAGES.has(packageName(args.path))) return { path: args.path, external: true }
      return null
    })
  }
}
const banner = {
  js: 'import { createRequire as __orcaVideoCreateRequire } from "node:module"; const require = __orcaVideoCreateRequire(import.meta.url);'
}
const common = {
  absWorkingDir: packageRoot,
  bundle: true,
  minify: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  legalComments: 'none',
  logLevel: 'warning',
  plugins: [externalizer],
  banner
}

rmSync(distRoot, { recursive: true, force: true })
rmSync(nextRoot, { recursive: true, force: true })
mkdirSync(nextRoot, { recursive: true })
await esbuild.build({
  ...common,
  entryPoints: {
    server: join(packageRoot, 'src', 'orca', 'server.ts'),
    cli: join(packageRoot, 'src', 'orca', 'projects-cli.ts')
  },
  outdir: nextRoot,
  splitting: true,
  chunkNames: 'chunk-[hash]',
  entryNames: '[name]'
})
await esbuild.build({
  ...common,
  entryPoints: [join(packageRoot, 'src', 'orca', 'utils', 'image-resize-worker.ts')],
  outfile: join(nextRoot, 'image-resize-worker.js')
})
for (const file of ['server.js', 'cli.js', 'image-resize-worker.js']) {
  if (!existsSync(join(nextRoot, file))) {
    throw new Error(`video-mcp bundle did not emit ${file}`)
  }
}
rmSync(distRoot, { recursive: true, force: true })
renameSync(nextRoot, distRoot)
console.log(`video-mcp dist bundled at ${distRoot}`)
