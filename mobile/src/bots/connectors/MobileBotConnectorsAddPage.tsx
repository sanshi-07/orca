// Connectors › Add a connector: what Connectors knows of the bot, as the Add page's options.
import type { ReactNode } from 'react'
import { isBotAppTool } from '../../../../src/shared/bots/connectors/bot-connector-entries'
import { botMcpAppUrl } from '../../../../src/shared/bots/connectors/bot-mcp-apps'
import { useMobileTranslation } from '../../i18n/use-mobile-translation'
import type { PhoneBot } from '../core/host-bots-operations'
import type { useBotToolsPage } from '../tools/use-bot-tools-page'
import { openGitHubLink } from './connector-link'
import type { ConnectorPage } from './connector-pages'
import { MobileBotAddConnector } from './MobileBotAddConnector'

export function MobileBotConnectorsAddPage(props: {
  bot: PhoneBot
  online: boolean
  banner: ReactNode
  page: Extract<ConnectorPage, { kind: 'add' }>
  setPage: (page: ConnectorPage) => void
  /** The bot's app tools, as Connectors read them. */
  tools: ReturnType<typeof useBotToolsPage>
  /** GitHub's install page, where the owner picks another org. */
  githubInstallUrl: string | null
  hasWebhooks: boolean
  onAskInChat?: ((draft: string) => void) | null
}) {
  const t = useMobileTranslation()
  const list = () => props.setPage({ kind: 'list' })
  // As the desktop's Add to <bot>: only a URL server counts as the app, never a command of its name.
  const appTools = (props.tools.tools?.own ?? []).filter(isBotAppTool)
  const askInChat = props.onAskInChat
  const teammate = Boolean(props.bot.shareViewer)
  const installUrl = teammate ? null : props.githubInstallUrl
  return (
    <MobileBotAddConnector
      botName={props.bot.name}
      disabled={!props.online}
      banner={props.banner}
      onBack={list}
      options={[
        {
          id: 'github',
          added: props.bot.github !== null,
          // Another org: GitHub's install page, where the owner picks it, as the desktop does.
          ...(installUrl ? { addAnother: () => openGitHubLink(installUrl) } : {}),
          add: teammate
            ? undefined
            : () => props.setPage({ kind: 'github-setup', from: props.page }),
          manage: list
        },
        {
          id: 'webhooks',
          added: props.hasWebhooks,
          // As the desktop: the bot sets hooks up with you in chat.
          ...(askInChat
            ? { add: () => askInChat(t('bots.webhooks.setUpDraft', 'Set up a webhook that ')) }
            : {}),
          manage: list
        }
      ]}
      apps={{
        added: new Set(appTools.map((tool) => tool.name)),
        onPick: (app) => {
          const onBot = appTools.some((tool) => tool.name === app.id)
          // Its address shows before Add; a blank in it (a site or host) starts at its default.
          props.setPage(
            onBot
              ? { kind: 'tool', name: app.id, signIn: false }
              : {
                  kind: 'add-tool',
                  preset: { source: botMcpAppUrl(app), name: app.id },
                  from: props.page
                }
          )
        },
        onAddByUrl: () => props.setPage({ kind: 'add-tool', from: props.page })
      }}
    />
  )
}
