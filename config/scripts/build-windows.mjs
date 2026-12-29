#!/usr/bin/env node
// Builds the Windows desktop payload in parallel groups, then packages it with electron-builder.
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { forwardSynchronousChildFailure } from './synchronous-child-process-result.mjs'
import { resolvePnpmCliInvocation } from './tool-invocation/pnpm-cli-invocation.mjs'

if (process.platform !== 'win32') {
  throw new Error('Windows packaging must run on a Windows host.')
}

const repoRoot = resolve(import.meta.dirname, '../..')
const args = process.argv.slice(2)
const local = args.includes('--local')
const directoryOnly = args.includes('--dir')
const forwarded = args.filter((arg) => arg !== '--local' && arg !== '--dir')
const env = { ...process.env }
if (env.ORCA_REUSE_PREPARED_NATIVE_RUNTIME === undefined) {
  // ensure:electron-runtime runs right below and already verified/repaired the host native modules.
  env.ORCA_REUSE_PREPARED_NATIVE_RUNTIME = '1'
}
if (local) {
  env.ORCA_LOCAL_BUILD = '1'
}

function runPnpmScript(script) {
  const { command, prefixArgs, shell } = resolvePnpmCliInvocation()
  const result = spawnSync(command, [...prefixArgs, 'run', script], {
    cwd: repoRoot,
    env,
    shell,
    stdio: 'inherit'
  })
  forwardSynchronousChildFailure(result)
}

runPnpmScript('build:desktop:parallel')
runPnpmScript('ensure:electron-runtime')

const electronBuilderCli = resolve(repoRoot, 'node_modules', 'electron-builder', 'cli.js')
const result = spawnSync(
  process.execPath,
  [
    electronBuilderCli,
    '--config',
    'config/electron-builder.config.cjs',
    '--win',
    ...(directoryOnly ? ['--dir'] : []),
    ...forwarded
  ],
  { cwd: repoRoot, env, stdio: 'inherit' }
)
forwardSynchronousChildFailure(result)
