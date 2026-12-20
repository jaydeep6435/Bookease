import { ApiError } from './apiError.js'

export function getResponseData(response) {
  const data = response.data?.data

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new ApiError('The server returned an invalid response.', 502)
  }

  return data
}

export function getResponseList(response) {
  const data = getResponseData(response)

  if (!Array.isArray(data.items)) {
    throw new ApiError('The server returned an invalid list response.', 502)
  }

  return {
    items: data.items,
    pagination: data.pagination ?? null,
  }
}
