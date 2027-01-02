import axios from 'axios'
import { ReasonPhrases, StatusCodes } from 'http-status-codes'
import mongoose from 'mongoose'

import { logger } from '../core/logger'
import NotFoundError from '../errors/NotFoundError'
import liftAnalyzerService from '../services/lift-analyzer.service'
import liftAnalyzerQueueService from '../services/lift-analyzer-queue.service'
import mediaService from '../services/media.service'
import createResponse from '../utils/createResponse'

import type { TypedRequest } from '../types/express'
import type { NextFunction, Request, Response } from 'express'

export const getLiftAnalyzer = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const details = await liftAnalyzerService.getServiceDetails()
    const health = await liftAnalyzerService.getHealth()
    return createResponse(res, StatusCodes.OK, { ...details, ...health })
  } catch (error) {
    if (axios.isAxiosError(error) && !error.response) {
      logger.error('Lift analyzer unreachable', {
        message: error.message,
        code: error.code,
        method: error.config?.method,
        url: error.config?.url,
      })
      return createResponse(res, StatusCodes.SERVICE_UNAVAILABLE, ReasonPhrases.SERVICE_UNAVAILABLE)
    }
    next(error)
  }
}

export const analyzeFootage = async (
  req: TypedRequest<{ uuid?: string }>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const userId = req.user?.id
    if (!mongoose.isValidObjectId(userId))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')

    const { uuid } = req.body
    if (!uuid || typeof uuid !== 'string')
      return createResponse(res, StatusCodes.BAD_REQUEST, ReasonPhrases.BAD_REQUEST)

    const media = await mediaService.getMediaForUserWithUUID(
      new mongoose.Types.ObjectId(userId),
      uuid.toString().trim(),
    )
    if (!media) return createResponse(res, StatusCodes.NOT_FOUND, ReasonPhrases.NOT_FOUND)
    if (!media.created || !media.uuid)
      return createResponse(res, StatusCodes.FAILED_DEPENDENCY, ReasonPhrases.FAILED_DEPENDENCY)
    await liftAnalyzerQueueService.send({
      action: 'process.start',
      analysisId: media.uuid,
    })
    return createResponse(res, StatusCodes.CREATED, ReasonPhrases.CREATED)
  } catch (error) {
    if (axios.isAxiosError(error) && !error.response) {
      logger.error('Lift analyzer unreachable', {
        message: error.message,
        code: error.code,
        method: error.config?.method,
        url: error.config?.url,
      })
      return createResponse(res, StatusCodes.SERVICE_UNAVAILABLE, ReasonPhrases.SERVICE_UNAVAILABLE)
    }
    next(error)
  }
}

export const getAnalysis = async (
  req: TypedRequest<unknown, { analysisId?: string }>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const userId = req.user?.id
    const { analysisId } = req.params

    if (!mongoose.isValidObjectId(userId))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')
    if (!analysisId || typeof analysisId !== 'string')
      return createResponse(res, StatusCodes.BAD_REQUEST, ReasonPhrases.BAD_REQUEST)

    const media = await mediaService.getMediaForUserWithUUID(
      new mongoose.Types.ObjectId(userId),
      analysisId.toString().trim(),
    )
    if (!media) return createResponse(res, StatusCodes.NOT_FOUND, ReasonPhrases.NOT_FOUND)

    const analysis = await liftAnalyzerService.getAnalysis(analysisId)
    return createResponse(res, StatusCodes.OK, analysis)
  } catch (error) {
    if (axios.isAxiosError(error) && !error.response) {
      logger.error('Lift analyzer unreachable', {
        message: error.message,
        code: error.code,
        method: error.config?.method,
        url: error.config?.url,
      })
      return createResponse(res, StatusCodes.SERVICE_UNAVAILABLE, ReasonPhrases.SERVICE_UNAVAILABLE)
    }
    if (error instanceof NotFoundError)
      return createResponse(res, StatusCodes.NOT_FOUND, ReasonPhrases.NOT_FOUND)
    next(error)
  }
}
