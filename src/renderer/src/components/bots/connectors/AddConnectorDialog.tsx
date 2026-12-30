// Add apps to <bot>: every app the bot can be given, in one wide dialog filtered by chips. Each app is
// listed once under its direct route. Add opens the app's setup: Orca's own connector dialogs,
// Webhooks, or an app by URL.
import React from 'react'
import { DialogTitle } from '@/components/ui/dialog'
import { useTranslate } from '@/i18n/use-translate'
import { BotAppsCatalog, type BotAppsStep } from '../apps/BotAppsCatalog'
import type { Bot } from '../../../../../shared/bot-types'
import type { ConnectorSetupOptions } from './ConnectorSetupDialogs'
import { type BotConnectorId, manageConnectors } from './bot-connector-descriptions'

export {
  connectorDescription,
  manageConnectors,
  type BotConnectorId
} from './bot-connector-descriptions'

export function AddConnectorDialogBody({
  step,
  setStep,
  bot,
  open,
  onOpenChange,
  onAdd
}: {
  step: BotAppsStep | null
  setStep: (step: BotAppsStep | null) => void
  bot: Bot
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdd: (connector: BotConnectorId, options?: ConnectorSetupOptions) => void
}): React.JSX.Element {
  const t = useTranslate()
  const title = t('bots.apps.addAppsTitle', 'Add apps to {{bot}}', { bot: bot.name })
  return (
    <>
      {step !== null ? <DialogTitle className="sr-only">{title}</DialogTitle> : null}
      {open ? (
        <BotAppsCatalog
          bot={bot}
          title={title}
          onOpenChange={(next) => {
            onOpenChange(next)
            if (!next) {
              setStep(null)
            }
          }}
          onManage={() => {
            onOpenChange(false)
            setStep(null)
            manageConnectors(bot)
          }}
          onAdd={onAdd}
          step={step}
          setStep={setStep}
        />
      ) : null}
    </>
  )
}
