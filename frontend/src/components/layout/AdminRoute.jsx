import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { Spinner } from '../common/Spinner.jsx'

export function AdminRoute({
  children,
  redirectTo = '/login',
  unauthorizedTo = '/',
  loadingFallback,
}) {
  const { isAuthenticated, isLoading, user } = useAuth()

  if (isLoading) {
    return (
      loadingFallback ?? (
        <div className="grid min-h-64 place-items-center">
          <Spinner label="Checking your permissions" />
        </div>
      )
    )
  }

  if (!isAuthenticated) {
    return <Navigate replace to={redirectTo} />
  }

  if (user?.role !== 'admin') {
    return <Navigate replace to={unauthorizedTo} />
  }

  return children ?? <Outlet />
}
