import { apiClient } from './apiClient.js'
import { getResponseData, getResponseList } from './apiResponse.js'

export const servicesService = {
  async list(params = {}, config = {}) {
    const response = await apiClient.get('/services', {
      ...config,
      params,
    })
    return getResponseList(response)
  },

  async getById(id, config = {}) {
    const response = await apiClient.get(
      `/services/${encodeURIComponent(id)}`,
      config,
    )
    return getResponseData(response)
  },

  async create(service, config = {}) {
    const response = await apiClient.post('/services', service, config)
    return getResponseData(response)
  },

  async update(id, updates, config = {}) {
    const response = await apiClient.patch(
      `/services/${encodeURIComponent(id)}`,
      updates,
      config,
    )
    return getResponseData(response)
  },

  async remove(id, config = {}) {
    const response = await apiClient.delete(
      `/services/${encodeURIComponent(id)}`,
      config,
    )
    return getResponseData(response)
  },
}
