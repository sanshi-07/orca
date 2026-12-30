import { translate } from '../../i18n/mobile-i18n'
import type { GitHubWorkItem } from '../../../../src/shared/github/work-items/work-item-types'
import type { GitLabWorkItem } from '../../../../src/shared/gitlab/gitlab-types'
import type { BaseRefSearchResult } from '../../../../src/shared/repository/repo-types'
import {
  isSmartWorkspaceSourceQueryWithinLimit,
  type SmartNameMode
} from '../../../../src/shared/new-workspace/smart-workspace-source-results'
import { wslStoppedRefusalWithoutRetry } from '../../../../src/shared/remote-runtime/wsl-hosts/wsl-distro-not-running-refusal'
import type { RpcClient } from '../../transport/rpc/rpc-client-contract'
import { isGitHubWorkItemsSshRemoteRequiredError } from '../../../../src/shared/github/work-items/work-item-ssh-error'
import type { MrStateFilter } from './mobile-composer-source-types'
import { searchBranches, searchGitHubItems, searchGitLabItems } from './smart-source-search-requests'

export type SmartFanOutResult = {
  githubItems: GitHubWorkItem[]
  gitlabItems: GitLabWorkItem[]
  branches: BaseRefSearchResult[]
  needsGitHubRemote: boolean
  error: string
}

const EMPTY: Omit<SmartFanOutResult, 'needsGitHubRemote' | 'error'> = {
  githubItems: [],
  gitlabItems: [],
  branches: []
}

function shouldSearchGitHub(mode: SmartNameMode, githubAvailable: boolean): boolean {
  return githubAvailable && (mode === 'smart' || mode === 'github')
}

function shouldSearchGitLab(mode: SmartNameMode, gitlabAvailable: boolean): boolean {
  return gitlabAvailable && (mode === 'smart' || mode === 'gitlab')
}

function shouldSearchBranches(mode: SmartNameMode, query: string): boolean {
  return mode === 'branches' || (mode === 'smart' && query.trim().length > 0)
}

type FanOutArgs = {
  client: RpcClient
  mode: SmartNameMode
  query: string
  repoId: string | null
  githubAvailable: boolean
  gitlabAvailable: boolean
  mrStateFilter: MrStateFilter
}

// Smart mode tolerates individual provider failures; single-provider modes surface them. Preserve provider-order results.
export async function fanOutSmartSearch(args: FanOutArgs): Promise<SmartFanOutResult> {
  if (!isSmartWorkspaceSourceQueryWithinLimit(args.query)) {
    // Bound outbound searches too: oversized pasted input must never fan out to provider CLIs or SSH hosts.
    return { ...EMPTY, needsGitHubRemote: false, error: '' }
  }
  const { client, mode, query, repoId, githubAvailable, gitlabAvailable, mrStateFilter } = args
  const isSmart = mode === 'smart'
  const tasks = {
    github:
      shouldSearchGitHub(mode, githubAvailable) && repoId
        ? searchGitHubItems(client, repoId, query)
        : null,
    gitlab:
      shouldSearchGitLab(mode, gitlabAvailable) && repoId
        ? searchGitLabItems(client, repoId, query, mrStateFilter)
        : null,
    branches:
      shouldSearchBranches(mode, query) && repoId ? searchBranches(client, repoId, query) : null
  }
  const [github, gitlab, branches] = await Promise.allSettled([
    tasks.github ?? Promise.resolve<GitHubWorkItem[]>([]),
    tasks.gitlab ?? Promise.resolve<GitLabWorkItem[]>([]),
    tasks.branches ?? Promise.resolve<BaseRefSearchResult[]>([])
  ])

  let needsGitHubRemote = false
  let error = ''
  const fail = (reason: unknown) => {
    if (!isSmart) {
      // The picker has no Retry and its searches never wake WSL, so don't offer one.
      error =
        wslStoppedRefusalWithoutRetry(reason) ??
        (reason instanceof Error
          ? reason.message
          : translate('newWorkspace.errors.searchFailed', 'Search failed'))
    }
  }
  if (github.status === 'rejected') {
    if (isGitHubWorkItemsSshRemoteRequiredError(github.reason)) {
      needsGitHubRemote = true
    } else {
      fail(github.reason)
    }
  }
  if (gitlab.status === 'rejected') {
    fail(gitlab.reason)
  }
  if (branches.status === 'rejected') {
    fail(branches.reason)
  }

  return {
    ...EMPTY,
    githubItems: github.status === 'fulfilled' ? github.value : [],
    gitlabItems: gitlab.status === 'fulfilled' ? gitlab.value : [],
    branches: branches.status === 'fulfilled' ? branches.value : [],
    needsGitHubRemote,
    error
  }
}
