import axios, { type AxiosResponse, type Method } from 'axios'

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
): Promise<AxiosResponse> => {
  // The Express route prefix is not part of the Python API.
  const routePrefix = '/training/periodization'

  let normalizedPath = path

  if (path === routePrefix) {
    normalizedPath = '/'
  } else if (path.startsWith(`${routePrefix}/`)) {
    normalizedPath = path.substring(routePrefix.length)
  }

  // Find an exact match in the server-side allowlist.
  const endpoint = allowedEndpoints[normalizedPath]

  if (!endpoint) {
    throw Object.assign(new Error('Periodization endpoint is not allowed'), { statusCode: 404 })
  }

  // Validate the method against the allowlist.
  if (method.toUpperCase() !== endpoint.method) {
    throw Object.assign(new Error('HTTP method is not allowed for this endpoint'), {
      statusCode: 405,
    })
  }

  // The outgoing URL and method are selected exclusively
  // from predefined server-side values.
  return client.request({
    method: endpoint.method,
    url: endpoint.url,
    data,
  })
}

export default {
  getServiceDetails,
  getHealth,
  forwardRequest,
}
