import { ReasonPhrases, StatusCodes } from 'http-status-codes'

import AppError from '../errors/AppError'
import { User } from '../models/user.model'
import authService from '../services/auth.service'
import createResponse from '../utils/createResponse'

import type { TypedRequest } from '../types/express'
import type { NextFunction, Response } from 'express'

interface LoginBody {
  email: string
  password: string
}
export const login = async (
  req: TypedRequest<LoginBody>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const { email } = req.body
    const { password } = req.body
    if (!email || !password)
      return createResponse(res, StatusCodes.BAD_REQUEST, 'email and password is required')
    const tokens = await authService.login(email, password)
    return createResponse(res, StatusCodes.OK, { ...tokens, type: 'Bearer' })
  } catch (error) {
    if (error instanceof AppError)
      return createResponse(res, StatusCodes.UNAUTHORIZED, 'Invalid credentials')
    next(error)
  }
}

interface RefreshTokenBody {
  refreshToken?: unknown
}

export const refresh = async (
  req: TypedRequest<RefreshTokenBody | undefined>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const refreshToken = req.body?.refreshToken
    if (typeof refreshToken !== 'string' || !refreshToken)
      return createResponse(res, StatusCodes.BAD_REQUEST, 'refreshToken is required')
    const tokens = await authService.refresh(refreshToken)
    return createResponse(res, StatusCodes.OK, { ...tokens, type: 'Bearer' })
  } catch (error) {
    if (error instanceof AppError)
      return createResponse(res, StatusCodes.UNAUTHORIZED, 'Invalid refresh token')
    next(error)
  }
}

export const logout = async (
  req: TypedRequest<RefreshTokenBody | undefined>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const refreshToken = req.body?.refreshToken
    if (typeof refreshToken !== 'string' || !refreshToken)
      return createResponse(res, StatusCodes.BAD_REQUEST, 'refreshToken is required')
    await authService.logout(refreshToken)
    return createResponse(res, StatusCodes.OK, ReasonPhrases.OK)
  } catch (error) {
    next(error)
  }
}

interface IntrospectBody {
  token?: unknown
}

export const introspect = async (
  req: TypedRequest<IntrospectBody | undefined>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.user?.id
    if (!id) return createResponse(res, StatusCodes.UNAUTHORIZED, ReasonPhrases.UNAUTHORIZED)
    const token = req.body?.token
    if (typeof token !== 'string' || !token)
      return createResponse(res, StatusCodes.BAD_REQUEST, 'token is required')
    return createResponse(res, StatusCodes.OK, await authService.introspect(token, id))
  } catch (error) {
    next(error)
  }
}

interface UpdatePasswordBody {
  password: string
}

export const updatePassword = async (
  req: TypedRequest<UpdatePasswordBody>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const id = req.user?.id
    if (!id) return createResponse(res, StatusCodes.UNAUTHORIZED, ReasonPhrases.UNAUTHORIZED)
    const user = await User.findById(id)
    if (!user) return createResponse(res, StatusCodes.NOT_FOUND, ReasonPhrases.NOT_FOUND)
    const tokens = await authService.updatePassword(user, req.body.password)
    return createResponse(res, StatusCodes.OK, { ...tokens, type: 'Bearer' })
  } catch (error) {
    next(error)
  }
}
