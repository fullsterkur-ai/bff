import mongoose from 'mongoose'

/**
 * Per-athlete diary snapshot (sleep, intake, reminders, preferences). One document per user,
 * so accounts are isolated by construction. Existing user records are never duplicated here.
 */
const DiarySnapshotSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
    researchConsent: { type: Boolean, default: false },
  },
  { timestamps: true },
)

export const DiarySnapshot = mongoose.model('DiarySnapshot', DiarySnapshotSchema)

export const RESEARCH_KINDS = [
  'sleep',
  'mood',
  'environment',
  'workout_context',
  'meal_timing',
  'food_intake',
  'fluid_intake',
  'recommendation',
  'plan_revision',
  'reminder_response',
  'session_rpe',
] as const

export type ResearchKind = (typeof RESEARCH_KINDS)[number]

/**
 * Backend-only research record. Uses a pseudonymous participant id (never the user id/email),
 * the shared workout session id, units, provenance and explicit missing-value indicators.
 * Pre- and post-workout records are kept separate through `phase`.
 */
const ResearchRecordSchema = new mongoose.Schema(
  {
    participantId: { type: String, required: true, index: true },
    kind: { type: String, enum: RESEARCH_KINDS, required: true, index: true },
    sessionId: { type: String, index: true },
    phase: { type: String, enum: ['pre', 'during', 'post', 'general'], default: 'general' },
    occurredAt: { type: Date, required: true },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    units: { type: mongoose.Schema.Types.Mixed, default: {} },
    provenance: { type: String, default: 'APP_USER_ENTERED' },
    missing: { type: [String], default: [] },
    isDummyAccount: { type: Boolean, default: true },
  },
  { timestamps: true },
)

ResearchRecordSchema.index({ participantId: 1, kind: 1, sessionId: 1, occurredAt: 1 })

export const ResearchRecord = mongoose.model('ResearchRecord', ResearchRecordSchema)
