import { apiClient } from './apiClient.js'
import { getResponseData, getResponseList } from './apiResponse.js'

export const appointmentsService = {
  async list(params = {}, config = {}) {
    const response = await apiClient.get('/appointments', {
      ...config,
      params,
    })
    return getResponseList(response)
  },

  async getById(id, config = {}) {
    const response = await apiClient.get(
      `/appointments/${encodeURIComponent(id)}`,
      config,
    )
    return getResponseData(response)
  },

  async create(appointment, config = {}) {
    const response = await apiClient.post(
      '/appointments',
      appointment,
      config,
    )
    return getResponseData(response)
  },

  async cancel(id, config = {}) {
    const response = await apiClient.patch(
      `/appointments/${encodeURIComponent(id)}/cancel`,
      {},
      config,
    )
    return getResponseData(response)
  },

  async reschedule(id, changes, config = {}) {
    const response = await apiClient.patch(
      `/appointments/${encodeURIComponent(id)}/reschedule`,
      changes,
      config,
    )
    return getResponseData(response)
  },
}
