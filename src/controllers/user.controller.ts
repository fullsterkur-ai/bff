import { ReasonPhrases, StatusCodes } from 'http-status-codes'
import mongoose from 'mongoose'

import { User } from '../models/user.model'
import userService from '../services/user.service'
import createResponse from '../utils/createResponse'
import { getValidationError } from '../utils/getValidationError'

import type { TypedRequest } from '../types/express'
import type { NextFunction, Request, Response } from 'express'

export const getUsers = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const users = await userService.getUsers()
    return createResponse(res, StatusCodes.OK, { users })
  } catch (error) {
    next(error)
  }
}

interface CreateUserBody {
  name: string
  email: string
  password: string
}

export const createUser = async (
  req: TypedRequest<CreateUserBody>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const { name, email, password } = req.body
    if (!name || !email || !password)
      return createResponse(res, StatusCodes.BAD_REQUEST, 'name, email, and password are required')
    const user = await userService.createUser(new User({ name, email, password }))
    return createResponse(res, StatusCodes.OK, { user })
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError)
      return createResponse(res, StatusCodes.BAD_REQUEST, getValidationError(error))
    next(error)
  }
}

export const getUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.params.id.toString()
    if (!mongoose.isValidObjectId(id))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')

    const user = await userService.getUserById(new mongoose.mongo.ObjectId(id))
    if (!user) return createResponse(res, StatusCodes.NOT_FOUND, 'User not found')

    return createResponse(res, StatusCodes.OK, user)
  } catch (error) {
    next(error)
  }
}

export const getMe = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.user?.id.toString()
    if (!mongoose.isValidObjectId(id))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')

    const user = await userService.getUserById(new mongoose.mongo.ObjectId(id))
    if (!user) return createResponse(res, StatusCodes.NOT_FOUND, 'User not found')

    return createResponse(res, StatusCodes.OK, user)
  } catch (error) {
    next(error)
  }
}

export const getMyPreferences = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.user?.id.toString()
    if (!mongoose.isValidObjectId(id))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')

    const preferences = await userService.getUserById(new mongoose.mongo.ObjectId(id), {
      preferences: true,
    })
    if (!preferences)
      return createResponse(res, StatusCodes.UNAUTHORIZED, ReasonPhrases.UNAUTHORIZED)

    return createResponse(res, StatusCodes.OK, preferences)
  } catch (error) {
    next(error)
  }
}

export const getMyGoals = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.user?.id.toString()
    if (!mongoose.isValidObjectId(id))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')

    const goals = await userService.getUserById(new mongoose.mongo.ObjectId(id), {
      experienceLevel: true,
      focus: true,
    })
    if (!goals) return createResponse(res, StatusCodes.UNAUTHORIZED, ReasonPhrases.UNAUTHORIZED)

    return createResponse(res, StatusCodes.OK, goals)
  } catch (error) {
    next(error)
  }
}

const _updateUserByIdHelper = async (
  id: string,
  req: TypedRequest<Partial<InstanceType<typeof User>>>,
  res: Response,
): Promise<Response | void> => {
  try {
    if (!mongoose.isValidObjectId(id))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')

    const { gender, birthdate, name } = req.body

    const update: Partial<InstanceType<typeof User>> = {}
    if (gender) update.gender = gender
    if (birthdate) update.birthdate = birthdate
    if (name) update.name = name

    const user = await userService.updateUserById(new mongoose.mongo.ObjectId(id), update)
    if (!user) return createResponse(res, StatusCodes.NOT_FOUND, 'User not found')

    return createResponse(res, StatusCodes.OK, user)
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError)
      return createResponse(res, StatusCodes.BAD_REQUEST, getValidationError(error))
    throw error
  }
}

export const updateUser = async (
  req: TypedRequest<Partial<InstanceType<typeof User>>> & { params: { id: string } },
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.params.id.toString()
    return _updateUserByIdHelper(id, req, res)
  } catch (error) {
    next(error)
  }
}

export const updateMe = async (
  req: TypedRequest<Partial<InstanceType<typeof User>>>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.user?.id.toString()
    if (!id) return createResponse(res, StatusCodes.UNAUTHORIZED, ReasonPhrases.UNAUTHORIZED)
    return _updateUserByIdHelper(id, req, res)
  } catch (error) {
    next(error)
  }
}

