/**
 * Authentication Controller
 *
 * Express request handlers for local login (POST /auth/login),
 * Google OAuth 2.0 login/signup (POST /auth/google), and password updates.
 */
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
    const token = await authService.login(email, password)
    return createResponse(res, StatusCodes.OK, { token, type: 'Bearer' })
  } catch (error) {
    if (error instanceof AppError)
      return createResponse(res, StatusCodes.UNAUTHORIZED, 'Invalid credentials')
    next(error)
  }
}

interface GoogleAuthBody {
  idToken?: string
  accessToken?: string
}

// Exchanges a verified Google ID token or access token for a BFF Bearer JWT
export const googleAuth = async (
  req: TypedRequest<GoogleAuthBody>,
  res: Response,
  next: NextFunction,
): Promise<Response | void> => {
  try {
    const { idToken, accessToken } = req.body
    if (!idToken && !accessToken)
      return createResponse(res, StatusCodes.BAD_REQUEST, 'idToken or accessToken is required')

    const result = await authService.loginWithGoogle(idToken, accessToken)
    return createResponse(res, StatusCodes.OK, {
      token: result.token,
      type: 'Bearer',
      isNewUser: result.isNewUser,
      onboarded: result.onboarded,
    })
  } catch (error) {
    if (error instanceof AppError)
      return createResponse(res, StatusCodes.UNAUTHORIZED, error.message || 'Google login failed')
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
    await authService.updatePassword(user, req.body.password)
    return createResponse(res, StatusCodes.OK, ReasonPhrases.OK)
  } catch (error) {
    next(error)
  }
}
