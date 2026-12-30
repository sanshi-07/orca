import type { WorkspaceSourceLinkedItem as MobileLinkedWorkItem } from '../../../../src/shared/new-workspace/workspace-source'
import type { WorkspaceCreateTaskItem } from '../creation/workspace-create-params'

/** The composer's linked issue or PR, as the host's task-workspace source. */
export function toTaskItem(
  item: MobileLinkedWorkItem,
  targetRepoId: string
): WorkspaceCreateTaskItem {
  if (item.provider === 'github') {
    return {
      provider: 'github',
      source: {
        type: item.type === 'pr' ? 'pr' : 'issue',
        repoId: item.repoId ?? targetRepoId,
        number: item.number,
        title: item.title,
        url: item.url
      }
    }
  }
  if (item.provider === 'gitlab') {
    return {
      provider: 'gitlab',
      source: {
        type: item.type === 'mr' ? 'mr' : 'issue',
        projectRef: item.projectRef,
        repoId: item.repoId ?? targetRepoId,
        number: item.number,
        title: item.title,
        url: item.url
      }
    }
  }
  throw new Error(`Unsupported workspace source provider: ${item.provider}`)
}
