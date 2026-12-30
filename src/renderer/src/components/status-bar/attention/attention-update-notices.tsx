import type React from 'react'
import { AlertCircle, CheckCircle2, Clock3, Loader2, RefreshCw } from 'lucide-react'
import type { Translate } from '@/i18n/use-translate'
import type { SkillUpdateRun } from '../../skills/freshness/skill-update-run-store'
import { updatedSkillsLabel } from '@/lib/skills/presentation/skill-plan-op-copy'
import type { AgentCliUpdateHostRow } from '../../../../../shared/agent-launch/installation/agent-cli-update-runs'
import type { OutdatedServer } from '@/runtime/hosts/updates/use-outdated-servers'
import type { AttentionUpdateFact } from './attention-summary'

export type AttentionUpdateId = 'servers' | 'outdated-servers' | 'wsl-runtime' | 'skills'

/** One pending update as a popover row; the pill counts these and opens them with their own actions. */
export type AttentionUpdateNotice = Readonly<{
  id: AttentionUpdateId
  icon: React.ReactNode
  name: string
  status: string
  tooltip: string
  /** Failed or waiting on the person, so the pill's dot shows. */
  attention: boolean
  count: number
}>

const ICON = 'size-3.5 shrink-0'

export function serverUpdatesNotice(
  entries: readonly { phase: string }[],
  running: boolean,
  t: Translate
): AttentionUpdateNotice | null {
  const failed = entries.filter((entry) => entry.phase === 'failed').length
  const updated = entries.filter((entry) => entry.phase === 'updated').length
  if (!running && failed === 0 && updated === 0) {
    return null
  }
  const name = t('statusBar.attention.servers', 'Servers')
  if (running) {
    const cohort = entries.filter((entry) =>
      ['queued', 'checking-update', 'downloading', 'restarting', 'updated', 'failed'].includes(
        entry.phase
      )
    ).length
    return {
      id: 'servers',
      name,
      icon: (
        <RefreshCw
          className={`${ICON} animate-spin text-muted-foreground motion-reduce:animate-none`}
        />
      ),
      status: t(
        'auto.components.status.bar.RemoteServerUpdateStatusSegment.updating',
        'Updating {{value0}}/{{value1}}',
        { value0: updated + failed, value1: cohort }
      ),
      tooltip: t(
        'auto.components.status.bar.RemoteServerUpdateStatusSegment.updatingTooltip',
        'Remote Orca Server updates are in progress'
      ),
      attention: false,
      count: 1
    }
  }
  if (failed > 0) {
    return {
      id: 'servers',
      name,
      icon: <AlertCircle className={`${ICON} text-destructive`} />,
      status: t(
        'auto.components.status.bar.RemoteServerUpdateStatusSegment.failedCount',
        '{{count}} server updates failed',
        { count: failed, defaultValue_one: '{{count}} server update failed' }
      ),
      tooltip: t(
        'auto.components.status.bar.RemoteServerUpdateStatusSegment.failedTooltip',
        'Open Remote Orca Server updates to review and retry'
      ),
      attention: true,
      count: 1
    }
  }
  return {
    id: 'servers',
    name,
    icon: <CheckCircle2 className={`${ICON} text-muted-foreground`} />,
    status: t(
      'auto.components.status.bar.RemoteServerUpdateStatusSegment.updatedCount',
      '{{count}} servers updated',
      { count: updated, defaultValue_one: '{{count}} server updated' }
    ),
    tooltip: t(
      'auto.components.status.bar.RemoteServerUpdateStatusSegment.updatedTooltip',
      'Remote Orca Server updates completed'
    ),
    attention: false,
    count: 1
  }
}

export function outdatedServersNotice(
  outdated: readonly OutdatedServer[],
  t: Translate
): AttentionUpdateNotice | null {
  if (outdated.length === 0) {
    return null
  }
  const host = outdated.map(([, server]) => server).join(', ')
  return {
    id: 'outdated-servers',
    name: host,
    icon: <AlertCircle className={`${ICON} text-status-warning-text`} />,
    status: t('runtime.health.update', 'Update needed'),
    tooltip: t('bots.toolApp.updateHostShort', 'Update Orca on {{host}}', { host }),
    attention: true,
    count: outdated.length
  }
}

/** WSL hosts holding back a runtime update (usually behind live terminals); one row for all. */
export function wslRuntimeUpdatesNotice(
  pendingHostIds: readonly string[],
  t: Translate
): AttentionUpdateNotice | null {
  if (pendingHostIds.length === 0) {
    return null
  }
  return {
    id: 'wsl-runtime',
    name: t('statusBar.attention.wslHosts', 'WSL hosts'),
    icon: <Clock3 className={`${ICON} text-muted-foreground`} />,
    status: t('statusBar.attention.wslUpdatesDeferred', '{{count}} updates deferred', {
      count: pendingHostIds.length,
      defaultValue_one: '{{count}} update deferred'
    }),
    tooltip: t(
      'statusBar.attention.wslUpdatesDeferredTooltip',
      'Open WSL hosts to see why and update'
    ),
    attention: false,
    count: pendingHostIds.length
  }
}

export function skillUpdateNotice(run: SkillUpdateRun, t: Translate): AttentionUpdateNotice | null {
  if (run.state === 'idle') {
    return null
  }
  const name = t('statusBar.attention.skills', 'Skills')
  if (run.state === 'running') {
    return {
      id: 'skills',
      name,
      icon: (
        <Loader2
          className={`${ICON} animate-spin text-muted-foreground motion-reduce:animate-none`}
        />
      ),
      status: t(
        'auto.components.status.bar.SkillUpdateStatusSegment.runningLabel',
        'Updating skills'
      ),
      tooltip:
        run.names.length === 1
          ? t(
              'auto.components.status.bar.SkillUpdateStatusSegment.runningOne',
              'Updating {{value0}}…',
              {
                value0: run.names[0]
              }
            )
          : t(
              'auto.components.status.bar.SkillUpdateStatusSegment.runningSkills',
              'Updating {{count}} skills…',
              {
                count: run.names.length,
                defaultValue_one: 'Updating {{count}} skill…'
              }
            ),
      attention: false,
      count: 1
    }
  }
  if (run.state === 'done' && run.summary.ok && !run.needsAttention) {
    return {
      id: 'skills',
      name,
      icon: <CheckCircle2 className={`${ICON} text-status-success`} />,
      status: t(
        'auto.components.status.bar.SkillUpdateStatusSegment.successLabel',
        'Skills updated'
      ),
      tooltip: updatedSkillsLabel(run.summary, t),
      attention: false,
      count: 1
    }
  }
  return {
    id: 'skills',
    name,
    icon: <AlertCircle className={`${ICON} text-status-warning-text`} />,
    status: t('auto.components.skills.skillPlanOpCopy.needsAttention', 'Needs attention'),
    tooltip: t(
      'auto.components.status.bar.SkillUpdateStatusSegment.attentionTooltip',
      'Some skill updates were skipped — click to see details'
    ),
    attention: true,
    count: 1
  }
}

/** The CLI list renders its own rows; the pill only needs how many updates wait and whether one failed. */
export function agentCliUpdatesFact(
  rows: readonly AgentCliUpdateHostRow[]
): AttentionUpdateFact | null {
  if (rows.length === 0) {
    return null
  }
  const failed = rows.filter((row) => row.run?.phase === 'failed').length
  return { attention: failed > 0, count: rows.length, attentionCount: failed }
}
