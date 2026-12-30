import React, { Suspense, useState } from 'react'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import { readBotGitHub } from '@/lib/bot-github-state'
import { addGitHubAccess, openGitHubInstall } from '@/lib/bot-github-install-record'
import { setPendingGitHubAccess } from '@/lib/bot-github-pending-access'
import { isPairedWebClientWindow } from '@/app-shell/chrome/desktop-window-chrome'
import type { BotConnectorId } from './AddConnectorDialog'
import { openGitHubInstallPage } from '../github/github-install-page'
import { handOffConnectorSetup } from './connector-setup-handoff'
import { useOwnedDiscordSetup } from '../discord/DiscordSetupMount'
import { openTeamsSetup } from '../teams/teams-setup-request'
import type { ConnectorBrowser } from '@/lib/connector-page-browser-policy'
import type { Bot } from '../../../../../shared/bot-types'

const BotLarkSetupDialog = lazy(() =>
  import('../lark/BotLarkSetupDialog').then((module) => ({
    default: module.BotLarkSetupDialog
  }))
)

/** What a start asks for: the org or workspace, and the browser GitHub's page opens in. */
export type ConnectorSetupOptions = { workspace?: string; destination?: ConnectorBrowser }

/** Each account connector's own setup, as Add connector opens it; `start` opens one. */
export function useConnectorSetup(bot: Bot): {
  start: (connector: BotConnectorId, options?: ConnectorSetupOptions) => void
  dialogs: React.JSX.Element
} {
  const [setupOpen, setSetupOpen] = useState<BotConnectorId | null>(null)
  const openDiscordSetup = useOwnedDiscordSetup(bot)
  const start = (connector: BotConnectorId, options: ConnectorSetupOptions = {}): void => {
    if (handOffConnectorSetup(bot, connector)) {
      return
    }
    // Another org: a GitHub sign-in reads what the login picked reaches, and GitHub's install page
    // opens only for an org it can't. A paired web client can't start a sign-in: the page alone.
    const addAccess = (installUrl: string): void => {
      const installPage = () => void openGitHubInstallPage(bot, installUrl, options.destination)
      if (isPairedWebClientWindow()) {
        installPage()
      } else {
        addGitHubAccess(bot, options.workspace, installPage, options.destination)
      }
    }
    if (connector === 'github') {
      const view = readBotGitHub(bot.hostId)
      if (bot.github && view.status === 'ready') {
        addAccess(view.github.installUrl)
      } else {
        // Its own always-mounted dialog: minimized to the pill, it outlives this bot's page.
        openGitHubInstall(bot)
        if (bot.github && options.destination) {
          setPendingGitHubAccess(addAccess)
        }
      }
      return
    }
    if (connector === 'discord') {
      openDiscordSetup()
      return
    }
    if (connector === 'teams') {
      openTeamsSetup(bot)
      return
    }
    if (connector === 'lark') {
      setSetupOpen('lark')
    }
  }
  const dialogs = (
    <Suspense fallback={null}>
      {setupOpen === 'lark' ? (
        <BotLarkSetupDialog
          bot={bot}
          open
          onOpenChange={(next) => setSetupOpen(next ? 'lark' : null)}
        />
      ) : null}
    </Suspense>
  )
  return { start, dialogs }
}
