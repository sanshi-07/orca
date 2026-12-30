import { ModalBoundary, OverlayBoundary } from './root-surfaces/app-root-surface-boundaries'
import { LazyBackgroundService } from './LazyBackgroundService'
import { memo, Suspense } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { MarkdownTemplatePicker } from '../components/editor/markdown/documents/MarkdownTemplatePicker'
import RecentTabSwitcher from '../components/tab-bar/recent-switcher/RecentTabSwitcher'
import { SkillFreshnessUpdateDialogHost } from '../components/skills/freshness/SkillFreshnessUpdateDialogHost'
import { McpStaleTerminalsStartupOffer } from '../components/settings/mcp-servers/McpStaleTerminalsStartupOffer'
import { LanguagePackDiscoveryHost } from '../components/languages/LanguagePackDiscoveryHost'
import { PluginInstallTrustDialogHost } from '../components/plugins/dialogs/PluginInstallTrustDialogHost'
import { ZoomOverlay } from './chrome/ZoomOverlay'
import { HistorySwipeIndicator } from './chrome/HistorySwipeIndicator'
import { WindowDropSurfaces } from './WindowDropSurfaces'
import { WslHostSetAsideDialogHost } from '../components/wsl-host-set-aside/WslHostSetAsideDialogHost'
import { SidebarModalHost } from '../components/sidebar/SidebarModalHost'
import { WslMoveDialogHost } from '../components/wsl-move/WslMoveDialog'
import { WslMoveTypingLockDialog } from '../components/wsl-move/WslMoveTypingLockDialog'
import { AgentCliUpdateFailedDialogHost } from '../components/agent-cli-update/AgentCliUpdateFailedDialogHost'
import { AgentHookNotices } from '../components/agent-hooks/AgentHookNotices'
import { OrcaYamlTrustDialogHost } from '../components/sidebar/workspace-creation/hook-trust/OrcaYamlTrustDialogHost'
import { useWindowSupportsStatusBar } from '@/lib/workspace/ownership/window-ownership-client'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useLazyModalMounts } from './root-surfaces/use-lazy-modal-mounts'
import { AppNotificationCards } from './root-surfaces/AppNotificationCards'
import { WorktreeJumpPalette } from '@/components/worktree-jump/worktree-jump-palette-preload'
import { NewWorkspaceComposerSurface } from './root-surfaces/NewWorkspaceComposerSurface'
import { WorktreeJumpPaletteLoading } from './root-surfaces/WorktreeJumpPaletteLoading'
import { useWorkspaceDialogPreloads } from './root-surfaces/use-workspace-dialog-preloads'
import { AiVaultSessionHistoryDialog } from '../components/right-sidebar/ai-vault/session-list/agent-session-history-dialog-preload'
import { usePrefetchAvatarCapability } from '../components/bots/avatars/avatar-generation-capability-store'
import { useLocalAgentCliUpdateCheck } from '../components/agent-cli-update/use-local-agent-cli-update-check'
import type { FloatingWorkspacePanelState } from '../components/floating-terminal/workspace/use-floating-workspace-panel'

import {
  AddProjectFromFolderDialog,
  AddRepoDialog,
  DeleteOldOrcaChatsDialog,
  DeleteWorktreeDialog,
  DiagramViewerModal,
  FloatingTerminalPanel,
  NativeChatAccountUsageDialog,
  NativeChatResumeToasts,
  MoveTabToWorkspaceDialog,
  NodeDistMirrorDialog,
  NonGitFolderDialog,
  PreservedBranchBatchReviewModal,
  ProjectAddedDialog,
  QuickOpen,
  RemoteServerUpdateDialog,
  SshPassphraseDialog,
  StatusBar,
  WorkspaceCleanupDialog,
  WorkspaceCleanupSetupDialog
} from './root-surfaces/app-root-lazy-surfaces'

