// A built-in server's read-only page body: what it is, the tools agents see, and why it can't be edited.
import React from 'react'
import { Badge } from '@/components/ui/badge'
import { useTranslate } from '@/i18n/use-translate'
import { BUILTIN_MCP_SERVER_TOOLS } from '../../../../../shared/mcp-servers/builtin-mcp-servers'
import { SettingsGroup } from '../section-layout/SettingsGroup'

export function McpBuiltinBadge(): React.JSX.Element {
  const t = useTranslate()
  return (
    <Badge variant="compactOutline">{t('settings.mcpServers.builtin.badge', 'Built-in')}</Badge>
  )
}

export function McpBuiltinServerGroup(): React.JSX.Element {
  const t = useTranslate()
  const toolsTitle = t('settings.mcpServers.builtin.toolsTitle', 'Tools')
  return (
    <>
      <SettingsGroup>
        <div className="space-y-2.5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <McpBuiltinBadge />
            <span className="text-xs text-muted-foreground">
              {t('settings.mcpServers.builtin.alwaysOn', 'On for every agent and workspace')}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            {t(
              'settings.mcpServers.builtin.description',
              'Create and edit HyperFrames video projects: media, checks, drafts, rendering and previews.'
            )}
          </p>
        </div>
      </SettingsGroup>
      <SettingsGroup
        title={toolsTitle}
        description={t(
          'settings.mcpServers.builtin.toolNamesHint',
          'Agents call these as {{prefix}}*.',
          { prefix: 'mcp__orca_video__' }
        )}
      >
        <div className="flex flex-wrap gap-1.5 py-3" aria-label={toolsTitle}>
          {BUILTIN_MCP_SERVER_TOOLS.map((tool) => (
            <Badge key={tool} variant="compactSubtle" className="font-mono">
              {tool}
            </Badge>
          ))}
        </div>
      </SettingsGroup>
      <p className="px-1 text-xs text-muted-foreground">
        {t(
          'settings.mcpServers.builtin.readOnlyNote',
          'Built into Orca. Its details, agents and workspaces can’t be changed here.'
        )}
      </p>
    </>
  )
}
