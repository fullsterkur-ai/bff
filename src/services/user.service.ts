import mongoose from 'mongoose'
import readline from 'readline/promises'

import { logger } from '../core/logger'
import NotImplementedError from '../errors/NotImplementedError'
import { User, UserRole } from '../models/user.model'

import authService from './auth.service'

import type { QueryFilter } from 'mongoose'

const DEFAULT_PROJECTION = { password: false }

// Persists a new user, hashing the password only when provided (local accounts)
const createUser = async (user: InstanceType<typeof User>): Promise<void> => {
  if (user.password) {
    user.password = await authService.hashPassword(user.password)
  }
  await user.save()
  logger.debug(`Created user`, { user })
}

const getUsers = async (): Promise<InstanceType<typeof User>[]> => {
  const users = await User.find<InstanceType<typeof User>>({}, { password: false })
  return users
}

const getUserById = async (
  id: mongoose.Types.ObjectId,
  projection: mongoose.ProjectionType<InstanceType<typeof User>> = DEFAULT_PROJECTION,
): Promise<InstanceType<typeof User> | null> => {
  const user = await User.findById<InstanceType<typeof User>>(id, projection)
  return user
}

const getUserByFilter = async (
  filter: QueryFilter<InstanceType<typeof User>>,
  projection: mongoose.ProjectionType<InstanceType<typeof User>> = DEFAULT_PROJECTION,
): Promise<InstanceType<typeof User> | null> => {
  const user = await User.findOne<InstanceType<typeof User>>(filter, projection)
  return user
}

const updateUserPreferenceById = async (
  id: mongoose.Types.ObjectId,
  preferences: NonNullable<Partial<InstanceType<typeof User>['preferences']>>,
): Promise<InstanceType<typeof User> | null> => {
  const prefixedPreferences = Object.fromEntries(
    Object.entries(preferences).map(([key, value]) => [`preferences.${key}`, value]),
  )

  const user = await User.findByIdAndUpdate(
    id,
    { $set: prefixedPreferences },
    { projection: { password: 0 }, runValidators: true, returnDocument: 'after' },
  )
  return user
}

const updateUserGoalsById = async (
  id: mongoose.Types.ObjectId,
  experienceLevel: number,
  focus: string,
): Promise<InstanceType<typeof User> | null> => {
  const user = await User.findByIdAndUpdate(
    id,
    { $set: { experienceLevel, focus } },
    { projection: { password: 0 }, runValidators: true, returnDocument: 'after' },
  )
  return user
}

const updateUserByFilter = async (
  filter: Record<string, unknown>,
  update: NonNullable<Partial<InstanceType<typeof User>>>,
): Promise<(Omit<InstanceType<typeof User>, 'password'> & { password?: string }) | null> => {
  const user = (await User.findOneAndUpdate(
    filter,
    { $set: update },
    { projection: { password: 0 }, runValidators: true, returnDocument: 'after' },
  )) as (Omit<InstanceType<typeof User>, 'password'> & { password?: string }) | null

  return user
}

const updateUserById = async (
  _id: mongoose.Types.ObjectId,
  update: NonNullable<Partial<InstanceType<typeof User>>>,
): Promise<(Omit<InstanceType<typeof User>, 'password'> & { password?: string }) | null> => {
  return updateUserByFilter({ _id }, update)
}

const deleteUserById = (_id: mongoose.Types.ObjectId): Promise<never> => {
  throw new NotImplementedError()
}

const deleteUserByFilter = (_filter: QueryFilter<InstanceType<typeof User>>): Promise<never> => {
  throw new NotImplementedError()
}

const initializePopulation = async (): Promise<void> => {
  const userCount = await User.countDocuments()
  if (userCount > 0) return

  logger.warn('Database user population is empty')
  logger.info('It looks like you are running this for the first time')
  logger.info("Let's create an admin account")

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })

  let completed = false

  try {
    while (!completed) {
      try {
        const name = await rl.question('Username for admin account: ')
        const email = await rl.question('Email for admin account: ')
        const password = await rl.question('Password for admin account: ')

        await createUser(new User({ name, email, password, roles: [UserRole.ADMIN] }))
        logger.info(`Created first account with admin privileges for ${name}`)
        completed = true
      } catch (error) {
        if (error instanceof mongoose.MongooseError) {
          logger.error(error.message)
          continue
        }
        throw error
      }
    }
  } finally {
    rl.close()
  }
}

export default {
  createUser,
  getUsers,
  getUserById,
  getUserByFilter,
  updateUserById,
  updateUserByFilter,
  updateUserPreferenceById,
  updateUserGoalsById,
  deleteUserById,
  deleteUserByFilter,
  initializePopulation,
}
