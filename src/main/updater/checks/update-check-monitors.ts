import type { TeamUpdatePolicy } from '../releases/updater-release-policy'

/** Desktop background update checks are disabled; remote server updates remain explicit. */
export class UpdateCheckMonitors {
  constructor(_updater: unknown) {}

  arm(_options?: { lastUpdateCheckAt?: number | null; forceImmediate?: boolean }): void {}

  start(_options?: { lastUpdateCheckAt?: number | null; forceImmediate?: boolean }): void {}

  applyTeamPolicyChange(_next: TeamUpdatePolicy | undefined): void {}
}
