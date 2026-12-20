import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { Spinner } from '../common/Spinner.jsx'

export function ProtectedRoute({
  children,
  redirectTo = '/login',
  loadingFallback,
}) {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      loadingFallback ?? (
        <div className="grid min-h-64 place-items-center">
          <Spinner label="Checking your session" />
        </div>
      )
    )
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        replace
        state={{ from: location }}
        to={redirectTo}
      />
    )
  }

  return children ?? <Outlet />
}
