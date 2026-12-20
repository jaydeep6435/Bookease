import { useCallback, useEffect, useRef, useState } from 'react'
import { appointmentsService } from '../api/appointmentsService.js'
import { useAuth } from './useAuth.js'

export function useAppointments() {
  const { isAuthenticated, isLoading: isAuthLoading, user } = useAuth()
  const userIdentity = user?._id ?? user?.id ?? user?.email ?? null
  const [appointments, setAppointments] = useState([])
  const [pagination, setPagination] = useState(null)
  const [dataUserIdentity, setDataUserIdentity] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isMutating, setIsMutating] = useState(false)
  const [error, setError] = useState(null)
  const requestSequence = useRef(0)

  const refresh = useCallback(
    async (params = {}) => {
      if (!isAuthenticated) {
        return null
      }

      const requestUserIdentity = userIdentity
      const requestId = ++requestSequence.current
      setIsLoading(true)
      setError(null)
      setAppointments([])
      setPagination(null)
      setDataUserIdentity(requestUserIdentity)

      try {
        const result = await appointmentsService.list(params)
        if (requestId === requestSequence.current) {
          setAppointments(result.items)
          setPagination(result.pagination)
        }
        return result
      } catch (requestError) {
        if (requestId === requestSequence.current) {
          setError(requestError)
        }
        return null
      } finally {
        if (requestId === requestSequence.current) {
          setIsLoading(false)
        }
      }
    },
    [isAuthenticated, userIdentity],
  )

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) {
      Promise.resolve().then(refresh)
    }
  }, [isAuthLoading, isAuthenticated, userIdentity, refresh])

  const hasCurrentUserData =
    isAuthenticated && dataUserIdentity === userIdentity

  const mutateAppointment = useCallback(
    async (operation) => {
      if (!isAuthenticated) {
        return null
      }

      setIsMutating(true)
      setError(null)

      try {
        const result = await operation()
        await refresh()
        return result
      } catch (requestError) {
        setError(requestError)
        return null
      } finally {
        setIsMutating(false)
      }
    },
    [isAuthenticated, refresh],
  )

  const createAppointment = useCallback(
    (appointment) =>
      mutateAppointment(() => appointmentsService.create(appointment)),
    [mutateAppointment],
  )

  const cancelAppointment = useCallback(
    (id) => mutateAppointment(() => appointmentsService.cancel(id)),
    [mutateAppointment],
  )

  const rescheduleAppointment = useCallback(
    (id, changes) =>
      mutateAppointment(() => appointmentsService.reschedule(id, changes)),
    [mutateAppointment],
  )

  return {
    appointments: hasCurrentUserData ? appointments : [],
    pagination: hasCurrentUserData ? pagination : null,
    isLoading: isAuthLoading || isLoading,
    isMutating,
    error: hasCurrentUserData ? error : null,
    refresh,
    createAppointment,
    cancelAppointment,
    rescheduleAppointment,
  }
}
