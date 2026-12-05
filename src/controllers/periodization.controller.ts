import axios from 'axios'
import { StatusCodes } from 'http-status-codes'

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
    const response = await periodizationService.forwardRequest(req.method, req.path, req.body)

    return res.status(response.status).json(response.data)
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.response) {
        return res.status(error.response.status).json(error.response.data)
      }

      return createResponse(res, StatusCodes.BAD_GATEWAY, 'Periodization service is unavailable')
    }

    next(error)
  }
}
