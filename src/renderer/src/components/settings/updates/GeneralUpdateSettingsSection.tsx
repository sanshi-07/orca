import type React from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { GeneralRemoteServerUpdates } from './GeneralRemoteServerUpdates'

export function GeneralUpdateSettingsSection(): React.JSX.Element | null {
  const t = useTranslate()
  const hasRemoteServerUpdates = useAppStoreKey('remoteServerUpdates', (map) => map.size > 0)
  if (!hasRemoteServerUpdates) {
    return null
  }
  return (
    <SettingsGroup key="updates" title={t('settings.about.servers.title', 'Servers')}>
      <GeneralRemoteServerUpdates />
    </SettingsGroup>
  )
}
