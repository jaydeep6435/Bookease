import { useCallback, useEffect, useState } from 'react'
import { servicesService } from '../api/servicesService.js'

export function useServices() {
  const [services, setServices] = useState([])
  const [pagination, setPagination] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const refresh = useCallback(async (params = {}) => {
    setIsLoading(true)
    setError(null)

    try {
      const result = await servicesService.list(params)
      setServices(result.items)
      setPagination(result.pagination)
      return result
    } catch (requestError) {
      setError(requestError)
      return null
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    Promise.resolve().then(refresh)
  }, [refresh])

  return { services, pagination, isLoading, error, refresh }
}
