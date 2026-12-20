import { apiClient } from './apiClient.js'
import { ApiError } from './apiError.js'
import { getResponseData } from './apiResponse.js'
import { clearAccessToken, setAccessToken } from './tokenStorage.js'

const isValidUser = (user) =>
  user &&
  typeof user === 'object' &&
  (typeof user._id === 'string' || typeof user.id === 'string') &&
  ['customer', 'admin'].includes(user.role)

function getAuthResult(response) {
  const data = getResponseData(response)

  if (
    !isValidUser(data.user) ||
    typeof data.token !== 'string' ||
    !data.token
  ) {
    throw new ApiError('The server returned an invalid authentication response.', 502)
  }

  setAccessToken(data.token)
  return data
}

export const authService = {
  async register(userDetails) {
    const response = await apiClient.post('/auth/register', userDetails, {
      skipAuth: true,
    })
    return getAuthResult(response)
  },

  async login(credentials) {
    const response = await apiClient.post('/auth/login', credentials, {
      skipAuth: true,
    })
    return getAuthResult(response)
  },

  async getCurrentUser(config = {}) {
    const response = await apiClient.get('/auth/me', config)
    const user = getResponseData(response)

    if (!isValidUser(user)) {
      throw new ApiError('The server returned an invalid user response.', 502)
    }

    return user
  },

  logout() {
    clearAccessToken()
  },
}
