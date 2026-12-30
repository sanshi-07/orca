import { isPairedWebClientWindow } from '@/app-shell/chrome/desktop-window-chrome'
import {
  effectiveAgentCliUpdateMode,
  agentCliPolicy,
  isAgentCliAutoUpdateByDefault,
  pendingAgentCliAutoUpdateDefault
} from '../../../../shared/updater/agent-cli-update-mode'
import type { AppState } from '@/store/types'
import { Suspense, useEffect, useState, type JSX } from 'react'
import type { TopLevelView } from '../../../../shared/ui-chrome/ui-chrome-types'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import { CodexSharedSettingsNoticeCard } from '../../components/terminal-pane/provider-notices/codex-settings/CodexSharedSettingsNoticeCard'
import { AppRailIntroHost } from '../../components/app-rail/intro/AppRailIntroHost'
import { SidebarSectionsIntroHost } from '../../components/sidebar/sections-intro/SidebarSectionsIntroHost'
import { UnifiedSidebarIntroHost } from '../../components/sidebar/unified-intro/UnifiedSidebarIntroHost'
import { useMediaQuery } from '@/hooks/use-media-query'
import { NotificationCardStack } from '../../components/notifications/NotificationCardStack'
import { WorkspaceCleanupRunCard } from '../../components/workspace-cleanup/removal/run/WorkspaceCleanupRunCard'
import { isMainWindow } from '@/lib/workspace/ownership/window-ownership-client'
import { OverlayBoundary } from './app-root-surface-boundaries'
import { useAppStoreFieldsWhen, useAppStoreKey } from '@/store/use-app-store-keys'

const AgentCliUpdateCard = lazy(() =>
  import('../../components/agent-cli-update/AgentCliUpdateCard').then((module) => ({
    default: module.AgentCliUpdateCard
  }))
)

const AgentCliAutoUpdateCard = lazy(() =>
  import('../../components/agent-cli-update/AgentCliAutoUpdateCard').then((module) => ({
    default: module.AgentCliAutoUpdateCard
  }))
)

const UnexpectedSignoutCard = lazy(() =>
  import('../../components/unexpected-signout/UnexpectedSignoutCard').then((module) => ({
    default: module.UnexpectedSignoutCard
  }))
)

// Same pause as the CLI check, so the card stays out of launch.
const AUTO_UPDATE_CARD_DELAY_MS = 15_000

function agentCliUpdatesOffered({
  agentCliUpdates,
  settings,
  orcaProfileAuthStatus
}: Pick<AppState, 'agentCliUpdates' | 'settings' | 'orcaProfileAuthStatus'>) {
  if (!agentCliUpdates.size) {
    return false
  }
  const mode = effectiveAgentCliUpdateMode(settings, agentCliPolicy(orcaProfileAuthStatus))
  return !(mode === 'off' && agentCliUpdates.size === 1 && agentCliUpdates.has(''))
}

function agentCliUpdateRunning({ agentCliUpdates }: Pick<AppState, 'agentCliUpdates'>) {
  return Array.from(agentCliUpdates.values()).some((host) => Object.keys(host.runs).length > 0)
}

/** Whether the default-on card is due, and whether it has had its pause. */
function useAgentCliAutoUpdateCard() {
  const available = isMainWindow() && !isPairedWebClientWindow() && !!window.api?.agentCliAutoUpdate
  const firstDay = useAppStoreKey(
    'settings',
    (settings) => available && pendingAgentCliAutoUpdateDefault(settings) !== undefined
  )
  useEffect(() => {
    if (firstDay) {
      void window.api.agentCliAutoUpdate.evaluate()
    }
  }, [firstDay])

  const [answered, setAnswered] = useState(false)
  const due = useAppStoreFieldsWhen(
    available && !answered,
    ['settings', 'orcaProfileAuthStatus'],
    (s) =>
      isAgentCliAutoUpdateByDefault(s.settings) &&
      agentCliPolicy(s.orcaProfileAuthStatus) === 'member',
    false
  )
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!due) {
      return
    }
    const timer = window.setTimeout(() => setReady(true), AUTO_UPDATE_CARD_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [due])
  return { due, ready, close: () => setAnswered(true) }
}

/** The bottom-right notification stack and every card that shares it. */
export function AppNotificationCards({
  activeView
}: {
  activeView: TopLevelView
}): JSX.Element {
  const mainWindow = isMainWindow()
  const autoUpdate = useAgentCliAutoUpdateCard()
  const statusBarVisible = useAppStoreKey('statusBarVisible')
  // Keep the lazy card chunk unloaded until the main window has CLI update state.
  const mountCliCard = useAppStoreFieldsWhen(
    mainWindow && !statusBarVisible,
    ['agentCliUpdates', 'settings', 'orcaProfileAuthStatus'],
    (s) =>
      agentCliUpdatesOffered(s) &&
      // The announcement replaces an offer, but never hides an update in progress.
      (!autoUpdate.due || agentCliUpdateRunning(s)),
    false
  )

  const compact = useMediaQuery('(max-width: 48rem), (max-height: 30rem)')
  const stackIntro = useAppStoreKey('appRailIntroStage', (stage) => compact && stage === 'intro')
  const intro = mainWindow ? (
    <OverlayBoundary boundaryId="overlay.app-rail-intro" resetKey={activeView}>
      <AppRailIntroHost stacked={stackIntro} />
    </OverlayBoundary>
  ) : null

  return (
    <>
      {!stackIntro ? intro : null}
      {mainWindow ? (
        <OverlayBoundary boundaryId="overlay.sidebar-sections-intro" resetKey={activeView}>
          <SidebarSectionsIntroHost />
        </OverlayBoundary>
      ) : null}
      {mainWindow ? (
        <OverlayBoundary boundaryId="overlay.unified-sidebar-intro" resetKey={activeView}>
          <UnifiedSidebarIntroHost />
        </OverlayBoundary>
      ) : null}
      <NotificationCardStack>
        {stackIntro ? intro : null}
        {autoUpdate.due && autoUpdate.ready ? (
          <Suspense fallback={null}>
            <OverlayBoundary boundaryId="overlay.agent-cli-auto-update-card" resetKey={activeView}>
              <AgentCliAutoUpdateCard onClose={autoUpdate.close} />
            </OverlayBoundary>
          </Suspense>
        ) : null}
        {mountCliCard ? (
          <Suspense fallback={null}>
            <OverlayBoundary boundaryId="overlay.agent-cli-update-card" resetKey={activeView}>
              <AgentCliUpdateCard />
            </OverlayBoundary>
          </Suspense>
        ) : null}
        {mainWindow ? (
          <Suspense fallback={null}>
            <OverlayBoundary boundaryId="overlay.unexpected-signout" resetKey={activeView}>
              <UnexpectedSignoutCard />
            </OverlayBoundary>
          </Suspense>
        ) : null}
        <OverlayBoundary boundaryId="overlay.workspace-cleanup-run" resetKey={activeView}>
          <WorkspaceCleanupRunCard />
        </OverlayBoundary>
        {mainWindow ? (
          <OverlayBoundary boundaryId="overlay.codex-shared-settings-notice" resetKey={activeView}>
            <CodexSharedSettingsNoticeCard />
          </OverlayBoundary>
        ) : null}
      </NotificationCardStack>
    </>
  )
}
