import { createHmac } from 'node:crypto'

/** Stable pseudonymous participant id: HMAC of the user id, never reversible from exports. */
export const pseudonymize = (userId: string): string => {
  const secret = process.env.RESEARCH_PSEUDONYM_SECRET ?? process.env.JWT_SECRET
  if (!secret) throw new Error('Research pseudonym secret is unavailable')
  return 'P-' + createHmac('sha256', secret).update(userId).digest('hex').slice(0, 12)
}

const csvCell = (value: unknown): string => {
  if (value === null || value === undefined) return ''
  const raw = typeof value === 'object' ? JSON.stringify(value) : String(value)
  const text = typeof value === 'string' && /^[=+@-]/.test(raw) ? "'" + raw : raw
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export interface ExportRow {
  participantId: string
  kind: string
  sessionId?: string | null
  phase?: string | null
  occurredAt: Date | string
  payload?: unknown
  units?: unknown
  provenance?: string | null
  missing?: string[]
  isDummyAccount?: boolean
}

const COLUMNS = [
  'participant_id',
  'kind',
  'session_id',
  'phase',
  'occurred_at',
  'payload_json',
  'units_json',
  'provenance',
  'missing_values',
  'is_dummy_account',
] as const

export const toCsv = (rows: ExportRow[]): string => {
  const lines = [COLUMNS.join(',')]
  for (const r of rows) {
    lines.push(
      [
        r.participantId,
        r.kind,
        r.sessionId,
        r.phase,
        new Date(r.occurredAt).toISOString(),
        r.payload,
        r.units,
        r.provenance,
        (r.missing ?? []).join('|'),
        r.isDummyAccount ?? true,
      ]
        .map(csvCell)
        .join(','),
    )
  }
  return lines.join('\n') + '\n'
}
