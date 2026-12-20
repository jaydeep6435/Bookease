import {
  CalendarClock,
  Compass,
  LayoutDashboard,
  Scissors,
  Settings2,
  UsersRound,
} from 'lucide-react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminRoute } from './components/layout/AdminRoute.jsx'
import { ProtectedRoute } from './components/layout/ProtectedRoute.jsx'
import { useAuth } from './hooks/useAuth.js'
import { Spinner } from './components/common/Spinner.jsx'
import { PublicLayout } from './layouts/PublicLayout.jsx'
import { WorkspaceLayout } from './layouts/WorkspaceLayout.jsx'
import { AdminAppointmentsPage } from './pages/admin/AdminAppointmentsPage.jsx'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.jsx'
import { AdminSchedulesPage } from './pages/admin/AdminSchedulesPage.jsx'
import { AdminServicesPage } from './pages/admin/AdminServicesPage.jsx'
import { CustomerDashboardPage } from './pages/customer/CustomerDashboardPage.jsx'
import { MyAppointmentsPage } from './pages/customer/MyAppointmentsPage.jsx'
import { HomePage } from './pages/HomePage.jsx'
import { LoginPage } from './pages/LoginPage.jsx'
import { NotFoundPage } from './pages/NotFoundPage.jsx'
import { RegisterPage } from './pages/RegisterPage.jsx'
import { ServiceDetailPage } from './pages/ServiceDetailPage.jsx'
import { ServicesPage } from './pages/ServicesPage.jsx'

const customerItems = [
  { to: '/dashboard', end: true, icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/services', icon: Compass, label: 'Explore services' },
  { to: '/appointments', icon: CalendarClock, label: 'My appointments' },
]

const adminItems = [
  { to: '/admin', end: true, icon: LayoutDashboard, label: 'Overview' },
  { to: '/admin/services', icon: Scissors, label: 'Services' },
  { to: '/admin/schedules', icon: Settings2, label: 'Schedules' },
  { to: '/admin/appointments', icon: UsersRound, label: 'Appointments' },
]

function App() {
  const { isAuthenticated, isLoading, user } = useAuth()
  const accountPath = user?.role === 'admin' ? '/admin' : '/dashboard'

  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="services/:serviceId" element={<ServiceDetailPage />} />
        <Route
          path="login"
          element={
            isLoading ? (
              <div className="grid min-h-64 place-items-center">
                <Spinner label="Checking your session" />
              </div>
            ) : isAuthenticated ? (
              <Navigate replace to={accountPath} />
            ) : (
              <LoginPage />
            )
          }
        />
        <Route
          path="register"
          element={
            isLoading ? (
              <div className="grid min-h-64 place-items-center">
                <Spinner label="Checking your session" />
              </div>
            ) : isAuthenticated ? (
              <Navigate replace to={accountPath} />
            ) : (
              <RegisterPage />
            )
          }
        />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<WorkspaceLayout items={customerItems} />}>
          <Route path="dashboard" element={<CustomerDashboardPage />} />
          <Route path="appointments" element={<MyAppointmentsPage />} />
        </Route>
      </Route>

      <Route
        element={<AdminRoute unauthorizedTo="/dashboard" />}
      >
        <Route element={<WorkspaceLayout items={adminItems} />}>
          <Route path="admin" element={<AdminDashboardPage />} />
          <Route path="admin/services" element={<AdminServicesPage />} />
          <Route path="admin/schedules" element={<AdminSchedulesPage />} />
          <Route
            path="admin/appointments"
            element={<AdminAppointmentsPage />}
          />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default App
