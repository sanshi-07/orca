import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { selectRailPageHidesWorkspaceList } from '@/components/app-rail/app-rail-layout'

/** Whether the Bots empty state shows its full "Your AI teammate" card. */
export function useSidebarBotsCardPitch(): boolean {
  const persistedUIReady = useAppStoreKey('persistedUIReady')
  const hiddenByRailPage = useAppStoreFields(
    ['settings', 'activeView', 'appRailIntroStage'],
    selectRailPageHidesWorkspaceList
  )
  const proactiveSurfaceBusy = useAppStoreFields(['activeModal'], (s) => s.activeModal !== 'none')
  return persistedUIReady && !hiddenByRailPage && !proactiveSurfaceBusy
}
