import axios, { type AxiosResponse, type Method } from 'axios'

import { logger } from '../core/logger'

import 'dotenv/config'

interface ServiceDetails {
  service: string
  version: string
}

interface Health {
  status: string
}

interface AllowedEndpoint {
  method: Method
  url: string
}

const baseURL = process.env.PERIODIZATION_SERVICE_URI

if (!baseURL) {
  throw new Error('PERIODIZATION_SERVICE_URI is not defined')
}

// Validate the configured backend URL.
const parsedBaseURL = new URL(baseURL)

if (
  !['http:', 'https:'].includes(parsedBaseURL.protocol) ||
  parsedBaseURL.username ||
  parsedBaseURL.password ||
  parsedBaseURL.search ||
  parsedBaseURL.hash
) {
  throw new Error('Invalid PERIODIZATION_SERVICE_URI configuration')
}

const client = axios.create({
  baseURL: parsedBaseURL.origin + parsedBaseURL.pathname,
  timeout: 120000,
})

// Exact FastAPI routes verified against openapi.json.
const allowedEndpoints: Record<string, AllowedEndpoint> = {
  '/generate-plan': {
    method: 'POST',
    url: '/generate-plan',
  },
  '/generate-candidates': {
    method: 'POST',
    url: '/generate-candidates',
  },
  '/workout-feedback': {
    method: 'POST',
    url: '/workout-feedback',
  },
  '/complete-week': {
    method: 'POST',
    url: '/complete-week',
  },
  '/health': {
    method: 'GET',
    url: '/health',
  },
  '/options': {
    method: 'GET',
    url: '/options',
  },
}

const dynamicEndpoints = [
  {
    pattern: /^\/my-programmes$/,
    methods: ['GET', 'POST'],
    url: () => '/my-programmes',
  },
  {
    pattern: /^\/my-programmes\/([a-fA-F0-9]{24})$/,
    methods: ['GET', 'PUT', 'DELETE'],
    url: (match: RegExpMatchArray) => `/my-programmes/${match[1]}`,
  },
]

const getServiceDetails = async (): Promise<ServiceDetails> => {
  const res = await client.get<ServiceDetails>('/')
  return res.data
}

const getHealth = async (): Promise<Health> => {
  const res = await client.get<Health>('/health')
  return res.data
}

const forwardRequest = async (
  method: string,
  path: string,
  data?: unknown,
  userId?: string,
): Promise<AxiosResponse> => {
  // The Express route prefix is not part of the Python API.
  const routePrefix = '/training/periodization'

  let normalizedPath = path

  if (path === routePrefix) {
    normalizedPath = '/'
  } else if (path.startsWith(`${routePrefix}/`)) {
    normalizedPath = path.substring(routePrefix.length)
  }
  normalizedPath = normalizedPath.replace(/\/+$/, '') || '/'
  logger.debug(normalizedPath)

  // Find an exact match in the server-side allowlist.
  const endpoint = allowedEndpoints[normalizedPath]

  const dynamicEndpoint = dynamicEndpoints
    .map((item) => {
      const match = normalizedPath.match(item.pattern)

      return match ? { item, match } : null
    })
    .find((item) => item !== null)

  const selectedEndpoint =
    endpoint ??
    (dynamicEndpoint
      ? {
          method: method.toUpperCase() as Method,
          url: dynamicEndpoint.item.url(dynamicEndpoint.match),
        }
      : undefined)

  if (!selectedEndpoint) {
    throw Object.assign(new Error('Periodization endpoint is not allowed'), { statusCode: 404 })
  }

  if (dynamicEndpoint && !dynamicEndpoint.item.methods.includes(method.toUpperCase())) {
    throw Object.assign(new Error('HTTP method is not allowed'), { statusCode: 405 })
  }

  if (method.toUpperCase() !== selectedEndpoint.method) {
    throw Object.assign(new Error('HTTP method is not allowed for this endpoint'), {
      statusCode: 405,
    })
  }

  if (!userId) {
    throw Object.assign(new Error('Authenticated user is required'), { statusCode: 401 })
  }

  const internalToken = process.env.PERIODIZATION_INTERNAL_TOKEN

  if (!internalToken) {
    throw new Error('PERIODIZATION_INTERNAL_TOKEN is not configured')
  }
  logger.debug('Periodization proxy', {
    originalPath: path,
    normalizedPath,
    method: method.toUpperCase(),
    selectedEndpoint,
    baseURL: client.defaults.baseURL,
  })
  return client.request({
    method: selectedEndpoint.method,
    url: selectedEndpoint.url,
    data,
    headers: {
      'X-User-ID': userId,
      'X-Internal-Token': internalToken,
    },
  })
}

export default {
  getServiceDetails,
  getHealth,
  forwardRequest,
}
