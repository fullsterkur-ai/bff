import axios from 'axios'
import { StatusCodes } from 'http-status-codes'

import NotFoundError from '../errors/NotFoundError'

interface ServiceDetails {
  service: string
  version: string
}

interface Health {
  status: string
}

interface AnalysisResult {
  job_id: string
  status: 'pending'
}

const baseURL = process.env.LIFT_ANALYZER_SERVICE_URI
if (!baseURL) throw new Error('LIFT_ANALYZER_SERVICE_URI is not defined')

const client = axios.create({ baseURL })

const getServiceDetails = async (): Promise<ServiceDetails> => {
  const res = await client.get<ServiceDetails>('/')
  return res.data
}

const getHealth = async (): Promise<Health> => {
  const res = await client.get<Health>('/health')
  return res.data
}

const getAnalysis = async (analysisId: string): Promise<AnalysisResult> => {
  const res = await client.get<AnalysisResult>(`/analyses/${encodeURIComponent(analysisId)}`)
  if (res.status !== StatusCodes.OK) {
    switch (res.status) {
      case StatusCodes.NOT_FOUND:
        throw new NotFoundError()
      default:
        throw new Error(res.statusText)
    }
  }
  return res.data
}

export default {
  getServiceDetails,
  getHealth,
  getAnalysis,
}
