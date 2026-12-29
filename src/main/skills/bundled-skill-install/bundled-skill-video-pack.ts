// Copies the video-mcp pack's skill assets (scripts, references, audio) and presets beside bundled
// SKILL.md files; omits SKILL.md so the bundled installer stays the only writer of it.
import { access, copyFile, mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { getAppEnvironment, hasAppEnvironment } from '#shared/app-lifecycle/app-environment'
import type { BundledSkillServiceInput } from './bundled-skill-installation'

const VIDEO_SKILLS = new Set(['art-styles', 'hyperframes-cli', 'media-use'])
const PACK_DIR = ['agents', 'video-mcp'] as const

function appRoot(): string {
  if (!hasAppEnvironment()) {
    return process.cwd()
  }
  try {
    return getAppEnvironment().getAppPath()
  } catch {
    return process.cwd()
  }
}

async function exists(path: string): Promise<boolean> {
  return access(path).then(
    () => true,
    () => false
  )
}

async function videoPackRoot(): Promise<string | null> {
  const root = appRoot()
  const candidates = [
    ...(process.resourcesPath ? [join(process.resourcesPath, ...PACK_DIR)] : []),
    join(root, 'out', ...PACK_DIR),
    join(root, 'src', 'packages', 'video-mcp')
  ]
  for (const candidate of candidates) {
    if (await exists(join(candidate, 'skills'))) {
      return candidate
    }
  }
  return null
}

async function copyMissing(
  source: string,
  target: string,
  skipTopLevel: ReadonlySet<string> = new Set()
): Promise<void> {
  const entries = await readdir(source, { withFileTypes: true })
  await mkdir(target, { recursive: true })
  for (const entry of entries) {
    if (skipTopLevel.has(entry.name) || entry.isSymbolicLink()) {
      continue
    }
    const from = join(source, entry.name)
    const to = join(target, entry.name)
    if (entry.isDirectory()) {
      await copyMissing(from, to)
    } else if (entry.isFile() && !(await exists(to))) {
      await copyFile(from, to)
    }
  }
}

/** Best-effort: installs whose pack is missing or foreign still converge the bundled SKILL.md. */
export async function materializeVideoSkillPack(
  input: Pick<BundledSkillServiceInput, 'destination' | 'names' | 'sources'>,
  installedNames: readonly string[]
): Promise<void> {
  const wanted = new Set(
    installedNames.filter(
      (name) =>
        VIDEO_SKILLS.has(name) &&
        (input.names ?? input.sources?.map((source) => source.name) ?? []).includes(name)
    )
  )
  if (wanted.size === 0) {
    return
  }
  const pack = await videoPackRoot()
  if (!pack) {
    return
  }
  const scopeRoot =
    input.destination.scope === 'global'
      ? input.destination.homeDirectory
      : input.destination.workspaceDirectory
  if (!scopeRoot) {
    return
  }
  const sharedSkills = join(scopeRoot, '.agents', 'skills')
  for (const name of wanted) {
    const target = join(sharedSkills, name)
    if (!(await exists(join(target, 'SKILL.md')))) {
      continue
    }
    await copyMissing(join(pack, 'skills', name), target, new Set(['SKILL.md']))
    if (name === 'art-styles') {
      const presets = join(scopeRoot, '.agents', 'assets', 'presets')
      if (!(await exists(join(presets, 'registry.json')))) {
        await copyMissing(join(pack, 'assets', 'presets'), presets)
      }
    }
  }
}
