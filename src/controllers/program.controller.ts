import { StatusCodes } from 'http-status-codes'
import mongoose from 'mongoose'

import { Program } from '../models/program.model'
import { UserRole } from '../models/user.model'
import createResponse from '../utils/createResponse'

import type { NextFunction, Request, Response } from 'express'

type ProgramGoal = 'Strength' | 'Bodybuilding' | 'Endurance' | 'Fat loss'

type ProgramLevel = 'Beginner' | 'Intermediate' | 'Advanced'

interface ProgramRequestBody {
  name?: string
  goal?: ProgramGoal
  level?: ProgramLevel
  durationWeeks?: number
  daysPerWeek?: number
  description?: string
  equipment?: string
}

const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const canManageProgram = (program: { createdBy: unknown }, req: Request): boolean => {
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

// GET /programs
export const getPrograms = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const search = String(req.query.search ?? '').trim()
    const goal = String(req.query.goal ?? '').trim()

    const filter: Record<string, unknown> = {
      isActive: true,
    }

    if (goal && goal.toLowerCase() !== 'all') {
      filter.goal = goal
    }

    if (search) {
      const searchRegex = new RegExp(escapeRegex(search), 'i')
      filter.$or = [{ name: searchRegex }, { description: searchRegex }]
    }

    const programs = await Program.find(filter)
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name')
      .lean()

    const programsWithPermissions = programs.map((program) => ({
      ...program,
      canManage: canManageProgram(program, req),
    }))

    return createResponse(res, StatusCodes.OK, {
      programs: programsWithPermissions,
    })
  } catch (error) {
    next(error)
  }
}

// GET /programs/:id
export const getProgram = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.params.id.toString()

    if (!mongoose.isValidObjectId(id)) {
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid program ID')
    }

    const program = await Program.findOne({
      _id: id,
      isActive: true,
    }).populate('createdBy', 'name')

    if (!program) {
      return createResponse(res, StatusCodes.NOT_FOUND, 'Program not found')
    }

    const programData = {
      ...program.toObject(),
      canManage: canManageProgram(program, req),
    }

    return createResponse(res, StatusCodes.OK, {
      program: programData,
    })
  } catch (error) {
    next(error)
  }
}

// POST /programs
export const createProgram = async (
  req: Request<Record<string, string>, unknown, ProgramRequestBody>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const { name, goal, level, durationWeeks, daysPerWeek, description, equipment } = req.body

    if (
      !name?.trim() ||
      !goal ||
      !level ||
      !durationWeeks ||
      !daysPerWeek ||
      !description?.trim() ||
      !equipment?.trim()
    ) {
      return createResponse(res, StatusCodes.BAD_REQUEST, 'All program fields are required')
    }

    const program = await Program.create({
      name,
      goal: goal as ProgramGoal,
      level: level as ProgramLevel,
      durationWeeks,
      daysPerWeek,
      description,
      equipment,
      createdBy: req.user?.id,
    })

    return createResponse(res, StatusCodes.CREATED, { program })
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return createResponse(res, StatusCodes.BAD_REQUEST, error.message)
    }

    next(error)
  }
}

// PUT /programs/:id
export const updateProgram = async (
  req: Request<Record<string, string>, unknown, ProgramRequestBody>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.params.id.toString()

    if (!mongoose.isValidObjectId(id)) {
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid program ID')
    }

    // Find the active program.
    const program = await Program.findOne({
      _id: id,
      isActive: true,
    })

    if (!program) {
      return createResponse(res, StatusCodes.NOT_FOUND, 'Program not found')
    }

    // Only the creator or an admin can update it.
    if (!canManageProgram(program, req)) {
      return createResponse(
        res,
        StatusCodes.FORBIDDEN,
        'You are not authorized to update this program',
      )
    }

    const allowedFields: (keyof ProgramRequestBody)[] = [
      'name',
      'goal',
      'level',
      'durationWeeks',
      'daysPerWeek',
      'description',
      'equipment',
    ]

    const update: Partial<ProgramRequestBody> = {}

    for (const field of allowedFields) {
      const value = req.body[field]

      if (value !== undefined) {
        Object.assign(update, { [field]: value })
      }
    }

    if (Object.keys(update).length === 0) {
      return createResponse(res, StatusCodes.BAD_REQUEST, 'No fields provided for update')
    }

    program.set(update)

    await program.save()

    return createResponse(res, StatusCodes.OK, { program })
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return createResponse(res, StatusCodes.BAD_REQUEST, error.message)
    }

    next(error)
  }
}

// DELETE /programs/:id
// Soft delete: the record remains in MongoDB but is hidden from the catalogue.
export const deleteProgram = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.params.id.toString()

    if (!mongoose.isValidObjectId(id)) {
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid program ID')
    }

    const program = await Program.findOne({
      _id: id,
      isActive: true,
    })

    if (!program) {
      return createResponse(res, StatusCodes.NOT_FOUND, 'Program not found')
    }

    // Only the creator or an admin can delete it.
    if (!canManageProgram(program, req)) {
      return createResponse(
        res,
        StatusCodes.FORBIDDEN,
        'You are not authorized to delete this program',
      )
    }

    program.isActive = false

    await program.save()

    return createResponse(res, StatusCodes.OK, {
      message: 'Program deleted successfully',
    })
  } catch (error) {
    next(error)
  }
}
