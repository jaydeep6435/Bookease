import { Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import { Footer } from '../components/layout/Footer.jsx'
import { Navbar } from '../components/layout/Navbar.jsx'

const publicLinks = [
  { to: '/', label: 'Home' },
  { to: '/services', label: 'Services' },
]

export function PublicLayout() {
  const { isAuthenticated, user } = useAuth()
  const accountLink =
    user?.role === 'admin'
      ? { to: '/admin', label: 'Admin workspace' }
      : { to: '/dashboard', label: 'My dashboard' }
  const links = isAuthenticated ? [...publicLinks, accountLink] : publicLinks

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a className="sr-only focus:not-sr-only" href="#main-content">
        Skip to content
      </a>
      <Navbar links={links} />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 sm:py-9 lg:px-8" id="main-content">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
