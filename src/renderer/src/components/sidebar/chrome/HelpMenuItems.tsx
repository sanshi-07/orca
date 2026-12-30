import React from 'react'
import { ExternalLink, Github, Keyboard, RotateCw } from 'lucide-react'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { openHelpLink } from './help-link-open'
import type { HelpMenuDividers } from './help-menu-controller'
import { appStoreActions } from '@/store/actions'

const GITHUB_URL = 'https://github.com/stablyai/orca'

/** External GitHub link shared between Help and the rail's Resources submenu. */
export function HelpExternalMenuItems(): React.JSX.Element {
  const t = useTranslate()
  return (
    <DropdownMenuItem onSelect={() => openHelpLink(GITHUB_URL)}>
      <Github className="size-3.5" />
      {t('auto.components.sidebar.SidebarSettingsHelpMenu.5687ab246a', 'GitHub')}
      <ExternalLink className="ml-auto size-3 text-muted-foreground" />
    </DropdownMenuItem>
  )
}

export function HelpMenuItems({
  dividers,
  isRestartingOrca,
  onRestartOrca
}: {
  dividers: HelpMenuDividers
  isRestartingOrca: boolean
  onRestartOrca: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const openSettingsPage = appStoreActions.openSettingsPage
  const openSettingsTarget = appStoreActions.openSettingsTarget

  const openShortcutsSettings = (): void => {
    openSettingsTarget({ pane: 'shortcuts', repoId: null })
    openSettingsPage()
  }

  // Dividers that only the standalone Help menu shows.
  const innerSeparator = dividers === 'default' ? <DropdownMenuSeparator /> : null

  return (
    <>
      <DropdownMenuItem onSelect={openShortcutsSettings}>
        <Keyboard className="size-3.5" />
        {t('auto.components.sidebar.SidebarSettingsHelpMenu.e565171a7c', 'Keyboard Shortcuts')}
      </DropdownMenuItem>
      {innerSeparator}
      <HelpExternalMenuItems />
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={onRestartOrca} disabled={isRestartingOrca}>
        <RotateCw className="size-3.5" />
        {t('auto.components.sidebar.SidebarSettingsHelpMenu.ad3d3ed7f1', 'Restart Orca')}
      </DropdownMenuItem>
    </>
  )
}
