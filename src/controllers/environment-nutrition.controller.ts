import { createHash } from 'node:crypto'

import { StatusCodes } from 'http-status-codes'
import mongoose from 'mongoose'

import { NutritionPlan } from '../models/nutrition-plan.model'
import environmentNutritionService from '../services/environment-nutrition.service'
import createResponse from '../utils/createResponse'
import {
  toTeqsPayload,
  toTimingPayload,
  validateEnvironmentQuery,
  validateTeqsRequest,
  validateTimingRequest,
} from '../utils/environment-nutrition.validation'

import type { NextFunction, Request, Response } from 'express'

interface DiaryConsentDoc {
  data?: {
    researchConsent?: boolean
    consentVersion?: string
  }
}

interface RecommendationPlanBody {
  sessions?: Array<{ session_id?: string }>
}

export const getEnvironmentNutritionHealth = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const health = await environmentNutritionService.getHealth()
    return createResponse(res, StatusCodes.OK, health as object)
  } catch (error) {
    next(error)
  }
}

export const getCurrentEnvironment = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  const validation = validateEnvironmentQuery(req.query.city, req.query.country_code)
  if (!validation.valid) {
    return createResponse(res, StatusCodes.BAD_REQUEST, validation.message)
  }

  const city = (req.query.city as string).trim()
  const countryCode =
    typeof req.query.country_code === 'string'
      ? req.query.country_code.trim().toUpperCase()
      : undefined
  try {
    const environment = await environmentNutritionService.getCurrentEnvironment(city, countryCode)
    return createResponse(res, StatusCodes.OK, environment as object)
  } catch (error) {
    next(error)
  }
}

export const evaluateTeqs = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  const validation = validateTeqsRequest(req.body)
  if (!validation.valid) {
    return createResponse(res, StatusCodes.BAD_REQUEST, validation.message)
  }

  try {
    const result = await environmentNutritionService.evaluateTeqs(toTeqsPayload(req.body as object))
    return createResponse(res, StatusCodes.OK, result as object)
  } catch (error) {
    next(error)
  }
}

export const evaluateTiming = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  const validation = validateTimingRequest(req.body)
  if (!validation.valid) {
    return createResponse(res, StatusCodes.BAD_REQUEST, validation.message)
  }

  try {
    const result = await environmentNutritionService.evaluateTiming(
      toTimingPayload(req.body as object),
    )
    return createResponse(res, StatusCodes.OK, result as object)
  } catch (error) {
    next(error)
  }
}

export const evaluateRecommendations = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid request')
  }
  const ownerId = req.user?.id
  if (!ownerId) {
    return createResponse(res, StatusCodes.UNAUTHORIZED, 'Unauthorized')
  }
  const body = req.body as RecommendationPlanBody
  try {
    const result = await environmentNutritionService.evaluateRecommendations(body)
    const diary = (await mongoose.connection
      .collection('athletediaries')
      .findOne({ owner: ownerId })) as DiaryConsentDoc | null
    if (diary?.data?.researchConsent === true) {
      const fingerprint = createHash('sha256')
        .update(JSON.stringify({ context: body, result }))
        .digest('hex')
      const sessionIds = Array.isArray(body.sessions)
        ? body.sessions
            .map((s) => s.session_id)
            .filter((id): id is string => typeof id === 'string')
        : []
      await NutritionPlan.updateOne(
        { owner: ownerId, fingerprint },
        {
          $setOnInsert: {
            owner: ownerId,
            fingerprint,
            sessions: sessionIds,
            context: body,
            recommendation: result,
            consentVersion: diary.data.consentVersion,
          },
        },
        { upsert: true },
      )
    }
    return createResponse(res, StatusCodes.OK, result as object)
  } catch (error) {
    next(error)
  }
}
