import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { ApiError } from '../api/apiError.js'
import { SESSION_EXPIRED_EVENT } from '../api/apiClient.js'
import { authService } from '../api/authService.js'
import { getAccessToken } from '../api/tokenStorage.js'
import { AuthContext } from './AuthContext.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(() => Boolean(getAccessToken()))
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true
    const token = getAccessToken()

    const handleSessionExpired = () => {
      if (active) {
        setUser(null)
        setError(new ApiError('Your session expired. Please sign in again.', 401))
        setIsLoading(false)
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired)
    }

    if (!token) {
      return () => {
        active = false
        if (typeof window !== 'undefined') {
          window.removeEventListener(
            SESSION_EXPIRED_EVENT,
            handleSessionExpired,
          )
        }
      }
    }

    authService
      .getCurrentUser()
      .then((currentUser) => {
        if (active) {
          setUser(currentUser)
        }
      })
      .catch((requestError) => {
        if (active) {
          setUser(null)
          if (requestError.status !== 401) {
            setError(requestError)
          }
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
      if (typeof window !== 'undefined') {
        window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired)
      }
    }
  }, [])

  const authenticate = useCallback(async (method, credentials) => {
    setIsLoading(true)
    setError(null)

    try {
      const result = await method(credentials)
      setUser(result.user)
      return result.user
    } catch (requestError) {
      setError(requestError)
      throw requestError
    } finally {
      setIsLoading(false)
    }
  }, [])

  const login = useCallback(
    (credentials) => authenticate(authService.login, credentials),
    [authenticate],
  )

  const register = useCallback(
    (userDetails) => authenticate(authService.register, userDetails),
    [authenticate],
  )

  const logout = useCallback(() => {
    authService.logout()
    setUser(null)
    setError(null)
  }, [])

  const clearError = useCallback(() => setError(null), [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      error,
      login,
      register,
      logout,
      clearError,
    }),
    [user, isLoading, error, login, register, logout, clearError],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