/** Keep root overlays in stable sibling order; fetch gated chunks only when their surfaces can appear. Memoized so active-workspace App renders skip every root overlay. */
export const AppRootSurfaces = memo(function AppRootSurfaces({
  floatingWorkspace
}: {
  floatingWorkspace: FloatingWorkspacePanelState
}): React.JSX.Element {
  const t = useTranslate()
  const { mountedLazyModalIds, shouldMountAddRepoDialog } = useLazyModalMounts()
  usePrefetchAvatarCapability()
  useLocalAgentCliUpdateCheck()
  const activeView = useAppStoreKey('activeView')
  const activeModal = useAppStoreKey('activeModal')
  const statusBarVisible = useAppStoreKey('statusBarVisible')
  const supportsStatusBar = useWindowSupportsStatusBar()
  const persistedUIReady = useAppStoreKey('persistedUIReady')
  useWorkspaceDialogPreloads(persistedUIReady)
  const hasSshCredentialRequest = useAppStoreKey(
    'sshCredentialQueue',
    (sshCredentialQueue) => sshCredentialQueue.length > 0
  )
  const remoteServerUpdateDialogOpen = useAppStoreKey('remoteServerUpdateDialogOpen')

  return (
    <>
      {floatingWorkspace.shouldMountPanel ? (
        <Suspense fallback={null}>
          <OverlayBoundary
            boundaryId="overlay.floating-workspace"
            resetKey={floatingWorkspace.open}
            title={t('auto.App.1b3024bcd6', 'The floating workspace hit an error.')}
            description={t(
              'auto.App.7cbfbf622f',
              'Retry the floating workspace or close and reopen it.'
            )}
          >
            <FloatingTerminalPanel
              open={floatingWorkspace.open}
              onOpenChange={floatingWorkspace.setOpenWithFocus}
              tourInteractionSnapshot={floatingWorkspace.tourInteractionSnapshotRef.current}
            />
          </OverlayBoundary>
        </Suspense>
      ) : null}
      {statusBarVisible && supportsStatusBar ? (
        <Suspense fallback={<div className="h-6 min-h-[24px] shrink-0 bg-shell-frame" />}>
          <OverlayBoundary
            boundaryId="overlay.status-bar"
            resetKey={activeView}
            title={t('auto.App.2e8ff36f94', 'The status bar hit an error.')}
            description={t('auto.App.8a023cea1f', 'Retry the status bar to remount its controls.')}
          >
            <StatusBar floatingTerminalOpen={floatingWorkspace.open} />
          </OverlayBoundary>
        </Suspense>
      ) : null}
      {activeModal === 'new-workspace-composer' ? (
        <ModalBoundary boundaryId="modal.new-workspace-composer" resetKey>
          <NewWorkspaceComposerSurface />
        </ModalBoundary>
      ) : null}
      <Suspense fallback={null}>
        {shouldMountAddRepoDialog ? (
          <ModalBoundary boundaryId="modal.add-repo" resetKey={activeModal === 'add-repo'}>
            <AddRepoDialog fallback={null} recoveryEnabled={activeModal === 'add-repo'} />
          </ModalBoundary>
        ) : null}
        {/* Settings can add projects without Sidebar; host its handoff dialogs here too. */}
        {activeModal === 'confirm-non-git-folder' ? (
          <ModalBoundary boundaryId="modal.confirm-non-git-folder" resetKey>
            <NonGitFolderDialog />
          </ModalBoundary>
        ) : null}
        {activeModal === 'confirm-add-project-from-folder' ? (
          <ModalBoundary boundaryId="modal.confirm-add-project-from-folder" resetKey>
            <AddProjectFromFolderDialog />
          </ModalBoundary>
        ) : null}
        {activeModal === 'project-added' ? (
          <ModalBoundary boundaryId="modal.project-added" resetKey>
            <ProjectAddedDialog />
          </ModalBoundary>
        ) : null}
        {/* Root hosting prevents chat capture handlers receiving /resume and /usage dialog events. */}
        {activeModal === 'agent-session-history' ? (
          <ModalBoundary boundaryId="modal.agent-session-history" resetKey>
            <AiVaultSessionHistoryDialog />
          </ModalBoundary>
        ) : null}
        {activeModal === 'chat-account-usage' ? (
          <ModalBoundary boundaryId="modal.chat-account-usage" resetKey>
            <NativeChatAccountUsageDialog />
          </ModalBoundary>
        ) : null}
        <ModalBoundary boundaryId="modal.sidebar" resetKey={activeModal}>
          <SidebarModalHost />
        </ModalBoundary>
        {/* Own store, not activeModal: another modal must never evict a running move. */}
        <WslMoveDialogHost />
        <WslHostSetAsideDialogHost />
        {/* Opened by toast, SSH host row and terminal pane. */}
        {activeModal === 'node-dist-mirror' ? (
          <ModalBoundary boundaryId="modal.node-dist-mirror" resetKey>
            <NodeDistMirrorDialog />
          </ModalBoundary>
        ) : null}
        {activeModal === 'move-tab-to-workspace' ? (
          <ModalBoundary boundaryId="modal.move-tab-to-workspace" resetKey>
            <MoveTabToWorkspaceDialog />
          </ModalBoundary>
        ) : null}
        <AgentCliUpdateFailedDialogHost />
        <AgentHookNotices />
        {/* The viewer must outlive the virtualized chat row that opened it. */}
        {activeModal === 'diagram-viewer' ? (
          <ModalBoundary boundaryId="modal.diagram-viewer" resetKey>
            <DiagramViewerModal />
          </ModalBoundary>
        ) : null}
      </Suspense>
      {/* Keep lazy root surfaces under the shared Radix Tooltip provider. */}
      <Suspense fallback={null}>
        {mountedLazyModalIds.has('workspace-cleanup') ? (
          <ModalBoundary
            boundaryId="modal.workspace-cleanup"
            resetKey={activeModal === 'workspace-cleanup'}
          >
            <WorkspaceCleanupDialog />
          </ModalBoundary>
        ) : null}
        {activeModal === 'workspace-cleanup-setup' ? (
          <ModalBoundary boundaryId="modal.workspace-cleanup-setup" resetKey>
            <WorkspaceCleanupSetupDialog />
          </ModalBoundary>
        ) : null}
        {mountedLazyModalIds.has('quick-open') ? (
          <ModalBoundary boundaryId="modal.quick-open" resetKey={activeModal === 'quick-open'}>
            <QuickOpen />
          </ModalBoundary>
        ) : null}
      </Suspense>
      {mountedLazyModalIds.has('worktree-palette') ? (
        <ModalBoundary
          boundaryId="modal.worktree-palette"
          resetKey={activeModal === 'worktree-palette'}
        >
          <Suspense fallback={<WorktreeJumpPaletteLoading />}>
            <WorktreeJumpPalette />
          </Suspense>
        </ModalBoundary>
      ) : null}
      <AppNotificationCards activeView={activeView} />
      <OverlayBoundary boundaryId="overlay.native-chat-resume-on-restart" resetKey={activeView}>
        <LazyBackgroundService
          boundaryId="app.background.native-chat-resume-toasts"
          resetKey={activeView}
        >
          <NativeChatResumeToasts />
        </LazyBackgroundService>
        <McpStaleTerminalsStartupOffer />
      </OverlayBoundary>
      <LanguagePackDiscoveryHost />
      <PluginInstallTrustDialogHost />
      <WslMoveTypingLockDialog />
      <OverlayBoundary boundaryId="overlay.zoom" resetKey={activeView}>
        <ZoomOverlay />
      </OverlayBoundary>
      <OverlayBoundary boundaryId="overlay.history-swipe" resetKey>
        <HistorySwipeIndicator />
      </OverlayBoundary>
      <OverlayBoundary boundaryId="overlay.window-drop-highlight" resetKey>
        <WindowDropSurfaces />
      </OverlayBoundary>
      <Suspense fallback={null}>
        {activeModal === 'delete-old-orca-chats' ? (
          <ModalBoundary boundaryId="modal.delete-old-orca-chats" resetKey>
            <DeleteOldOrcaChatsDialog />
          </ModalBoundary>
        ) : null}
        {activeModal === 'delete-worktree' ? (
          <ModalBoundary boundaryId="modal.delete-worktree" resetKey>
            <DeleteWorktreeDialog />
          </ModalBoundary>
        ) : null}
        {activeModal === 'preserved-branch-review' ? (
          <ModalBoundary boundaryId="modal.preserved-branch-review" resetKey>
            <PreservedBranchBatchReviewModal />
          </ModalBoundary>
        ) : null}
        <OrcaYamlTrustDialogHost />
      </Suspense>
      {hasSshCredentialRequest ? (
        <Suspense fallback={null}>
          <ModalBoundary boundaryId="modal.ssh-passphrase" resetKey={activeModal}>
            <SshPassphraseDialog />
          </ModalBoundary>
        </Suspense>
      ) : null}
      <ModalBoundary boundaryId="modal.markdown-template-picker" resetKey={activeModal}>
        <MarkdownTemplatePicker />
      </ModalBoundary>
      <OverlayBoundary boundaryId="overlay.recent-tab-switcher" resetKey={activeView}>
        <RecentTabSwitcher />
      </OverlayBoundary>
      {/* Its live terminal requires the link-routing preference context. */}
      <OverlayBoundary boundaryId="overlay.skill-freshness-update-dialog">
        <SkillFreshnessUpdateDialogHost />
      </OverlayBoundary>
      {remoteServerUpdateDialogOpen && (
        <Suspense fallback={null}>
          <OverlayBoundary boundaryId="overlay.remote-server-update-dialog">
            <RemoteServerUpdateDialog />
          </OverlayBoundary>
        </Suspense>
      )}
    </>
  )
})
