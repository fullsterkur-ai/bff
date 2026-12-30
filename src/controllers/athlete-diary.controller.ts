import { ReasonPhrases, StatusCodes } from 'http-status-codes'
import mongoose from 'mongoose'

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
    const userId = req.user?.id
    if (!mongoose.isValidObjectId(userId))
      return createResponse(res, StatusCodes.UNAUTHORIZED, ReasonPhrases.UNAUTHORIZED)

    return createResponse(
      res,
      StatusCodes.OK,
      await athleteDiaryService.getDiary(new mongoose.Types.ObjectId(userId)),
    )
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
    const userId = req.user?.id
    if (!mongoose.isValidObjectId(userId))
      return createResponse(res, StatusCodes.UNAUTHORIZED, ReasonPhrases.UNAUTHORIZED)

    const { data, ...body } = req.body ?? {}
    const revision = typeof body.revision === 'number' ? body.revision : -1
    if (!Number.isSafeInteger(revision) || revision < 0)
      return createResponse(res, StatusCodes.BAD_REQUEST, 'revision must be a whole number')
    if (!data || typeof data !== 'object' || Array.isArray(data))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'data must be an object')
    if (LIST_KEYS.some((key) => data[key] !== undefined && !Array.isArray(data[key])))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Diary records must be lists')

    const saved = await athleteDiaryService.saveDiary(
      new mongoose.Types.ObjectId(userId),
      revision,
      data,
    )
    if (saved === null)
      return createResponse(res, StatusCodes.CONFLICT, 'Diary changed on another device')

    return createResponse(res, StatusCodes.OK, { revision: saved })
  } catch (error) {
    next(error)
  }
}
