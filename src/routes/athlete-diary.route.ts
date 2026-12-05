import { createHmac } from 'node:crypto'

import { Router } from 'express'
import mongoose from 'mongoose'

import { protect } from '../middlewares/auth.middleware'
import { NutritionPlan } from '../models/nutrition-plan.model'
import { SessionEffort } from '../models/session-effort.model'
import { User } from '../models/user.model'
import environmentNutritionService from '../services/environment-nutrition.service'
import createResponse from '../utils/createResponse'

interface WorkoutEntry {
  id?: string
  completed?: boolean
  rpeContext?: object
  [key: string]: unknown
}

interface DiaryPayload {
  researchConsent?: boolean
  workouts?: WorkoutEntry[]
  sleep?: Array<Record<string, unknown>>
  foods?: Array<Record<string, unknown>>
  drinks?: Array<Record<string, unknown>>
  reminders?: Array<Record<string, unknown>>
  moods?: Record<string, unknown>
  moodRecordedAt?: Record<string, unknown>
  gym?: unknown
  city?: unknown
  gymTemperature?: number | null
  gymTemperatureUpdatedAt?: unknown
  [key: string]: unknown
}

interface ExportRecord extends Record<string, unknown> {
  participant: string
  kind: string
}

const schema = new mongoose.Schema(
  {
    owner: { type: String, required: true, unique: true },
    revision: { type: Number, default: 0 },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
)

const Diary = mongoose.model('AthleteDiary', schema)
const router = Router()
router.use(protect)

let ownerIndex: Promise<string> | undefined

router.use(async (_req, _res, next) => {
  try {
    ownerIndex ??= Diary.collection.createIndex({ owner: 1 }, { unique: true })
    await ownerIndex
    next()
  } catch (error) {
    ownerIndex = undefined
    next(error)
  }
})

router.get('/', async (req, res, next) => {
  const ownerId = req.user?.id
  if (!ownerId) {
    return createResponse(res, 401, 'Unauthorized')
  }
  try {
    const row = await Diary.findOne({ owner: ownerId }).lean()
    const userDoc = mongoose.isValidObjectId(ownerId)
      ? await User.findById(ownerId).select('weight').lean()
      : null
    const efforts = await SessionEffort.find({ owner: ownerId })
      .select('sessionId actualSessionRpe')
      .lean()
    const storedData =
      row?.data && typeof row.data === 'object' ? (row.data as Record<string, unknown>) : {}
    const data: Record<string, unknown> = {
      ...(storedData.bodyWeightKg === undefined && typeof userDoc?.weight === 'number'
        ? { bodyWeightKg: userDoc.weight }
        : {}),
      ...storedData,
      ...(efforts.length
        ? {
            sessionEfforts: Object.fromEntries(
              efforts.map((e) => [e.sessionId, e.actualSessionRpe]),
            ),
          }
        : {}),
    }
    return createResponse(res, 200, { revision: row?.revision ?? 0, data })
  } catch (error) {
    next(error)
  }
})

router.put('/', async (req, res, next) => {
  const ownerId = req.user?.id
  if (!ownerId) {
    return createResponse(res, 401, 'Unauthorized')
  }
  const body = (req.body ?? {}) as { revision?: unknown; data?: unknown }
  const { revision, data } = body
  if (
    typeof revision !== 'number' ||
    !Number.isSafeInteger(revision) ||
    revision < 0 ||
    !data ||
    typeof data !== 'object' ||
    Array.isArray(data)
  ) {
    return createResponse(res, 400, 'Invalid diary update')
  }
  const recordData = data as Record<string, unknown>
  if (
    ['foods', 'drinks', 'sleep', 'reminders', 'workouts'].some(
      (key) => recordData[key] !== undefined && !Array.isArray(recordData[key]),
    )
  ) {
    return createResponse(res, 400, 'Diary records must be lists')
  }
  if (JSON.stringify(recordData).length > 350000) {
    return createResponse(res, 413, 'Diary exceeds supported size')
  }
  try {
    let row
    if (revision === 0) {
      try {
        row = await Diary.create({ owner: ownerId, revision: 1, data: recordData })
      } catch (error) {
        if ((error as { code?: number }).code === 11000) {
          return createResponse(res, 409, 'Diary changed on another device. Reload and retry.')
        }
        throw error
      }
    } else {
      row = await Diary.findOneAndUpdate(
        { owner: ownerId, revision },
        { $set: { data: recordData }, $inc: { revision: 1 } },
        { returnDocument: 'after' },
      )
      if (!row) {
        return createResponse(res, 409, 'Diary changed on another device. Reload and retry.')
      }
    }
    return createResponse(res, 200, { revision: row.revision })
  } catch (error) {
    next(error)
  }
})

router.put('/sessions/:sessionId/effort', async (req, res, next) => {
  const ownerId = req.user?.id
  if (!ownerId) {
    return createResponse(res, 401, 'Unauthorized')
  }
  const actual = (req.body as { actualSessionRpe?: unknown } | undefined)?.actualSessionRpe
  if (typeof actual !== 'number' || !Number.isFinite(actual) || actual < 0 || actual > 10) {
    return createResponse(res, 400, 'Choose a whole-session effort between 0 and 10.')
  }
  try {
    const diary = await Diary.findOne({ owner: ownerId }).lean()
    const diaryData = (diary?.data ?? {}) as DiaryPayload
    const session = (diaryData.workouts ?? []).find(
      (s) => s.id === req.params.sessionId && s.completed === true,
    )
    if (!session || typeof session.id !== 'string') {
      return createResponse(res, 404, 'Completed workout session unavailable.')
    }
    let prediction: unknown
    let predictionAvailability = 'MISSING_MEASURED_CONTEXT'
    if (diaryData.researchConsent === true && session.rpeContext) {
      try {
        prediction = await environmentNutritionService.predictRpe(session.rpeContext)
        predictionAvailability = 'AVAILABLE'
      } catch {
        predictionAvailability = 'UNAVAILABLE'
      }
    }
    await SessionEffort.collection.createIndex({ owner: 1, sessionId: 1 }, { unique: true })
    await SessionEffort.updateOne(
      { owner: ownerId, sessionId: session.id },
      {
        $set: {
          actualSessionRpe: actual,
          observedAt: new Date(),
          prediction,
          predictionAvailability,
        },
      },
      { upsert: true, runValidators: true },
    )
    return createResponse(res, 200, { saved: true })
  } catch (error) {
    next(error)
  }
})

router.get('/export', async (req, res, next) => {
  const ownerId = req.user?.id
  if (!ownerId) {
    return createResponse(res, 401, 'Unauthorized')
  }
  const secret = process.env.JWT_SECRET ?? ''
  if (!secret) {
    return createResponse(res, 500, 'Server configuration error')
  }
  try {
    const row = await Diary.findOne({ owner: ownerId }).lean()
    const diaryData = (row?.data ?? {}) as DiaryPayload
    if (diaryData.researchConsent !== true) {
      return createResponse(res, 403, 'Research consent is required for this export.')
    }
    const participant = createHmac('sha256', secret).update(ownerId).digest('hex')
    const listKinds = ['sleep', 'foods', 'drinks', 'reminders'] as const
    const records: ExportRecord[] = listKinds.flatMap((kind) =>
      (diaryData[kind] ?? []).map((record) => ({
        ...record,
        participant,
        kind,
      })),
    )
    for (const [day, mood] of Object.entries(diaryData.moods ?? {})) {
      const recordedAt = diaryData.moodRecordedAt?.[day] ?? null
      records.push({
        participant,
        kind: 'mood',
        day,
        mood,
        time: recordedAt,
        missing: recordedAt ? ['session_id'] : ['session_id', 'observed_at'],
      })
    }
    for (const session of diaryData.workouts ?? []) {
      records.push({
        ...session,
        participant,
        kind: 'workout_context',
        sessionId: session.id,
        missing: session.id ? [] : ['session_id'],
      })
    }
    if (diaryData.gym || diaryData.city) {
      const hasTemp = diaryData.gymTemperature !== null && diaryData.gymTemperature !== undefined
      records.push({
        participant,
        kind: 'environment',
        gym: diaryData.gym,
        city: diaryData.city,
        temperatureC: diaryData.gymTemperature ?? null,
        time: diaryData.gymTemperatureUpdatedAt ?? null,
        provenance: hasTemp ? 'USER_ENTERED' : 'SAVED_PREFERENCE',
        missing: ['session_id', ...(diaryData.gymTemperatureUpdatedAt ? [] : ['observed_at'])],
      })
    }
    const effort = await SessionEffort.find({ owner: ownerId }).lean()
    for (const entry of effort) {
      records.push({
        participant,
        kind: 'session_effort',
        sessionId: entry.sessionId,
        actualSessionRpe: entry.actualSessionRpe,
        observedAt: entry.observedAt,
        prediction: entry.prediction,
        predictionAvailability: entry.predictionAvailability,
      })
    }
    const plans = await NutritionPlan.find({ owner: ownerId }).sort({ createdAt: 1 }).lean()
    for (const plan of plans) {
      const planContext: unknown = plan.context
      const planRec: unknown = plan.recommendation
      records.push({
        participant,
        kind: 'recommendation',
        time: plan.createdAt,
        sessionIds: plan.sessions,
        context: planContext,
        recommendation: planRec,
      })
    }
    if (req.query.format === 'csv') {
      const cell = (value: unknown): string => '"' + String(value ?? '').replace(/"/g, '""') + '"'
      res.type('text/csv').attachment('athlete-research.csv')
      return res.send(
        [
          'participant,kind,record',
          ...records.map((r) =>
            [cell(participant), cell(r.kind), cell(JSON.stringify(r))].join(','),
          ),
        ].join('\r\n'),
      )
    }
    return createResponse(res, 200, { records })
  } catch (error) {
    next(error)
  }
})

export default router
