import AppError from './AppError'

class UpstreamServiceError extends AppError {
  constructor(
    public readonly statusCode: number,
    public readonly responseBody: string | number | boolean | object | null,
  ) {
    super(typeof responseBody === 'string' ? responseBody : 'Upstream service request failed')
  }
}

export default UpstreamServiceError
