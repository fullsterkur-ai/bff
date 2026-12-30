import { ReasonPhrases, StatusCodes } from 'http-status-codes'

import athleteDiaryService from '../services/athlete-diary.service'
import createResponse from '../utils/createResponse'

import type { DiaryData } from '../services/athlete-diary.service'
import type { TypedRequest } from '../types/express'
import type { NextFunction, Request, Response } from 'express'

const LIST_KEYS = ['foods', 'drinks', 'sleep', 'reminders', 'workouts']

export const getDiary = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const owner = req.user?.id
    if (!owner) return createResponse(res, StatusCodes.UNAUTHORIZED, ReasonPhrases.UNAUTHORIZED)

    return createResponse(res, StatusCodes.OK, await athleteDiaryService.getDiary(owner))
  } catch (error) {
    next(error)
  }
}

interface SaveDiaryBody {
  revision: number
  data: DiaryData
}

export const saveDiary = async (
  req: TypedRequest<SaveDiaryBody>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const owner = req.user?.id
    if (!owner) return createResponse(res, StatusCodes.UNAUTHORIZED, ReasonPhrases.UNAUTHORIZED)

    const { revision, data } = req.body ?? {}
    if (!Number.isSafeInteger(revision) || revision < 0)
      return createResponse(res, StatusCodes.BAD_REQUEST, 'revision must be a whole number')
    if (!data || typeof data !== 'object' || Array.isArray(data))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'data must be an object')
    if (LIST_KEYS.some((key) => data[key] !== undefined && !Array.isArray(data[key])))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Diary records must be lists')

    const saved = await athleteDiaryService.saveDiary(owner, revision, data)
    if (saved === null)
      return createResponse(res, StatusCodes.CONFLICT, 'Diary changed on another device')

    return createResponse(res, StatusCodes.OK, { revision: saved })
  } catch (error) {
    next(error)
  }
}
