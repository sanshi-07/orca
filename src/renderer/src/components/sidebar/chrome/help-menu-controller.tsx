import React, { useState } from 'react'
import { useMountedRef } from '@/hooks/useMountedRef'
import { useTranslate } from '@/i18n/use-translate'
import { restartOrcaFromUi } from '@/lib/app-restart/restart-orca-from-ui'
import type { HelpMenuItems } from './HelpMenuItems'

export type HelpMenuController = {
  itemProps: React.ComponentProps<typeof HelpMenuItems>
  dialog: React.ReactNode
  handleMenuOpenChange: (open: boolean) => void
}

/** `grouped`: links in one group, then updates + restart (the rail's account menu, which has its own groups above). */
export type HelpMenuDividers = 'default' | 'grouped'

export function useHelpMenuController(dividers: HelpMenuDividers = 'default'): HelpMenuController {
  const t = useTranslate()
  const [isRestartingOrca, setIsRestartingOrca] = useState(false)
  const mountedRef = useMountedRef()

  // Owned here, not by the menu items: selecting Restart closes the menu and unmounts the items,
  // so a failure handled there would never clear isRestartingOrca or show the error.
  const handleRestartOrca = (): void => {
    if (isRestartingOrca) {
      return
    }
    setIsRestartingOrca(true)
    restartOrcaFromUi(t, {
      canReport: () => mountedRef.current,
      onFailed: () => setIsRestartingOrca(false)
    })
  }

  return {
    itemProps: {
      dividers,
      isRestartingOrca,
      onRestartOrca: handleRestartOrca
    },
    dialog: null,
    handleMenuOpenChange: () => {}
  }
}