export const updateMyPreferences = async (
  req: TypedRequest<Partial<InstanceType<typeof User>['preferences']>>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.user?.id.toString()
    if (!mongoose.isValidObjectId(id))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')

    const { body } = req

    if (!body || Object.keys(body).length === 0)
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Body must not be empty')

    const allowedKeys = Object.keys(User.schema.obj.preferences as object)
    const illegalKeys = Object.keys(body).filter((key) => !allowedKeys.includes(key))
    if (illegalKeys.length > 0)
      return createResponse(
        res,
        StatusCodes.BAD_REQUEST,
        `Invalid preference fields: ${illegalKeys.join(', ')}`,
      )

    const user = await userService.updateUserPreferenceById(new mongoose.mongo.ObjectId(id), body)
    if (!user) return createResponse(res, StatusCodes.UNAUTHORIZED, ReasonPhrases.UNAUTHORIZED)
    return createResponse(res, StatusCodes.OK, { preferences: user.preferences })
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError)
      return createResponse(res, StatusCodes.BAD_REQUEST, getValidationError(error))
    next(error)
  }
}

interface UpdateGoalsBody {
  experienceLevel: number
  focus: string
}
export const updateMyGoals = async (
  req: TypedRequest<UpdateGoalsBody>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.user?.id.toString()
    if (!mongoose.isValidObjectId(id))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')

    const { body } = req

    if (!body || Object.keys(body).length === 0)
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Body must not be empty')

    const allowedKeys = ['focus', 'experienceLevel']
    const illegalKeys = Object.keys(body).filter((key) => !allowedKeys.includes(key))
    if (illegalKeys.length > 0)
      return createResponse(
        res,
        StatusCodes.BAD_REQUEST,
        `Invalid fields: ${illegalKeys.join(', ')}`,
      )

    const user = await userService.updateUserGoalsById(
      new mongoose.mongo.ObjectId(id),
      body.experienceLevel,
      body.focus,
    )
    if (!user) return createResponse(res, StatusCodes.UNAUTHORIZED, ReasonPhrases.UNAUTHORIZED)
    return createResponse(res, StatusCodes.OK, { user })
  } catch (error) {
    next(error)
  }
}

export const completeOnboarding = async (
  req: TypedRequest<Partial<InstanceType<typeof User>>>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.user?.id.toString()
    if (!mongoose.isValidObjectId(id))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')

    const { preferences, gender, weight, height, birthdate, experienceLevel, focus } = req.body
    const update: Partial<InstanceType<typeof User>> = {}
    if (preferences) update.preferences = preferences
    if (gender) update.gender = gender
    if (weight) update.weight = weight
    if (height) update.height = height
    if (birthdate) update.birthdate = new Date(birthdate.toString())
    if (experienceLevel) update.experienceLevel = experienceLevel
    if (focus) update.focus = focus

    const user = await userService.updateUserById(new mongoose.mongo.ObjectId(id), {
      onboarded: true,
      ...update,
    })
    if (!user) return createResponse(res, StatusCodes.UNAUTHORIZED, ReasonPhrases.UNAUTHORIZED)
    return createResponse(res, StatusCodes.OK, { user })
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError)
      return createResponse(res, StatusCodes.BAD_REQUEST, getValidationError(error))
    next(error)
  }
}

export const deleteUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.params.id.toString()
    if (!mongoose.isValidObjectId(id))
      return createResponse(res, StatusCodes.BAD_REQUEST, 'Invalid id')

    const user = await userService.deleteUserById(new mongoose.mongo.ObjectId(id))
    if (!user) return createResponse(res, StatusCodes.NOT_FOUND, 'User not found')
    return createResponse(res, StatusCodes.OK, user)
  } catch (error) {
    next(error)
  }
}

export const deleteMe = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.user?.id.toString()
    const user = await userService.deleteUserById(new mongoose.mongo.ObjectId(id))
    if (!user) return createResponse(res, StatusCodes.NOT_FOUND, 'User not found')
    return createResponse(res, StatusCodes.OK, user)
  } catch (error) {
    next(error)
  }
}
