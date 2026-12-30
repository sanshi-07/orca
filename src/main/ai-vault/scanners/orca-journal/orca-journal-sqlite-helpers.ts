import { basename } from 'node:path'
import type { AiVaultScanIssue } from '#shared/ai-vault/contracts/ai-vault-types'
import { aiVaultScanIssueText } from '#shared/ai-vault/scanning/ai-vault-scan-issue-copy'
import { errorMessage } from '#shared/errors/error-message'
import { isWslUncPath } from '#shared/file-access/wsl-paths'
import SyncDatabase from '../../../sqlite/sync-database'
import { classifySqliteReadFailure } from '../../../sqlite/sqlite-read-failure'
import type {
  TranscriptMessage,
  TranscriptMessageSink
} from '../../transcripts/session-transcript-consumers'

const JOURNAL_SQLITE_BUSY_TIMEOUT_MS = 1_500

export const ORCA_JOURNAL_CAPTURE_RECORD_LIMIT = 20_000
export const ORCA_JOURNAL_CAPTURE_TEXT_LIMIT = 64 * 1024 * 1024

export function tableExists(db: SyncDatabase, name: string): boolean {
  return Boolean(
    db
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
      .get(name)
  )
}

function busyTimeoutMs(dbPath: string): number {
  return isWslUncPath(dbPath) ? 0 : JOURNAL_SQLITE_BUSY_TIMEOUT_MS
}

export function readOrcaJournalDatabase<T>(args: {
  dbPath: string
  read: (db: SyncDatabase) => T
}): T {
  const db = new SyncDatabase(args.dbPath, {
    foreignReadOnly: true,
    fileMustExist: true,
    timeout: busyTimeoutMs(args.dbPath)
  })
  try {
    return args.read(db)
  } finally {
    db.close()
  }
}

export function orcaJournalDatabaseScanIssue(dbPath: string, error: unknown): AiVaultScanIssue {
  const name = basename(dbPath)
  const label = 'Orca'
  const kind = classifySqliteReadFailure({ error, databaseFileExists: true })
  const overWslShare = isWslUncPath(dbPath)
  const text =
    kind === 'contended' && !overWslShare
      ? aiVaultScanIssueText('openCodeDatabaseBusy', { params: { label, name } })
      : kind === 'unreadable'
        ? aiVaultScanIssueText('openCodeDatabaseUnreadable', {
            params: { label, name },
            detail: errorMessage(error)
          })
        : overWslShare
          ? aiVaultScanIssueText('openCodeWslDatabaseUnsupported', { params: { label } })
          : aiVaultScanIssueText('openCodeWriteAheadLogUnreadable', { params: { label, name } })
  return { agent: 'claude', kind: 'scope', path: dbPath, ...text }
}

export function captureJournalWithTextBudget<T>(
  label: string,
  parse: (sink: TranscriptMessageSink) => T
): { result: T; messages: TranscriptMessage[] } {
  const messages: TranscriptMessage[] = []
  let captured = 0
  const result = parse({
    active: true,
    push: (message) => {
      captured += message.text.length
      if (captured > ORCA_JOURNAL_CAPTURE_TEXT_LIMIT) {
        throw new Error(`${label} transcript exceeds capture limits; no partial read was published`)
      }
      messages.push(message)
    }
  })
  return { result, messages }
}
