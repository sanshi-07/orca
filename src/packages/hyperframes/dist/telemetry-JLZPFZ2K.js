// video-ops lean profile: telemetry removed. Keep the module shape so the CLI
// startup path and shared helpers can import it without a resolver error.
export function flushSync() {}
export function trackCliError() {}
export function trackCommandResult() {}
export function showTelemetryNotice() {}
export function trackCommand() {}
export function shouldTrack() { return false; }
export function incrementCommandCount() {}
export function trackFigmaImport() {}
