export class ApiError extends Error {
  constructor(message, status = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function normalizeApiError(error) {
  if (error instanceof ApiError) {
    return error
  }

  if (error?.response) {
    return new ApiError(
      error.response.data?.message || 'The request could not be completed.',
      error.response.status,
    )
  }

  if (error?.code === 'ERR_CANCELED') {
    return new ApiError('The request was cancelled.')
  }

  return new ApiError('Unable to connect to the server. Please try again.')
}
