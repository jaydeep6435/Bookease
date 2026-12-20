import axios from 'axios'
import { normalizeApiError } from './apiError.js'
import { clearAccessToken, getAccessToken } from './tokenStorage.js'

export const SESSION_EXPIRED_EVENT = 'bookease:session-expired'

const apiBaseUrl =
  import.meta.env?.VITE_API_BASE_URL?.trim() ||
  'http://localhost:5000/api/v1'

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = config.skipAuth ? null : getAccessToken()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const authorization = error.config?.headers?.get
      ? error.config.headers.get('Authorization')
      : error.config?.headers?.Authorization ||
        error.config?.headers?.authorization

    if (error.response?.status === 401 && authorization) {
      clearAccessToken()

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
      }
    }

    return Promise.reject(normalizeApiError(error))
  },
)
