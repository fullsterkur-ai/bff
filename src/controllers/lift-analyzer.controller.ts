import { randomUUID } from 'crypto'
import { StatusCodes } from 'http-status-codes'

import blobStorageService from '../services/blob-storage.service'
import liftAnalyzerService from '../services/lift-analyzer.service'
import LiftAnalyzerQueue from '../services/lift-analyzer-queue.service'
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
    next(error)
  }
}

export const initiateAnalyzis = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const analysisId = randomUUID()
    const uploadUrl = blobStorageService.getSasUrl(
      'AZURE_LIFTING_FOOTAGE_CONTAINER_NAME',
      analysisId,
    )
    return createResponse(res, StatusCodes.OK, { uploadUrl, analysisId })
  } catch (error) {
    next(error)
  }
}

interface ProcessAnalysisBody {
  analysisId: string
}

export const processAnalysis = async (
  req: TypedRequest<ProcessAnalysisBody>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const { analysisId } = req.body
    if (!analysisId) return createResponse(res, StatusCodes.BAD_REQUEST, 'analysisId is required')
    const analyzerQueue = new LiftAnalyzerQueue()
    await analyzerQueue.send({ analysisId, action: 'process.start' })
    return createResponse(res, StatusCodes.NO_CONTENT, null)
  } catch (error) {
    next(error)
  }
}
