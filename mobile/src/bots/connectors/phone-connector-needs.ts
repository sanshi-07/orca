// The bot's connectors that need the owner, as Needs you lists them: the shared list's entries
// (bot-connector-entries) that need the owner, from the reads the Connectors page shares. Each opens
// the connector's own page in Settings › Connectors.
import { useMemo } from 'react'
import { botConnectorTitleLine } from '../../../../src/shared/bots/connectors/bot-connector-titles'
import type { Translate } from '../../i18n/mobile-i18n'
import { useMobileTranslation } from '../../i18n/use-mobile-translation'
import type { RpcClient } from '../../transport/rpc/rpc-client-contract'
import type { PhoneBot } from '../core/host-bots-operations'
import {
  phoneConnectorEntries,
  type PhoneConnectorEntry,
  type PhoneConnectorSources
} from './connector-entry-rows'
import type { ConnectorPage } from './connector-pages'
import { useReadsAtMostEveryMinute } from './phone-connector-reads'
import { useSharedBotTools } from '../tools/use-bot-tools-page'
import { usePhoneGitHubAccount } from './use-phone-connector-account'

export type PhoneConnectorNeed = {
  key: string
  /** The connector's row title, e.g. "GitHub · stably". */
  title: string
  /** The service alone, e.g. "GitHub", for a list of them. */
  service: string
  /** What it needs, in a few words, under its title. */
  need: string
  page: ConnectorPage
}

/** Where a need is fixed: the connector's page, as the desktop's Open {{name}} opens its row. */
function needPage(entry: PhoneConnectorEntry): ConnectorPage | null {
  switch (entry.kind) {
    case 'github':
      return { kind: 'github', installationId: entry.installation?.installationId ?? null }
    case 'app':
      return { kind: 'tool', name: entry.tool.name, signIn: false }
    case 'discord':
    case 'teams':
    case 'lark':
    case 'webhooks':
      return null
  }
}

/** The entries that need the owner. */
export function phoneConnectorNeeds(
  sources: PhoneConnectorSources,
  t: Translate
): PhoneConnectorNeed[] {
  const separator = t('bots.connector.titleSeparator', ' · ')
  return phoneConnectorEntries(sources).flatMap((entry) => {
    const page = needPage(entry)
    if (!entry.needsOwner || !page) {
      return []
    }
    return [
      {
        key: entry.key,
        title: botConnectorTitleLine(entry.title, separator),
        service: entry.title.service,
        need: t('bots.needs.connectorFix', 'Sign in or fix it'),
        page
      }
    ]
  })
}

/** The needs while `client` is set (the panel shows); the reads only the bot's connectors call for,
 *  and a tool app's sign-in from the last check Connectors ran. */
export function usePhoneConnectorNeeds({
  client,
  bot,
  reads,
  hostKey,
  hostName
}: {
  client: RpcClient | null
  bot: PhoneBot
  reads: number
  hostKey: string
  hostName: string
}): PhoneConnectorNeed[] {
  const t = useMobileTranslation()
  const shown = client !== null
  const again = useReadsAtMostEveryMinute(reads)
  const github = usePhoneGitHubAccount(client, hostKey, shown && bot.github !== null, again)
  const tools = useSharedBotTools(client, hostKey, bot.id, shown, again)
  return useMemo(
    () =>
      phoneConnectorNeeds(
        {
          bot,
          githubState: github.view.status === 'ready' ? github.view.value : null,
          tools,
          hostName,
          t
        },
        t
      ),
    [bot, github.view, tools, hostName, t]
  )
}
