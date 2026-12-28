import crypto from 'node:crypto'

import bcrypt from 'bcrypt'
import dotenv from 'dotenv'
import jwt from 'jsonwebtoken'

import { logger } from '../core/logger'
import AppError from '../errors/AppError'
import NotFoundError from '../errors/NotFoundError'
import UnauthorizedError from '../errors/UnauthorizedError'
import { RefreshToken } from '../models/refresh-token.model'
import { User } from '../models/user.model'

import type { AuthUser } from '../types/express'

dotenv.config()

const REFRESH_TOKEN_LIFETIME = 30 * 24 * 60 * 60 * 1000 // 30 days
// A used refresh token still works for a short time, so the client can try
// again if the response was lost on a bad connection.
const USED_TOKEN_LIFETIME = 60 * 1000 // 1 minute

export interface AuthTokens {
  token: string
  refreshToken: string
}

export interface TokenInfo {
  active: boolean
  token_type?: 'access_token' | 'refresh_token'
  sub?: string
  exp?: number // seconds, same as in the JWT
}

const ensureJwtSecret = (): void => {
  if (!process.env.JWT_SECRET) {
    logger.error('JWT_SECRET is not present in .env')
    logger.info('Generate one with openssl rand -base64 32')
    throw new AppError('JWT_SECRET is not present in .env')
  }
}

const hashPassword = async (password: string): Promise<string> => {
  const saltRounds = 10
  return await bcrypt.hash(password, saltRounds)
}

const verifyPassword = async (password: string, hash: string): Promise<boolean> => {
  return await bcrypt.compare(password, hash)
}

const createToken = (user: InstanceType<typeof User>): string | void => {
  if (!process.env.JWT_SECRET) return ensureJwtSecret()
  return jwt.sign(
    { id: user._id, name: user.name, email: user.email, roles: user.roles },
    process.env.JWT_SECRET,
    {
      expiresIn: '1h',
    },
  )
}

const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex')
}

const createTokens = async (user: InstanceType<typeof User>): Promise<AuthTokens> => {
  const token = createToken(user)
  if (!token) throw new AppError('Could not create the access token')

  const refreshToken = crypto.randomBytes(32).toString('base64url')
  await RefreshToken.create({
    user: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_LIFETIME),
  })
  return { token, refreshToken }
}

const login = async (email: string, password: string): Promise<AuthTokens> => {
  const user = await User.findOne({ email })
  if (!user) throw new NotFoundError()
  if (!(await verifyPassword(password, user.password))) throw new UnauthorizedError()
  return createTokens(user)
}

const refresh = async (refreshToken: string): Promise<AuthTokens> => {
  const now = Date.now()
  const saved = await RefreshToken.findOneAndUpdate(
    { tokenHash: hashToken(refreshToken), expiresAt: { $gt: new Date(now) } },
    { $min: { expiresAt: new Date(now + USED_TOKEN_LIFETIME) } },
  )
  if (!saved) throw new UnauthorizedError()

  // read the user again so the new token has the latest roles
  const user = await User.findById(saved.user)
  if (!user) throw new UnauthorizedError()
  return createTokens(user)
}

const logout = async (refreshToken: string): Promise<void> => {
  await RefreshToken.deleteOne({ tokenHash: hashToken(refreshToken) })
}

const getTokenInfo = async (token: string): Promise<TokenInfo> => {
  if (!process.env.JWT_SECRET) throw new AppError('JWT_SECRET is not present in .env')
  try {
    const claims = jwt.verify(token, process.env.JWT_SECRET) as AuthUser & { exp: number }
    return { active: true, token_type: 'access_token', sub: claims.id, exp: claims.exp }
  } catch {
    // not a valid access token, so check if it is a refresh token
  }

  const saved = await RefreshToken.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  })
  if (!saved) return { active: false }
  return {
    active: true,
    token_type: 'refresh_token',
    sub: saved.user.toString(),
    exp: Math.floor(saved.expiresAt.getTime() / 1000),
  }
}

const introspect = async (token: string, userId: string): Promise<TokenInfo> => {
  const info = await getTokenInfo(token)
  // users can only check their own tokens
  if (info.sub !== userId) return { active: false }
  return info
}

const updatePassword = async (
  user: InstanceType<typeof User>,
  password: string,
): Promise<AuthTokens> => {
  user.password = await hashPassword(password)
  await user.save()
  // log out every device, then give new tokens to the one that made the change
  await RefreshToken.deleteMany({ user: user._id })
  return createTokens(user)
}

export default {
  ensureJwtSecret,
  hashPassword,
  verifyPassword,
  createTokens,
  login,
  refresh,
  logout,
  introspect,
  updatePassword,
}
