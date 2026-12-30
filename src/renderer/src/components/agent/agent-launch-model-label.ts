import type { AgentPickerEntry } from '#shared/agent-launch/picker/agent-launch-picker'
import { getAgentSessionOptionLaunchCatalog } from '#shared/agent-session/options/agent-session-option-catalog'

/** A model's name as the agent's catalog lists it, else its id. */
export function launchModelLabel(agent: string, model: string | undefined): string | undefined {
  return (
    getAgentSessionOptionLaunchCatalog(agent)?.models.find((entry) => entry.id === model)?.label ??
    model
  )
}

type NamedModel = { id: string; label: string }

export function piModelProviderDetail(
  _entry: AgentPickerEntry,
  _model: NamedModel
): string | undefined {
  return undefined
}

/** A listed name split from the provider some agents put before it ("Amazon Bedrock / Pixtral"). */
export function pickerModelName(
  entry: AgentPickerEntry,
  model: NamedModel
): { name: string; provider?: string } {
  const at = model.id.includes('/') ? model.label.indexOf(' / ') : -1
  return at > 0
    ? { name: model.label.slice(at + 3), provider: model.label.slice(0, at) }
    : { name: model.label, provider: piModelProviderDetail(entry, model) }
}

/** What tells a row apart, each part once: OpenCode is both an agent and a provider. */
export const rowDetail = (...parts: (string | undefined)[]): string | undefined =>
  [...new Set(parts.filter(Boolean))].join(' · ') || undefined
