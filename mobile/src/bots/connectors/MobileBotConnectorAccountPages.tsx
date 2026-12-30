// Connectors' GitHub page and setup, as the list opens them.
import { useContext, useEffect, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import type { BotMember } from '../../../../src/shared/bot-types'
import type { BotUpdateParams } from '../../../../src/shared/rpc-contract/bots-params'
import type { RpcClient } from '../../transport/rpc/rpc-client-contract'
import type { PhoneBot } from '../core/host-bots-operations'
import type { BotAccessRequests } from '../access/use-bot-access-requests'
import { githubOrgsOf } from './connector-entry-rows'
import type { AccountConnectorPage, ConnectorPage } from './connector-pages'
import { MobileBotGitHubPage } from './MobileBotGitHubPage'
import { MobileBotGitHubSetup } from './MobileBotGitHubSetup'
import type { useConnectorPeople } from './MobileConnectorAccountParts'
import { PhoneConnectTripContext } from './use-phone-connect-trip'
import type { PhoneGitHubView } from './use-phone-connector-account'
import type { TeammateConnection } from './use-teammate-connection'

export type AccountPagesContext = {
  client: RpcClient | null
  bot: PhoneBot
  accessBot: Parameters<typeof useConnectorPeople>[0]['accessBot']
  hostKey: string
  hostBots: readonly PhoneBot[]
  access: BotAccessRequests | null
  hostName: string
  online: boolean
  banner: ReactNode
  showToast: (message: string, durationMs?: number) => void
  save: (updates: BotUpdateParams['updates']) => Promise<boolean>
  setConnection: TeammateConnection | null
  removeMember: (member: BotMember) => void
  github: { view: PhoneGitHubView; refresh: () => Promise<void> }
}

export function MobileBotConnectorAccountPage(
  props: AccountPagesContext & {
    page: AccountConnectorPage
    setPage: Dispatch<SetStateAction<ConnectorPage>>
  }
) {
  const { page, setPage, bot } = props
  const trips = useContext(PhoneConnectTripContext)
  const list = () => setPage({ kind: 'list' })
  // A setup opens only from the page still showing: Reconnect's unlink may answer after Back.
  const openFromHere = (next: ConnectorPage) =>
    setPage((current) => (current === page ? next : current))
  const github = props.github.view.status === 'ready' ? props.github.view.value : null
  const shown = githubOrgsOf(bot, github)
  // A page whose org went (removed here or elsewhere) goes back to the list; an org that left (removed,
  // unlinked or unreadable) never turns into GitHub as a whole.
  const gone =
    page.kind === 'github' &&
    page.installationId !== null &&
    props.github.view.status !== 'loading' &&
    !shown.some((entry) => entry.installationId === page.installationId)
  useEffect(() => {
    if (gone) {
      setPage({ kind: 'list' })
    }
  }, [gone, setPage])
  const scope = {
    client: props.client,
    bot,
    hostName: props.hostName,
    online: props.online,
    banner: props.banner,
    showToast: props.showToast
  }
  const people = {
    accessBot: props.accessBot,
    hostBots: props.hostBots,
    access: props.access,
    save: props.save,
    setConnection: props.setConnection,
    removeMember: props.removeMember
  }

  switch (page.kind) {
    case 'github':
      return (
        <MobileBotGitHubPage
          {...scope}
          {...people}
          installation={shown.find((entry) => entry.installationId === page.installationId) ?? null}
          github={props.github}
          onBack={list}
          onSetUp={(signIn) => {
            // Started by the tap, not by the page: that one also reopens on a sign-in still running.
            if (signIn) {
              trips?.start({ source: 'github', switchAccount: true })
            }
            openFromHere({ kind: 'github-setup', from: page, ...(signIn ? { signIn: true } : {}) })
          }}
        />
      )
    case 'github-setup':
      return (
        <MobileBotGitHubSetup
          {...scope}
          signIn={page.signIn === true}
          github={props.github}
          save={props.save}
          page={page}
          onClose={() => setPage(page.from)}
          onDone={() =>
            setPage({ kind: 'github', installationId: shown[0]?.installationId ?? null })
          }
        />
      )
  }
}
