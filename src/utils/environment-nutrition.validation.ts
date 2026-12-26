type ValidationResult = { valid: true } | { valid: false; message: string }

const environmentTypes = new Set(['INDOOR_AC', 'INDOOR_NON_AC', 'SEMI_OUTDOOR', 'OUTDOOR'])
const dataSources = new Set(['OPENWEATHER', 'SENSOR', 'MANUAL', 'NOT_SPECIFIED'])
const mealCategories = new Set([
  'FASTED_OR_EMPTY',
  'LESS_THAN_1_HOUR',
  '1_TO_2_HOURS',
  '2_TO_4_HOURS',
  'MORE_THAN_4_HOURS',
])

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const numberInRange = (
  body: Record<string, unknown>,
  field: string,
  minimum: number,
  maximum: number,
  required = true,
): string | null => {
  const value = body[field]
  if (value === undefined || value === null) {
    return required ? `${field} is required` : null
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) return `${field} must be a number`
  if (value < minimum || value > maximum) {
    return `${field} must be between ${minimum} and ${maximum}`
  }
  return null
}

const positiveNumberAtMost = (
  body: Record<string, unknown>,
  field: string,
  maximum: number,
): string | null => {
  const value = body[field]
  if (value === undefined || value === null) return `${field} is required`
  if (typeof value !== 'number' || !Number.isFinite(value)) return `${field} must be a number`
  if (value <= 0 || value > maximum) {
    return `${field} must be greater than 0 and at most ${maximum}`
  }
  return null
}

const optionalEnum = (
  body: Record<string, unknown>,
  field: string,
  values: Set<string>,
): string | null => {
  const value = body[field]
  if (value === undefined || value === null) return null
  if (typeof value !== 'string' || !values.has(value)) return `${field} has an invalid value`
  return null
}

export const validateEnvironmentQuery = (city: unknown, countryCode: unknown): ValidationResult => {
  if (typeof city !== 'string' || city.trim().length === 0) {
    return { valid: false, message: 'city is required' }
  }
  if (
    countryCode !== undefined &&
    (typeof countryCode !== 'string' || !/^[a-z]{2}$/i.test(countryCode))
  ) {
    return { valid: false, message: 'country_code must be a two-letter country code' }
  }
  return { valid: true }
}

export const validateTeqsRequest = (value: unknown): ValidationResult => {
  if (!isRecord(value)) return { valid: false, message: 'request body must be a JSON object' }

  const checks: Array<string | null> = [
    numberInRange(value, 'temperature_c', -10, 60),
    numberInRange(value, 'humidity_pct', 0, 100),
    numberInRange(value, 'air_quality_index', 0, 500),
    numberInRange(value, 'sleep_hours', 0, 24),
    numberInRange(value, 'sleep_quality_1_5', 1, 5),
    numberInRange(value, 'mood_readiness_1_5', 1, 5),
    optionalEnum(value, 'environment_type', environmentTypes),
    optionalEnum(value, 'environmental_data_source', dataSources),
  ]
  const message = checks.find((check): check is string => check !== null)
  return message ? { valid: false, message } : { valid: true }
}

export const validateTimingRequest = (value: unknown): ValidationResult => {
  if (!isRecord(value)) return { valid: false, message: 'request body must be a JSON object' }

  const checks: Array<string | null> = [
    positiveNumberAtMost(value, 'planned_duration_min', 360),
    numberInRange(value, 'planned_intensity_1_10', 1, 10),
    numberInRange(value, 'experimental_teqs_score', 0, 100, false),
    numberInRange(value, 'temperature_c', -10, 60, false),
    numberInRange(value, 'humidity_pct', 0, 100, false),
    numberInRange(value, 'environmental_data_age_minutes', 0, 10080, false),
    numberInRange(value, 'sleep_hours', 0, 24, false),
    numberInRange(value, 'readiness_1_5', 1, 5, false),
    optionalEnum(value, 'environment_type', environmentTypes),
    optionalEnum(value, 'environmental_data_source', dataSources),
    optionalEnum(value, 'pre_workout_meal_timing_category', mealCategories),
  ]
  const message = checks.find((check): check is string => check !== null)
  if (message) return { valid: false, message }

  const workoutType = value.workout_type
  if (
    workoutType !== undefined &&
    (typeof workoutType !== 'string' || workoutType.trim().length === 0 || workoutType.length > 100)
  ) {
    return { valid: false, message: 'workout_type must contain between 1 and 100 characters' }
  }

  return { valid: true }
}

const teqsFields = [
  'temperature_c',
  'humidity_pct',
  'air_quality_index',
  'sleep_hours',
  'sleep_quality_1_5',
  'mood_readiness_1_5',
  'environment_type',
  'environmental_data_source',
]

const timingFields = [
  'planned_duration_min',
  'planned_intensity_1_10',
  'experimental_teqs_score',
  'temperature_c',
  'humidity_pct',
  'environmental_data_age_minutes',
  'sleep_hours',
  'readiness_1_5',
  'environment_type',
  'environmental_data_source',
  'pre_workout_meal_timing_category',
  'workout_type',
]

const pickFields = (body: object, fields: string[]): Record<string, unknown> =>
  Object.fromEntries(Object.entries(body).filter(([field]) => fields.includes(field)))

// Only the fields checked above are forwarded; anything else in the request is dropped.
export const toTeqsPayload = (body: object): Record<string, unknown> => pickFields(body, teqsFields)

export const toTimingPayload = (body: object): Record<string, unknown> =>
  pickFields(body, timingFields)
