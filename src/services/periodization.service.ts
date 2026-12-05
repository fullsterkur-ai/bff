import axios, { type AxiosResponse } from 'axios'

interface ServiceDetails {
  service: string
  version: string
}

interface Health {
  status: string
}

const baseURL = process.env.PERIODIZATION_SERVICE_URI
if (!baseURL) throw new Error('PERIODIZATION_SERVICE_URI is not defined')

const client = axios.create({ baseURL })

const getServiceDetails = async (): Promise<ServiceDetails> => {
  const res = await client.get<ServiceDetails>('/')
  return res.data
}

const getHealth = async (): Promise<Health> => {
  const res = await client.get<Health>('/health')
  return res.data
}

// Forward requests to the Periodization Python service.
const forwardRequest = async (
  method: string,
  path: string,
  data?: unknown,
): Promise<AxiosResponse> => {
  return client.request({
    method,
    url: path,
    data,
  })
}

export default {
  getServiceDetails,
  getHealth,
  forwardRequest,
}
