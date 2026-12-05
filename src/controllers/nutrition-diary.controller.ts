import { StatusCodes } from 'http-status-codes'
import mongoose from 'mongoose'

import { DiarySnapshot, RESEARCH_KINDS, ResearchRecord } from '../models/nutrition-diary.model'
import createResponse from '../utils/createResponse'
import { pseudonymize, toCsv } from '../utils/research-export'

import { evaluateRecommendations } from './environment-nutrition.controller'

import type { NextFunction, Request, Response } from 'express'

interface CanonicalDiaryConsent {
  owner?: unknown
  data?: {
    researchConsent?: boolean
  }
}

const userObjectId = (req: Request): mongoose.Types.ObjectId | null => {
  const id = req.user?.id?.toString()
  return id && mongoose.isValidObjectId(id) ? new mongoose.Types.ObjectId(id) : null
}

export const getDiary = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const user = userObjectId(req)
    if (!user) {
      return createResponse(res, StatusCodes.UNAUTHORIZED, 'Unauthorized')
    }
    const snapshot = await DiarySnapshot.findOne({ user }).lean()
    const snapshotData: unknown = snapshot?.data ?? null
    return createResponse(res, StatusCodes.OK, {
      data: snapshotData,
      researchConsent: snapshot?.researchConsent ?? false,
      updatedAt: snapshot?.updatedAt ?? null,
    })
  } catch (error) {
    next(error)
  }
}

export const putDiary = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const user = userObjectId(req)
    if (!user) {
      return createResponse(res, StatusCodes.UNAUTHORIZED, 'Unauthorized')
    }
    const body = req.body as { data?: unknown; researchConsent?: unknown }
    if (typeof body?.data !== 'object' || body.data === null || Array.isArray(body.data)) {
      return createResponse(res, StatusCodes.BAD_REQUEST, 'data must be an object')
    }
    if (JSON.stringify(body.data).length > 1_000_000) {
      return createResponse(res, StatusCodes.REQUEST_TOO_LONG, 'Diary is too large')
    }

    const set: Record<string, unknown> = { data: body.data }
    if (typeof body.researchConsent === 'boolean') {
      set.researchConsent = body.researchConsent
    }
    const saved = await DiarySnapshot.findOneAndUpdate(
      { user },
      { $set: set },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    ).lean()
    return createResponse(res, StatusCodes.OK, {
      researchConsent: saved?.researchConsent ?? false,
      updatedAt: saved?.updatedAt ?? null,
    })
  } catch (error) {
    next(error)
  }
}

export const evaluateRecommendationPlan = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  return evaluateRecommendations(req, res, next)
}

interface IncomingRecord {
  kind?: unknown
  sessionId?: unknown
  phase?: unknown
  occurredAt?: unknown
  payload?: unknown
  units?: unknown
  provenance?: unknown
  missing?: unknown
}

/** Stores research records only for athletes who opted in, with a pseudonymous id. */
export const recordResearch = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const user = userObjectId(req)
    if (!user) {
      return createResponse(res, StatusCodes.UNAUTHORIZED, 'Unauthorized')
    }

    const primary = (await mongoose.connection
      .collection('athletediaries')
      .findOne(
        { owner: user.toString() },
        { projection: { 'data.researchConsent': 1 } },
      )) as CanonicalDiaryConsent | null
    const snapshot = primary
      ? null
      : await DiarySnapshot.findOne({ user }).select('researchConsent').lean()
    const consent = primary
      ? primary.data?.researchConsent === true
      : snapshot?.researchConsent === true
    if (!consent) {
      return createResponse(res, StatusCodes.OK, { stored: 0, reason: 'no_consent' })
    }

    const incoming = (req.body as { records?: IncomingRecord[] })?.records
    if (!Array.isArray(incoming) || incoming.length === 0 || incoming.length > 200) {
      return createResponse(res, StatusCodes.BAD_REQUEST, 'records must contain 1-200 items')
    }

    const participantId = pseudonymize(user.toString())
    const docs = []
    for (const r of incoming) {
      const kind = typeof r.kind === 'string' ? r.kind : ''
      const occurredAt = new Date(typeof r.occurredAt === 'string' ? r.occurredAt : '')
      if (!(RESEARCH_KINDS as readonly string[]).includes(kind) || Number.isNaN(+occurredAt)) {
        continue
      }
      const phase =
        typeof r.phase === 'string' && ['pre', 'during', 'post', 'general'].includes(r.phase)
          ? r.phase
          : 'general'
      docs.push({
        participantId,
        kind,
        sessionId: typeof r.sessionId === 'string' ? r.sessionId.slice(0, 120) : undefined,
        phase,
        occurredAt,
        payload: typeof r.payload === 'object' && r.payload !== null ? r.payload : {},
        units: typeof r.units === 'object' && r.units !== null ? r.units : {},
        provenance:
          typeof r.provenance === 'string' ? r.provenance.slice(0, 60) : 'APP_USER_ENTERED',
        missing: Array.isArray(r.missing) ? r.missing.filter((m) => typeof m === 'string') : [],
        isDummyAccount: process.env.RESEARCH_DUMMY_ACCOUNTS !== 'false',
      })
    }
    if (docs.length) {
      await ResearchRecord.insertMany(docs)
    }
    return createResponse(res, StatusCodes.OK, { stored: docs.length })
  } catch (error) {
    next(error)
  }
}

/** Admin-only export: JSON (default) or CSV. Only pseudonymous ids are ever exported. */
export const exportResearch = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const canonical = (await mongoose.connection
      .collection('athletediaries')
      .find({}, { projection: { owner: 1, 'data.researchConsent': 1 } })
      .toArray()) as CanonicalDiaryConsent[]
    const knownOwners = new Set(canonical.map((d) => String(d.owner ?? '')))
    const legacy = await DiarySnapshot.find({ researchConsent: true }).select('user').lean()
    const consentingOwners = [
      ...canonical.filter((d) => d.data?.researchConsent === true).map((d) => String(d.owner)),
      ...legacy.filter((d) => !knownOwners.has(d.user.toString())).map((d) => d.user.toString()),
    ]
    const filter: Record<string, unknown> = {
      participantId: { $in: consentingOwners.map(pseudonymize) },
    }
    if (typeof req.query.kind === 'string' && req.query.kind) {
      filter.kind = req.query.kind
    }
    const rows = await ResearchRecord.find(filter).sort({ occurredAt: 1 }).limit(50000).lean()
    if (req.query.format === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8')
      res.setHeader('Content-Disposition', 'attachment; filename="c4-research-export.csv"')
      return res.status(StatusCodes.OK).send(toCsv(rows))
    }
    return createResponse(res, StatusCodes.OK, { count: rows.length, records: rows })
  } catch (error) {
    next(error)
  }
}
