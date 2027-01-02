import AppError from '../errors/AppError'

export const ensureEnv = (name: string): string => {
  const value = process.env[name]
  if (!value) throw new AppError(`Missing environment variable: ${name}`)
  return value
}
