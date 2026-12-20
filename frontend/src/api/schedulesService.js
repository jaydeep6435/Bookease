import { apiClient } from './apiClient.js'
import { getResponseData, getResponseList } from './apiResponse.js'

export const schedulesService = {
  async list(params = {}, config = {}) {
    const response = await apiClient.get('/schedules', {
      ...config,
      params,
    })
    return getResponseList(response)
  },

  async create(schedule, config = {}) {
    const response = await apiClient.post('/schedules', schedule, config)
    return getResponseData(response)
  },

  async update(id, updates, config = {}) {
    const response = await apiClient.patch(
      `/schedules/${encodeURIComponent(id)}`,
      updates,
      config,
    )
    return getResponseData(response)
  },

  async remove(id, config = {}) {
    const response = await apiClient.delete(
      `/schedules/${encodeURIComponent(id)}`,
      config,
    )
    return getResponseData(response)
  },
}
