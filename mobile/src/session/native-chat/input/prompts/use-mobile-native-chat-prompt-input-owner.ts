import { useEffect, type RefObject } from 'react'
import type { TextInputInstance } from 'react-native'
import { isNewerApprovalSubject } from '../../../../../../src/shared/agent-session/requests/prompts/agent-session-approval-subject'
import type { AskPrompt } from '../../../../../../src/shared/native-chat/input/questions/native-chat-ask-types'
import type { MobileChatPermission } from './mobile-native-chat-permission'

// As on desktop a shown card replaces the composer (kept mounted for its draft), except for a card that cannot take
// the answer: a terminal-only ask, or an approval this build cannot draw.
export function useMobileNativeChatPromptInputOwner(
  {
    promptShown,
    ask,
    askRequiresTerminal,
    permission
  }: {
    promptShown: boolean
    ask?: AskPrompt | null
    askRequiresTerminal: boolean
    permission?: MobileChatPermission | null
  },
  composerInputRef: RefObject<Pick<TextInputInstance, 'blur'> | null> | undefined
): boolean {
  const owns =
    promptShown &&
    (ask != null ? !askRequiresTerminal : !isNewerApprovalSubject(permission?.subject))
  useEffect(() => {
    if (owns) {
      composerInputRef?.current?.blur()
    }
  }, [owns, composerInputRef])
  return owns
}
