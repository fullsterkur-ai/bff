import axios from 'axios'
import { ReasonPhrases, StatusCodes } from 'http-status-codes'

import { logger } from '../core/logger'
import periodizationService from '../services/periodization.service'
import createResponse from '../utils/createResponse'

import type { NextFunction, Request, Response } from 'express'

export const getPeriodization = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const details = await periodizationService.getServiceDetails()
    const health = await periodizationService.getHealth()

    return createResponse(res, StatusCodes.OK, {
      ...details,
      ...health,
    })
  } catch (error) {
    next(error)
  }
}

export const proxyPeriodization = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const response = await periodizationService.forwardRequest(
      req.method,
      req.originalUrl,
      req.body,
      req.user?.id,
    )

    return res.status(response.status).json(response.data)
  } catch (error) {
    // Handle rejected endpoints and methods.
    if (error instanceof Error && 'statusCode' in error && typeof error.statusCode === 'number') {
      return createResponse(res, error.statusCode, error.message)
    }

    // Handle errors returned by the Python service.
    if (axios.isAxiosError(error)) {
      const responseData: unknown = error.response?.data

      logger.error('Periodization service error', {
        status: error.response?.status,
        data: responseData,
        url: error.config?.url,
        baseURL: error.config?.baseURL,
      })

      if (error.response) {
        return res.status(error.response.status).json(responseData)
      }
      logger.error('Periodization service is unavailable')
      return createResponse(res, StatusCodes.BAD_GATEWAY, ReasonPhrases.BAD_GATEWAY)
    }

    next(error)
  }
}
