import axios from 'axios'
import { StatusCodes } from 'http-status-codes'

import UpstreamServiceError from '../errors/UpstreamServiceError'

import type { AxiosInstance } from 'axios'

let client: AxiosInstance | null = null

const getClient = (): AxiosInstance => {
  if (client) return client

  const baseURL = process.env.ENVIRONMENT_NUTRITION_SERVICE_URI
  if (!baseURL) throw new Error('ENVIRONMENT_NUTRITION_SERVICE_URI is not defined')
  const configuredTimeout = Number(process.env.ENVIRONMENT_NUTRITION_SERVICE_TIMEOUT_MS ?? '10000')
  const timeout =
    Number.isFinite(configuredTimeout) && configuredTimeout > 0 ? configuredTimeout : 10000
  client = axios.create({ baseURL, timeout })
  return client
}

const toResponseBody = (data: unknown): string | number | boolean | object | null => {
  if (
    data === null ||
    typeof data === 'string' ||
    typeof data === 'number' ||
    typeof data === 'boolean' ||
    typeof data === 'object'
  ) {
    return data
  }
  return 'Environment and nutrition service request failed'
}

const mapUpstreamError = (error: unknown): never => {
  if (!axios.isAxiosError(error)) throw error

  if (error.code === 'ECONNABORTED') {
    throw new UpstreamServiceError(
      StatusCodes.GATEWAY_TIMEOUT,
      'Environment and nutrition service timed out',
    )
  }

  if (!error.response) {
    throw new UpstreamServiceError(
      StatusCodes.SERVICE_UNAVAILABLE,
      'Environment and nutrition service is unavailable',
    )
  }

  const statusCode =
    error.response.status >= 400 && error.response.status < 500
      ? error.response.status
      : StatusCodes.BAD_GATEWAY
  throw new UpstreamServiceError(statusCode, toResponseBody(error.response.data))
}

const getHealth = async (): Promise<unknown> => {
  try {
    const response = await getClient().get<unknown>('/health')
    return response.data
  } catch (error) {
    return mapUpstreamError(error)
  }
}

const getCurrentEnvironment = async (city: string, countryCode?: string): Promise<unknown> => {
  try {
    const response = await getClient().get<unknown>('/api/v1/environment/current', {
      params: { city, ...(countryCode ? { country_code: countryCode } : {}) },
    })
    return response.data
  } catch (error) {
    return mapUpstreamError(error)
  }
}

const evaluateTeqs = async (payload: object): Promise<unknown> => {
  try {
    const response = await getClient().post<unknown>('/api/v1/teqs/evaluate', payload)
    return response.data
  } catch (error) {
    return mapUpstreamError(error)
  }
}

const evaluateTiming = async (payload: object): Promise<unknown> => {
  try {
    const response = await getClient().post<unknown>('/api/v1/timing/evaluate', payload)
    return response.data
  } catch (error) {
    return mapUpstreamError(error)
  }
}

const evaluateRecommendations = async (payload: object): Promise<unknown> => {
  try {
    const response = await getClient().post<unknown>('/api/v1/recommendations/plan', payload)
    return response.data
  } catch (error) {
    return mapUpstreamError(error)
  }
}

const evaluateRecommendationPlan = async (payload: object): Promise<unknown> => {
  try {
    const response = await getClient().post<unknown>('/api/v1/recommendations/plan', payload)
    return response.data
  } catch (error) {
    return mapUpstreamError(error)
  }
}

const predictRpe = async (payload: object): Promise<unknown> => {
  try {
    const response = await getClient().post<unknown>('/api/v1/rpe/predict', payload)
    return response.data
  } catch (error) {
    return mapUpstreamError(error)
  }
}

export default {
  predictRpe,
  evaluateRecommendationPlan,
  getHealth,
  getCurrentEnvironment,
  evaluateTeqs,
  evaluateTiming,
  evaluateRecommendations,
}
