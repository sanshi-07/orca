import { RotateCw } from 'lucide-react'
import { translate } from '@/i18n/i18n'
import { restartOrcaFromUi } from '@/lib/app-restart/restart-orca-from-ui'
import type { CmdJQuickAction } from './quick-actions'

export function getAppQuickActions(): CmdJQuickAction[] {
  return [
    {
      id: 'restart-orca',
      kind: 'action',
      title: translate(
        'auto.components.sidebar.SidebarSettingsHelpMenu.ad3d3ed7f1',
        'Restart Orca'
      ),
      description: '',
      icon: RotateCw,
      verbKeywords: ['restart orca', 'restart'],
      isAvailable: () => ({ available: true }),
      run: async () => {
        restartOrcaFromUi(translate)
        return { status: 'ok' }
      }
    }
  ]
}
