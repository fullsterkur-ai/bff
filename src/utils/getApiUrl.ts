import { ensureEnv } from './ensureEnv'

const getApiUrl = (): string => {
  return ensureEnv('API_URL')
}

export default getApiUrl
