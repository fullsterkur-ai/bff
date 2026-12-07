import axios, { type AxiosResponse, type Method } from 'axios'

interface ServiceDetails {
  service: string
  version: string
}

interface Health {
  status: string
}

// The destination is configured by the server, never by the client.
const baseURL = process.env.PERIODIZATION_SERVICE_URI

if (!baseURL) {
  throw new Error('PERIODIZATION_SERVICE_URI is not defined')
}

// Validate the configured service URL.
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
  baseURL: parsedBaseURL.origin + parsedBaseURL.pathname.replace(/\/+$/, ''),
  timeout: 30000,
})

// Only explicitly approved endpoints can be accessed through the proxy.
const allowedEndpoints: Record<string, Method[]> = {
  '/generate-plan': ['POST'],
  '/generate-candidates': ['POST'],
  '/submit-feedback': ['POST'],
  '/submit-workout-feedback': ['POST'],
  '/feedback': ['POST'],
  '/complete-week': ['POST'],
}

const getServiceDetails = async (): Promise<ServiceDetails> => {
  const res = await client.get<ServiceDetails>('/')
  return res.data
}

const getHealth = async (): Promise<Health> => {
  const res = await client.get<Health>('/health')
  return res.data
}

// Forward requests only to predefined endpoints.
const forwardRequest = async (
  method: string,
  path: string,
  data?: unknown,
): Promise<AxiosResponse> => {
  // Normalize the path if the complete Express route is provided.
  const normalizedPath = path.startsWith('/training/periodization/')
    ? path.substring('/training/periodization'.length)
    : path

  // Reject unknown paths.
  const allowedMethods = allowedEndpoints[normalizedPath]

  if (!allowedMethods) {
    throw Object.assign(new Error('Periodization endpoint is not allowed'), { statusCode: 404 })
  }

  // Reject unsupported HTTP methods.
  const normalizedMethod = method.toUpperCase() as Method

  if (!allowedMethods.includes(normalizedMethod)) {
    throw Object.assign(new Error('HTTP method is not allowed for this endpoint'), {
      statusCode: 405,
    })
  }

  // Axios receives only a predefined relative endpoint.
  return client.request({
    method: normalizedMethod,
    url: normalizedPath,
    data,
  })
}

export default {
  getServiceDetails,
  getHealth,
  forwardRequest,
}
