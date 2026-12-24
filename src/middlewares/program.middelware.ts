import { StatusCodes } from 'http-status-codes'
import mongoose from 'mongoose'

import { Program } from '../models/program.model'
import { UserRole } from '../models/user.model'
import createResponse from '../utils/createResponse'

import type { NextFunction, Request, Response } from 'express'

export const canManageProgram = (program: { createdBy: unknown }, req: Request): boolean => {
  const { createdBy } = program

  let creatorId: string | undefined

  if (typeof createdBy === 'string') {
    creatorId = createdBy
  } else if (createdBy !== null && typeof createdBy === 'object' && '_id' in createdBy) {
    const id = (createdBy as { _id?: unknown })._id
    creatorId = id === null ? undefined : String(id)
  } else if (createdBy !== null) {
    creatorId = String(createdBy)
  }

  const isAdmin = req.user?.roles.includes(UserRole.ADMIN) === true
  const isCreator = creatorId === req.user?.id

  return isAdmin || isCreator
}

export const requireProgramManager = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.params.id.toString()

    if (!mongoose.isValidObjectId(id)) {
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid program ID')
    }

    const program = await Program.findOne({ _id: id, isActive: true })

    if (!program) {
      return createResponse(res, StatusCodes.NOT_FOUND, 'Program not found')
    }

    if (!canManageProgram(program, req)) {
      return createResponse(
        res,
        StatusCodes.FORBIDDEN,
        'You are not authorized to manage this program',
      )
    }

    res.locals.program = program
    next()
  } catch (error) {
    next(error)
  }
}
