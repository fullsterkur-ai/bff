/**
 * Authentication Service
 *
 * Handles password hashing/verification, JWT issuance, local email/password login,
 * and Google OAuth 2.0 token verification + automatic user lookup/provisioning.
 */
import axios from 'axios'
import bcrypt from 'bcrypt'
import dotenv from 'dotenv'
import { OAuth2Client } from 'google-auth-library'
import jwt from 'jsonwebtoken'

import { logger } from '../core/logger'
import AppError from '../errors/AppError'
import NotFoundError from '../errors/NotFoundError'
import UnauthorizedError from '../errors/UnauthorizedError'
import { User } from '../models/user.model'

dotenv.config()

const googleClient = new OAuth2Client()

interface GoogleProfile {
  googleId: string
  email: string
  name: string
}

interface GoogleLoginResult {
  token: string
  isNewUser: boolean
  onboarded: boolean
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

const login = async (email: string, password: string): Promise<string | void> => {
  const user = await User.findOne({ email })
  if (!user) throw new NotFoundError()
  if (!user.password) throw new UnauthorizedError('Please sign in with Google')
  if (!(await verifyPassword(password, user.password))) throw new UnauthorizedError()
  return createToken(user)
}

const getAllowedGoogleClientIds = (): string[] => {
  return (process.env.GOOGLE_CLIENT_ID ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
}

/**
 * Verifies either a Google ID token (Android/iOS/Web) via google-auth-library
 * or a Google OAuth access token (Flutter Web) via Google's userinfo endpoint.
 */
const verifyGoogleToken = async (
  idToken?: string,
  accessToken?: string,
): Promise<GoogleProfile> => {
  const allowedAudiences = getAllowedGoogleClientIds()

  if (idToken) {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: allowedAudiences.length > 0 ? allowedAudiences : undefined,
    })
    const payload = ticket.getPayload()
    if (!payload?.sub || !payload.email) {
      throw new UnauthorizedError('Invalid Google ID token payload')
    }
    if (payload.email_verified === false) {
      throw new UnauthorizedError('Google account email is not verified')
    }
    return {
      googleId: payload.sub,
      email: payload.email.toLowerCase().trim(),
      name: payload.name?.trim() || payload.email.split('@')[0],
    }
  }

  if (accessToken) {
    const response = await axios.get<{
      sub?: string
      email?: string
      name?: string
      email_verified?: boolean
    }>('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
      timeout: 8000,
    })
    const { data } = response
    if (!data.sub || !data.email) {
      throw new UnauthorizedError('Invalid Google access token')
    }
    if (data.email_verified === false) {
      throw new UnauthorizedError('Google account email is not verified')
    }
    return {
      googleId: data.sub,
      email: data.email.toLowerCase().trim(),
      name: data.name?.trim() || data.email.split('@')[0],
    }
  }

  throw new UnauthorizedError('Google idToken or accessToken is required')
}

/**
 * Generates a unique username (5-30 chars) matching UserSchema constraints
 * when provisioning a brand-new account from a Google profile.
 */
const generateUniqueGoogleUsername = async (rawName: string, email: string): Promise<string> => {
  let base = rawName.replace(/[^a-zA-Z0-9 _.-]/g, '').trim()
  if (base.length < 5) {
    base = email.split('@')[0].replace(/[^a-zA-Z0-9 _.-]/g, '')
  }
  if (base.length < 5) {
    base = `${base}_user`
  }
  base = base.slice(0, 24).trim()

  let candidate = base
  let suffix = 1
  while (await User.exists({ name: candidate })) {
    const tag = `_${suffix}`
    candidate = `${base.slice(0, 30 - tag.length)}${tag}`
    suffix += 1
  }
  return candidate
}

/**
 * Authenticates a user via Google OAuth:
 * 1. Verifies the Google ID or access token and extracts verified email/sub.
 * 2. Finds an existing user (linking googleId if needed) or creates a new account.
 * 3. Issues the standard BFF JWT and returns onboarding status.
 */
const loginWithGoogle = async (
  idToken?: string,
  accessToken?: string,
): Promise<GoogleLoginResult> => {
  const profile = await verifyGoogleToken(idToken, accessToken)

  let user = await User.findOne({
    $or: [{ googleId: profile.googleId }, { email: profile.email }],
  })
  let isNewUser = false

  if (!user) {
    const username = await generateUniqueGoogleUsername(profile.name, profile.email)
    user = await User.create({
      name: username,
      email: profile.email,
      googleId: profile.googleId,
      authProvider: 'google',
      onboarded: false,
    })
    isNewUser = true
  } else if (!user.googleId) {
    user.googleId = profile.googleId
    await user.save()
  }

  const token = createToken(user)
  if (!token) throw new AppError('Failed to issue authentication token')

  return {
    token,
    isNewUser,
    onboarded: Boolean(user.onboarded),
  }
}

const updatePassword = async (user: InstanceType<typeof User>, password: string): Promise<void> => {
  user.password = await hashPassword(password)
  await user.save()
}

export default {
  ensureJwtSecret,
  hashPassword,
  verifyPassword,
  login,
  loginWithGoogle,
  updatePassword,
}
