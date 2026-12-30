import { useMemo, type ReactNode } from 'react'
import type { MobileSessionGroups } from '../mobile-session-groups'
import {
  MobileNativeChatBotIdentityContext,
  MobileNativeChatBotWaitsContext,
  MobileNativeChatInBotChatContext
} from './mobile-native-chat-bot-identity'
import { waitHostRead } from '../../../../src/shared/automations/automation-chat-row'
import { useMobileBotChatIdentity } from './use-mobile-bot-chat-identity'

/** Gives the open chat its bot's identity: the route's bot, for the chat sessions it owns. */
export function MobileSessionBotIdentity({
  controller,
  children
}: {
  controller: Pick<MobileSessionGroups, 'connection' | 'selection' | 'bot'>
  children: ReactNode
}): React.JSX.Element {
  const { client, connState } = controller.connection
  const { routeBot } = controller.bot
  const tab = controller.selection.activeSessionTab
  const chatSessionId = tab?.type === 'agent-session' ? (tab.sessionId ?? null) : null
  const turnBot = useMobileBotChatIdentity(routeBot, client, connState, chatSessionId)
  const activity = routeBot?.activity ?? null
  const turnBotId = turnBot?.botId ?? null
  const waits = useMemo(
    () => (turnBotId ? waitHostRead(turnBotId, activity) : null),
    [turnBotId, activity]
  )
  return (
    <MobileNativeChatInBotChatContext.Provider value={routeBot !== null}>
      <MobileNativeChatBotIdentityContext.Provider value={turnBot}>
        <MobileNativeChatBotWaitsContext.Provider value={waits}>
          {children}
        </MobileNativeChatBotWaitsContext.Provider>
      </MobileNativeChatBotIdentityContext.Provider>
    </MobileNativeChatInBotChatContext.Provider>
  )
}
