import type { GitLabProjectRef } from '../../../../src/shared/gitlab/gitlab-types'
import {
  buildGitHubWorkspaceSource,
  buildGitLabWorkspaceSource,
  buildWorkspaceSourceSelection,
  getWorkspaceSourceName,
  shouldApplyWorkspaceSourceAutoName
} from '../../../../src/shared/new-workspace/workspace-source'
import { resolveComposerBranchPick as resolveSharedComposerBranchPick } from '../../../../src/shared/new-workspace/composer-branch-selection'
import type {
  MobileComposerCreateSelection,
  SmartNameSelection
} from './mobile-composer-source-types'
import type { WorkspaceSourceLinkedItem as MobileLinkedWorkItem } from '../../../../src/shared/new-workspace/workspace-source'
import type { GitPushTarget as WorkspaceCreateGitPushTarget } from '../../../../src/shared/worktree/types'

export function buildGitHubLinkedWorkItem(item: {
  type: 'issue' | 'pr'
  number: number
  title: string
  url: string
  repoId: string
}): MobileLinkedWorkItem {
  return buildGitHubWorkspaceSource(item)
}

export function buildGitLabLinkedWorkItem(item: {
  type: 'issue' | 'mr'
  projectRef?: GitLabProjectRef
  number: number
  title: string
  url: string
  repoId: string
}): MobileLinkedWorkItem {
  return buildGitLabWorkspaceSource(item)
}

// Auto-names may replace empty, auto-filled or lookup-query text, never a deliberate user name.
export function shouldApplyAutoName(args: {
  currentName: string
  lastAutoName: string
  lookupTextIsQuery?: boolean
}): boolean {
  return shouldApplyWorkspaceSourceAutoName(args)
}

export function resolveWorkItemAutoName(item: {
  type: 'issue' | 'pr' | 'mr'
  number: number
  title: string
  provider: 'github' | 'gitlab'
}): string {
  return getWorkspaceSourceName({ ...item, url: '' }).seedName
}

export function buildSmartNameSelection(args: {
  linkedWorkItem: MobileLinkedWorkItem | null
  baseBranch: string | undefined
}): SmartNameSelection | null {
  return buildWorkspaceSourceSelection(args) as SmartNameSelection | null
}

export function resolveComposerCreateSelection(args: {
  linkedWorkItem: MobileLinkedWorkItem | null
  base: {
    baseBranch?: string
    compareBaseRef?: string
    pushTarget?: WorkspaceCreateGitPushTarget
    branchNameOverride?: string
  }
  branch: { refName: string; localBranchName: string } | null
  reuseEligibleBranch: string | null
  reuseSelectedBranch: boolean
  branchCreateIntent: boolean
  name: string
}): MobileComposerCreateSelection | null {
  const { linkedWorkItem, base, branch, reuseEligibleBranch, reuseSelectedBranch } = args
  if (linkedWorkItem) {
    return {
      kind: 'work-item',
      item: linkedWorkItem,
      baseBranch: base.baseBranch,
      compareBaseRef: base.compareBaseRef,
      pushTarget: base.pushTarget,
      branchNameOverride: base.branchNameOverride
    }
  }
  if (branch && base.baseBranch) {
    return {
      kind: 'branch',
      baseBranch: base.baseBranch,
      refName: branch.refName,
      localBranchName: branch.localBranchName,
      reuse: reuseSelectedBranch && reuseEligibleBranch === branch.localBranchName,
      branchNameOverride: base.branchNameOverride
    }
  }
  const branchName =
    base.branchNameOverride ?? (args.branchCreateIntent ? args.name.trim() : undefined)
  return branchName ? { kind: 'new-branch', branchName } : null
}

export type ComposerBranchPick = {
  base: { baseBranch: string; branchNameOverride?: string }
  reuseEligibleBranch: string | null
  reuseSelectedBranch: boolean
  name?: string
  lastAutoName?: string
}

export function resolveComposerBranchPick(args: {
  refName: string
  localBranchName: string
  currentName: string
  lastAutoName: string
  worktreeBranches: readonly string[]
}): ComposerBranchPick {
  const selection = resolveSharedComposerBranchPick(args)
  return {
    base: {
      baseBranch: selection.baseBranch,
      branchNameOverride: selection.branchNameOverride
    },
    reuseEligibleBranch: selection.reuseEligibleBranch,
    reuseSelectedBranch: selection.defaultReuse,
    ...(selection.name !== undefined && selection.lastAutoName !== undefined
      ? { name: selection.name, lastAutoName: selection.lastAutoName }
      : {})
  }
}
