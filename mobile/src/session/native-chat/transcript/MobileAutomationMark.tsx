import { Clock, Hourglass, Play, Webhook, Zap, type LucideIcon } from 'lucide-react-native'
import type { AutomationRowMark } from '../../../../../src/shared/automations/automation-chat-row'
import { MobileConnectorSourceIcon } from '../../../bots/connectors/MobileConnectorSourceIcon'
import { useMobileColors } from '../../../theme/use-mobile-color-scheme'
import { NOTIFICATION_MARK } from './kit/MobileNativeChatNotificationRow'

// Connectors draw their own logo; the rest a plain mark.
const PLAIN: Partial<Record<AutomationRowMark, LucideIcon | null>> = {
  github: null,
  lark: null,
  schedule: Clock,
  webhook: Webhook,
  deadline: Hourglass,
  manual: Play,
  event: Zap
}

/** An automation row's mark in the glyph slot: the connector that starts it, else a plain mark. */
export function MobileAutomationMark({
  mark
}: {
  mark: AutomationRowMark
}): React.JSX.Element | null {
  const colors = useMobileColors()
  const Icon = PLAIN[mark] ?? null
  return Icon ? (
    <Icon size={NOTIFICATION_MARK} color={colors.textMuted} strokeWidth={2} />
  ) : mark === 'github' || mark === 'lark' ? (
    <MobileConnectorSourceIcon source={mark} size={NOTIFICATION_MARK - 2} />
  ) : null
}
