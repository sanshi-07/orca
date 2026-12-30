import { Suspense, useEffect } from 'react'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import {
  useAppStoreFieldsWhen,
  useAppStoreKey
} from '@/store/use-app-store-keys'
import {
  dismissAppRailIntro,
  keepAppRail,
  previewAppRail,
  revertAppRailPreview,
  settleAppRailIntroFromSettings
} from './app-rail-intro-actions'

const AppRailIntroCard = lazy(() =>
  import('./AppRailIntroCard').then((module) => ({ default: module.AppRailIntroCard }))
)
const AppRailIntroPreviewBar = lazy(() =>
  import('./AppRailIntroPreviewBar').then((module) => ({ default: module.AppRailIntroPreviewBar }))
)

/** Renders whichever intro surface is open; mounted once in the main window. */
export function AppRailIntroHost({ stacked }: { stacked: boolean }): React.JSX.Element | null {
  const stage = useAppStoreKey('appRailIntroStage')
  const railSaved = useAppStoreKey('settings', (settings) => settings?.experimentalAppRail === true)
  const saving = useAppStoreKey('appRailPreview', (preview) => preview?.saving)
  const introBlocked = useAppStoreFieldsWhen(
    stage === 'intro',
    [
      'activeModal',
      'worktreeCardsIntroChoice',
      'worktreeCardsMinimalDisplayIntroOpen'
    ],
    (s) =>
      s.activeModal !== 'none' ||
      s.worktreeCardsIntroChoice !== null ||
      s.worktreeCardsMinimalDisplayIntroOpen,
    false
  )

  useEffect(() => {
    if (stage !== null && railSaved && !saving) {
      settleAppRailIntroFromSettings()
    }
  }, [railSaved, saving, stage])

  if (stage === null || introBlocked) {
    return null
  }
  return (
    <Suspense fallback={null}>
      {stage === 'intro' ? (
        <AppRailIntroCard
          stacked={stacked}
          onPreview={previewAppRail}
          onDismiss={dismissAppRailIntro}
        />
      ) : (
        <AppRailIntroPreviewBar onKeep={keepAppRail} onGoBack={revertAppRailPreview} />
      )}
    </Suspense>
  )
}
